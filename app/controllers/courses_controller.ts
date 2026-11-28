import Course from '#models/course'
import CoursePolicy from '#policies/course_policy'
import { type HttpContext } from '@adonisjs/core/http'
import { RolesEnum } from '../enums/role_enums.ts'
import { createCourseValidator, updateCourseValidator } from '#validators/course'
import { randomUUID } from 'node:crypto'
import app from '@adonisjs/core/services/app'
import { join } from 'node:path'
import { unlink } from 'node:fs/promises'

export default class CoursesController {
  // --- Courses --- //
  async index({ response, auth, bouncer }: HttpContext) {
    await bouncer.with(CoursePolicy).authorize('viewAll')

    const user = auth.user!

    await user.load((loader) => {
      loader.load('role', () => {})
    })

    const role = user.role?.name
    const query = Course.query()
    if (role === RolesEnum.MODERATOR) {
      query.where((builder) => {
        builder
          .where('isPublished', true)
          .orWhere('authorId', user.id)
          .orWhereHas('author', (authorQuery) => {
            authorQuery.whereHas('role', (roleQuery) => {
              roleQuery.where('name', RolesEnum.USER)
            })
          })
      })
    } else if (role !== RolesEnum.ADMIN) {
      query.where((builder) => {
        builder.where('isPublished', true).orWhere('authorId', user.id)
      })
    }
    const courses = await query.orderBy('updatedAt', 'desc')

    return response.ok({ courses })
  }
  async getMyCourses({ response, auth }: HttpContext) {
    const user = auth.user!

    const courses = await Course.query()
      .where('authorId', user.id)
      .orderBy('isPublished', 'desc')
      .orderBy('updatedAt', 'desc')

    return response.ok({ courses })
  }

  async show({ params, response, bouncer }: HttpContext) {
    const course = await Course.query()
      .where('id', params.id)
      .preload('lessons', (query) => {
        query.orderBy('orderIndex', 'asc')
      })
      .first()

    if (!course) {
      return response.notFound({
        errors: [{ message: 'Course not found' }],
      })
    }

    await bouncer.with(CoursePolicy).authorize('view', course)
    const canEdit = await bouncer.with(CoursePolicy).allows('edit', course)

    return response.ok({
      course,
      permissions: {
        canEdit,
      },
    })
  }

  async store({ request, response, auth }: HttpContext) {
    const data = await request.validateUsing(createCourseValidator)
    const course = await Course.create({ ...data, authorId: auth.user!.id })

    return response.created({ course })
  }

  async update({ params, request, response, bouncer }: HttpContext) {
    const course = await Course.find(params.id)
    if (!course) {
      return response.notFound({
        errors: [{ message: 'Course not found' }],
      })
    }
    await bouncer.with(CoursePolicy).authorize('edit', course)
    const data = await request.validateUsing(updateCourseValidator)

    course.merge(data)
    await course.save()

    return response.ok({ course })
  }

  async destroy({ params, response, bouncer }: HttpContext) {
    const course = await Course.find(params.id)
    if (!course) {
      return response.notFound({
        errors: [{ message: 'Course not found' }],
      })
    }
    await bouncer.with(CoursePolicy).authorize('delete', course)
    await course.delete()

    return response.ok({ message: 'Course deleted successfully' })
  }

  // --- IMAGE --- //
  // Get img
  async getCover({ params, response, bouncer }: HttpContext) {
    const course = await Course.find(params.id)

    if (!course) {
      return response.notFound({
        errors: [{ message: 'Course not found' }],
      })
    }

    await bouncer.with(CoursePolicy).authorize('view', course)

    if (!course.imagePath) {
      return response.notFound({
        errors: [{ message: 'Course cover not found' }],
      })
    }

    const filePath = join(
      app.makePath('storage', 'course-covers'),
      course.imagePath.split('/').pop()!
    )

    return response.download(filePath)
  }

  // Update img
  async updateCover({ params, request, response, bouncer }: HttpContext) {
    const course = await Course.find(params.id)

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
        errors: [{ field: 'image', message: 'Image is required' }],
      })
    }

    if (!image.isValid) {
      return response.unprocessableEntity({
        errors: image.errors.map((error) => ({
          field: 'image',
          message: error.message,
        })),
      })
    }

    const fileName = `${randomUUID()}.${image.extname!.toLowerCase()}`

    await image.move(app.makePath('storage', 'course-covers'), {
      name: fileName,
      overwrite: false,
    })

    if (!image.isValid) {
      return response.internalServerError({
        errors: image.errors.map((error) => ({
          message: error.message,
        })),
      })
    }

    course.imagePath = `course-covers/${fileName}`
    await course.save()

    return response.ok({
      course,
      message: 'Course cover updated successfully',
    })
  }

  // Delete image
  async deleteCover({ params, response, bouncer }: HttpContext) {
    const course = await Course.find(params.id)

    if (!course) {
      return response.notFound({
        errors: [{ message: 'Course not found' }],
      })
    }

    await bouncer.with(CoursePolicy).authorize('edit', course)

    const oldImagePath = course.imagePath

    course.imagePath = null
    await course.save()

    if (oldImagePath) {
      const fileName = oldImagePath.split('/').pop()!

      const filePath = app.makePath('storage', 'course-covers', fileName)

      try {
        await unlink(filePath)
      } catch (error) {
        console.error('Failed to delete course cover file:', error)
      }
    }

    return response.ok({
      course,
      message: 'Course cover reset to default',
    })
  }
}
