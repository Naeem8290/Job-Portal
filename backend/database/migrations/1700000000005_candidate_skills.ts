import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  protected tableName = 'candidate_skills'

  public async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.integer('candidate_profile_id').unsigned().notNullable().references('id').inTable('candidate_profiles').onDelete('CASCADE')
      table.integer('skill_id').unsigned().notNullable().references('id').inTable('skills').onDelete('CASCADE')
      table.enum('level', ['beginner', 'intermediate', 'advanced', 'expert']).nullable()
      table.primary(['candidate_profile_id', 'skill_id'])
    })
  }

  public async down() {
    this.schema.dropTable(this.tableName)
  }
}
