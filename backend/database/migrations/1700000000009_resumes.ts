import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'resumes'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('candidate_profile_id').unsigned().notNullable().references('id').inTable('candidate_profiles').onDelete('CASCADE')
      table.string('original_name').notNullable()
      table.string('storage_key', 500).notNullable()
      table.string('mime_type', 120).nullable()
      table.integer('size').unsigned().notNullable().defaultTo(0)
      table.boolean('is_primary').notNullable().defaultTo(false)
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
