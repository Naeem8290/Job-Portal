import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'reports'

  public async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.text('description').nullable()
      table.text('admin_notes').nullable()
    })

    this.schema.raw(
      "ALTER TABLE `reports` MODIFY `status` ENUM('open','under_review','resolved','dismissed') NOT NULL DEFAULT 'open'"
    )
  }

  public async down() {
    this.schema.raw(
      "UPDATE `reports` SET `status` = 'open' WHERE `status` = 'under_review'"
    )
    this.schema.raw(
      "ALTER TABLE `reports` MODIFY `status` ENUM('open','resolved','dismissed') NOT NULL DEFAULT 'open'"
    )
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('description')
      table.dropColumn('admin_notes')
    })
  }
}
