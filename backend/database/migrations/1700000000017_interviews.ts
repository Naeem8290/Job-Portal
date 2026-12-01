import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'interviews'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('application_id').unsigned().notNullable().references('id').inTable('applications').onDelete('CASCADE')
      table.integer('scheduled_by').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL')
      table.timestamp('scheduled_at', { useTz: true }).notNullable()
      table.enum('mode', ['video', 'phone', 'onsite']).notNullable().defaultTo('video')
      table.string('location', 500).nullable()
      table.text('notes').nullable()
      table.enum('status', ['scheduled', 'completed', 'cancelled']).notNullable().defaultTo('scheduled')
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
