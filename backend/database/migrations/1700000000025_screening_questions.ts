import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  public async up() {
    this.schema.createTable('screening_questions', (table) => {
      table.increments('id')
      table
        .integer('listing_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('listings')
        .onDelete('CASCADE')
      table.string('question_text', 500).notNullable()
      table
        .enum('question_type', ['short_text', 'yes_no', 'single_choice', 'multiple_choice'])
        .notNullable()
      table.boolean('is_required').notNullable().defaultTo(true)
      table.json('options').nullable()
      table.integer('sort_order').unsigned().notNullable().defaultTo(0)
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
      table.index(['listing_id', 'sort_order'])
    })

    this.schema.createTable('application_screening_answers', (table) => {
      table.increments('id')
      table
        .integer('application_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('applications')
        .onDelete('CASCADE')
      table
        .integer('screening_question_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('screening_questions')
        .onDelete('SET NULL')
      table.string('question_text', 500).notNullable()
      table
        .enum('question_type', ['short_text', 'yes_no', 'single_choice', 'multiple_choice'])
        .notNullable()
      table.json('options').nullable()
      table.json('answer_value').nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
      table.index(['application_id'])
    })
  }

  public async down() {
    this.schema.dropTable('application_screening_answers')
    this.schema.dropTable('screening_questions')
  }
}
