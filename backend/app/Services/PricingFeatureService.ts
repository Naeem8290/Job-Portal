import BillingFeature, { FeatureValueType } from 'App/Models/BillingFeature'
import BillingPlan from 'App/Models/BillingPlan'
import BillingPlanFeature from 'App/Models/BillingPlanFeature'
import AuditService from 'App/Services/AuditService'

function badRequest(message: string): never {
  throw Object.assign(new Error(message), { status: 422 })
}

function notFound(message = 'Not found'): never {
  throw Object.assign(new Error(message), { status: 404 })
}

function normalizeKey(key: string) {
  return key
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80)
}

export function serializeFeature(feature: BillingFeature) {
  return {
    id: feature.id,
    key: feature.key,
    name: feature.name,
    description: feature.description ?? undefined,
    valueType: feature.valueType,
    periodUnit: feature.periodUnit ?? undefined,
    isActive: Boolean(feature.isActive),
    displayOrder: feature.displayOrder,
    isImplemented: Boolean(feature.isImplemented),
    createdAt: feature.createdAt?.toISO() ?? undefined,
    updatedAt: feature.updatedAt?.toISO() ?? undefined,
  }
}

export function serializePlanFeature(row: BillingPlanFeature) {
  return {
    id: row.id,
    planId: row.planId,
    featureId: row.featureId,
    isEnabled: Boolean(row.isEnabled),
    isUnlimited: Boolean(row.isUnlimited),
    limitValue: row.limitValue ?? undefined,
    displayOrder: row.displayOrder,
    feature: row.feature ? serializeFeature(row.feature) : undefined,
  }
}

export type FeaturePayload = {
  key?: string
  name?: string
  description?: string | null
  valueType?: FeatureValueType
  periodUnit?: string | null
  isActive?: boolean
  displayOrder?: number
  isImplemented?: boolean
}

export type PlanFeaturePayload = {
  featureId: number
  isEnabled?: boolean
  isUnlimited?: boolean
  limitValue?: number | null
  displayOrder?: number
}

export default class PricingFeatureService {
  public static async listFeatures(includeInactive = false) {
    const q = BillingFeature.query().orderBy('display_order', 'asc').orderBy('id', 'asc')
    if (!includeInactive) q.where('is_active', true)
    const rows = await q
    return rows.map(serializeFeature)
  }

  public static async createFeature(payload: FeaturePayload, actorId: number) {
    const name = String(payload.name || '').trim()
    if (!name) badRequest('name is required')
    const key = normalizeKey(String(payload.key || name))
    if (!key) badRequest('key is required')
    const valueType = payload.valueType || 'boolean'
    if (!['boolean', 'limit', 'period_limit'].includes(valueType)) {
      badRequest('valueType must be boolean, limit, or period_limit')
    }
    if (valueType === 'period_limit' && !payload.periodUnit) {
      badRequest('periodUnit is required for period_limit features')
    }
    const exists = await BillingFeature.query().where('key', key).first()
    if (exists) badRequest('key already exists')

    const feature = await BillingFeature.create({
      key,
      name,
      description: payload.description?.trim() || null,
      valueType,
      periodUnit: valueType === 'period_limit' ? String(payload.periodUnit).trim() : null,
      isActive: payload.isActive !== false,
      displayOrder: Number(payload.displayOrder ?? 0) || 0,
      isImplemented: Boolean(payload.isImplemented),
    })

    await AuditService.log({
      actorId,
      action: 'pricing.feature.create',
      entityType: 'billing_feature',
      entityId: feature.id,
      metadata: { key: feature.key },
    })

    return serializeFeature(feature)
  }

  public static async updateFeature(id: number, payload: FeaturePayload, actorId: number) {
    const feature = await BillingFeature.find(id)
    if (!feature) notFound('Feature not found')

    if (payload.name !== undefined) {
      const name = String(payload.name).trim()
      if (!name) badRequest('name is required')
      feature.name = name
    }
    if (payload.key !== undefined) {
      const key = normalizeKey(String(payload.key))
      if (!key) badRequest('key is required')
      const exists = await BillingFeature.query().where('key', key).whereNot('id', feature.id).first()
      if (exists) badRequest('key already exists')
      feature.key = key
    }
    if (payload.description !== undefined) feature.description = payload.description?.trim() || null
    if (payload.valueType !== undefined) {
      if (!['boolean', 'limit', 'period_limit'].includes(payload.valueType)) {
        badRequest('valueType must be boolean, limit, or period_limit')
      }
      feature.valueType = payload.valueType
    }
    if (payload.periodUnit !== undefined) {
      feature.periodUnit = payload.periodUnit ? String(payload.periodUnit).trim() : null
    }
    if (feature.valueType === 'period_limit' && !feature.periodUnit) {
      badRequest('periodUnit is required for period_limit features')
    }
    if (payload.isActive !== undefined) feature.isActive = Boolean(payload.isActive)
    if (payload.displayOrder !== undefined) feature.displayOrder = Number(payload.displayOrder) || 0
    if (payload.isImplemented !== undefined) feature.isImplemented = Boolean(payload.isImplemented)

    await feature.save()
    await AuditService.log({
      actorId,
      action: 'pricing.feature.update',
      entityType: 'billing_feature',
      entityId: feature.id,
      metadata: { key: feature.key },
    })
    return serializeFeature(feature)
  }

  public static async listPlanFeatures(planId: number) {
    const plan = await BillingPlan.find(planId)
    if (!plan) notFound('Plan not found')
    const rows = await BillingPlanFeature.query()
      .where('plan_id', planId)
      .preload('feature')
      .orderBy('display_order', 'asc')
      .orderBy('id', 'asc')
    return rows.map(serializePlanFeature)
  }

  public static async upsertPlanFeature(planId: number, payload: PlanFeaturePayload, actorId: number) {
    const plan = await BillingPlan.find(planId)
    if (!plan) notFound('Plan not found')
    if (plan.archivedAt) badRequest('Cannot configure features on an archived plan')

    const feature = await BillingFeature.find(payload.featureId)
    if (!feature || !feature.isActive) badRequest('Feature not found or inactive')

    let row = await BillingPlanFeature.query()
      .where('plan_id', planId)
      .where('feature_id', feature.id)
      .first()

    if (!row) {
      row = new BillingPlanFeature()
      row.planId = planId
      row.featureId = feature.id
    }

    row.isEnabled = payload.isEnabled !== false
    row.isUnlimited = Boolean(payload.isUnlimited)
    if (feature.valueType === 'boolean') {
      row.isUnlimited = true
      row.limitValue = null
    } else if (row.isUnlimited) {
      row.limitValue = null
    } else {
      const limit = payload.limitValue
      if (limit === undefined || limit === null || Number(limit) < 0) {
        badRequest('limitValue is required when not unlimited')
      }
      row.limitValue = Number(limit)
    }
    if (payload.displayOrder !== undefined) row.displayOrder = Number(payload.displayOrder) || 0

    await row.save()
    await row.load('feature')

    await AuditService.log({
      actorId,
      action: 'pricing.plan_feature.upsert',
      entityType: 'billing_plan',
      entityId: planId,
      metadata: { featureId: feature.id, key: feature.key, isEnabled: row.isEnabled },
    })

    return serializePlanFeature(row)
  }

  public static async removePlanFeature(planId: number, featureId: number, actorId: number) {
    const row = await BillingPlanFeature.query()
      .where('plan_id', planId)
      .where('feature_id', featureId)
      .first()
    if (!row) notFound('Plan feature not found')
    await row.delete()
    await AuditService.log({
      actorId,
      action: 'pricing.plan_feature.remove',
      entityType: 'billing_plan',
      entityId: planId,
      metadata: { featureId },
    })
    return { ok: true }
  }
}
