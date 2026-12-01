import { apiClient } from './client'
import type { Application, CandidateProfile, Company, Interview, Listing, Paginated, TeamMember } from '@/types'

export async function createCompany(payload: Partial<Company>) {
  const { data } = await apiClient.post<Company>('/recruiter/companies', payload)
  return data
}

export async function getCompany() {
  const { data } = await apiClient.get<Company>('/recruiter/company')
  return data
}

export async function updateCompany(payload: Partial<Company>) {
  const { data } = await apiClient.patch<Company>('/recruiter/company', payload)
  return data
}

export async function submitVerificationRequest() {
  const { data } = await apiClient.post<Company>('/recruiter/company/verification-request')
  return data
}

export async function listMembers() {
  const { data } = await apiClient.get<TeamMember[]>('/recruiter/members')
  return data
}

export async function addMember(payload: { email: string; role?: string }) {
  const { data } = await apiClient.post<TeamMember>('/recruiter/members', payload)
  return data
}

export async function updateMember(id: number | string, payload: Partial<TeamMember>) {
  const { data } = await apiClient.patch<TeamMember>(`/recruiter/members/${id}`, payload)
  return data
}

export async function removeMember(id: number | string) {
  await apiClient.delete(`/recruiter/members/${id}`)
}

export async function listRecruiterListings(params?: { page?: number; status?: string }) {
  const { data } = await apiClient.get<Paginated<Listing> | Listing[]>('/recruiter/listings', { params })
  return data
}

export async function getRecruiterListing(id: number | string) {
  const { data } = await apiClient.get<Listing>(`/recruiter/listings/${id}`)
  return data
}

export type ListingWritePayload = Omit<Partial<Listing>, 'expiresAt'> & {
  expiresAt?: string | null
  screeningQuestions?: Listing['screeningQuestions']
}

export async function createListing(payload: ListingWritePayload) {
  const { data } = await apiClient.post<Listing>('/recruiter/listings', payload)
  return data
}

export async function findListingDuplicates(params: {
  title: string
  type?: string
  excludeId?: number | string
}) {
  const { data } = await apiClient.get<{ data: Listing[] }>('/recruiter/listings/duplicates', {
    params,
  })
  return data.data ?? []
}

export async function updateListing(id: number | string, payload: ListingWritePayload) {
  const { data } = await apiClient.patch<Listing>(`/recruiter/listings/${id}`, payload)
  return data
}

export async function deleteListing(id: number | string) {
  await apiClient.delete(`/recruiter/listings/${id}`)
}

export async function publishListing(id: number | string) {
  const { data } = await apiClient.post<Listing>(`/recruiter/listings/${id}/publish`)
  return data
}

export async function closeListing(id: number | string) {
  const { data } = await apiClient.post<Listing>(`/recruiter/listings/${id}/close`)
  return data
}

export async function pauseListing(id: number | string) {
  const { data } = await apiClient.post<Listing>(`/recruiter/listings/${id}/pause`)
  return data
}

export async function resumeListing(id: number | string) {
  const { data } = await apiClient.post<Listing>(`/recruiter/listings/${id}/resume`)
  return data
}

export async function listListingApplications(listingId: number | string, params?: { page?: number; status?: string }) {
  const { data } = await apiClient.get<Paginated<Application> | Application[]>(
    `/recruiter/listings/${listingId}/applications`,
    { params },
  )
  return data
}

export async function updateApplicationStatus(
  applicationId: number | string,
  status: string,
  note?: string,
) {
  const { data } = await apiClient.patch<Application>(`/recruiter/applications/${applicationId}/status`, {
    status,
    note,
  })
  return data
}

export async function downloadApplicantResume(resumeId: number | string, inline = false) {
  const { data } = await apiClient.get<Blob>(`/recruiter/resumes/${resumeId}/download`, {
    responseType: 'blob',
    params: inline ? { inline: '1' } : undefined,
  })
  return data
}

export async function listInterviews(params?: { page?: number }) {
  const { data } = await apiClient.get<Interview[] | Paginated<Interview>>('/recruiter/interviews', { params })
  return data
}

export async function scheduleInterview(payload: Partial<Interview>) {
  const { data } = await apiClient.post<Interview>('/recruiter/interviews', payload)
  return data
}

export async function updateInterview(id: number | string, payload: Partial<Interview>) {
  const { data } = await apiClient.patch<Interview>(`/recruiter/interviews/${id}`, payload)
  return data
}

export async function deleteInterview(id: number | string) {
  await apiClient.delete(`/recruiter/interviews/${id}`)
}

export async function discoverCandidates(params?: { page?: number; search?: string; skill?: string }) {
  const { data } = await apiClient.get<Paginated<CandidateProfile> | CandidateProfile[]>('/recruiter/candidates', { params })
  return data
}
