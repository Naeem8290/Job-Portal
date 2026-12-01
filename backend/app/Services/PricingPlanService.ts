import { DateTime } from 'luxon'
import BillingPlan, { BillingInterval, CustomIntervalUnit } from 'App/Models/BillingPlan'
import BillingPlanFeature from 'App/Models/BillingPlanFeature'
import AuditService from 'App/Services/AuditService'
import { serializePlanFeature } from 'App/Services/PricingFeatureService'
import PricingDiscountService from 'App/Services/PricingDiscountService'
import { serializeDiscount } from 'App/Services/PricingDiscountService'

function badRequest(message: string): never {
  throw Object.assign(new Error(message), { status: 422 })
}

function notFound(message = 'Plan not found'): never {
  throw Object.assign(new Error(message), { status: 404 })
}

export type PlanPayload = {
  name?: string
  code?: string
  description?: string | null
  isActive?: boolean
  displayOrder?: number
  billingInterval?: BillingInterval
  customIntervalCount?: number | null
  customIntervalUnit?: CustomIntervalUnit | null
  currency?: string
  /** Major currency units (e.g. rupees). Converted to paise server-side. */
  price?: number
  pricePaise?: number
  isPublic?: boolean
  isFeatured?: boolean
  isRecommended?: boolean
  effectiveFrom?: string | null
  effectiveUntil?: string | null
}

function normalizeCode(code: string) {
  return code
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80)
}

function parseDate(value: string | null | undefined, field: string) {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  const dt = DateTime.fromISO(value)
  if (!dt.isValid) badRequest(`Invalid ${field}`)
  return dt
}

function toPaise(payload: PlanPayload) {
  if (payload.pricePaise !== undefined) {
    const n = Number(payload.pricePaise)
    if (!Number.isInteger(n) || n < 0) badRequest('pricePaise must be a non-negative integer')
    return n
  }
  if (payload.price !== undefined) {
    const n = Number(payload.price)
    if (!Number.isFinite(n) || n < 0) badRequest('price must be a non-negative number')
    return Math.round(n * 100)
  }
  return undefined
}

function validateInterval(payload: PlanPayload, existing?: BillingPlan) {
  const interval = payload.billingInterval ?? existing?.billingInterval ?? 'monthly'
  if (!['monthly', 'yearly', 'custom'].includes(interval)) {
    badRequest('billingInterval must be monthly, yearly, or custom')
  }
  if (interval === 'custom') {
    const count = payload.customIntervalCount ?? existing?.customIntervalCount
    const unit = payload.customIntervalUnit ?? existing?.customIntervalUnit
    if (!count || count < 1) badRequest('customIntervalCount is required for custom billing')
    if (!unit || !['day', 'week', 'month', 'year'].includes(unit)) {
      badRequest('customIntervalUnit must be day, week, month, or year')
    }
  }
  return interval as BillingInterval
}

export function serializeBillingPlan(
  plan: BillingPlan,
  extras?: {
    features?: BillingPlanFeature[]
    includePricing?: boolean
  }
) {
  const base: Record<string, unknown> = {
    id: plan.id,
    name: plan.name,
    code: plan.code,
    description: plan.description ?? undefined,
    isActive: Boolean(plan.isActive),
    displayOrder: plan.displayOrder,
    billingInterval: plan.billingInterval,
    customIntervalCount: plan.customIntervalCount ?? undefined,
    customIntervalUnit: plan.customIntervalUnit ?? undefined,
    currency: plan.currency,
    pricePaise: plan.pricePaise,
    price: plan.pricePaise / 100,
    isPublic: Boolean(plan.isPublic),
    isFeatured: Boolean(plan.isFeatured),
    isRecommended: Boolean(plan.isRecommended),
    effectiveFrom: plan.effectiveFrom?.toISO() ?? undefined,
    effectiveUntil: plan.effectiveUntil?.toISO() ?? undefined,
    archivedAt: plan.archivedAt?.toISO() ?? undefined,
    createdAt: plan.createdAt?.toISO() ?? undefined,
    updatedAt: plan.updatedAt?.toISO() ?? undefined,
    features: extras?.features?.map(serializePlanFeature),
  }
  return base
}

async function withPublicPricing(plan: BillingPlan, features: BillingPlanFeature[]) {
  const discount = await PricingDiscountService.activeForPlan(plan.id)
  const pricing = PricingDiscountService.priceForPlan(plan, discount)
  return {
    ...serializeBillingPlan(plan, { features }),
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
  }
}

function isCurrentlyEffective(plan: BillingPlan, now = DateTime.utc()) {
  if (plan.effectiveFrom && plan.effectiveFrom > now) return false
  if (plan.effectiveUntil && plan.effectiveUntil < now) return false
  return true
}

export default class PricingPlanService {
  public static async listPublic() {
    const plans = await BillingPlan.query()
      .where('is_active', true)
      .where('is_public', true)
      .whereNull('archived_at')
      .orderBy('display_order', 'asc')
      .orderBy('id', 'asc')

    const effective = plans.filter((p) => isCurrentlyEffective(p))
    if (!effective.length) return []

    const planIds = effective.map((p) => p.id)
    const allFeatures = await BillingPlanFeature.query()
      .whereIn('plan_id', planIds)
      .where('is_enabled', true)
      .preload('feature')
      .orderBy('display_order', 'asc')

    const featuresByPlan = new Map<number, BillingPlanFeature[]>()
    for (const f of allFeatures) {
      if (!f.feature?.isActive) continue
      const list = featuresByPlan.get(f.planId) ?? []
      list.push(f)
      featuresByPlan.set(f.planId, list)
    }

    return Promise.all(
      effective.map((plan) => withPublicPricing(plan, featuresByPlan.get(plan.id) ?? []))
    )
  }

  public static async listAdmin(filters?: { includeArchived?: boolean }) {
    const q = BillingPlan.query().orderBy('display_order', 'asc').orderBy('id', 'asc')
    if (!filters?.includeArchived) q.whereNull('archived_at')
    const plans = await q
    return plans.map((plan) => serializeBillingPlan(plan))
  }

  public static async getAdmin(id: number) {
    const plan = await BillingPlan.find(id)
    if (!plan) notFound()
    return serializeBillingPlan(plan)
  }

  public static async create(payload: PlanPayload, actorId: number) {
    const name = String(payload.name || '').trim()
    if (!name) badRequest('name is required')
    const code = normalizeCode(String(payload.code || name))
    if (!code) badRequest('code is required')

    const exists = await BillingPlan.query().where('code', code).first()
    if (exists) badRequest('code already exists')

    const billingInterval = validateInterval(payload)
    const pricePaise = toPaise(payload)
    if (pricePaise === undefined) badRequest('price is required')

    const currency = String(payload.currency || 'INR')
      .trim()
      .toUpperCase()
      .slice(0, 3)
    if (currency.length !== 3) badRequest('currency must be a 3-letter code')

    const effectiveFrom = parseDate(payload.effectiveFrom, 'effectiveFrom')
    const effectiveUntil = parseDate(payload.effectiveUntil, 'effectiveUntil')
    if (effectiveFrom && effectiveUntil && effectiveUntil < effectiveFrom) {
      badRequest('effectiveUntil must be after effectiveFrom')
    }

    const plan = await BillingPlan.create({
      name,
      code,
      description: payload.description?.trim() || null,
      isActive: payload.isActive !== false,
      displayOrder: Number(payload.displayOrder ?? 0) || 0,
      billingInterval,
      customIntervalCount: billingInterval === 'custom' ? Number(payload.customIntervalCount) : null,
      customIntervalUnit: billingInterval === 'custom' ? payload.customIntervalUnit! : null,
      currency,
      pricePaise,
      isPublic: payload.isPublic !== false,
      isFeatured: Boolean(payload.isFeatured),
      isRecommended: Boolean(payload.isRecommended),
      effectiveFrom: effectiveFrom === undefined ? null : effectiveFrom,
      effectiveUntil: effectiveUntil === undefined ? null : effectiveUntil,
      archivedAt: null,
    })

    await AuditService.log({
      actorId,
      action: 'pricing.plan.create',
      entityType: 'billing_plan',
      entityId: plan.id,
      metadata: { code: plan.code, pricePaise: plan.pricePaise },
    })

    return serializeBillingPlan(plan)
  }

  public static async update(id: number, payload: PlanPayload, actorId: number) {
    const plan = await BillingPlan.find(id)
    if (!plan) notFound()
    if (plan.archivedAt) badRequest('Archived plans cannot be edited. Restore first.')

    if (payload.name !== undefined) {
      const name = String(payload.name).trim()
      if (!name) badRequest('name is required')
      plan.name = name
    }

    if (payload.code !== undefined) {
      const code = normalizeCode(String(payload.code))
      if (!code) badRequest('code is required')
      const exists = await BillingPlan.query().where('code', code).whereNot('id', plan.id).first()
      if (exists) badRequest('code already exists')
      plan.code = code
    }

    if (payload.description !== undefined) {
      plan.description = payload.description?.trim() || null
    }
    if (payload.isActive !== undefined) plan.isActive = Boolean(payload.isActive)
    if (payload.displayOrder !== undefined) plan.displayOrder = Number(payload.displayOrder) || 0

    if (
      payload.billingInterval !== undefined ||
      payload.customIntervalCount !== undefined ||
      payload.customIntervalUnit !== undefined
    ) {
      const billingInterval = validateInterval(payload, plan)
      plan.billingInterval = billingInterval
      if (billingInterval === 'custom') {
        plan.customIntervalCount = Number(
          payload.customIntervalCount ?? plan.customIntervalCount ?? 1
        )
        plan.customIntervalUnit =
          payload.customIntervalUnit ?? plan.customIntervalUnit ?? 'month'
      } else {
        plan.customIntervalCount = null
        plan.customIntervalUnit = null
      }
    }

    if (payload.currency !== undefined) {
      const currency = String(payload.currency).trim().toUpperCase().slice(0, 3)
      if (currency.length !== 3) badRequest('currency must be a 3-letter code')
      plan.currency = currency
    }

    const pricePaise = toPaise(payload)
    if (pricePaise !== undefined) plan.pricePaise = pricePaise

    if (payload.isPublic !== undefined) plan.isPublic = Boolean(payload.isPublic)
    if (payload.isFeatured !== undefined) plan.isFeatured = Boolean(payload.isFeatured)
    if (payload.isRecommended !== undefined) plan.isRecommended = Boolean(payload.isRecommended)

    if (payload.effectiveFrom !== undefined) {
      plan.effectiveFrom = parseDate(payload.effectiveFrom, 'effectiveFrom') ?? null
    }
    if (payload.effectiveUntil !== undefined) {
      plan.effectiveUntil = parseDate(payload.effectiveUntil, 'effectiveUntil') ?? null
    }
    if (plan.effectiveFrom && plan.effectiveUntil && plan.effectiveUntil < plan.effectiveFrom) {
      badRequest('effectiveUntil must be after effectiveFrom')
    }

    await plan.save()

    await AuditService.log({
      actorId,
      action: 'pricing.plan.update',
      entityType: 'billing_plan',
      entityId: plan.id,
      metadata: { code: plan.code, pricePaise: plan.pricePaise },
    })

    return serializeBillingPlan(plan)
  }

  public static async archive(id: number, actorId: number) {
    const plan = await BillingPlan.find(id)
    if (!plan) notFound()
    if (plan.archivedAt) return serializeBillingPlan(plan)

    plan.archivedAt = DateTime.utc()
    plan.isActive = false
    await plan.save()

    await AuditService.log({
      actorId,
      action: 'pricing.plan.archive',
      entityType: 'billing_plan',
      entityId: plan.id,
      metadata: { code: plan.code },
    })

    return serializeBillingPlan(plan)
  }

  public static async restore(id: number, actorId: number) {
    const plan = await BillingPlan.find(id)
    if (!plan) notFound()
    plan.archivedAt = null
    plan.isActive = true
    await plan.save()

    await AuditService.log({
      actorId,
      action: 'pricing.plan.restore',
      entityType: 'billing_plan',
      entityId: plan.id,
      metadata: { code: plan.code },
    })

    return serializeBillingPlan(plan)
  }
}
