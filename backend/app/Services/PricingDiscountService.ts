import { DateTime } from 'luxon'
import BillingPlan from 'App/Models/BillingPlan'
import BillingPlanDiscount from 'App/Models/BillingPlanDiscount'
import AuditService from 'App/Services/AuditService'
import { applyDiscountPaise, calculatePayable, majorToPaise } from 'App/Helpers/money'

function badRequest(message: string): never {
  throw Object.assign(new Error(message), { status: 422 })
}

function notFound(message = 'Not found'): never {
  throw Object.assign(new Error(message), { status: 404 })
}

function parseDate(value: string | null | undefined, field: string) {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  const dt = DateTime.fromISO(value)
  if (!dt.isValid) badRequest(`Invalid ${field}`)
  return dt
}

export function isDiscountActive(d: BillingPlanDiscount, now = DateTime.utc()) {
  if (!d.isEnabled) return false
  if (d.startsAt && d.startsAt > now) return false
  if (d.endsAt && d.endsAt < now) return false
  return true
}

export function serializeDiscount(d: BillingPlanDiscount) {
  return {
    id: d.id,
    planId: d.planId,
    label: d.label,
    discountType: d.discountType,
    discountValue: d.discountValue,
    /** For fixed type, major units helper for admin forms. */
    discountMajor:
      d.discountType === 'fixed' ? d.discountValue / 100 : d.discountValue,
    minDiscountPaise: d.minDiscountPaise ?? undefined,
    maxDiscountPaise: d.maxDiscountPaise ?? undefined,
    isEnabled: d.isEnabled,
    startsAt: d.startsAt?.toISO() ?? undefined,
    endsAt: d.endsAt?.toISO() ?? undefined,
    isActiveNow: isDiscountActive(d),
    createdAt: d.createdAt?.toISO() ?? undefined,
    updatedAt: d.updatedAt?.toISO() ?? undefined,
  }
}

export type DiscountPayload = {
  planId?: number
  label?: string
  discountType?: 'percentage' | 'fixed'
  discountValue?: number
  /** Major units when type=fixed; percent when type=percentage */
  discountMajor?: number
  minDiscountPaise?: number | null
  maxDiscountPaise?: number | null
  minDiscountMajor?: number | null
  maxDiscountMajor?: number | null
  isEnabled?: boolean
  startsAt?: string | null
  endsAt?: string | null
}

function resolveDiscountValue(payload: DiscountPayload, type: 'percentage' | 'fixed') {
  if (payload.discountValue !== undefined) {
    const n = Number(payload.discountValue)
    if (!Number.isFinite(n) || n < 0) badRequest('discountValue is invalid')
    if (type === 'percentage' && n > 100) badRequest('Percentage must be 0–100')
    return Math.floor(n)
  }
  if (payload.discountMajor !== undefined) {
    const n = Number(payload.discountMajor)
    if (!Number.isFinite(n) || n < 0) badRequest('discountMajor is invalid')
    if (type === 'percentage') {
      if (n > 100) badRequest('Percentage must be 0–100')
      return Math.floor(n)
    }
    return majorToPaise(n)
  }
  return undefined
}

export default class PricingDiscountService {
  public static async list(planId?: number) {
    const q = BillingPlanDiscount.query().orderBy('id', 'desc')
    if (planId) q.where('plan_id', planId)
    const rows = await q
    return rows.map(serializeDiscount)
  }

  public static async activeForPlan(planId: number) {
    const rows = await BillingPlanDiscount.query()
      .where('plan_id', planId)
      .where('is_enabled', true)
      .orderBy('id', 'desc')
    return rows.find((d) => isDiscountActive(d)) || null
  }

  public static priceForPlan(plan: BillingPlan, discount: BillingPlanDiscount | null) {
    return calculatePayable({
      currency: plan.currency,
      listPricePaise: plan.pricePaise,
      planDiscount: discount
        ? {
            label: discount.label,
            discountType: discount.discountType,
            discountValue: discount.discountValue,
            minDiscountPaise: discount.minDiscountPaise,
            maxDiscountPaise: discount.maxDiscountPaise,
          }
        : null,
    })
  }

  public static async create(payload: DiscountPayload, actorId: number) {
    const planId = Number(payload.planId)
    if (!planId) badRequest('planId is required')
    const plan = await BillingPlan.find(planId)
    if (!plan) notFound('Plan not found')

    const label = String(payload.label || '').trim()
    if (!label) badRequest('label is required')
    const discountType = payload.discountType
    if (discountType !== 'percentage' && discountType !== 'fixed') {
      badRequest('discountType must be percentage or fixed')
    }
    const discountValue = resolveDiscountValue(payload, discountType)
    if (discountValue === undefined) badRequest('discountValue is required')

    // Validate cannot exceed price for fixed
    if (discountType === 'fixed') {
      applyDiscountPaise({
        amountPaise: plan.pricePaise,
        discountType,
        discountValue,
      })
    }

    const minDiscountPaise =
      payload.minDiscountPaise !== undefined
        ? payload.minDiscountPaise
        : payload.minDiscountMajor != null
          ? majorToPaise(Number(payload.minDiscountMajor))
          : null
    const maxDiscountPaise =
      payload.maxDiscountPaise !== undefined
        ? payload.maxDiscountPaise
        : payload.maxDiscountMajor != null
          ? majorToPaise(Number(payload.maxDiscountMajor))
          : null

    const startsAt = parseDate(payload.startsAt, 'startsAt')
    const endsAt = parseDate(payload.endsAt, 'endsAt')
    if (startsAt && endsAt && endsAt < startsAt) badRequest('endsAt must be after startsAt')

    const row = await BillingPlanDiscount.create({
      planId,
      label,
      discountType,
      discountValue,
      minDiscountPaise: minDiscountPaise ?? null,
      maxDiscountPaise: maxDiscountPaise ?? null,
      isEnabled: payload.isEnabled !== false,
      startsAt: startsAt === undefined ? null : startsAt,
      endsAt: endsAt === undefined ? null : endsAt,
    })

    await AuditService.log({
      actorId,
      action: 'pricing.discount.create',
      entityType: 'billing_plan_discount',
      entityId: row.id,
      metadata: { planId, label, discountType, discountValue },
    })

    return serializeDiscount(row)
  }

  public static async update(id: number, payload: DiscountPayload, actorId: number) {
    const row = await BillingPlanDiscount.find(id)
    if (!row) notFound('Discount not found')

    if (payload.label !== undefined) {
      const label = String(payload.label).trim()
      if (!label) badRequest('label is required')
      row.label = label
    }
    if (payload.discountType !== undefined) {
      if (payload.discountType !== 'percentage' && payload.discountType !== 'fixed') {
        badRequest('discountType must be percentage or fixed')
      }
      row.discountType = payload.discountType
    }
    const discountValue = resolveDiscountValue(payload, row.discountType)
    if (discountValue !== undefined) row.discountValue = discountValue

    if (payload.minDiscountPaise !== undefined) row.minDiscountPaise = payload.minDiscountPaise
    else if (payload.minDiscountMajor !== undefined) {
      row.minDiscountPaise =
        payload.minDiscountMajor == null ? null : majorToPaise(Number(payload.minDiscountMajor))
    }
    if (payload.maxDiscountPaise !== undefined) row.maxDiscountPaise = payload.maxDiscountPaise
    else if (payload.maxDiscountMajor !== undefined) {
      row.maxDiscountPaise =
        payload.maxDiscountMajor == null ? null : majorToPaise(Number(payload.maxDiscountMajor))
    }
    if (payload.isEnabled !== undefined) row.isEnabled = Boolean(payload.isEnabled)
    if (payload.startsAt !== undefined) row.startsAt = parseDate(payload.startsAt, 'startsAt') ?? null
    if (payload.endsAt !== undefined) row.endsAt = parseDate(payload.endsAt, 'endsAt') ?? null
    if (row.startsAt && row.endsAt && row.endsAt < row.startsAt) {
      badRequest('endsAt must be after startsAt')
    }

    await row.save()
    await AuditService.log({
      actorId,
      action: 'pricing.discount.update',
      entityType: 'billing_plan_discount',
      entityId: row.id,
      metadata: { planId: row.planId },
    })
    return serializeDiscount(row)
  }

  public static async destroy(id: number, actorId: number) {
    const row = await BillingPlanDiscount.find(id)
    if (!row) notFound('Discount not found')
    const planId = row.planId
    await row.delete()
    await AuditService.log({
      actorId,
      action: 'pricing.discount.delete',
      entityType: 'billing_plan_discount',
      entityId: id,
      metadata: { planId },
    })
    return { ok: true }
  }
}
