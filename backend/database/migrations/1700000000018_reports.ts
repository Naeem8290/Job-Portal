import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'reports'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('reporter_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE')
      table.enum('target_type', ['listing', 'company', 'user']).notNullable()
      table.integer('target_id').unsigned().notNullable()
      table.text('reason').notNullable()
      table.enum('status', ['open', 'resolved', 'dismissed']).notNullable().defaultTo('open')
      table.integer('resolved_by').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL')
      table.timestamp('resolved_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
      table.index(['target_type', 'target_id'])
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
