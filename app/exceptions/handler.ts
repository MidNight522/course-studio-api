import app from '@adonisjs/core/services/app'
import { errors } from '@adonisjs/limiter'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'

export default class HttpExceptionHandler extends ExceptionHandler {
  /**
   * In debug mode, the exception handler will display verbose errors
   * with pretty printed stack traces.
   */
  protected debug = !app.inProduction

  /**
   * The method is used for handling errors and returning
   * response to the client
   */
  async handle(error: unknown, ctx: HttpContext) {
    if (error instanceof errors.E_TOO_MANY_REQUESTS) {
      for (const [name, value] of Object.entries(error.getDefaultHeaders())) {
        ctx.response.header(name, value)
      }
      const retryAfter = Math.max(1, Math.ceil(error.response.availableIn))
      ctx.response.header('Retry-After', retryAfter)
      ctx.response.header('Cache-Control', 'no-store')
      return ctx.response.status(429).send({
        code: error.code,
        message: error.getResponseMessage(ctx),
        retryAfter,
        errors: [{ message: error.getResponseMessage(ctx) }],
      })
    }
    return super.handle(error, ctx)
  }

  /**
   * The method is used to report error to the logging service or
   * the a third party error monitoring service.
   *
   * @note You should not attempt to send a response from this method.
   */
  async report(error: unknown, ctx: HttpContext) {
    return super.report(error, ctx)
  }
}
