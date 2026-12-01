import BillingFeature from 'App/Models/BillingFeature'
import BillingPlanFeature from 'App/Models/BillingPlanFeature'
import TrialService from 'App/Services/TrialService'

export type EntitlementResult = {
  key: string
  allowed: boolean
  isUnlimited: boolean
  limit: number | null
  remaining: number | null
  reason?: string
  implemented: boolean
  planId?: number
  accessSource?: 'free' | 'trial' | 'paid' | 'none'
}

/**
 * Central entitlement checks. Only keys marked is_implemented are enforceable.
 * Resolves company access via subscription/trial (expiry verified on read).
 */
export default class EntitlementService {
  public static async getPlanFeature(planId: number, featureKey: string) {
    const feature = await BillingFeature.query().where('key', featureKey).first()
    if (!feature || !feature.isActive) return null
    const row = await BillingPlanFeature.query()
      .where('plan_id', planId)
      .where('feature_id', feature.id)
      .preload('feature')
      .first()
    return row
  }

  public static async resolveCompanyPlan(companyId: number) {
    const sub = await TrialService.syncCompanyAccess(companyId)
    if (sub.status === 'trial' || sub.status === 'active') {
      return {
        planId: sub.planId,
        accessSource: (sub.status === 'trial' ? 'trial' : 'paid') as 'trial' | 'paid',
        subscription: sub,
      }
    }
    return {
      planId: null as number | null,
      accessSource: 'free' as const,
      subscription: sub,
    }
  }

  public static async checkPlanEntitlement(
    planId: number,
    featureKey: string,
    usageCount = 0
  ): Promise<EntitlementResult> {
    const feature = await BillingFeature.query().where('key', featureKey).first()
    if (!feature || !feature.isActive) {
      return {
        key: featureKey,
        allowed: false,
        isUnlimited: false,
        limit: null,
        remaining: null,
        reason: 'Unknown or inactive feature',
        implemented: false,
        planId,
      }
    }

    if (!feature.isImplemented) {
      return {
        key: featureKey,
        allowed: false,
        isUnlimited: false,
        limit: null,
        remaining: null,
        reason: 'Feature is not implemented in the application',
        implemented: false,
        planId,
      }
    }

    const row = await BillingPlanFeature.query()
      .where('plan_id', planId)
      .where('feature_id', feature.id)
      .first()

    if (!row || !row.isEnabled) {
      return {
        key: featureKey,
        allowed: false,
        isUnlimited: false,
        limit: null,
        remaining: null,
        reason: 'Not included in plan',
        implemented: true,
        planId,
      }
    }

    if (feature.valueType === 'boolean' || row.isUnlimited) {
      return {
        key: featureKey,
        allowed: true,
        isUnlimited: true,
        limit: null,
        remaining: null,
        implemented: true,
        planId,
      }
    }

    const limit = row.limitValue ?? 0
    const remaining = Math.max(0, limit - usageCount)
    return {
      key: featureKey,
      allowed: usageCount < limit,
      isUnlimited: false,
      limit,
      remaining,
      reason: usageCount < limit ? undefined : 'Limit reached',
      implemented: true,
      planId,
    }
  }

  public static async checkCompanyEntitlement(
    companyId: number,
    featureKey: string,
    usageCount = 0
  ): Promise<EntitlementResult> {
    const resolved = await this.resolveCompanyPlan(companyId)
    if (!resolved.planId) {
      return {
        key: featureKey,
        allowed: false,
        isUnlimited: false,
        limit: null,
        remaining: null,
        reason: 'No active paid plan or trial',
        implemented: true,
        accessSource: 'free',
      }
    }

    const result = await this.checkPlanEntitlement(resolved.planId, featureKey, usageCount)
    return { ...result, accessSource: resolved.accessSource }
  }

  public static async assertPlanEntitlement(planId: number, featureKey: string, usageCount = 0) {
    const result = await this.checkPlanEntitlement(planId, featureKey, usageCount)
    if (!result.allowed) {
      throw Object.assign(new Error(result.reason || 'Not allowed by plan'), {
        status: 403,
        entitlement: result,
      })
    }
    return result
  }

  public static async assertCompanyEntitlement(
    companyId: number,
    featureKey: string,
    usageCount = 0
  ) {
    const result = await this.checkCompanyEntitlement(companyId, featureKey, usageCount)
    if (!result.allowed) {
      throw Object.assign(new Error(result.reason || 'Not allowed by plan'), {
        status: 403,
        entitlement: result,
      })
    }
    return result
  }
}
