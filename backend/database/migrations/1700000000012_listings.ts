import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'listings'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('company_id').unsigned().notNullable().references('id').inTable('companies').onDelete('CASCADE')
      table.integer('created_by').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL')
      table.enum('type', ['job', 'internship']).notNullable()
      table.string('title').notNullable()
      table.string('slug', 191).notNullable().unique()
      table.text('description').notNullable()
      table.text('requirements').nullable()
      table.text('responsibilities').nullable()
      table.enum('location_type', ['remote', 'hybrid', 'onsite']).notNullable().defaultTo('onsite')
      table.string('city', 120).nullable()
      table.string('state', 120).nullable()
      table.integer('experience_min').unsigned().nullable()
      table.integer('experience_max').unsigned().nullable()
      table.integer('salary_min').unsigned().nullable()
      table.integer('salary_max').unsigned().nullable()
      table.string('salary_currency', 3).notNullable().defaultTo('INR')
      table.integer('stipend_min').unsigned().nullable()
      table.integer('stipend_max').unsigned().nullable()
      table.integer('duration_months').unsigned().nullable()
      table.timestamp('apply_deadline', { useTz: true }).nullable()
      table.enum('status', ['draft', 'published', 'closed', 'archived']).notNullable().defaultTo('draft')
      table.text('moderation_reason').nullable()
      table.timestamp('published_at', { useTz: true }).nullable()
      table.timestamp('deleted_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
      table.index(['type', 'status'])
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
