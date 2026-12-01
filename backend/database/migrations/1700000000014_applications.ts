import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'applications'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('listing_id').unsigned().notNullable().references('id').inTable('listings').onDelete('CASCADE')
      table.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE')
      table.integer('resume_id').unsigned().nullable().references('id').inTable('resumes').onDelete('SET NULL')
      table.text('cover_letter').nullable()
      table
        .enum('status', ['submitted', 'under_review', 'shortlisted', 'interview', 'offered', 'hired', 'rejected', 'withdrawn'])
        .notNullable()
        .defaultTo('submitted')
      table.unique(['listing_id', 'user_id'])
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
