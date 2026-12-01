import { apiClient } from './client'
import type { AuditLog, Company, ContentReport, Listing, Paginated, ReportSummary, User } from '@/types'

export async function listPendingCompanies(params?: {
  page?: number
  status?: 'pending' | 'verified' | 'rejected' | 'all' | string
}) {
  const { data } = await apiClient.get<Paginated<Company> | Company[]>('/admin/companies', { params })
  return data
}

export async function verifyCompany(id: number | string, payload: { status: string; notes?: string }) {
  const { data } = await apiClient.patch<Company>(`/admin/companies/${id}/verify`, payload)
  return data
}

export async function fetchReports(params?: {
  page?: number
  status?: string
  targetType?: string
}) {
  const { data } = await apiClient.get<Paginated<ContentReport>>('/admin/reports', { params })
  return data
}

export async function fetchReportSummary() {
  const { data } = await apiClient.get<ReportSummary[] | { data: ReportSummary[] }>('/admin/reports/summary')
  if (Array.isArray(data)) return data
  return data.data ?? []
}

export async function fetchAdminDashboard() {
  const { data } = await apiClient.get<{
    pendingCompanies: number
    openReports: number
    underReviewReports: number
    suspendedUsers: number
    publishedListings: number
    reportsByType: ReportSummary[]
  }>('/admin/dashboard')
  return data
}

export async function updateReport(
  id: number | string,
  payload: { status: string; adminNotes?: string },
) {
  const { data } = await apiClient.patch<ContentReport>(`/admin/reports/${id}`, payload)
  return data
}

export async function fetchAuditLogs(params?: {
  page?: number
  actionPrefix?: string
  entityType?: string
}) {
  const { data } = await apiClient.get<Paginated<AuditLog> | AuditLog[]>('/admin/audit-logs', { params })
  return data
}

export async function listUsers(params?: { page?: number; role?: string; status?: string }) {
  const { data } = await apiClient.get<Paginated<User> | User[]>('/admin/users', { params })
  return data
}

export async function updateUserStatus(id: number | string, status: string) {
  const { data } = await apiClient.patch<User>(`/admin/users/${id}/status`, { status })
  return data
}

export async function moderateListing(id: number | string, payload: { status: string; reason?: string }) {
  const { data } = await apiClient.patch<Listing>(`/admin/listings/${id}/moderate`, payload)
  return data
}
