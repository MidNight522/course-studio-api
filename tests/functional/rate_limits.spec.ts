import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import limiter from '@adonisjs/limiter/services/main'
import { LimiterManager, errors } from '@adonisjs/limiter'
import { RATE_LIMITS } from '#start/limiter'
import User from '#models/user'
import Role from '#models/role'
import { randomUUID } from 'node:crypto'

async function expectStatus(
  request: PromiseLike<{ assertStatus(status: number): void }>,
  status: number
) {
  const response = await request
  response.assertStatus(status)
}
interface RateLimitBody {
  code: string
  message: string
  retryAfter: number
  errors: { message: string }[]
}

test.group('Rate-limited authentication and AI endpoints', (group) => {
  let user: User
  let otherUser: User
  let token: string
  let otherToken: string
  group.setup(async () => {
    const rollback = await testUtils.db().wrapInGlobalTransaction()
    try {
      const role = await Role.findByOrFail('name', 'USER')
      user = await User.create({
        fullName: 'Rate limit fixture',
        email: 'limit-' + randomUUID() + '@example.test',
        password: 'Temporary-test-only-9!',
        roleId: role.id,
      })
      otherUser = await User.create({
        fullName: 'Other limit fixture',
        email: 'limit-' + randomUUID() + '@example.test',
        password: 'Temporary-test-only-9!',
        roleId: role.id,
      })
      const first = await User.accessTokens.create(user)
      const second = await User.accessTokens.create(otherUser)
      token = first.value!.release()
      otherToken = second.value!.release()
      return async () => {
        await rollback()
        const remaining = await User.query().whereIn('email', [user.email, otherUser.email]).first()
        if (remaining) throw new Error('Rate-limit test fixtures did not roll back')
      }
    } catch (error) {
      await rollback()
      throw error
    }
  })
  group.each.setup(() => limiter.clear(['memory']))

  test('login rejects the eleventh request for the same email with retry information', async ({
    client,
    assert,
  }) => {
    for (let i = 0; i < 10; i++)
      await expectStatus(
        client.request('/api/v1/auth/login', 'POST').json({ email: 'limit@example.test' }),
        422
      )
    const response = await client
      .request('/api/v1/auth/login', 'POST')
      .json({ email: 'limit@example.test' })
    response.assertStatus(429)
    const body = response.body() as unknown as RateLimitBody
    assert.equal(body.code, 'E_TOO_MANY_REQUESTS')
    assert.isAbove(body.retryAfter, 0)
    assert.isAtMost(body.retryAfter, 900)
    assert.equal(Number(response.header('retry-after')), body.retryAfter)
    assert.equal(response.header('cache-control'), 'no-store')
    assert.equal(body.errors[0].message, body.message)
  })
  test('email casing and surrounding spaces do not create new login quotas', async ({ client }) => {
    for (let i = 0; i < 10; i++)
      await expectStatus(
        client
          .request('/api/v1/auth/login', 'POST')
          .json({ email: i % 2 ? '  LIMIT@EXAMPLE.TEST ' : 'limit@example.test' }),
        422
      )
    await expectStatus(
      client.request('/api/v1/auth/login', 'POST').json({ email: 'limit@example.test' }),
      429
    )
    await expectStatus(
      client.request('/api/v1/auth/login', 'POST').json({ email: 'another@example.test' }),
      422
    )
  })
  test('rotating email addresses still hits the overall IP limit', async ({ client }) => {
    for (let i = 0; i < 60; i++)
      await expectStatus(
        client
          .request('/api/v1/auth/login', 'POST')
          .json({ email: 'rotation-' + i + '@example.test' }),
        422
      )
    await expectStatus(
      client.request('/api/v1/auth/login', 'POST').json({ email: 'rotation-last@example.test' }),
      429
    )
  })
  test('registration permits five requests, then returns 429 without creating accounts', async ({
    client,
  }) => {
    for (let i = 0; i < 5; i++)
      await expectStatus(client.request('/api/v1/auth/register', 'POST').json({}), 422)
    await expectStatus(client.request('/api/v1/auth/register', 'POST').json({}), 429)
    // Registration and login have independent counters.
    await expectStatus(client.request('/api/v1/auth/login', 'POST').json({}), 422)
  })
  test('a normal login still works below the limits', async ({ client, assert }) => {
    const response = await client
      .request('/api/v1/auth/login', 'POST')
      .json({ email: user.email, password: 'Temporary-test-only-9!' })
    response.assertStatus(200)
    assert.isString((response.body() as { token: string }).token)
  })
  test('AI limits are per user and cannot be bypassed with a new token', async ({ client }) => {
    // Invalid payloads stop before any external AI call, but still consume the route quota.
    for (let i = 0; i < 10; i++)
      await expectStatus(
        client.post('/api/v1/ai-helper/ask-tutor').bearerToken(token).json({}),
        400
      )
    await expectStatus(client.post('/api/v1/ai-helper/ask-tutor').bearerToken(token).json({}), 429)
    const anotherSession = await User.accessTokens.create(user)
    await expectStatus(
      client
        .post('/api/v1/ai-helper/ask-tutor')
        .bearerToken(anotherSession.value!.release())
        .json({}),
      429
    )
    await expectStatus(
      client.post('/api/v1/ai-helper/ask-tutor').bearerToken(otherToken).json({}),
      400
    )
  })
  test('the daily AI budget is enforced independently of the minute budget', async ({
    client,
    assert,
  }) => {
    await limiter.use(RATE_LIMITS.aiDaily).set('ai-daily_user-' + user.id, 100)
    const response = await client.post('/api/v1/ai-helper/ask-tutor').bearerToken(token).json({})
    response.assertStatus(429)
    assert.include((response.body() as unknown as RateLimitBody).message, 'daily')
    await expectStatus(
      client.post('/api/v1/ai-helper/ask-tutor').bearerToken(otherToken).json({}),
      400
    )
  })
  test('an expired quota allows requests again', async ({ client }) => {
    await limiter.use(RATE_LIMITS.aiMinute).set('ai-minute_user-' + user.id, 10, 1)
    await expectStatus(client.post('/api/v1/ai-helper/ask-tutor').bearerToken(token).json({}), 429)
    await new Promise((resolve) => setTimeout(resolve, 1100))
    await expectStatus(client.post('/api/v1/ai-helper/ask-tutor').bearerToken(token).json({}), 400)
  })
  test('AI requests without a valid token remain unauthorized', async ({ client }) => {
    await expectStatus(client.post('/api/v1/ai-helper/ask-tutor').json({}), 401)
    await expectStatus(
      client.post('/api/v1/ai-helper/ask-tutor').bearerToken('invalid-token').json({}),
      401
    )
  })
  test('CORS exposes the cooldown header to the frontend', async ({ client, assert }) => {
    const response = await client
      .request('/api/v1/auth/login', 'POST')
      .header('Origin', 'http://localhost:3000')
      .json({})
    response.assertStatus(422)
    assert.include(
      response.header('access-control-expose-headers')?.toLowerCase() ?? '',
      'retry-after'
    )
  })
})

test.group('Durable PostgreSQL rate-limit store', () => {
  test('separate instances share atomic counters and only test keys are cleaned up', async ({
    assert,
  }) => {
    const key = 'test-limit-' + randomUUID()
    const options = { requests: 3, duration: '1 minute' }
    const first = limiter.use('database', options)
    const secondManager = new LimiterManager(limiter.config)
    const second = secondManager.use('database', options)
    try {
      await first.consume(key)
      const seen = await second.get(key)
      assert.equal(seen?.consumed, 1)
      const results = await Promise.allSettled(
        Array.from({ length: 10 }, () => second.consume(key))
      )
      assert.equal(results.filter((result) => result.status === 'fulfilled').length, 2)
      for (const result of results) {
        if (result.status === 'rejected')
          assert.instanceOf(result.reason, errors.E_TOO_MANY_REQUESTS)
      }
    } finally {
      await first.delete(key)
    }
    assert.isNull(await second.get(key))
  })
})
