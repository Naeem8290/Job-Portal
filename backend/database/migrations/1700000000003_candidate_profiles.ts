import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'candidate_profiles'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('user_id').unsigned().notNullable().unique().references('id').inTable('users').onDelete('CASCADE')
      table.string('full_name').nullable()
      table.string('phone', 32).nullable()
      table.string('city', 120).nullable()
      table.string('state', 120).nullable()
      table.string('headline').nullable()
      table.text('summary').nullable()
      table.decimal('years_experience', 4, 1).nullable()
      table.json('preferred_locations').nullable()
      table.boolean('is_searchable').notNullable().defaultTo(false)
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
