import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  public async up() {
    this.schema.raw(
      "ALTER TABLE listings MODIFY status ENUM('draft','published','paused','closed','expired','archived') NOT NULL DEFAULT 'draft'"
    )
  }

  public async down() {
    this.schema.raw(
      "ALTER TABLE listings MODIFY status ENUM('draft','published','closed','archived') NOT NULL DEFAULT 'draft'"
    )
  }
}
