import { apiClient } from './client'
import type {
  Application,
  CandidateProfile,
  Education,
  Experience,
  Listing,
  MatchScore,
  Paginated,
  ProfileCompletion,
  Project,
  Resume,
  Skill,
} from '@/types'

export async function getProfile() {
  const { data } = await apiClient.get<CandidateProfile>('/candidate/profile')
  return data
}

export async function getProfileCompletion() {
  const { data } = await apiClient.get<ProfileCompletion>('/candidate/profile/completion')
  return data
}

export async function updateProfile(payload: Partial<CandidateProfile>) {
  const { data } = await apiClient.patch<CandidateProfile>('/candidate/profile', payload)
  return data
}

export async function listEducations() {
  const { data } = await apiClient.get<Education[]>('/candidate/educations')
  return data
}

export async function createEducation(payload: Education) {
  const { data } = await apiClient.post<Education>('/candidate/educations', payload)
  return data
}

export async function updateEducation(id: number | string, payload: Partial<Education>) {
  const { data } = await apiClient.patch<Education>(`/candidate/educations/${id}`, payload)
  return data
}

export async function deleteEducation(id: number | string) {
  await apiClient.delete(`/candidate/educations/${id}`)
}

export async function listExperiences() {
  const { data } = await apiClient.get<Experience[]>('/candidate/experiences')
  return data
}

export async function createExperience(payload: Experience) {
  const { data } = await apiClient.post<Experience>('/candidate/experiences', payload)
  return data
}

export async function updateExperience(id: number | string, payload: Partial<Experience>) {
  const { data } = await apiClient.patch<Experience>(`/candidate/experiences/${id}`, payload)
  return data
}

export async function deleteExperience(id: number | string) {
  await apiClient.delete(`/candidate/experiences/${id}`)
}

export async function listProjects() {
  const { data } = await apiClient.get<Project[]>('/candidate/projects')
  return data
}

export async function createProject(payload: Project) {
  const { data } = await apiClient.post<Project>('/candidate/projects', payload)
  return data
}

export async function updateProject(id: number | string, payload: Partial<Project>) {
  const { data } = await apiClient.patch<Project>(`/candidate/projects/${id}`, payload)
  return data
}

export async function deleteProject(id: number | string) {
  await apiClient.delete(`/candidate/projects/${id}`)
}

export async function listCandidateSkills() {
  const { data } = await apiClient.get<Skill[]>('/candidate/skills')
  return data
}

export async function syncCandidateSkills(skillIds: Array<number | string>) {
  const { data } = await apiClient.put<Skill[]>('/candidate/skills', { skillIds })
  return data
}

export async function listResumes() {
  const { data } = await apiClient.get<Resume[]>('/candidate/resumes')
  return data
}

export async function uploadResume(file: File) {
  const form = new FormData()
  form.append('resume', file)
  const { data } = await apiClient.post<Resume>('/candidate/resumes', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function deleteResume(id: number | string) {
  await apiClient.delete(`/candidate/resumes/${id}`)
}

export async function setPrimaryResume(id: number | string) {
  const { data } = await apiClient.patch<Resume>(`/candidate/resumes/${id}/primary`)
  return data
}

export async function downloadResume(id: number | string, inline = false) {
  const { data } = await apiClient.get<Blob>(`/candidate/resumes/${id}/download`, {
    responseType: 'blob',
    params: inline ? { inline: '1' } : undefined,
  })
  return data
}

export async function applyToListing(
  listingId: number | string,
  payload?: {
    resumeId?: number | string
    coverLetter?: string
    screeningAnswers?: Array<{ questionId: number | string; value: unknown }>
  },
) {
  const { data } = await apiClient.post<Application>(`/candidate/listings/${listingId}/apply`, payload ?? {})
  return data
}

export async function listApplications(params?: { page?: number }) {
  const { data } = await apiClient.get<Paginated<Application> | Application[]>('/candidate/applications', { params })
  return data
}

export async function withdrawApplication(id: number | string) {
  const { data } = await apiClient.post<Application>(`/candidate/applications/${id}/withdraw`)
  return data
}

export async function listSavedListings(params?: { page?: number }) {
  const { data } = await apiClient.get<Paginated<Listing> | Listing[]>('/candidate/saved-listings', { params })
  return data
}

export async function listSavedListingIds() {
  const { data } = await apiClient.get<{ ids: Array<number | string> }>('/candidate/saved-listings/ids')
  return data.ids ?? []
}

export async function saveListing(listingId: number | string) {
  const { data } = await apiClient.post<Listing>(`/candidate/saved-listings/${listingId}`)
  return data
}

export async function unsaveListing(listingId: number | string) {
  await apiClient.delete(`/candidate/saved-listings/${listingId}`)
}

export async function fetchMatchScores(ids: Array<number | string>, breakdown = false) {
  if (!ids.length) return [] as MatchScore[]
  const { data } = await apiClient.get<{ data: MatchScore[] }>('/candidate/match-scores', {
    params: { ids: ids.join(','), breakdown: breakdown ? 'true' : undefined },
  })
  return data.data ?? []
}

export async function fetchRecommendations(limit = 8) {
  const { data } = await apiClient.get<{
    data: Array<Listing & { matchScore?: number }>
    insufficientProfile?: boolean
  }>('/candidate/recommendations', { params: { limit } })
  return data
}

export async function reorderProjects(orderedIds: Array<number | string>) {
  const { data } = await apiClient.put<Project[]>('/candidate/projects/reorder', { orderedIds })
  return data
}
