import { apiClient } from './client'
import type { ContentReport } from '@/types'

export const REPORT_REASON_OPTIONS = [
  { value: 'fake_listing', label: 'Fake listing' },
  { value: 'misleading_information', label: 'Misleading information' },
  { value: 'suspicious_company', label: 'Suspicious company' },
  { value: 'inappropriate_content', label: 'Inappropriate content' },
  { value: 'duplicate_listing', label: 'Duplicate listing' },
  { value: 'other', label: 'Other' },
] as const

export async function createReport(payload: {
  targetType: 'listing' | 'company'
  targetId: number
  reason: string
  description?: string
}) {
  const { data } = await apiClient.post<ContentReport>('/reports', payload)
  return data
}
