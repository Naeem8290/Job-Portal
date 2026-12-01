import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'listing_skills'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.integer('listing_id').unsigned().notNullable().references('id').inTable('listings').onDelete('CASCADE')
      table.integer('skill_id').unsigned().notNullable().references('id').inTable('skills').onDelete('CASCADE')
      table.primary(['listing_id', 'skill_id'])
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
