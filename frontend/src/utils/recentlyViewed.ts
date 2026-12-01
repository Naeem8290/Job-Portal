export type RecentViewEntry = {
  id: number
  type: 'job' | 'internship'
  slug: string
  viewedAt: string
}

const KEY = 'job_portal_recently_viewed'
const MAX = 20

function parse(raw: string | null): RecentViewEntry[] {
  if (!raw) return []
  try {
    const data = JSON.parse(raw)
    if (!Array.isArray(data)) return []
    return data
      .map((row) => {
        if (!row || typeof row !== 'object') return null
        const id = Number((row as RecentViewEntry).id)
        const type = (row as RecentViewEntry).type
        const slug = (row as RecentViewEntry).slug
        const viewedAt = (row as RecentViewEntry).viewedAt
        if (
          !Number.isFinite(id) ||
          id <= 0 ||
          (type !== 'job' && type !== 'internship') ||
          typeof slug !== 'string' ||
          !slug ||
          typeof viewedAt !== 'string'
        ) {
          return null
        }
        return { id, type, slug, viewedAt } as RecentViewEntry
      })
      .filter((row): row is RecentViewEntry => !!row)
      .slice(0, MAX)
  } catch {
    return []
  }
}

export function getRecentlyViewed(): RecentViewEntry[] {
  return parse(localStorage.getItem(KEY))
}

export function isRecentlyViewed(id: number | string, type?: 'job' | 'internship') {
  const numericId = Number(id)
  if (!Number.isFinite(numericId) || numericId <= 0) return false
  return getRecentlyViewed().some(
    (row) => row.id === numericId && (!type || row.type === type),
  )
}

export function trackRecentlyViewed(entry: Omit<RecentViewEntry, 'viewedAt'>) {
  const next: RecentViewEntry[] = [
    { ...entry, viewedAt: new Date().toISOString() },
    ...getRecentlyViewed().filter((row) => !(row.id === entry.id && row.type === entry.type)),
  ].slice(0, MAX)
  localStorage.setItem(KEY, JSON.stringify(next))
  return next
}

export function removeRecentlyViewed(id: number, type: 'job' | 'internship') {
  const next = getRecentlyViewed().filter((row) => !(row.id === id && row.type === type))
  localStorage.setItem(KEY, JSON.stringify(next))
  return next
}

export function clearRecentlyViewed() {
  localStorage.removeItem(KEY)
}

export function replaceRecentlyViewed(entries: RecentViewEntry[]) {
  const next = entries.slice(0, MAX)
  localStorage.setItem(KEY, JSON.stringify(next))
  return next
}
