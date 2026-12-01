import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  public async up() {
    this.schema.alterTable('projects', (table) => {
      table.boolean('is_featured').notNullable().defaultTo(false)
      table.integer('sort_order').notNullable().defaultTo(0)
    })

    this.schema.alterTable('listing_skills', (table) => {
      table
        .enum('preference', ['required', 'preferred'])
        .notNullable()
        .defaultTo('required')
    })

    this.schema.alterTable('companies', (table) => {
      table.timestamp('verification_expires_at', { useTz: true }).nullable()
    })
  }

  public async down() {
    this.schema.alterTable('companies', (table) => {
      table.dropColumn('verification_expires_at')
    })
    this.schema.alterTable('listing_skills', (table) => {
      table.dropColumn('preference')
    })
    this.schema.alterTable('projects', (table) => {
      table.dropColumn('is_featured')
      table.dropColumn('sort_order')
    })
  }
}
