import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'educations'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('candidate_profile_id').unsigned().notNullable().references('id').inTable('candidate_profiles').onDelete('CASCADE')
      table.string('school').notNullable()
      table.string('degree').nullable()
      table.string('field_of_study').nullable()
      table.integer('start_year').unsigned().nullable()
      table.integer('end_year').unsigned().nullable()
      table.text('description').nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
