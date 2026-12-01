import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  public async up() {
    this.defer(async (db) => {
      await db.rawQuery(
        "ALTER TABLE users MODIFY role ENUM('candidate','recruiter','admin','hiring_feed_editor') NOT NULL DEFAULT 'candidate'"
      )
    })

    this.schema.createTable('hiring_posts', (table) => {
      table.increments('id')
      table.integer('created_by').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE')
      table.string('title').notNullable()
      table.string('slug', 191).notNullable().unique()
      table.string('hiring_company_name', 191).notNullable()
      table.text('description').notNullable()
      table.json('required_skills').notNullable()
      table.integer('experience_min').unsigned().notNullable().defaultTo(0)
      table.integer('experience_max').unsigned().nullable()
      table.string('location', 191).notNullable()
      table
        .enum('employment_type', ['full_time', 'part_time', 'contract', 'internship', 'freelance'])
        .notNullable()
      table.enum('application_method', ['url', 'email', 'instructions']).notNullable()
      table.string('application_url', 500).nullable()
      table.text('application_instructions').nullable()
      table.integer('salary_min').unsigned().nullable()
      table.integer('salary_max').unsigned().nullable()
      table.string('salary_currency', 3).notNullable().defaultTo('INR')
      table.enum('work_mode', ['onsite', 'hybrid', 'remote']).nullable()
      table.integer('openings').unsigned().nullable()
      table.date('last_application_date').nullable()
      table.string('contact_name', 191).nullable()
      table.string('contact_email', 191).nullable()
      table.string('contact_phone', 40).nullable()
      table
        .enum('status', ['draft', 'pending_approval', 'published', 'rejected', 'closed', 'expired'])
        .notNullable()
        .defaultTo('draft')
      table.text('rejection_reason').nullable()
      table.integer('moderated_by').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL')
      table.timestamp('moderated_at', { useTz: true }).nullable()
      table.timestamp('published_at', { useTz: true }).nullable()
      table.timestamp('closed_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()

      table.index(['status', 'published_at'])
      table.index(['location'])
      table.index(['employment_type'])
      table.index(['work_mode'])
      table.index(['created_by'])
    })
  }

  public async down() {
    this.schema.dropTable('hiring_posts')
    this.defer(async (db) => {
      await db.rawQuery(
        "ALTER TABLE users MODIFY role ENUM('candidate','recruiter','admin') NOT NULL DEFAULT 'candidate'"
      )
    })
  }
}
