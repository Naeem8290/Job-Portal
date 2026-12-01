import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  public async up() {
    this.schema.createTable('billing_features', (table) => {
      table.increments('id')
      table.string('key', 80).notNullable().unique()
      table.string('name', 120).notNullable()
      table.text('description').nullable()
      table.enum('value_type', ['boolean', 'limit', 'period_limit']).notNullable().defaultTo('boolean')
      table.string('period_unit', 20).nullable()
      table.boolean('is_active').notNullable().defaultTo(true)
      table.integer('display_order').notNullable().defaultTo(0)
      table.boolean('is_implemented').notNullable().defaultTo(false)
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
      table.index(['is_active', 'display_order'])
    })

    this.schema.createTable('billing_plan_features', (table) => {
      table.increments('id')
      table
        .integer('plan_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('billing_plans')
        .onDelete('CASCADE')
      table
        .integer('feature_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('billing_features')
        .onDelete('CASCADE')
      table.boolean('is_enabled').notNullable().defaultTo(true)
      table.boolean('is_unlimited').notNullable().defaultTo(false)
      table.integer('limit_value').nullable()
      table.integer('display_order').notNullable().defaultTo(0)
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
      table.unique(['plan_id', 'feature_id'])
      table.index(['plan_id', 'display_order'])
    })
  }

  public async down() {
    this.schema.dropTable('billing_plan_features')
    this.schema.dropTable('billing_features')
  }
}
