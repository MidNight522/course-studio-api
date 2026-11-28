// import { UserSchema } from '#database/schema'
// import hash from '@adonisjs/core/services/hash'
// import { compose } from '@adonisjs/core/helpers'
// import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
// import { type AccessToken, DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'

// export default class User extends compose(UserSchema, withAuthFinder(hash)) {
//   static accessTokens = DbAccessTokensProvider.forModel(User)
//   declare currentAccessToken?: AccessToken

//   get initials() {
//     const [first, last] = this.fullName ? this.fullName.split(' ') : this.email.split('@')
//     if (first && last) {
//       return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
//     }
//     return `${first.slice(0, 2)}`.toUpperCase()
//   }
// }

import { AccessToken, DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { compose } from '@adonisjs/core/helpers'
import hash from '@adonisjs/core/services/hash'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import Role from './role.ts'
import { type BelongsTo } from '@adonisjs/lucid/types/relations'

const AuthFinder = withAuthFinder(() => hash.use('scrypt'), {
  uids: ['email'],
  passwordColumnName: 'password',
})

export default class User extends compose(BaseModel, AuthFinder) {
  static accessTokens = DbAccessTokensProvider.forModel(User)
  declare currentAccessToken?: AccessToken

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare fullName: string | null

  @column()
  declare email: string

  @column({ serializeAs: null })
  declare avatarPath: string | null

  @column({ serializeAs: null })
  declare password: string

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @column()
  declare roleId: number

  @belongsTo(() => Role)
  declare role: BelongsTo<typeof Role>
}
