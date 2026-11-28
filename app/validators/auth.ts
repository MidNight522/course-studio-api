import vine from '@vinejs/vine'

export const loginValidator = vine.compile(
  vine.object({
    email: vine.string().email().normalizeEmail(),
    password: vine.string(),
  })
)

export const registerValidator = vine.compile(
  vine.object({
    fullName: vine.string().trim().minLength(2).maxLength(100),

    email: vine
      .string()
      .trim()
      .email()
      .normalizeEmail()
      .maxLength(254)
      .unique(async (db, value) => {
        const user = await db.from('users').select('id').where('email', value).first()

        return !user
      }),

    password: vine
      .string()
      .minLength(8)
      .maxLength(128)
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/)
      .confirmed(),
  })
)
