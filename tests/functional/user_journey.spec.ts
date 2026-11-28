import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import limiter from '@adonisjs/limiter/services/main'
import User from '#models/user'
import Course from '#models/course'
import { randomUUID } from 'node:crypto'

// Exercise the public API exactly as a newly registered user, without persisting fixtures.
test.group('New user course and lesson journey', (group) => {
  const email = 'journey-' + randomUUID() + '@example.test'
  const password = 'JourneyTest9!'
  group.setup(async () => {
    const rollback = await testUtils.db().wrapInGlobalTransaction()
    return async () => {
      await rollback()
      if (await User.findBy('email', email)) throw new Error('Journey fixture did not roll back')
    }
  })
  group.each.setup(() => limiter.clear(['memory']))

  test('register, validate, log in, create, edit, publish, delete and revoke the session', async ({
    client,
    assert,
  }) => {
    const registerBody = {
      fullName: 'Journey Tester',
      email,
      password,
      password_confirmation: password,
    }
    const invalid = await client
      .request('/api/v1/auth/register', 'POST')
      .json({ ...registerBody, password_confirmation: 'wrong' })
    invalid.assertStatus(422)
    assert.isNull(await User.findBy('email', email))
    const registered = await client
      .request('/api/v1/auth/register', 'POST')
      .json({ ...registerBody, roleId: 3 })
    registered.assertStatus(201)
    assert.notProperty(registered.body(), 'token')
    const duplicate = await client.request('/api/v1/auth/register', 'POST').json(registerBody)
    duplicate.assertStatus(422)
    const wrongLogin = await client
      .request('/api/v1/auth/login', 'POST')
      .json({ email, password: 'wrong-password' })
    wrongLogin.assertStatus(400)
    const login = await client.post('/api/v1/auth/login').json({ email, password })
    login.assertStatus(200)
    const session = login.body() as unknown as {
      token: string
      user: { id: number; role: { name: string } }
    }
    assert.equal(session.user.role.name, 'USER')
    assert.notProperty(session.user, 'password')
    const me = await client.get('/api/v1/users/me').bearerToken(session.token)
    me.assertStatus(200)
    const created = await client
      .post('/api/v1/courses')
      .bearerToken(session.token)
      .json({
        title: 'Journey course',
        description: 'A'.repeat(5000),
        isPublished: false,
      })
    created.assertStatus(201)
    const course = created.body() as { course: { id: number; authorId: number } }
    assert.equal(course.course.authorId, session.user.id)
    const base = '/api/v1/courses/' + course.course.id
    const blocks = [
      { type: 'header', data: { text: 'First chapter', level: 2 } },
      { type: 'paragraph', data: { text: 'Learn <b>something</b> new.' } },
      { type: 'code', data: { code: 'const value = 1 < 2;' } },
      {
        type: 'list',
        data: {
          style: 'ordered',
          meta: { start: 3, counterType: 'numeric' },
          items: [
            { content: 'Parent', meta: {}, items: [{ content: 'Child', meta: {}, items: [] }] },
          ],
        },
      },
      {
        type: 'list',
        data: {
          style: 'checklist',
          meta: {},
          items: [{ content: 'Done', meta: { checked: true }, items: [] }],
        },
      },
    ]
    const lesson = await client
      .post(base + '/lessons')
      .bearerToken(session.token)
      .json({ title: 'Journey lesson', content: JSON.stringify(blocks), orderIndex: 0 })
    lesson.assertStatus(201)
    const lessonId = (lesson.body() as { lesson: { id: number } }).lesson.id
    const lessonUrl = base + '/lessons/' + lessonId
    const read = await client.get(lessonUrl).bearerToken(session.token)
    read.assertStatus(200)
    assert.deepEqual((read.body() as { lesson: { content: unknown } }).lesson.content, blocks)
    const invalidEdit = await client
      .put(lessonUrl)
      .bearerToken(session.token)
      .json({ title: 'x', content: '[]', orderIndex: -1 })
    invalidEdit.assertStatus(422)
    const edit = await client
      .put(lessonUrl)
      .bearerToken(session.token)
      .json({ title: 'Updated lesson', content: JSON.stringify(blocks), orderIndex: 2 })
    edit.assertStatus(200)
    const reread = await client.get(lessonUrl).bearerToken(session.token)
    assert.equal((reread.body() as { lesson: { title: string } }).lesson.title, 'Updated lesson')
    const published = await client
      .put(base)
      .bearerToken(session.token)
      .json({ title: 'Published journey', description: 'Updated description', isPublished: true })
    published.assertStatus(200)
    const details = await client.get(base).bearerToken(session.token)
    const detailBody = details.body() as {
      course: { lessons: { id: number; title: string }[] }
      permissions: { canEdit: boolean }
    }
    assert.isTrue(detailBody.permissions.canEdit)
    assert.equal(detailBody.course.lessons[0].title, 'Updated lesson')
    const mine = await client.get('/api/v1/courses/my').bearerToken(session.token)
    assert.include(
      (mine.body() as { courses: { id: number }[] }).courses.map((item) => item.id),
      course.course.id
    )
    const deleteLesson = await client.delete(lessonUrl).bearerToken(session.token)
    deleteLesson.assertStatus(200)
    const missingLesson = await client.get(lessonUrl).bearerToken(session.token)
    missingLesson.assertStatus(404)
    const deleteCourse = await client.delete(base).bearerToken(session.token)
    deleteCourse.assertStatus(200)
    assert.isNull(await Course.find(course.course.id))
    const logout = await client.post('/api/v1/auth/logout').bearerToken(session.token)
    logout.assertStatus(200)
    const revoked = await client.get('/api/v1/users/me').bearerToken(session.token)
    revoked.assertStatus(401)
    const relogin = await client.post('/api/v1/auth/login').json({ email, password })
    relogin.assertStatus(200)
  })
})
