import limiter from '@adonisjs/limiter/services/main'
import { createHash } from 'node:crypto'

export const RATE_LIMITS = {
  loginIp: { requests: 60, duration: '1 minute' },
  loginIdentity: { requests: 10, duration: '15 minutes' },
  registration: { requests: 5, duration: '1 hour' },
  aiMinute: { requests: 10, duration: '1 minute' },
  aiDaily: { requests: 100, duration: '1 day' },
} as const

// Bound key size and avoid storing raw IP addresses or email addresses in the table.
export function rateLimitKey(...parts: string[]) {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex')
}

export const loginIpThrottle = limiter.define('login-ip', ({ request }) =>
  limiter
    .allowRequests(RATE_LIMITS.loginIp.requests)
    .every(RATE_LIMITS.loginIp.duration)
    .usingKey(rateLimitKey(request.ip()))
    .limitExceeded((error) => error.setMessage('Too many sign-in requests from this connection.'))
)

export const loginIdentityThrottle = limiter.define('login-identity', ({ request }) => {
  const input: unknown = request.input('email')
  const email = typeof input === 'string' ? input.trim().toLowerCase().slice(0, 254) : ''
  return limiter
    .allowRequests(RATE_LIMITS.loginIdentity.requests)
    .every(RATE_LIMITS.loginIdentity.duration)
    .usingKey(rateLimitKey(request.ip(), email))
    .limitExceeded((error) =>
      error.setMessage('Too many sign-in attempts for this email from this connection.')
    )
})

export const registrationThrottle = limiter.define('registration', ({ request }) =>
  limiter
    .allowRequests(RATE_LIMITS.registration.requests)
    .every(RATE_LIMITS.registration.duration)
    .usingKey(rateLimitKey(request.ip()))
    .limitExceeded((error) =>
      error.setMessage('Too many registration attempts from this connection.')
    )
)

export const aiMinuteThrottle = limiter.define('ai-minute', ({ auth }) => {
  if (!auth.user) return limiter.noLimit()
  return limiter
    .allowRequests(RATE_LIMITS.aiMinute.requests)
    .every(RATE_LIMITS.aiMinute.duration)
    .usingKey('user-' + auth.user.id)
    .limitExceeded((error) =>
      error.setMessage('You have reached the AI tutor limit for this minute.')
    )
})
export const aiDailyThrottle = limiter.define('ai-daily', ({ auth }) => {
  if (!auth.user) return limiter.noLimit()
  return limiter
    .allowRequests(RATE_LIMITS.aiDaily.requests)
    .every(RATE_LIMITS.aiDaily.duration)
    .usingKey('user-' + auth.user.id)
    .limitExceeded((error) => error.setMessage('You have reached the daily AI tutor limit.'))
})
