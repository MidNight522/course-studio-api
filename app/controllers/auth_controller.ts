// import type { HttpContext } from '@adonisjs/core/http'

import { loginValidator, registerValidator } from '#validators/auth'
import { type HttpContext } from '@adonisjs/core/http'
import User from '#models/user'

export default class AuthController {
  async login({ request, response }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)

    const user = await User.verifyCredentials(email, password)
    if (user) {
      await user.load('role')
    }

    const token = await User.accessTokens.create(user)

    return response.ok({
      type: 'bearer',
      token: token.value!.release(),
      user: user.serialize(),
      message: `Welcome back, ${user.fullName}!`,
    })
  }

  async register({ request, response }: HttpContext) {
    const { fullName, email, password } = await request.validateUsing(registerValidator)

    await User.create({
      fullName,
      email,
      password,
    })

    return response.created({
      message: 'Account created successfully. Please sign in.',
    })
  }

  async logout({ auth, response }: HttpContext) {
    const user = auth.user!
    const token = user.currentAccessToken

    if (!token) {
      return response.unauthorized({
        errors: [{ message: 'Current access token is missing' }],
      })
    }

    await User.accessTokens.delete(user, token.identifier)

    return response.ok({
      message: 'User logged out successfully',
    })
  }
}
