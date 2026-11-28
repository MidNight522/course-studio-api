import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table
        .integer('role_id')
        .notNullable()
        .unsigned()
        .references('id')
        .inTable('roles')
        .defaultTo(1) // ID === 1 => default role (user) - we can't delete this role, so we can safely assign it to new users
        .onDelete('RESTRICT') // RESTRICT - we can't delete a role if it is assigned to a user
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropForeign(['role_id'])
      table.dropColumn('role_id')
    })
  }
}
