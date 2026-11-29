import { test } from '@japa/runner'
import { collectAiText } from '#services/ai_response_service'

test.group('Streamed AI text', () => {
  test('joins chunks in order and ignores metadata-only chunks', async ({ assert }) => {
    async function* chunks() {
      yield {}
      yield { text: '  Hello' }
      yield { text: ', world!  ' }
    }
    assert.equal(await collectAiText(chunks()), 'Hello, world!')
  })
  test('returns empty text when no answer was generated', async ({ assert }) => {
    async function* chunks() {
      yield {}
      yield { text: ' ' }
    }
    assert.equal(await collectAiText(chunks()), '')
  })
  test('does not return a partial answer after a provider failure', async ({ assert }) => {
    const failure = new Error('Stream failed')
    async function* chunks() {
      yield { text: 'Partial' }
      throw failure
    }
    try {
      await collectAiText(chunks())
      assert.fail('Expected stream failure')
    } catch (error) {
      assert.strictEqual(error, failure)
    }
  })
})
