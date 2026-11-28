import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('courses', (table) => {
      table.text('description').nullable().alter()
    })
  }

  async down() {
    // PostgreSQL refuses rollback if longer descriptions exist, rather than truncating them.
    this.schema.alterTable('courses', (table) => {
      table.string('description', 255).nullable().alter()
    })
  }
}
