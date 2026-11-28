import vine from '@vinejs/vine'

export const createCourseValidator = vine.create({
  title: vine.string().trim().minLength(3).maxLength(150),

  description: vine.string().trim().maxLength(5000),

  isPublished: vine.boolean(),
})

export const updateCourseValidator = vine.create({
  title: vine.string().trim().minLength(3).maxLength(150),

  description: vine.string().trim().maxLength(5000),

  isPublished: vine.boolean(),
})
