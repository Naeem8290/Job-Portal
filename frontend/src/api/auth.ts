import { apiClient } from './client'
import type { AuthResponse, User } from '@/types'

export interface RegisterCandidatePayload {
  name: string
  email: string
  password: string
}

export interface RegisterRecruiterPayload {
  name: string
  email: string
  password: string
  companyName?: string
}

export interface LoginPayload {
  email: string
  password: string
}

export async function registerCandidate(payload: RegisterCandidatePayload) {
  const { data } = await apiClient.post<AuthResponse>('/auth/register/candidate', payload)
  return data
}

export async function registerRecruiter(payload: RegisterRecruiterPayload) {
  const { data } = await apiClient.post<AuthResponse>('/auth/register/recruiter', payload)
  return data
}

export async function login(payload: LoginPayload) {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', payload)
  return data
}

export async function logout() {
  const { data } = await apiClient.post<{ message?: string }>('/auth/logout')
  return data
}

export async function fetchMe() {
  const { data } = await apiClient.get<User>('/auth/me')
  return data
}

export async function updateMe(payload: { name?: string; gender?: 'male' | 'female' | 'other' }) {
  const { data } = await apiClient.patch<User>('/auth/me', payload)
  return data
}

export async function uploadAvatar(file: File) {
  const body = new FormData()
  body.append('avatar', file)
  const { data } = await apiClient.post<User>('/auth/me/avatar', body, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function removeAvatar() {
  const { data } = await apiClient.delete<User>('/auth/me/avatar')
  return data
}
