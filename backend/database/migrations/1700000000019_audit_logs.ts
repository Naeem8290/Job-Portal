import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'audit_logs'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('actor_id').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL')
      table.string('action', 120).notNullable()
      table.string('entity_type', 60).nullable()
      table.integer('entity_id').unsigned().nullable()
      table.json('metadata').nullable()
      table.string('ip_address', 64).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.index(['entity_type', 'entity_id'])
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
