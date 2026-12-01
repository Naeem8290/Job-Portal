import { apiClient } from './client'
import type { Listing, Paginated } from '@/types'

export interface ListingQuery {
  page?: number
  perPage?: number
  search?: string
  location?: string
  workMode?: 'remote' | 'hybrid' | 'onsite' | string
  experienceMin?: number
  experienceMax?: number
  salaryMin?: number
  salaryMax?: number
  stipendMin?: number
  stipendMax?: number
  durationMonths?: number
  paid?: 'true' | 'false' | string
  postedWithin?: '1d' | '7d' | '30d' | string
  sortBy?: string
  sortOrder?: 'asc' | 'desc' | string
}

function cleanParams(params?: ListingQuery) {
  if (!params) return undefined
  const out: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    out[key] = value as string | number
  }
  return out
}

export async function fetchJobs(params?: ListingQuery) {
  const { data } = await apiClient.get<Paginated<Listing> | Listing[]>('/jobs', {
    params: cleanParams(params),
  })
  return data
}

export async function fetchJobBySlug(slug: string) {
  const { data } = await apiClient.get<Listing>(`/jobs/${slug}`)
  return data
}

export async function fetchRelatedJobs(slug: string, limit = 6) {
  const { data } = await apiClient.get<{ data: Listing[] }>(`/jobs/${slug}/related`, {
    params: { limit },
  })
  return data.data ?? []
}

export async function fetchInternships(params?: ListingQuery) {
  const { data } = await apiClient.get<Paginated<Listing> | Listing[]>('/internships', {
    params: cleanParams(params),
  })
  return data
}

export async function fetchInternshipBySlug(slug: string) {
  const { data } = await apiClient.get<Listing>(`/internships/${slug}`)
  return data
}

export async function fetchRelatedInternships(slug: string, limit = 6) {
  const { data } = await apiClient.get<{ data: Listing[] }>(`/internships/${slug}/related`, {
    params: { limit },
  })
  return data.data ?? []
}

export async function fetchListingsByIds(ids: Array<number | string>) {
  if (!ids.length) return [] as Listing[]
  const { data } = await apiClient.get<Paginated<Listing> | Listing[]>('/listings/batch', {
    params: { ids: ids.join(',') },
  })
  return Array.isArray(data) ? data : data.data ?? []
}
