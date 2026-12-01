import { DateTime } from 'luxon'
import Listing from 'App/Models/Listing'

export type ListingStatus = 'draft' | 'published' | 'paused' | 'closed' | 'expired' | 'archived'

export function isPastExpiry(listing: Listing, now = DateTime.now()) {
  return Boolean(listing.applyDeadline && listing.applyDeadline < now)
}

/** Public search + applications: only published and not past expiry. */
export function listingIsPubliclyActive(listing: Listing, now = DateTime.now()) {
  if (listing.status !== 'published' || listing.deletedAt) return false
  if (isPastExpiry(listing, now)) return false
  return true
}

export function listingAcceptsApplications(listing: Listing, now = DateTime.now()) {
  return listingIsPubliclyActive(listing, now)
}

export function assertTransition(from: ListingStatus, action: string) {
  const allowed: Record<string, ListingStatus[]> = {
    publish: ['draft', 'paused', 'expired', 'closed'],
    pause: ['published'],
    resume: ['paused'],
    close: ['published', 'paused'],
  }
  if (!allowed[action]?.includes(from)) {
    throw Object.assign(new Error(`Cannot ${action} a ${from} listing`), { status: 422 })
  }
}
