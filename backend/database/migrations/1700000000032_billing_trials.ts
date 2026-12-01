import BaseSchema from '@ioc:Adonis/Lucid/Schema'

export default class extends BaseSchema {
  public async up() {
    this.schema.createTable('billing_trial_settings', (table) => {
      table.increments('id')
      table.boolean('trials_enabled').notNullable().defaultTo(false)
      table.integer('duration_days').unsigned().notNullable().defaultTo(30)
      table.enum('plan_scope', ['all_paid', 'selected']).notNullable().defaultTo('all_paid')
      table
        .enum('eligibility_policy', ['one_per_company', 'one_per_plan'])
        .notNullable()
        .defaultTo('one_per_company')
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
    })

    this.schema.createTable('billing_trial_eligible_plans', (table) => {
      table.increments('id')
      table
        .integer('plan_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('billing_plans')
        .onDelete('CASCADE')
        .unique()
      table.timestamp('created_at', { useTz: true }).notNullable()
    })

    this.schema.createTable('company_subscriptions', (table) => {
      table.increments('id')
      table
        .integer('company_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('companies')
        .onDelete('CASCADE')
        .unique()
      table
        .integer('plan_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('billing_plans')
        .onDelete('SET NULL')
      table
        .enum('status', ['free', 'trial', 'active', 'past_due', 'cancelled', 'expired'])
        .notNullable()
        .defaultTo('free')
      table.enum('billing_source', ['none', 'trial', 'paid', 'admin']).notNullable().defaultTo('none')
      table.string('plan_code_snapshot', 80).nullable()
      table.string('plan_name_snapshot', 120).nullable()
      table.integer('price_paise_snapshot').unsigned().nullable()
      table.string('currency_snapshot', 3).nullable()
      table.integer('active_trial_id').unsigned().nullable()
      table.timestamp('current_period_start', { useTz: true }).nullable()
      table.timestamp('current_period_end', { useTz: true }).nullable()
      table.timestamp('cancelled_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
      table.index(['status'])
    })

    this.schema.createTable('company_trials', (table) => {
      table.increments('id')
      table
        .integer('company_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('companies')
        .onDelete('CASCADE')
      table
        .integer('plan_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('billing_plans')
        .onDelete('RESTRICT')
      table
        .integer('subscription_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('company_subscriptions')
        .onDelete('SET NULL')
      table.enum('status', ['active', 'expired', 'revoked', 'converted']).notNullable().defaultTo('active')
      table.integer('duration_days').unsigned().notNullable()
      table.timestamp('starts_at', { useTz: true }).notNullable()
      table.timestamp('ends_at', { useTz: true }).notNullable()
      table.integer('granted_by').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL')
      table.integer('revoked_by').unsigned().nullable().references('id').inTable('users').onDelete('SET NULL')
      table.string('reason', 500).nullable()
      table.boolean('is_admin_grant').notNullable().defaultTo(false)
      table.timestamp('revoked_at', { useTz: true }).nullable()
      table.timestamp('converted_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()

      table.index(['company_id', 'status'])
      table.index(['company_id', 'plan_id'])
      table.index(['ends_at', 'status'])
    })

    this.defer(async (db) => {
      const now = new Date()
      await db.table('billing_trial_settings').insert({
        id: 1,
        trials_enabled: false,
        duration_days: 30,
        plan_scope: 'all_paid',
        eligibility_policy: 'one_per_company',
        created_at: now,
        updated_at: now,
      })
    })
  }

  public async down() {
    this.schema.dropTable('company_trials')
    this.schema.dropTable('company_subscriptions')
    this.schema.dropTable('billing_trial_eligible_plans')
    this.schema.dropTable('billing_trial_settings')
  }
}
