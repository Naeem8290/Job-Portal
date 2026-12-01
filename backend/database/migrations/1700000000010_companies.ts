import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'companies'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.string('name').notNullable()
      table.string('slug', 191).notNullable().unique()
      table.string('logo_key', 500).nullable()
      table.string('website').nullable()
      table.text('description').nullable()
      table.string('industry', 120).nullable()
      table.string('size', 60).nullable()
      table.string('city', 120).nullable()
      table.string('state', 120).nullable()
      table.enum('verification_status', ['pending', 'verified', 'rejected']).notNullable().defaultTo('pending')
      table.timestamp('verified_at', { useTz: true }).nullable()
      table.text('verification_notes').nullable()
      table.timestamp('deleted_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
