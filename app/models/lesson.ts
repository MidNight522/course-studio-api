import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import Course from './course.ts'
import { sanitizeStoredLessonContent } from '#services/lesson_content_service'

export default class Lesson extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare courseId: number

  @column()
  declare title: string

  @column({
    serialize: (value: unknown, _attribute, model) =>
      sanitizeStoredLessonContent(value, Number(model.$attributes.courseId)),
  })
  declare content: unknown

  @column()
  declare orderIndex: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Course)
  declare course: BelongsTo<typeof Course>
}
