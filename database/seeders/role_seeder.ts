import Role from '#models/role'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { RolesEnum } from '../../app/enums/role_enums.ts'

export default class extends BaseSeeder {
  async run() {
    await Role.updateOrCreateMany('name', [
      { id: 1, name: RolesEnum.USER, description: 'Default role for regular users' },
      {
        id: 2,
        name: RolesEnum.ADMIN,
        description: 'Role for administrators with elevated privileges',
      },
      {
        id: 3,
        name: RolesEnum.MODERATOR,
        description: 'Role for moderators with limited administrative privileges',
      },
    ])
  }
}
