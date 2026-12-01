import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'billing_plans'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.string('name', 120).notNullable()
      table.string('code', 80).notNullable().unique()
      table.text('description').nullable()
      table.boolean('is_active').notNullable().defaultTo(true)
      table.integer('display_order').notNullable().defaultTo(0)
      table.enum('billing_interval', ['monthly', 'yearly', 'custom']).notNullable().defaultTo('monthly')
      table.integer('custom_interval_count').unsigned().nullable()
      table.enum('custom_interval_unit', ['day', 'week', 'month', 'year']).nullable()
      table.string('currency', 3).notNullable().defaultTo('INR')
      table.integer('price_paise').unsigned().notNullable().defaultTo(0)
      table.boolean('is_public').notNullable().defaultTo(true)
      table.boolean('is_featured').notNullable().defaultTo(false)
      table.boolean('is_recommended').notNullable().defaultTo(false)
      table.timestamp('effective_from', { useTz: true }).nullable()
      table.timestamp('effective_until', { useTz: true }).nullable()
      table.timestamp('archived_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()

      table.index(['is_active', 'is_public', 'display_order'])
      table.index(['archived_at'])
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
