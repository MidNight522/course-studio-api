// import type { HttpContext } from '@adonisjs/core/http'

import Course from '#models/course'
import Lesson from '#models/lesson'
import { type HttpContext } from '@adonisjs/core/http'
import CoursePolicy from '#policies/course_policy'
import { saveLessonValidator } from '#validators/lesson'
import { prepareLessonContent } from '#services/lesson_content_service'

export default class LessonsController {
  async show({ params, response, bouncer }: HttpContext) {
    const course = await Course.find(params.course_id)

    if (!course) {
      return response.notFound({
        errors: [{ message: 'Course not found' }],
      })
    }

    await bouncer.with(CoursePolicy).authorize('view', course)

    const lesson = await Lesson.query()
      .where('id', params.lesson_id)
      .where('course_id', params.course_id)
      .first()

    if (!lesson) {
      return response.notFound({
        errors: [{ message: 'Course not found' }],
      })
    }

    return response.ok({ lesson })
  }
  async create({ params, request, response, bouncer }: HttpContext) {
    const course = await Course.find(params.course_id)

    if (!course) {
      return response.notFound({
        errors: [{ message: 'Course not found' }],
      })
    }

    await bouncer.with(CoursePolicy).authorize('edit', course)

    const data = await request.validateUsing(saveLessonValidator)

    const prepared = prepareLessonContent(data.content, course.id)

    if (!prepared.ok) {
      return response.unprocessableEntity({
        errors: [
          {
            field: 'content',
            message: prepared.message,
          },
        ],
      })
    }

    data.content = prepared.content

    const lesson = await course.related('lessons').create(data)

    return response.created({ lesson })
  }

  async update({ params, request, response, bouncer }: HttpContext) {
    const course = await Course.find(params.course_id)
    if (!course) {
      return response.notFound({
        errors: [{ message: 'Course not found' }],
      })
    }

    await bouncer.with(CoursePolicy).authorize('edit', course)

    const lesson = await Lesson.query()
      .where('id', params.lesson_id)
      .where('course_id', params.course_id)
      .first()

    if (!lesson) {
      return response.notFound({
        errors: [{ message: 'Lesson not found' }],
      })
    }

    const data = await request.validateUsing(saveLessonValidator)

    const prepared = prepareLessonContent(data.content, course.id)

    if (!prepared.ok) {
      return response.unprocessableEntity({
        errors: [
          {
            field: 'content',
            message: prepared.message,
          },
        ],
      })
    }

    data.content = prepared.content

    lesson.merge(data)
    await lesson.save()
    await lesson.refresh()

    return response.ok({ lesson })
  }

  async delete({ params, response, bouncer }: HttpContext) {
    const course = await Course.find(params.course_id)

    if (!course) {
      return response.notFound({
        errors: [{ message: 'Course not found' }],
      })
    }

    await bouncer.with(CoursePolicy).authorize('edit', course)

    const lesson = await Lesson.query()
      .where('id', params.lesson_id)
      .where('course_id', course.id)
      .first()

    if (!lesson) {
      return response.notFound({
        errors: [{ message: 'Lesson not found' }],
      })
    }

    await lesson.delete()

    return response.ok({
      message: 'The lesson was deleted',
    })
  }
}
