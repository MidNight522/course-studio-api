import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import Role from '#models/role'
import Course from '#models/course'
import Lesson from '#models/lesson'
import { randomUUID } from 'node:crypto'

test.group('Legacy lesson content in API responses', (group) => {
  let user: User
  let course: Course
  let lesson: Lesson
  let token: string
  const raw = [
    {
      id: 'old-block',
      type: 'paragraph',
      data: { text: '<script>bad()</script><strong onclick="bad()">Existing lesson</strong>' },
    },
  ]
  const safe = [
    { id: 'old-block', type: 'paragraph', data: { text: '<strong>Existing lesson</strong>' } },
  ]
  group.setup(async () => {
    const rollback = await testUtils.db().wrapInGlobalTransaction()
    try {
      const role = await Role.findByOrFail('name', 'USER')
      user = await User.create({
        fullName: 'Legacy content test',
        email: 'legacy-' + randomUUID() + '@example.test',
        password: 'Test-only-password-9!',
        roleId: role.id,
      })
      course = await Course.create({
        title: 'Legacy content fixture',
        description: 'Temporary fixture',
        isPublished: false,
        authorId: user.id,
      })
      // Bypass write validation to simulate an old unsafe record.
      lesson = await Lesson.create({
        title: 'Old lesson',
        courseId: course.id,
        content: JSON.stringify(raw),
        orderIndex: 0,
      })
      const accessToken = await User.accessTokens.create(user)
      token = accessToken.value!.release()
      return async () => {
        await rollback()
        const remaining = await User.findBy('email', user.email)
        if (remaining) throw new Error('Legacy-content test fixtures were not rolled back')
      }
    } catch (error) {
      await rollback()
      throw error
    }
  })
  test('view and edit requests receive safe blocks without rewriting storage', async ({
    client,
    assert,
  }) => {
    const response = await client
      .get('/api/v1/courses/' + course.id + '/lessons/' + lesson.id)
      .bearerToken(token)
    response.assertStatus(200)
    const body = response.body() as { lesson: { content: unknown } }
    assert.deepEqual(body.lesson.content, safe)
    const stored = await db.from('lessons').where('id', lesson.id).first()
    assert.deepEqual(stored.content, raw)
  })
  test('preloaded lessons inside a course receive the same protection', async ({
    client,
    assert,
  }) => {
    const response = await client.get('/api/v1/courses/' + course.id).bearerToken(token)
    response.assertStatus(200)
    const body = response.body() as { course: { lessons: { content: unknown }[] } }
    assert.deepEqual(body.course.lessons[0].content, safe)
  })
  test('invalid content returns a field error and does not update the lesson', async ({
    client,
    assert,
  }) => {
    const response = await client
      .put('/api/v1/courses/' + course.id + '/lessons/' + lesson.id)
      .bearerToken(token)
      .json({ title: 'Invalid content test', content: '{}', orderIndex: 0 })
    response.assertStatus(422)
    const body = response.body() as { errors: { field: string; message: string }[] }
    assert.equal(body.errors[0].field, 'content')
    const stored = await db.from('lessons').where('id', lesson.id).first()
    assert.equal(stored.title, 'Old lesson')
  })
})
