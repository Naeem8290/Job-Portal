import { apiClient } from './client'
import type { PublicPortfolio } from '@/types'

export async function fetchPublicPortfolio(slug: string) {
  const { data } = await apiClient.get<PublicPortfolio>(`/portfolios/${slug}`)
  return data
}
