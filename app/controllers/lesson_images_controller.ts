import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import Course from '#models/course'
import CoursePolicy from '#policies/course_policy'
import { randomUUID } from 'node:crypto'
import { access } from 'node:fs/promises'

export default class LessonImagesController {
  async store({ params, request, response, bouncer }: HttpContext) {
    const course = await Course.find(params.course_id)

    if (!course) {
      return response.notFound({
        errors: [{ message: 'Course not found' }],
      })
    }

    await bouncer.with(CoursePolicy).authorize('edit', course)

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

    await image.move(app.makePath('storage', 'lesson-images', String(course.id)), {
      name: fileName,
      overwrite: false,
    })

    if (!image.isValid) {
      return response.internalServerError({
        errors: [{ message: 'Failed to save image' }],
      })
    }

    return response.created({
      success: 1,
      file: {
        url: `/api/courses/${course.id}/lesson-images/${fileName}`,
      },
    })
  }

  async show({ params, response, bouncer }: HttpContext) {
    const course = await Course.find(params.course_id)

    if (!course) {
      return response.notFound({
        errors: [{ message: 'Course not found' }],
      })
    }

    await bouncer.with(CoursePolicy).authorize('view', course)

    const fileName = String(params.file_name)

    const validFileName =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$/i

    if (!validFileName.test(fileName)) {
      return response.notFound({
        errors: [{ message: 'Image not found' }],
      })
    }

    const filePath = app.makePath('storage', 'lesson-images', String(course.id), fileName)

    try {
      await access(filePath)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return response.notFound({
          errors: [{ message: 'Image not found' }],
        })
      }

      throw error
    }

    response.header('Cache-Control', 'private, no-store')
    response.header('X-Content-Type-Options', 'nosniff')

    return response.download(filePath)
  }
}
