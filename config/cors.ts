import app from '@adonisjs/core/services/app'
import env from '#start/env'
import { defineConfig } from '@adonisjs/cors'

const origins = (env.get('CORS_ORIGIN') ?? (app.inProduction ? '' : 'http://localhost:3000'))
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean)

if (app.inProduction && origins.length === 0) {
  throw new Error('CORS_ORIGIN must list the frontend origin in production')
}
for (const origin of origins) {
  const url = new URL(origin)
  if (!['http:', 'https:'].includes(url.protocol) || url.origin !== origin) {
    throw new Error(
      'CORS_ORIGIN entries must be exact HTTP(S) origins without paths or trailing slashes'
    )
  }
}

export default defineConfig({
  enabled: true,
  origin: origins,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
  headers: true,
  exposeHeaders: ['Retry-After', 'X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset'],
  credentials: true,
  maxAge: 90,
})
