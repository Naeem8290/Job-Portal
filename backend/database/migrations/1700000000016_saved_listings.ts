import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'saved_listings'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE')
      table.integer('listing_id').unsigned().notNullable().references('id').inTable('listings').onDelete('CASCADE')
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.primary(['user_id', 'listing_id'])
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
