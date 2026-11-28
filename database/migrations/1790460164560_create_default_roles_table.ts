import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'roles'

  async up() {
    this.defer(async (db) => {
      const role = await db.from('roles').where('id', 1).first()
      if (!role) {
        await db.table(this.tableName).insert({
          id: 1,
          name: 'USER',
          description: 'Default user',
          created_at: new Date(),
          updated_at: new Date(),
        })
      }
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
