import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'billing_plan_discounts'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table
        .integer('plan_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('billing_plans')
        .onDelete('CASCADE')
      table.string('label', 120).notNullable()
      table.enum('discount_type', ['percentage', 'fixed']).notNullable()
      table.integer('discount_value').unsigned().notNullable()
      table.integer('min_discount_paise').unsigned().nullable()
      table.integer('max_discount_paise').unsigned().nullable()
      table.boolean('is_enabled').notNullable().defaultTo(true)
      table.timestamp('starts_at', { useTz: true }).nullable()
      table.timestamp('ends_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
      table.index(['plan_id', 'is_enabled'])
      table.index(['starts_at', 'ends_at'])
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
