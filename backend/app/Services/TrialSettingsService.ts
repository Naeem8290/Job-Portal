import Database from '@ioc:Adonis/Lucid/Database'
import BillingPlan from 'App/Models/BillingPlan'
import BillingTrialSettings from 'App/Models/BillingTrialSettings'
import AuditService from 'App/Services/AuditService'

function badRequest(message: string): never {
  throw Object.assign(new Error(message), { status: 422 })
}

export function serializeTrialSettings(
  settings: BillingTrialSettings,
  eligiblePlanIds: number[] = []
) {
  return {
    trialsEnabled: settings.trialsEnabled,
    durationDays: settings.durationDays,
    planScope: settings.planScope,
    eligibilityPolicy: settings.eligibilityPolicy,
    eligiblePlanIds,
    updatedAt: settings.updatedAt?.toISO() ?? undefined,
  }
}

export default class TrialSettingsService {
  public static async getOrCreate() {
    let settings = await BillingTrialSettings.find(1)
    if (!settings) {
      settings = await BillingTrialSettings.create({
        id: 1,
        trialsEnabled: false,
        durationDays: 30,
        planScope: 'all_paid',
        eligibilityPolicy: 'one_per_company',
      })
    }
    return settings
  }

  public static async getEligiblePlanIds() {
    const rows = await Database.from('billing_trial_eligible_plans').select('plan_id')
    return rows.map((r) => Number(r.plan_id))
  }

  public static async getPublic() {
    const settings = await this.getOrCreate()
    const eligiblePlanIds =
      settings.planScope === 'selected' ? await this.getEligiblePlanIds() : []
    return serializeTrialSettings(settings, eligiblePlanIds)
  }

  public static async update(
    payload: {
      trialsEnabled?: boolean
      durationDays?: number
      planScope?: 'all_paid' | 'selected'
      eligibilityPolicy?: 'one_per_company' | 'one_per_plan'
      eligiblePlanIds?: number[]
    },
    actorId: number
  ) {
    const settings = await this.getOrCreate()

    if (payload.trialsEnabled !== undefined) settings.trialsEnabled = Boolean(payload.trialsEnabled)

    if (payload.durationDays !== undefined) {
      const days = Number(payload.durationDays)
      if (!Number.isInteger(days) || days < 1 || days > 365) {
        badRequest('durationDays must be an integer between 1 and 365')
      }
      settings.durationDays = days
    }

    if (payload.planScope !== undefined) {
      if (payload.planScope !== 'all_paid' && payload.planScope !== 'selected') {
        badRequest('planScope must be all_paid or selected')
      }
      settings.planScope = payload.planScope
    }

    if (payload.eligibilityPolicy !== undefined) {
      if (
        payload.eligibilityPolicy !== 'one_per_company' &&
        payload.eligibilityPolicy !== 'one_per_plan'
      ) {
        badRequest('eligibilityPolicy must be one_per_company or one_per_plan')
      }
      settings.eligibilityPolicy = payload.eligibilityPolicy
    }

    await settings.save()

    if (payload.eligiblePlanIds !== undefined) {
      const ids = [...new Set(payload.eligiblePlanIds.map(Number).filter((n) => n > 0))]
      if (ids.length) {
        const plans = await BillingPlan.query().whereIn('id', ids).whereNull('archived_at')
        if (plans.length !== ids.length) badRequest('One or more plan ids are invalid')
      }
      await Database.transaction(async (trx) => {
        await trx.from('billing_trial_eligible_plans').delete()
        if (ids.length) {
          await trx.table('billing_trial_eligible_plans').multiInsert(
            ids.map((planId) => ({
              plan_id: planId,
              created_at: new Date(),
            }))
          )
        }
      })
    }

    await AuditService.log({
      actorId,
      action: 'pricing.trial_settings.update',
      entityType: 'billing_trial_settings',
      entityId: 1,
      metadata: {
        trialsEnabled: settings.trialsEnabled,
        durationDays: settings.durationDays,
        planScope: settings.planScope,
        eligibilityPolicy: settings.eligibilityPolicy,
      },
    })

    return this.getPublic()
  }
}
