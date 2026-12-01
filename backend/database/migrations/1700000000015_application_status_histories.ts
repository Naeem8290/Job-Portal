import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'application_status_histories'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('application_id').unsigned().notNullable().references('id').inTable('applications').onDelete('CASCADE')
      table.string('from_status', 30).nullable()
      table.string('to_status', 30).notNullable()
      table.integer('changed_by').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL')
      table.text('note').nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
