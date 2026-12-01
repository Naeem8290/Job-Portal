import { apiClient } from './client'
import type { Company, Paginated } from '@/types'

export interface CompanyQuery {
  page?: number
  search?: string
}

export async function fetchCompanies(params?: CompanyQuery) {
  const { data } = await apiClient.get<Paginated<Company> | Company[]>('/companies', { params })
  return data
}

export async function fetchCompanyBySlug(slug: string) {
  const { data } = await apiClient.get<Company>(`/companies/${slug}`)
  return data
}

export async function fetchSkills() {
  const { data } = await apiClient.get<{ id: number | string; name: string }[] | { data: { id: number | string; name: string }[] }>('/skills')
  if (Array.isArray(data)) return data
  return data.data ?? []
}
