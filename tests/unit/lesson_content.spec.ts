import { test } from '@japa/runner'
import { prepareLessonContent, sanitizeStoredLessonContent } from '#services/lesson_content_service'
import Lesson from '#models/lesson'
const courseId = 7
const imageUrl = '/api/courses/7/lesson-images/00000000-0000-0000-0000-000000000000.png'

test.group('Lesson content at the serialization boundary', () => {
  test('removes executable HTML and keeps inline formatting', ({ assert }) => {
    const blocks = sanitizeStoredLessonContent(
      [
        {
          type: 'paragraph',
          data: {
            text: '<script>alert(1)</script><b onclick="bad()">Hello</b><a href="javascript:bad()">bad</a><a href="https://example.com" title="Example">good</a><img src=x onerror=bad()><iframe src="https://example.com"></iframe>',
          },
        },
      ],
      courseId
    )
    assert.equal(
      blocks[0].data.text,
      '<b>Hello</b><a>bad</a><a href="https://example.com" title="Example">good</a>'
    )
  })
  test('blocks encoded javascript, protocol-relative links, styles and SVG', ({ assert }) => {
    const blocks = sanitizeStoredLessonContent(
      [
        {
          type: 'header',
          data: {
            level: 2,
            text: '<a href="jav&#x61;script:bad()" style="color:red">one</a><a href="//example.com">two</a><svg onload="bad()"></svg><em>three</em>',
          },
        },
      ],
      courseId
    )
    assert.equal(blocks[0].data.text, '<a>one</a><a>two</a><em>three</em>')
  })
  test('source code remains literal', ({ assert }) => {
    const code = '<script>alert("example")</script>\nconst text = "<b>hello</b>";'
    assert.equal(
      sanitizeStoredLessonContent([{ type: 'code', data: { code } }], courseId)[0].data.code,
      code
    )
  })
  test('reads legacy JSON strings and OutputData wrappers', ({ assert }) => {
    const blocks = [{ id: 'legacy', type: 'paragraph', data: { text: '<strong>Lesson</strong>' } }]
    for (const input of [
      blocks,
      JSON.stringify(blocks),
      JSON.stringify(JSON.stringify(blocks)),
      { blocks },
    ])
      assert.deepEqual(sanitizeStoredLessonContent(input, courseId), blocks)
  })
  test('preserves original stored data', ({ assert }) => {
    const blocks = [{ type: 'paragraph', data: { text: '<b onclick="bad()">Original</b>' } }]
    const before = JSON.stringify(blocks)
    const result = sanitizeStoredLessonContent(blocks, courseId)
    assert.equal(JSON.stringify(blocks), before)
    assert.equal(result[0].data.text, '<b>Original</b>')
    assert.notStrictEqual(result[0].data, blocks[0].data)
  })
  test('keeps valid blocks when other legacy blocks are malformed', ({ assert }) => {
    const result = sanitizeStoredLessonContent(
      [
        null,
        { type: 'unknown', data: {} },
        { type: 'paragraph', data: { text: 'Still here' } },
        { type: 'paragraph', data: { text: {} } },
      ],
      courseId
    )
    assert.lengthOf(result, 1)
    assert.equal(result[0].data.text, 'Still here')
    for (const input of [null, undefined, 'not json', {}, 42])
      assert.deepEqual(sanitizeStoredLessonContent(input, courseId), [])
  })
  test('normalizes invalid old header levels and rejects invalid new levels', ({ assert }) => {
    const blocks = [{ type: 'header', data: { text: 'Title', level: 99 } }]
    assert.equal(sanitizeStoredLessonContent(blocks, courseId)[0].data.level, 2)
    assert.isFalse(prepareLessonContent(JSON.stringify(blocks), courseId).ok)
  })
  test('accepts only image URLs from the same course', ({ assert }) => {
    assert.lengthOf(
      sanitizeStoredLessonContent([{ type: 'image', data: { file: { url: imageUrl } } }], courseId),
      1
    )
    for (const url of [
      'javascript:bad()',
      'data:image/svg+xml,test',
      'https://example.com/image.png',
      imageUrl.replace('/7/', '/8/'),
      imageUrl + '?token=x',
      '/api/courses/7/lesson-images/../secret.png',
    ]) {
      const blocks = [{ type: 'image', data: { file: { url } } }]
      assert.deepEqual(sanitizeStoredLessonContent(blocks, courseId), [])
      assert.isFalse(prepareLessonContent(JSON.stringify(blocks), courseId).ok)
    }
  })
  test('cleans captions and strips arbitrary attributes and tunes', ({ assert }) => {
    const result = sanitizeStoredLessonContent(
      [
        {
          id: 'image',
          type: 'image',
          tunes: { alignment: 'injected' },
          data: {
            file: { url: imageUrl, html: '<script>bad</script>' },
            caption: '<b onclick="bad()">Caption</b>',
            html: '<script>bad</script>',
          },
        },
      ],
      courseId
    )
    assert.equal(result[0].data.caption, '<b>Caption</b>')
    assert.notProperty(result[0], 'tunes')
    assert.notProperty(result[0].data, 'html')
    assert.deepEqual(result[0].data.file, { url: imageUrl })
  })
  test('cleans nested and legacy list entries', ({ assert }) => {
    const result = sanitizeStoredLessonContent(
      [
        {
          type: 'list',
          data: {
            style: 'unordered',
            items: [
              '<b onclick="bad()">Old</b>',
              {
                content: '<em>Parent</em>',
                meta: { checked: true, onclick: 'bad()' },
                items: [{ content: '<script>bad()</script>Child', meta: {}, items: [] }],
              },
            ],
          },
        },
      ],
      courseId
    )
    assert.deepEqual(result[0].data.items, [
      { content: '<b>Old</b>', meta: {}, items: [] },
      {
        content: '<em>Parent</em>',
        meta: { checked: true },
        items: [{ content: 'Child', meta: {}, items: [] }],
      },
    ])
  })
  test('rejects malformed or unsupported new content', ({ assert }) => {
    for (const value of [
      '{}',
      'not json',
      JSON.stringify([{ type: 'unknown', data: {} }]),
      JSON.stringify([{ type: 'code', data: { code: 42 } }]),
    ])
      assert.isFalse(prepareLessonContent(value, courseId).ok)
  })
  test('cleaning is idempotent', ({ assert }) => {
    const once = sanitizeStoredLessonContent(
      [{ type: 'paragraph', data: { text: '<b>Safe & sound</b><img src=x>' } }],
      courseId
    )
    assert.deepEqual(sanitizeStoredLessonContent(once, courseId), once)
  })
  test('model serialization sanitizes without changing database attributes', ({ assert }) => {
    const lesson = new Lesson()
    const raw = [{ type: 'paragraph', data: { text: '<b onclick="bad()">Stored</b>' } }]
    lesson.fill({ courseId, title: 'Legacy lesson', content: raw })
    assert.deepEqual(lesson.serialize().content, [
      { type: 'paragraph', data: { text: '<b>Stored</b>' } },
    ])
    assert.strictEqual(lesson.content, raw)
    assert.equal(raw[0].data.text, '<b onclick="bad()">Stored</b>')
  })
})
