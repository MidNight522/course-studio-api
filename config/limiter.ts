import app from '@adonisjs/core/services/app'
import { defineConfig, stores } from '@adonisjs/limiter'
import type { InferLimiters } from '@adonisjs/limiter/types'

const limiterConfig = defineConfig({
  // Production/development share durable PostgreSQL counters; tests use isolated memory.
  default: app.inTest ? 'memory' : 'database',
  stores: {
    database: stores.database({
      connectionName: 'pg',
      tableName: 'rate_limits',
      clearExpiredByTimeout: true,
    }),
    memory: stores.memory({}),
  },
})
export default limiterConfig

declare module '@adonisjs/limiter/types' {
  export interface LimitersList extends InferLimiters<typeof limiterConfig> {}
}
