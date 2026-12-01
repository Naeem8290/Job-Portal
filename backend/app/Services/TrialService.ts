import { DateTime } from 'luxon'
import Database from '@ioc:Adonis/Lucid/Database'
import BillingPlan from 'App/Models/BillingPlan'
import CompanySubscription from 'App/Models/CompanySubscription'
import CompanyTrial from 'App/Models/CompanyTrial'
import AuditService from 'App/Services/AuditService'
import TrialSettingsService from 'App/Services/TrialSettingsService'
import BillingPlanFeature from 'App/Models/BillingPlanFeature'
import PricingDiscountService, { serializeDiscount } from 'App/Services/PricingDiscountService'
import { serializeBillingPlan } from 'App/Services/PricingPlanService'

function badRequest(message: string): never {
  throw Object.assign(new Error(message), { status: 422 })
}

function forbidden(message: string): never {
  throw Object.assign(new Error(message), { status: 403 })
}

function notFound(message = 'Not found'): never {
  throw Object.assign(new Error(message), { status: 404 })
}

function isPaidPlan(plan: BillingPlan) {
  return plan.pricePaise > 0 && plan.isActive && !plan.archivedAt
}

export function serializeTrial(trial: CompanyTrial) {
  const now = DateTime.utc()
  const remainingDays =
    trial.status === 'active'
      ? Math.max(0, Math.ceil(trial.endsAt.diff(now, 'days').days))
      : 0

  return {
    id: trial.id,
    companyId: trial.companyId,
    planId: trial.planId,
    subscriptionId: trial.subscriptionId ?? undefined,
    status: trial.status,
    durationDays: trial.durationDays,
    startsAt: trial.startsAt.toISO(),
    endsAt: trial.endsAt.toISO(),
    remainingDays,
    reason: trial.reason ?? undefined,
    isAdminGrant: trial.isAdminGrant,
    revokedAt: trial.revokedAt?.toISO() ?? undefined,
    convertedAt: trial.convertedAt?.toISO() ?? undefined,
    createdAt: trial.createdAt?.toISO() ?? undefined,
    plan: trial.plan ? serializeBillingPlan(trial.plan) : undefined,
    company: trial.company
      ? { id: trial.company.id, name: trial.company.name, slug: trial.company.slug }
      : undefined,
  }
}

export function serializeSubscription(sub: CompanySubscription) {
  return {
    id: sub.id,
    companyId: sub.companyId,
    planId: sub.planId ?? undefined,
    status: sub.status,
    billingSource: sub.billingSource,
    planCodeSnapshot: sub.planCodeSnapshot ?? undefined,
    planNameSnapshot: sub.planNameSnapshot ?? undefined,
    pricePaiseSnapshot: sub.pricePaiseSnapshot ?? undefined,
    currencySnapshot: sub.currencySnapshot ?? undefined,
    activeTrialId: sub.activeTrialId ?? undefined,
    currentPeriodStart: sub.currentPeriodStart?.toISO() ?? undefined,
    currentPeriodEnd: sub.currentPeriodEnd?.toISO() ?? undefined,
    plan: sub.plan ? serializeBillingPlan(sub.plan) : undefined,
  }
}

export default class TrialService {
  /** Expire overdue trials and return company to Free when appropriate. */
  public static async syncCompanyAccess(companyId: number) {
    return Database.transaction(async (trx) => {
      let sub = await CompanySubscription.query({ client: trx })
        .where('company_id', companyId)
        .forUpdate()
        .first()

      if (!sub) {
        sub = await CompanySubscription.create(
          {
            companyId,
            planId: null,
            status: 'free',
            billingSource: 'none',
          },
          { client: trx }
        )
      }

      if (sub.status === 'trial' && sub.activeTrialId) {
        const trial = await CompanyTrial.query({ client: trx })
          .where('id', sub.activeTrialId)
          .forUpdate()
          .first()

        if (trial && trial.status === 'active' && trial.endsAt <= DateTime.utc()) {
          trial.status = 'expired'
          await trial.useTransaction(trx).save()

          // Do not auto-charge. Drop to Free unless already paid.
          if (sub.billingSource !== 'paid') {
            sub.status = 'free'
            sub.billingSource = 'none'
            sub.planId = null
            sub.activeTrialId = null
            sub.planCodeSnapshot = null
            sub.planNameSnapshot = null
            sub.pricePaiseSnapshot = null
            sub.currencySnapshot = null
            sub.currentPeriodStart = null
            sub.currentPeriodEnd = null
            await sub.useTransaction(trx).save()
          }
        }
      }

      await sub.load('plan')
      return sub
    })
  }

  public static async isPlanTrialEligible(plan: BillingPlan) {
    if (!isPaidPlan(plan)) return false
    const settings = await TrialSettingsService.getOrCreate()
    if (!settings.trialsEnabled) return false
    if (settings.planScope === 'all_paid') return true
    const ids = await TrialSettingsService.getEligiblePlanIds()
    return ids.includes(plan.id)
  }

  public static async evaluateEligibility(companyId: number, planId: number) {
    const settings = await TrialSettingsService.getOrCreate()
    const plan = await BillingPlan.find(planId)
    if (!plan || !isPaidPlan(plan)) {
      return { eligible: false, reason: 'Plan is not an active paid plan', settings }
    }

    if (!settings.trialsEnabled) {
      return { eligible: false, reason: 'Trials are disabled', settings, plan }
    }

    if (settings.planScope === 'selected') {
      const ids = await TrialSettingsService.getEligiblePlanIds()
      if (!ids.includes(plan.id)) {
        return { eligible: false, reason: 'Plan is not enabled for trials', settings, plan }
      }
    }

    const sub = await this.syncCompanyAccess(companyId)
    if (sub.status === 'active' && sub.billingSource === 'paid') {
      return { eligible: false, reason: 'Company already has a paid subscription', settings, plan, sub }
    }
    if (sub.status === 'trial') {
      return { eligible: false, reason: 'Company already has an active trial', settings, plan, sub }
    }

    if (settings.eligibilityPolicy === 'one_per_company') {
      const prior = await CompanyTrial.query().where('company_id', companyId).first()
      if (prior) {
        return {
          eligible: false,
          reason: 'Company has already used a trial',
          settings,
          plan,
          sub,
        }
      }
    } else {
      const prior = await CompanyTrial.query()
        .where('company_id', companyId)
        .where('plan_id', planId)
        .first()
      if (prior) {
        return {
          eligible: false,
          reason: 'Company has already used a trial for this plan',
          settings,
          plan,
          sub,
        }
      }
    }

    return { eligible: true, reason: undefined, settings, plan, sub }
  }

  public static async startSelfServeTrial(companyId: number, planId: number, actorId: number) {
    return Database.transaction(async (trx) => {
      let sub = await CompanySubscription.query({ client: trx })
        .where('company_id', companyId)
        .forUpdate()
        .first()

      if (!sub) {
        sub = await CompanySubscription.create(
          {
            companyId,
            planId: null,
            status: 'free',
            billingSource: 'none',
          },
          { client: trx }
        )
        sub = await CompanySubscription.query({ client: trx })
          .where('id', sub.id)
          .forUpdate()
          .firstOrFail()
      }

      // Re-check eligibility inside lock
      if (sub.status === 'trial') forbidden('Company already has an active trial')
      if (sub.status === 'active' && sub.billingSource === 'paid') {
        forbidden('Company already has a paid subscription')
      }

      const settings = await TrialSettingsService.getOrCreate()
      if (!settings.trialsEnabled) forbidden('Trials are disabled')

      const plan = await BillingPlan.query({ client: trx }).where('id', planId).forUpdate().first()
      if (!plan || !isPaidPlan(plan)) badRequest('Plan is not an active paid plan')

      if (settings.planScope === 'selected') {
        const allowed = await trx
          .from('billing_trial_eligible_plans')
          .where('plan_id', plan.id)
          .first()
        if (!allowed) forbidden('Plan is not enabled for trials')
      }

      if (settings.eligibilityPolicy === 'one_per_company') {
        const prior = await CompanyTrial.query({ client: trx }).where('company_id', companyId).first()
        if (prior) forbidden('Company has already used a trial')
      } else {
        const prior = await CompanyTrial.query({ client: trx })
          .where('company_id', companyId)
          .where('plan_id', planId)
          .first()
        if (prior) forbidden('Company has already used a trial for this plan')
      }

      const activeOther = await CompanyTrial.query({ client: trx })
        .where('company_id', companyId)
        .where('status', 'active')
        .first()
      if (activeOther) forbidden('Company already has an active trial')

      const durationDays = settings.durationDays
      const startsAt = DateTime.utc()
      const endsAt = startsAt.plus({ days: durationDays })

      const trial = await CompanyTrial.create(
        {
          companyId,
          planId: plan.id,
          subscriptionId: sub.id,
          status: 'active',
          durationDays,
          startsAt,
          endsAt,
          grantedBy: actorId,
          isAdminGrant: false,
          reason: null,
        },
        { client: trx }
      )

      sub.planId = plan.id
      sub.status = 'trial'
      sub.billingSource = 'trial'
      sub.planCodeSnapshot = plan.code
      sub.planNameSnapshot = plan.name
      sub.pricePaiseSnapshot = plan.pricePaise
      sub.currencySnapshot = plan.currency
      sub.activeTrialId = trial.id
      sub.currentPeriodStart = startsAt
      sub.currentPeriodEnd = endsAt
      sub.cancelledAt = null
      await sub.useTransaction(trx).save()

      await AuditService.log({
        actorId,
        action: 'pricing.trial.start',
        entityType: 'company_trial',
        entityId: trial.id,
        metadata: { companyId, planId: plan.id, durationDays, endsAt: endsAt.toISO() },
      })

      await trial.load('plan')
      await sub.load('plan')
      return { trial, subscription: sub }
    })
  }

  public static async adminGrant(params: {
    companyId: number
    planId: number
    reason: string
    actorId: number
    /** Admin-only optional override; defaults to settings duration. */
    durationDays?: number
  }) {
    const reason = String(params.reason || '').trim()
    if (!reason) badRequest('reason is required')

    return Database.transaction(async (trx) => {
      let sub = await CompanySubscription.query({ client: trx })
        .where('company_id', params.companyId)
        .forUpdate()
        .first()

      if (!sub) {
        sub = await CompanySubscription.create(
          {
            companyId: params.companyId,
            planId: null,
            status: 'free',
            billingSource: 'none',
          },
          { client: trx }
        )
        sub = await CompanySubscription.query({ client: trx })
          .where('id', sub.id)
          .forUpdate()
          .firstOrFail()
      }

      if (sub.status === 'trial') badRequest('Company already has an active trial')
      if (sub.status === 'active' && sub.billingSource === 'paid') {
        badRequest('Company already has a paid subscription')
      }

      const plan = await BillingPlan.find(params.planId)
      if (!plan || !isPaidPlan(plan)) badRequest('Plan is not an active paid plan')

      const settings = await TrialSettingsService.getOrCreate()
      let durationDays = settings.durationDays
      if (params.durationDays !== undefined) {
        const d = Number(params.durationDays)
        if (!Number.isInteger(d) || d < 1 || d > 365) badRequest('durationDays must be 1–365')
        durationDays = d
      }

      const stale = await CompanyTrial.query({ client: trx })
        .where('company_id', params.companyId)
        .where('status', 'active')
      for (const row of stale) {
        row.status = 'expired'
        await row.useTransaction(trx).save()
      }

      const startsAt = DateTime.utc()
      const endsAt = startsAt.plus({ days: durationDays })

      const trial = await CompanyTrial.create(
        {
          companyId: params.companyId,
          planId: plan.id,
          subscriptionId: sub.id,
          status: 'active',
          durationDays,
          startsAt,
          endsAt,
          grantedBy: params.actorId,
          isAdminGrant: true,
          reason,
        },
        { client: trx }
      )

      sub.planId = plan.id
      sub.status = 'trial'
      sub.billingSource = 'admin'
      sub.planCodeSnapshot = plan.code
      sub.planNameSnapshot = plan.name
      sub.pricePaiseSnapshot = plan.pricePaise
      sub.currencySnapshot = plan.currency
      sub.activeTrialId = trial.id
      sub.currentPeriodStart = startsAt
      sub.currentPeriodEnd = endsAt
      await sub.useTransaction(trx).save()

      await AuditService.log({
        actorId: params.actorId,
        action: 'pricing.trial.grant',
        entityType: 'company_trial',
        entityId: trial.id,
        metadata: {
          companyId: params.companyId,
          planId: plan.id,
          durationDays,
          reason,
        },
      })

      await trial.load('plan')
      await trial.load('company')
      return serializeTrial(trial)
    })
  }

  public static async adminRevoke(trialId: number, reason: string, actorId: number) {
    const note = String(reason || '').trim()
    if (!note) badRequest('reason is required')

    return Database.transaction(async (trx) => {
      const trial = await CompanyTrial.query({ client: trx }).where('id', trialId).forUpdate().first()
      if (!trial) notFound('Trial not found')
      if (trial.status !== 'active') badRequest('Only active trials can be revoked')

      trial.status = 'revoked'
      trial.revokedBy = actorId
      trial.revokedAt = DateTime.utc()
      trial.reason = trial.reason ? `${trial.reason} | Revoke: ${note}` : note
      await trial.useTransaction(trx).save()

      const sub = await CompanySubscription.query({ client: trx })
        .where('company_id', trial.companyId)
        .forUpdate()
        .first()

      if (sub && sub.activeTrialId === trial.id && sub.billingSource !== 'paid') {
        sub.status = 'free'
        sub.billingSource = 'none'
        sub.planId = null
        sub.activeTrialId = null
        sub.planCodeSnapshot = null
        sub.planNameSnapshot = null
        sub.pricePaiseSnapshot = null
        sub.currencySnapshot = null
        sub.currentPeriodStart = null
        sub.currentPeriodEnd = null
        await sub.useTransaction(trx).save()
      }

      await AuditService.log({
        actorId,
        action: 'pricing.trial.revoke',
        entityType: 'company_trial',
        entityId: trial.id,
        metadata: { companyId: trial.companyId, reason: note },
      })

      await trial.load('plan')
      await trial.load('company')
      return serializeTrial(trial)
    })
  }

  /** Mark trial converted when paid subscription activates (Phase 6 hook). */
  public static async markConverted(companyId: number, actorId?: number) {
    return Database.transaction(async (trx) => {
      const trial = await CompanyTrial.query({ client: trx })
        .where('company_id', companyId)
        .where('status', 'active')
        .forUpdate()
        .first()
      if (!trial) return null

      trial.status = 'converted'
      trial.convertedAt = DateTime.utc()
      await trial.useTransaction(trx).save()

      const sub = await CompanySubscription.query({ client: trx })
        .where('company_id', companyId)
        .forUpdate()
        .first()
      if (sub) {
        sub.status = 'active'
        sub.billingSource = 'paid'
        sub.activeTrialId = null
        await sub.useTransaction(trx).save()
      }

      await AuditService.log({
        actorId: actorId ?? null,
        action: 'pricing.trial.convert',
        entityType: 'company_trial',
        entityId: trial.id,
        metadata: { companyId },
      })
      return trial
    })
  }

  public static async listAdmin(filters?: { status?: string; companyId?: number; page?: number }) {
    const page = Number(filters?.page || 1)
    const q = CompanyTrial.query()
      .preload('plan')
      .preload('company')
      .orderBy('created_at', 'desc')

    if (filters?.status) q.where('status', filters.status)
    if (filters?.companyId) q.where('company_id', filters.companyId)

    const result = await q.paginate(page, 30)
    return {
      data: result.all().map(serializeTrial),
      meta: {
        total: result.total,
        perPage: result.perPage,
        currentPage: result.currentPage,
        lastPage: result.lastPage,
      },
    }
  }

  public static async getCompanyBilling(companyId: number) {
    const sub = await this.syncCompanyAccess(companyId)
    await sub.load('plan')

    let trial: CompanyTrial | null = null
    if (sub.activeTrialId) {
      trial = await CompanyTrial.query()
        .where('id', sub.activeTrialId)
        .preload('plan')
        .first()
    }

    const settings = await TrialSettingsService.getPublic()
    const history = await CompanyTrial.query()
      .where('company_id', companyId)
      .preload('plan')
      .orderBy('created_at', 'desc')
      .limit(20)

    return {
      subscription: serializeSubscription(sub),
      activeTrial: trial ? serializeTrial(trial) : null,
      trialSettings: {
        trialsEnabled: settings.trialsEnabled,
        durationDays: settings.durationDays,
        planScope: settings.planScope,
        eligibilityPolicy: settings.eligibilityPolicy,
      },
      history: history.map(serializeTrial),
      expirationBehavior:
        'When the trial ends, access returns to Free. You will not be charged automatically.',
    }
  }

  public static async listEligiblePlansForCompany(companyId: number) {
    const settings = await TrialSettingsService.getOrCreate()

    // Always return public active plans with features so recruiters can compare entitlements.
    const plans = await BillingPlan.query()
      .where('is_active', true)
      .where('is_public', true)
      .whereNull('archived_at')
      .orderBy('display_order', 'asc')
      .orderBy('id', 'asc')

    const eligibleIds =
      settings.planScope === 'selected' ? await TrialSettingsService.getEligiblePlanIds() : null

    const planIds = plans.map((p) => p.id)
    const allFeatures = planIds.length
      ? await BillingPlanFeature.query()
          .whereIn('plan_id', planIds)
          .where('is_enabled', true)
          .preload('feature')
          .orderBy('display_order', 'asc')
      : []

    const featuresByPlan = new Map<number, BillingPlanFeature[]>()
    for (const f of allFeatures) {
      if (!f.feature?.isActive) continue
      const list = featuresByPlan.get(f.planId) ?? []
      list.push(f)
      featuresByPlan.set(f.planId, list)
    }

    const out: Record<string, unknown>[] = []
    for (const plan of plans) {
      const features = featuresByPlan.get(plan.id) ?? []

      const discount = await PricingDiscountService.activeForPlan(plan.id)
      const pricing = PricingDiscountService.priceForPlan(plan, discount)
      const isPaid = plan.pricePaise > 0

      let trialEligible = false
      let trialIneligibleReason: string | undefined
      if (!settings.trialsEnabled) {
        trialIneligibleReason = 'Trials are disabled'
      } else if (!isPaid) {
        trialIneligibleReason = 'Free plan — no trial needed'
      } else if (eligibleIds && !eligibleIds.includes(plan.id)) {
        trialIneligibleReason = 'Plan is not enabled for trials'
      } else {
        const ev = await this.evaluateEligibility(companyId, plan.id)
        trialEligible = ev.eligible
        trialIneligibleReason = ev.reason
      }

      out.push({
        ...serializeBillingPlan(plan, {
          features: features.filter((f) => f.feature?.isActive),
        }),
        activeDiscount: discount ? serializeDiscount(discount) : undefined,
        pricing: {
          listPricePaise: pricing.listPricePaise,
          listPrice: pricing.listPrice,
          payablePaise: pricing.payablePaise,
          payablePrice: pricing.payablePrice,
          planDiscountPaise: pricing.planDiscountPaise,
          hasDiscount: pricing.planDiscountPaise > 0,
          discountLabel: pricing.planDiscountLabel,
        },
        trialEligible,
        trialIneligibleReason,
      })
    }
    return out
  }
}
