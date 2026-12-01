import { DateTime } from 'luxon'
import Listing from 'App/Models/Listing'
import User from 'App/Models/User'
import CandidateService from 'App/Services/CandidateService'
import { calculateMatchScore, type MatchScoreResult } from 'App/Helpers/matchScore'
import { serializeListing } from 'App/Helpers/serializers'

export default class MatchScoreService {
  public static async scoreListings(
    user: User,
    listingIds: number[],
    options?: { breakdown?: boolean }
  ) {
    const unique = [...new Set(listingIds.filter((id) => Number.isFinite(id) && id > 0))].slice(0, 50)
    if (!unique.length) return { data: [] as MatchScoreResult[] }

    const profile = await CandidateService.getOrCreateProfile(user)
    const listings = await Listing.query()
      .whereIn('id', unique)
      .whereNull('deleted_at')
      .preload('skills')

    const byId = new Map(listings.map((row) => [row.id, row]))
    const data = unique
      .map((id) => {
        const listing = byId.get(id)
        if (!listing) return null
        const result = calculateMatchScore(profile, listing)
        if (!options?.breakdown) {
          return {
            listingId: result.listingId,
            score: result.score,
            maxScore: result.maxScore,
            insufficientProfile: result.insufficientProfile,
            insufficientListing: result.insufficientListing,
            matchedSkills: result.matchedSkills,
            missingSkills: result.missingSkills,
            criteria: [],
            explanation: result.explanation,
          } as MatchScoreResult
        }
        return result
      })
      .filter((row): row is MatchScoreResult => !!row)

    return { data }
  }

  public static async recommendations(user: User, limit = 8) {
    const profile = await CandidateService.getOrCreateProfile(user)
    const probe = calculateMatchScore(profile, {
      id: 0,
      skills: [],
      experienceMin: null,
      experienceMax: null,
      locationType: 'remote',
      city: null,
      state: null,
    } as unknown as Listing)

    if (probe.insufficientProfile) {
      return { data: [], insufficientProfile: true }
    }

    const now = DateTime.now().toSQL()!
    const listings = await Listing.query()
      .where('status', 'published')
      .whereNull('deleted_at')
      .where((q) => {
        q.whereNull('apply_deadline').orWhere('apply_deadline', '>=', now)
      })
      .preload('company')
      .preload('skills')
      .orderBy('published_at', 'desc')
      .limit(40)

    const scored = listings
      .map((listing) => {
        const match = calculateMatchScore(profile, listing)
        return { listing, match }
      })
      .filter((row) => row.match.score != null && row.match.score >= 40)
      .sort((a, b) => (b.match.score || 0) - (a.match.score || 0))
      .slice(0, Math.min(limit, 12))

    return {
      data: scored.map((row) => ({
        ...serializeListing(row.listing),
        matchScore: row.match.score,
      })),
      insufficientProfile: false,
    }
  }
}
