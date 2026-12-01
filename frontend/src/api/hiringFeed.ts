import { apiClient } from './client'
import type { HiringComment, HiringPost, HiringPostAnalytics, Paginated } from '@/types'

const VIEWER_KEY = 'hf_viewer_key'

export function getViewerKey() {
  if (typeof localStorage === 'undefined') return undefined
  let key = localStorage.getItem(VIEWER_KEY)
  if (!key) {
    key = crypto.randomUUID?.() || `v-${Date.now()}-${Math.random().toString(36).slice(2)}`
    localStorage.setItem(VIEWER_KEY, key)
  }
  return key
}

export type EngagementState = {
  likeCount: number
  commentCount: number
  saveCount: number
  likedByMe: boolean
  savedByMe: boolean
}

export type HiringPostPayload = {
  title: string
  hiringCompanyName: string
  description: string
  requiredSkills: string[]
  experienceMin: number
  experienceMax?: number | null
  location: string
  employmentType: string
  applicationMethod: string
  applicationUrl?: string | null
  applicationInstructions?: string | null
  salaryMin?: number | null
  salaryMax?: number | null
  salaryCurrency?: string
  workMode?: string | null
  openings?: number | null
  lastApplicationDate?: string | null
  contactName?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
}

export async function fetchHiringFeed(params?: Record<string, string | number | undefined>) {
  const { data } = await apiClient.get<Paginated<HiringPost>>('/hiring-feed', { params })
  return data
}

export async function fetchHiringPost(slug: string) {
  const { data } = await apiClient.get<HiringPost>(`/hiring-feed/${slug}`)
  return data
}

export async function fetchHiringPublisher(id: number | string, params?: { page?: number }) {
  const { data } = await apiClient.get<{
    publisher: { id: number | string; name: string }
    data: HiringPost[]
    meta?: Paginated<HiringPost>['meta']
  }>(`/hiring-feed/publishers/${id}`, { params })
  return data
}

export async function fetchMyHiringPosts(params?: { page?: number; status?: string }) {
  const { data } = await apiClient.get<Paginated<HiringPost>>('/hiring-feed/manage/posts', { params })
  return data
}

export async function fetchMyHiringPost(id: number | string) {
  const { data } = await apiClient.get<HiringPost>(`/hiring-feed/manage/posts/${id}`)
  return data
}

export async function createHiringPost(payload: HiringPostPayload) {
  const { data } = await apiClient.post<HiringPost>('/hiring-feed/manage/posts', payload)
  return data
}

export async function updateHiringPost(id: number | string, payload: HiringPostPayload) {
  const { data } = await apiClient.patch<HiringPost>(`/hiring-feed/manage/posts/${id}`, payload)
  return data
}

export async function submitHiringPost(id: number | string) {
  const { data } = await apiClient.post<HiringPost>(`/hiring-feed/manage/posts/${id}/submit`)
  return data
}

export async function closeHiringPost(id: number | string) {
  const { data } = await apiClient.post<HiringPost>(`/hiring-feed/manage/posts/${id}/close`)
  return data
}

export async function fetchAdminHiringPosts(params?: { page?: number; status?: string }) {
  const { data } = await apiClient.get<Paginated<HiringPost>>('/admin/hiring-posts', { params })
  return data
}

export async function fetchAdminHiringPost(id: number | string) {
  const { data } = await apiClient.get<HiringPost>(`/admin/hiring-posts/${id}`)
  return data
}

export async function approveHiringPost(id: number | string) {
  const { data } = await apiClient.post<HiringPost>(`/admin/hiring-posts/${id}/approve`)
  return data
}

export async function rejectHiringPost(id: number | string, reason: string) {
  const { data } = await apiClient.post<HiringPost>(`/admin/hiring-posts/${id}/reject`, { reason })
  return data
}

export async function trackHiringView(id: number | string) {
  const { data } = await apiClient.post(`/hiring-feed/${id}/view`, { viewerKey: getViewerKey() })
  return data
}

export async function trackHiringContactClick(id: number | string) {
  const { data } = await apiClient.post(`/hiring-feed/${id}/contact-click`, {
    viewerKey: getViewerKey(),
  })
  return data
}

export async function trackHiringShare(id: number | string) {
  const { data } = await apiClient.post(`/hiring-feed/${id}/share`, { viewerKey: getViewerKey() })
  return data
}

export async function likeHiringPost(id: number | string) {
  const { data } = await apiClient.post<EngagementState>(`/hiring-feed/${id}/like`)
  return data
}

export async function unlikeHiringPost(id: number | string) {
  const { data } = await apiClient.delete<EngagementState>(`/hiring-feed/${id}/like`)
  return data
}

export async function saveHiringPost(id: number | string) {
  const { data } = await apiClient.post<EngagementState>(`/hiring-feed/${id}/save`)
  return data
}

export async function unsaveHiringPost(id: number | string) {
  const { data } = await apiClient.delete<EngagementState>(`/hiring-feed/${id}/save`)
  return data
}

export async function fetchSavedHiringPosts(params?: { page?: number }) {
  const { data } = await apiClient.get<Paginated<HiringPost>>('/hiring-feed/saved', { params })
  return data
}

export async function fetchHiringComments(id: number | string, params?: { page?: number }) {
  const { data } = await apiClient.get<Paginated<HiringComment>>(`/hiring-feed/${id}/comments`, {
    params,
  })
  return data
}

export async function createHiringComment(id: number | string, body: string) {
  const { data } = await apiClient.post<HiringComment & EngagementState>(
    `/hiring-feed/${id}/comments`,
    { body },
  )
  return data
}

export async function deleteHiringComment(commentId: number | string) {
  const { data } = await apiClient.delete<EngagementState & { deleted: boolean }>(
    `/hiring-feed/comments/${commentId}`,
  )
  return data
}

export async function fetchHiringPostAnalytics(
  id: number | string,
  params?: { from?: string; to?: string },
) {
  const { data } = await apiClient.get<HiringPostAnalytics>(
    `/hiring-feed/manage/posts/${id}/analytics`,
    { params },
  )
  return data
}
