import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import { randomUUID } from 'node:crypto'
import { basename } from 'node:path'
import { unlink } from 'node:fs/promises'

export default class UsersController {
  async me({ auth, response }: HttpContext) {
    await auth.check()

    if (auth.user) {
      await auth.user.load((loader) => {
        loader.load('role', () => {})
      })
    }

    return response.ok(auth.user)
  }

  // --- Avatar --- //

  async updateAvatar({ auth, request, response, logger }: HttpContext) {
    const user = auth.user!

    const image = request.file('image', {
      size: '5mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp'],
    })

    if (!image) {
      return response.unprocessableEntity({
        errors: [{ message: 'Image is required' }],
      })
    }

    if (!image.isValid) {
      return response.unprocessableEntity({
        errors: image.errors.map((error) => ({
          message: error.message,
        })),
      })
    }

    const fileName = `${randomUUID()}.${image.extname!.toLowerCase()}`
    const directory = app.makePath('storage', 'avatars')

    await image.move(directory, {
      name: fileName,
      overwrite: false,
    })

    if (!image.isValid) {
      return response.internalServerError({
        errors: [{ message: 'Failed to save avatar' }],
      })
    }

    const oldAvatarPath = user.avatarPath

    try {
      user.avatarPath = fileName
      await user.save()
    } catch (error) {
      try {
        await unlink(app.makePath('storage', 'avatars', fileName))
      } catch (cleanupError) {
        logger.error({ err: cleanupError }, 'Failed to remove unsaved avatar')
      }

      throw error
    }

    if (oldAvatarPath) {
      try {
        await unlink(app.makePath('storage', 'avatars', basename(oldAvatarPath)))
      } catch (error) {
        logger.warn({ err: error }, 'Failed to remove old avatar')
      }
    }
    return response.ok({
      message: 'Avatar updated successfully',
    })
  }

  async getAvatar({ auth, response }: HttpContext) {
    const user = auth.user!

    if (!user.avatarPath) {
      return response.noContent()
    }

    const filePath = app.makePath('storage', 'avatars', basename(user.avatarPath))

    response.header('Cache-Control', 'private, no-store')

    return response.download(filePath)
  }
}
