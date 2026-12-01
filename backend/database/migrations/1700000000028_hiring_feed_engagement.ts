import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  public async up() {
    this.schema.createTable('hiring_post_likes', (table) => {
      table.increments('id')
      table
        .integer('hiring_post_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('hiring_posts')
        .onDelete('CASCADE')
      table.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE')
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.unique(['hiring_post_id', 'user_id'])
      table.index(['user_id'])
    })

    this.schema.createTable('hiring_post_comments', (table) => {
      table.increments('id')
      table
        .integer('hiring_post_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('hiring_posts')
        .onDelete('CASCADE')
      table.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE')
      table.string('body', 1000).notNullable()
      table.timestamp('deleted_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
      table.index(['hiring_post_id', 'created_at'])
      table.index(['user_id'])
    })

    this.schema.createTable('hiring_post_saves', (table) => {
      table.increments('id')
      table
        .integer('hiring_post_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('hiring_posts')
        .onDelete('CASCADE')
      table.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE')
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.unique(['hiring_post_id', 'user_id'])
      table.index(['user_id', 'created_at'])
    })

    /**
     * Event log for views, contact clicks, and share actions.
     * Likes/comments/saves use their tables as source of truth for current state;
     * period activity for those can also be derived from created_at on those tables.
     * viewer_key is an opaque client/session hash — never store raw IP.
     */
    this.schema.createTable('hiring_post_analytics_events', (table) => {
      table.increments('id')
      table
        .integer('hiring_post_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('hiring_posts')
        .onDelete('CASCADE')
      table
        .enum('event_type', ['view', 'contact_click', 'share'])
        .notNullable()
      table.integer('user_id').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL')
      table.string('viewer_key', 64).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.index(['hiring_post_id', 'event_type', 'created_at'], 'hf_analytics_post_type_created_idx')
      table.index(['hiring_post_id', 'viewer_key', 'event_type'], 'hf_analytics_post_viewer_type_idx')
    })
  }

  public async down() {
    this.schema.dropTable('hiring_post_analytics_events')
    this.schema.dropTable('hiring_post_saves')
    this.schema.dropTable('hiring_post_comments')
    this.schema.dropTable('hiring_post_likes')
  }
}
