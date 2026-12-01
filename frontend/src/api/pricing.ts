import { apiClient } from './client'
import type {
  BillingFeature,
  BillingPlan,
  BillingPlanDiscount,
  BillingPlanFeature,
  BillingPlanPayload,
  FeatureValueType,
} from '@/types'

export async function fetchPublicPlans() {
  const { data } = await apiClient.get<{ data: BillingPlan[] }>('/pricing/plans')
  return data.data ?? []
}

export async function fetchPublicTrialInfo() {
  const { data } = await apiClient.get<{
    trialsEnabled: boolean
    durationDays: number
    planScope: 'all_paid' | 'selected'
    eligiblePlanIds: number[]
  }>('/pricing/trial-info')
  return data
}

export async function fetchAdminPlans(params?: { includeArchived?: boolean }) {
  const { data } = await apiClient.get<{ data: BillingPlan[] }>('/admin/pricing/plans', { params })
  return data.data ?? []
}

export async function fetchAdminPlan(id: number | string) {
  const { data } = await apiClient.get<BillingPlan>(`/admin/pricing/plans/${id}`)
  return data
}

export async function createAdminPlan(payload: BillingPlanPayload) {
  const { data } = await apiClient.post<BillingPlan>('/admin/pricing/plans', payload)
  return data
}

export async function updateAdminPlan(id: number | string, payload: Partial<BillingPlanPayload>) {
  const { data } = await apiClient.patch<BillingPlan>(`/admin/pricing/plans/${id}`, payload)
  return data
}

export async function archiveAdminPlan(id: number | string) {
  const { data } = await apiClient.post<BillingPlan>(`/admin/pricing/plans/${id}/archive`)
  return data
}

export async function restoreAdminPlan(id: number | string) {
  const { data } = await apiClient.post<BillingPlan>(`/admin/pricing/plans/${id}/restore`)
  return data
}

export async function fetchAdminFeatures(params?: { includeInactive?: boolean }) {
  const { data } = await apiClient.get<{ data: BillingFeature[] }>('/admin/pricing/features', { params })
  return data.data ?? []
}

export async function createAdminFeature(payload: {
  key?: string
  name: string
  description?: string | null
  valueType: FeatureValueType
  periodUnit?: string | null
  isActive?: boolean
  displayOrder?: number
  isImplemented?: boolean
}) {
  const { data } = await apiClient.post<BillingFeature>('/admin/pricing/features', payload)
  return data
}

export async function updateAdminFeature(
  id: number | string,
  payload: Partial<{
    key: string
    name: string
    description: string | null
    valueType: FeatureValueType
    periodUnit: string | null
    isActive: boolean
    displayOrder: number
    isImplemented: boolean
  }>,
) {
  const { data } = await apiClient.patch<BillingFeature>(`/admin/pricing/features/${id}`, payload)
  return data
}

export async function fetchPlanFeatures(planId: number | string) {
  const { data } = await apiClient.get<{ data: BillingPlanFeature[] }>(
    `/admin/pricing/plans/${planId}/features`,
  )
  return data.data ?? []
}

export async function upsertPlanFeature(
  planId: number | string,
  payload: {
    featureId: number | string
    isEnabled?: boolean
    isUnlimited?: boolean
    limitValue?: number | null
    displayOrder?: number
  },
) {
  const { data } = await apiClient.put<BillingPlanFeature>(
    `/admin/pricing/plans/${planId}/features`,
    payload,
  )
  return data
}

export async function removePlanFeature(planId: number | string, featureId: number | string) {
  const { data } = await apiClient.delete<{ ok: boolean }>(
    `/admin/pricing/plans/${planId}/features/${featureId}`,
  )
  return data
}

export async function fetchAdminDiscounts(params?: { planId?: number | string }) {
  const { data } = await apiClient.get<{ data: BillingPlanDiscount[] }>(
    '/admin/pricing/discounts',
    { params },
  )
  return data.data ?? []
}

export async function createAdminDiscount(payload: {
  planId: number | string
  label: string
  discountType: 'percentage' | 'fixed'
  discountMajor: number
  minDiscountMajor?: number | null
  maxDiscountMajor?: number | null
  isEnabled?: boolean
  startsAt?: string | null
  endsAt?: string | null
}) {
  const { data } = await apiClient.post<BillingPlanDiscount>('/admin/pricing/discounts', payload)
  return data
}

export async function updateAdminDiscount(
  id: number | string,
  payload: Partial<{
    label: string
    discountType: 'percentage' | 'fixed'
    discountMajor: number
    minDiscountMajor: number | null
    maxDiscountMajor: number | null
    isEnabled: boolean
    startsAt: string | null
    endsAt: string | null
  }>,
) {
  const { data } = await apiClient.patch<BillingPlanDiscount>(
    `/admin/pricing/discounts/${id}`,
    payload,
  )
  return data
}

export async function deleteAdminDiscount(id: number | string) {
  const { data } = await apiClient.delete<{ ok: boolean }>(`/admin/pricing/discounts/${id}`)
  return data
}

export type TrialSettings = {
  trialsEnabled: boolean
  durationDays: number
  planScope: 'all_paid' | 'selected'
  eligibilityPolicy: 'one_per_company' | 'one_per_plan'
  eligiblePlanIds: number[]
  updatedAt?: string
}

export type CompanyTrial = {
  id: number | string
  companyId: number | string
  planId: number | string
  status: 'active' | 'expired' | 'revoked' | 'converted'
  durationDays: number
  startsAt: string
  endsAt: string
  remainingDays?: number
  reason?: string
  isAdminGrant?: boolean
  plan?: BillingPlan
  company?: { id: number | string; name: string; slug: string }
}

export async function fetchTrialSettings() {
  const { data } = await apiClient.get<TrialSettings>('/admin/pricing/trial-settings')
  return data
}

export async function updateTrialSettings(payload: Partial<TrialSettings>) {
  const { data } = await apiClient.patch<TrialSettings>('/admin/pricing/trial-settings', payload)
  return data
}

export async function fetchAdminTrials(params?: {
  status?: string
  companyId?: number | string
  page?: number
}) {
  const { data } = await apiClient.get<{ data: CompanyTrial[]; meta?: Record<string, number> }>(
    '/admin/pricing/trials',
    { params },
  )
  return data
}

export async function grantAdminTrial(payload: {
  companyId: number | string
  planId: number | string
  reason: string
  durationDays?: number
}) {
  const { data } = await apiClient.post<CompanyTrial>('/admin/pricing/trials/grant', payload)
  return data
}

export async function revokeAdminTrial(id: number | string, reason: string) {
  const { data } = await apiClient.post<CompanyTrial>(`/admin/pricing/trials/${id}/revoke`, {
    reason,
  })
  return data
}

export async function fetchRecruiterBilling() {
  const { data } = await apiClient.get<{
    subscription: {
      id: number | string
      status: string
      billingSource: string
      planId?: number | string
      planNameSnapshot?: string
      currentPeriodEnd?: string
      plan?: BillingPlan
    }
    activeTrial: CompanyTrial | null
    trialSettings: {
      trialsEnabled: boolean
      durationDays: number
      planScope: string
      eligibilityPolicy: string
    }
    history: CompanyTrial[]
    expirationBehavior: string
  }>('/recruiter/billing')
  return data
}

export async function fetchRecruiterTrialPlans() {
  const { data } = await apiClient.get<{
    data: Array<BillingPlan & { trialEligible: boolean; trialIneligibleReason?: string }>
  }>('/recruiter/billing/trial-plans')
  return data.data ?? []
}

export async function startRecruiterTrial(planId: number | string) {
  const { data } = await apiClient.post<{
    trial: CompanyTrial
    subscription: { id: number | string; status: string; planId?: number | string }
  }>('/recruiter/billing/trials', { planId })
  return data
}
