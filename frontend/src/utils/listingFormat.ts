import type { Listing } from '@/types'

export function formatWorkMode(mode?: string) {
  if (!mode) return ''
  const map: Record<string, string> = {
    remote: 'Remote',
    hybrid: 'Hybrid',
    onsite: 'On-site',
  }
  return map[mode.toLowerCase()] || mode
}

export function formatCurrency(amount: number, currency = 'INR') {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount)
  } catch {
    return `${currency} ${amount}`
  }
}

export function formatInrRange(min?: number, max?: number) {
  if (min == null && max == null) return ''
  const fmt = (n: number) => formatCurrency(n, 'INR')
  if (min != null && max != null) return `${fmt(min)} – ${fmt(max)}`
  if (min != null) return `From ${fmt(min)}`
  return `Up to ${fmt(max!)}`
}

export function formatCompensation(listing: Listing) {
  if (listing.type === 'internship') {
    return formatInrRange(listing.stipendMin, listing.stipendMax)
  }
  return formatInrRange(listing.salaryMin, listing.salaryMax)
}

export function formatPostedDate(iso?: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatDurationMonths(months?: number) {
  if (months == null || months <= 0) return ''
  return months === 1 ? '1 month' : `${months} months`
}

export function companyInitials(name?: string) {
  if (!name?.trim()) return '?'
  const parts = name.trim().split(/\s+/).slice(0, 2)
  return parts.map((p) => p[0]?.toUpperCase() || '').join('')
}

export function formatExperienceRange(min?: number | null, max?: number | null) {
  const start = min ?? 0
  return `${start}${max != null ? `–${max}` : '+'} yrs`
}

export function formatSalaryPackage(
  min?: number | null,
  max?: number | null,
  currency = 'INR',
) {
  if (min == null && max == null) return null
  const minText = min != null ? min.toLocaleString('en-IN') : '—'
  const maxText = max != null ? max.toLocaleString('en-IN') : '—'
  return `${currency || 'INR'} ${minText} – ${maxText}`
}

export function formatEmploymentType(type?: string | null) {
  return type ? type.replace(/_/g, ' ') : ''
}
