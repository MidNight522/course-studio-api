import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import User from '#models/user'
import Role from '#models/role'
import Course from '#models/course'
import Lesson from '#models/lesson'
import { randomUUID } from 'node:crypto'

async function expectStatus(
  request: PromiseLike<{ assertStatus(status: number): void }>,
  status: number
) {
  const response = await request
  response.assertStatus(status)
}

type Actor = 'author' | 'stranger' | 'moderator' | 'otherModerator' | 'admin'
const api = '/api/v1'
const filename = '00000000-0000-0000-0000-000000000000.png'
const lessonBody = { title: 'Access test lesson', content: '[]', orderIndex: 0 }
const courseBody = {
  title: 'Access test course',
  description: 'Temporary permission fixture',
  isPublished: false,
}

test.group('Access control through authenticated API requests', (group) => {
  const users = {} as Record<Actor, User>
  const tokens = {} as Record<Actor, string>
  let draft: Course
  let published: Course
  let moderatorDraft: Course
  let adminDraft: Course
  let lesson: Lesson
  let publishedLesson: Lesson

  // No migrations, seeders, truncation, or persistent test accounts.
  // The HTTP server uses the application's global transaction; all fixture writes roll back.
  group.setup(async () => {
    const rollback = await testUtils.db().wrapInGlobalTransaction()
    try {
      const roles = {
        USER: await Role.findByOrFail('name', 'USER'),
        MODERATOR: await Role.findByOrFail('name', 'MODERATOR'),
        ADMIN: await Role.findByOrFail('name', 'ADMIN'),
      }
      for (const actor of [
        'author',
        'stranger',
        'moderator',
        'otherModerator',
        'admin',
      ] as Actor[]) {
        const role =
          actor === 'admin'
            ? roles.ADMIN
            : actor.includes('oderator')
              ? roles.MODERATOR
              : roles.USER
        users[actor] = await User.create({
          fullName: 'Access test ' + actor,
          email: 'access-' + randomUUID() + '@example.test',
          password: 'Temporary-test-only-9!',
          roleId: role.id,
        })
        const token = await User.accessTokens.create(users[actor])
        tokens[actor] = token.value!.release()
      }
      draft = await Course.create({ ...courseBody, authorId: users.author.id })
      published = await Course.create({
        ...courseBody,
        title: 'Published access fixture',
        isPublished: true,
        authorId: users.author.id,
      })
      moderatorDraft = await Course.create({ ...courseBody, authorId: users.otherModerator.id })
      adminDraft = await Course.create({ ...courseBody, authorId: users.admin.id })
      lesson = await Lesson.create({ ...lessonBody, courseId: draft.id })
      publishedLesson = await Lesson.create({ ...lessonBody, courseId: published.id })
      return async () => {
        await rollback()
        const remaining = await User.query()
          .whereIn(
            'email',
            Object.values(users).map((user) => user.email)
          )
          .first()
        if (remaining) {
          throw new Error('Access-control test fixtures were not rolled back')
        }
      }
    } catch (error) {
      await rollback()
      throw error
    }
  })

  test('anonymous callers cannot read or mutate protected resources', async ({ client }) => {
    const courseUrl = api + '/courses/' + draft.id
    const lessonUrl = courseUrl + '/lessons/' + lesson.id
    for (const url of [
      api + '/courses',
      api + '/courses/my',
      courseUrl,
      lessonUrl,
      courseUrl + '/cover',
      courseUrl + '/lesson-images/' + filename,
    ]) {
      await expectStatus(client.get(url), 401)
    }
    await expectStatus(client.post(api + '/courses').json(courseBody), 401)
    await expectStatus(client.put(courseUrl).json(courseBody), 401)
    await expectStatus(client.delete(courseUrl), 401)
    await expectStatus(client.post(courseUrl + '/lessons').json(lessonBody), 401)
    await expectStatus(client.put(lessonUrl).json(lessonBody), 401)
    await expectStatus(client.delete(lessonUrl), 401)
    await expectStatus(client.post(courseUrl + '/lesson-images'), 401)
  })

  for (const actor of ['author', 'stranger', 'moderator', 'admin'] as Actor[]) {
    test(
      actor + ': course and lesson visibility follows role and ownership',
      async ({ client, assert }) => {
        const expected = actor === 'stranger' ? 403 : 200
        const course = await client.get(api + '/courses/' + draft.id).bearerToken(tokens[actor])
        course.assertStatus(expected)
        await expectStatus(
          client
            .get(api + '/courses/' + draft.id + '/lessons/' + lesson.id)
            .bearerToken(tokens[actor]),
          expected
        )
        const publicCourse = await client
          .get(api + '/courses/' + published.id)
          .bearerToken(tokens[actor])
        publicCourse.assertStatus(200)
        assert.equal(
          (publicCourse.body() as { permissions: { canEdit: boolean } }).permissions.canEdit,
          actor !== 'stranger'
        )
        await expectStatus(
          client
            .get(api + '/courses/' + published.id + '/lessons/' + publishedLesson.id)
            .bearerToken(tokens[actor]),
          200
        )
        // Missing files return 404 only after permission is checked.
        const fileStatus = actor === 'stranger' ? 403 : 404
        await expectStatus(
          client.get(api + '/courses/' + draft.id + '/cover').bearerToken(tokens[actor]),
          fileStatus
        )
        await expectStatus(
          client
            .get(api + '/courses/' + draft.id + '/lesson-images/' + filename)
            .bearerToken(tokens[actor]),
          fileStatus
        )
        // No file is uploaded: allowed callers reach validation (422), outsiders get 403.
        await expectStatus(
          client.post(api + '/courses/' + draft.id + '/lesson-images').bearerToken(tokens[actor]),
          actor === 'stranger' ? 403 : 422
        )
      }
    )

    test(actor + ': lists do not leak unauthorized drafts', async ({ client, assert }) => {
      const response = await client.get(api + '/courses').bearerToken(tokens[actor])
      response.assertStatus(200)
      const ids = (response.body() as { courses: { id: number }[] }).courses.map(
        (item: { id: number }) => item.id
      )
      assert.equal(ids.includes(draft.id), actor !== 'stranger')
      assert.include(ids, published.id)
      const own = await client.get(api + '/courses/my').bearerToken(tokens[actor])
      own.assertStatus(200)
      assert.isTrue(
        (own.body() as { courses: { authorId: number }[] }).courses.every(
          (item: { authorId: number }) => item.authorId === users[actor].id
        )
      )
    })
  }

  test('moderators cannot view or edit another moderator or admin draft', async ({ client }) => {
    for (const target of [moderatorDraft, adminDraft]) {
      await expectStatus(
        client.get(api + '/courses/' + target.id).bearerToken(tokens.moderator),
        403
      )
      await expectStatus(
        client
          .put(api + '/courses/' + target.id)
          .bearerToken(tokens.moderator)
          .json(courseBody),
        403
      )
      await expectStatus(
        client.delete(api + '/courses/' + target.id).bearerToken(tokens.moderator),
        403
      )
    }
    await expectStatus(
      client.get(api + '/courses/' + moderatorDraft.id).bearerToken(tokens.otherModerator),
      200
    )
    await expectStatus(
      client.get(api + '/courses/' + moderatorDraft.id).bearerToken(tokens.admin),
      200
    )
  })

  test('an outsider cannot modify even a published course or its lessons', async ({
    client,
    assert,
  }) => {
    const base = api + '/courses/' + published.id
    await expectStatus(
      client
        .put(base)
        .bearerToken(tokens.stranger)
        .json({ ...courseBody, title: 'Unauthorized change' }),
      403
    )
    await expectStatus(client.delete(base).bearerToken(tokens.stranger), 403)
    await expectStatus(
      client
        .post(base + '/lessons')
        .bearerToken(tokens.stranger)
        .json(lessonBody),
      403
    )
    await expectStatus(
      client
        .put(base + '/lessons/' + publishedLesson.id)
        .bearerToken(tokens.stranger)
        .json(lessonBody),
      403
    )
    await expectStatus(
      client.delete(base + '/lessons/' + publishedLesson.id).bearerToken(tokens.stranger),
      403
    )
    await expectStatus(client.put(base + '/cover').bearerToken(tokens.stranger), 403)
    await expectStatus(client.delete(base + '/cover').bearerToken(tokens.stranger), 403)
    await expectStatus(client.post(base + '/lesson-images').bearerToken(tokens.stranger), 403)
    await published.refresh()
    assert.equal(published.title, 'Published access fixture')
    assert.isNotNull(await Lesson.find(publishedLesson.id))
  })

  for (const actor of ['author', 'moderator', 'admin'] as Actor[]) {
    test(
      actor + ': allowed changes work, course deletion has separate permissions',
      async ({ client, assert }) => {
        const target = await Course.create({ ...courseBody, authorId: users.author.id })
        const base = api + '/courses/' + target.id
        const changed = await client
          .put(base)
          .bearerToken(tokens[actor])
          .json({ ...courseBody, title: 'Authorized change' })
        changed.assertStatus(200)
        const created = await client
          .post(base + '/lessons')
          .bearerToken(tokens[actor])
          .json(lessonBody)
        created.assertStatus(201)
        const lessonId = (created.body() as { lesson: { id: number } }).lesson.id
        await expectStatus(
          client
            .put(base + '/lessons/' + lessonId)
            .bearerToken(tokens[actor])
            .json({ ...lessonBody, title: 'Updated lesson' }),
          200
        )
        await expectStatus(
          client.delete(base + '/lessons/' + lessonId).bearerToken(tokens[actor]),
          200
        )
        assert.isNull(await Lesson.find(lessonId))
        await expectStatus(
          client.delete(base).bearerToken(tokens[actor]),
          actor === 'moderator' ? 403 : 200
        )
        assert.equal(Boolean(await Course.find(target.id)), actor === 'moderator')
      }
    )
  }

  test('a lesson cannot be accessed through a different course ID', async ({ client }) => {
    const mismatch = api + '/courses/' + published.id + '/lessons/' + lesson.id
    await expectStatus(client.get(mismatch).bearerToken(tokens.author), 404)
    await expectStatus(client.put(mismatch).bearerToken(tokens.author).json(lessonBody), 404)
    await expectStatus(client.delete(mismatch).bearerToken(tokens.author), 404)
  })

  test('course creation assigns the authenticated author and ignores a forged authorId', async ({
    client,
    assert,
  }) => {
    const response = await client
      .post(api + '/courses')
      .bearerToken(tokens.stranger)
      .json({ ...courseBody, authorId: users.admin.id })
    response.assertStatus(201)
    assert.equal(
      (response.body() as { course: { authorId: number } }).course.authorId,
      users.stranger.id
    )
  })

  test('logout revokes the current token without invalidating another session', async ({
    client,
  }) => {
    const firstToken = await User.accessTokens.create(users.stranger)
    const secondToken = await User.accessTokens.create(users.stranger)
    const first = firstToken.value!.release()
    const second = secondToken.value!.release()
    await expectStatus(client.post(api + '/auth/logout').bearerToken(first), 200)
    await expectStatus(client.get(api + '/users/me').bearerToken(first), 401)
    await expectStatus(client.get(api + '/users/me').bearerToken(second), 200)
  })
})
