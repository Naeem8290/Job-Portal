import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  public async up() {
    this.schema.alterTable('candidate_profiles', (table) => {
      table.string('portfolio_slug', 191).nullable().unique()
      table
        .enum('portfolio_visibility', ['public', 'private'])
        .notNullable()
        .defaultTo('private')
      table.string('photo_url', 500).nullable()
      table.string('github_url', 500).nullable()
      table.string('linkedin_url', 500).nullable()
      table.string('website_url', 500).nullable()
    })

    this.schema.alterTable('projects', (table) => {
      table.json('technologies').nullable()
      table.string('github_url', 500).nullable()
      table.string('image_url', 500).nullable()
    })
  }

  public async down() {
    this.schema.alterTable('projects', (table) => {
      table.dropColumn('technologies')
      table.dropColumn('github_url')
      table.dropColumn('image_url')
    })
    this.schema.alterTable('candidate_profiles', (table) => {
      table.dropColumn('portfolio_slug')
      table.dropColumn('portfolio_visibility')
      table.dropColumn('photo_url')
      table.dropColumn('github_url')
      table.dropColumn('linkedin_url')
      table.dropColumn('website_url')
    })
  }
}
