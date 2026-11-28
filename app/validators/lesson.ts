import vine from '@vinejs/vine'

export const saveLessonValidator = vine.create({
  title: vine.string().trim().minLength(3).maxLength(255),

  content: vine.string().maxLength(1_000_000),

  orderIndex: vine.number().withoutDecimals().min(0).max(2147483647),
})
