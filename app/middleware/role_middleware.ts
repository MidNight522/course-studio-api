import { type NextFn } from '@adonisjs/core/types/http'
import { type RolesEnum } from '../enums/role_enums.ts'
import { type HttpContext } from '@adonisjs/core/http'

export default class RoleMiddleware {
  async handle(ctx: HttpContext, next: NextFn, allowedRoles: RolesEnum[]) {
    const user = ctx.auth.user
    if (user) {
      await user.load((loader) => {
        loader.load('role', () => {})
      })
    }
    if (!user || !allowedRoles.includes(user.role?.name)) {
      return ctx.response.forbidden({
        errors: [
          {
            message: 'You do not have permission to access this resource',
          },
        ],
      })
    }
    await next()
  }
}
