import type { Paginated, PaginationMeta } from '@/types'

export function normalizeList<T>(payload: Paginated<T> | T[] | undefined | null): { items: T[]; meta: PaginationMeta } {
  if (!payload) return { items: [], meta: {} }
  if (Array.isArray(payload)) return { items: payload, meta: { currentPage: 1, lastPage: 1, total: payload.length } }
  return { items: payload.data ?? [], meta: payload.meta ?? {} }
}

export function pageFromMeta(meta: PaginationMeta, fallback = 1): number {
  return meta.currentPage ?? meta.page ?? fallback
}

export function lastPageFromMeta(meta: PaginationMeta, fallback = 1): number {
  return meta.lastPage ?? fallback
}
