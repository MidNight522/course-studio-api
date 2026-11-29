import { test } from '@japa/runner'
import { aiFailureDiagnostics, describeAiFailure } from '#services/ai_error_service'

test.group('AI provider failures', () => {
  for (const [status, code] of [
    [404, 'AI_MODEL_UNAVAILABLE'],
    [429, 'AI_QUOTA_EXCEEDED'],
    [503, 'AI_PROVIDER_BUSY'],
    [401, 'AI_CONFIGURATION_ERROR'],
    [403, 'AI_CONFIGURATION_ERROR'],
  ] as const) {
    test(
      'maps provider ' + status + ' without returning an authentication failure to the browser',
      ({ assert }) => {
        const result = describeAiFailure({ status, message: 'secret-key-and-private-passage' })
        assert.equal(result.status, 503)
        assert.equal(result.code, code)
        assert.notInclude(JSON.stringify(result), 'secret-key-and-private-passage')
      }
    )
  }
  test('handles timeouts', ({ assert }) => {
    assert.equal(describeAiFailure({ name: 'AbortError' }).status, 504)
    assert.equal(describeAiFailure({ status: 504 }).code, 'AI_TIMEOUT')
  })
  test('handles unknown and non-object errors safely', ({ assert }) => {
    for (const error of [null, undefined, 'private-message', new Error('private-message')]) {
      const result = describeAiFailure(error)
      assert.equal(result.status, 502)
      assert.notInclude(JSON.stringify(result), 'private-message')
    }
  })
})

test('AI diagnostics distinguish provider timeouts from local aborts without leaking raw errors', ({
  assert,
}) => {
  assert.deepEqual(aiFailureDiagnostics({ status: 504, name: 'ApiError', message: 'secret-key' }), {
    providerStatus: 504,
    errorType: 'ApiError',
    networkCode: undefined,
  })
  assert.deepEqual(aiFailureDiagnostics({ name: 'AbortError' }), {
    providerStatus: undefined,
    errorType: 'AbortError',
    networkCode: undefined,
  })
  const unsafe = aiFailureDiagnostics({
    status: 'secret-key',
    name: 'secret-key',
    cause: { code: 'secret-key' },
  })
  assert.notInclude(JSON.stringify(unsafe), 'secret-key')
  assert.equal(
    aiFailureDiagnostics({ name: 'TypeError', cause: { code: 'ENOTFOUND' } }).networkCode,
    'ENOTFOUND'
  )
})
