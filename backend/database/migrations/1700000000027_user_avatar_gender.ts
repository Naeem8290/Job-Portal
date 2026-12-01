import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  public async up() {
    this.schema.alterTable('users', (table) => {
      table.enum('gender', ['male', 'female', 'other']).nullable()
      table.string('avatar_key', 500).nullable()
    })
  }

  public async down() {
    this.schema.alterTable('users', (table) => {
      table.dropColumn('gender')
      table.dropColumn('avatar_key')
    })
  }
}
