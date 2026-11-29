interface AiFailure {
  status: 502 | 503 | 504
  code: string
  message: string
}

export function describeAiFailure(error: unknown): AiFailure {
  const value =
    typeof error === 'object' && error !== null
      ? (error as { status?: unknown; name?: unknown })
      : {}
  if (value.status === 429)
    return {
      status: 503,
      code: 'AI_QUOTA_EXCEEDED',
      message: 'The AI provider quota has been reached. Please try again later.',
    }
  if (value.status === 404)
    return {
      status: 503,
      code: 'AI_MODEL_UNAVAILABLE',
      message: 'The configured AI model is unavailable. Please contact the site administrator.',
    }
  if (value.status === 400 || value.status === 401 || value.status === 403)
    return {
      status: 503,
      code: 'AI_CONFIGURATION_ERROR',
      message:
        'The AI provider configuration needs attention. Please contact the site administrator.',
    }
  if (value.status === 503)
    return {
      status: 503,
      code: 'AI_PROVIDER_BUSY',
      message: 'The AI service is busy right now. Please try again shortly.',
    }
  if (
    value.status === 408 ||
    value.status === 504 ||
    value.name === 'AbortError' ||
    value.name === 'TimeoutError'
  )
    return {
      status: 504,
      code: 'AI_TIMEOUT',
      message: 'The AI service took too long to respond. Please try again.',
    }
  return {
    status: 502,
    code: 'AI_PROVIDER_ERROR',
    message: 'Unable to get a response from the AI service. Please try again later.',
  }
}

/** Only allowlisted metadata is safe for logs; omit raw messages, headers and URLs. */
export function aiFailureDiagnostics(error: unknown) {
  const value =
    typeof error === 'object' && error !== null
      ? (error as { status?: unknown; name?: unknown; cause?: { code?: unknown } })
      : {}
  const providerStatus =
    typeof value.status === 'number' &&
    Number.isInteger(value.status) &&
    value.status >= 100 &&
    value.status <= 599
      ? value.status
      : undefined
  const errorType = ['ApiError', 'AbortError', 'TimeoutError', 'TypeError'].includes(
    String(value.name)
  )
    ? String(value.name)
    : 'UnknownError'
  const cause = value.cause?.code
  const networkCode =
    typeof cause === 'string' &&
    ['ETIMEDOUT', 'ECONNRESET', 'ENOTFOUND', 'ECONNREFUSED', 'UND_ERR_CONNECT_TIMEOUT'].includes(
      cause
    )
      ? cause
      : undefined
  return { providerStatus, errorType, networkCode }
}
