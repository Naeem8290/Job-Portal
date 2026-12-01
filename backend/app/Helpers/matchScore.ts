import type CandidateProfile from 'App/Models/CandidateProfile'
import type Listing from 'App/Models/Listing'

/** Weights sum to 100. Education omitted — listings have no education requirements. */
export const MATCH_SCORE_WEIGHTS = {
  skills: 55,
  experience: 25,
  location: 20,
} as const

export type MatchCriterion = {
  key: 'skills' | 'experience' | 'location'
  label: string
  weight: number
  score: number
  maxScore: number
  applicable: boolean
  detail?: string
}

export type MatchScoreResult = {
  listingId: number
  score: number | null
  maxScore: number
  insufficientProfile: boolean
  insufficientListing: boolean
  matchedSkills: string[]
  missingSkills: string[]
  criteria: MatchCriterion[]
  explanation: string
}

function normalizeSkill(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, ' ')
}

function normalizePlace(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function candidateSkillNames(profile: CandidateProfile) {
  return (profile.skills || [])
    .map((s) => s.name)
    .filter(Boolean)
    .map(normalizeSkill)
}

function listingSkillNames(listing: Listing) {
  return (listing.skills || [])
    .map((s) => {
      const preference =
        String((s as { $extras?: { pivot_preference?: string } }).$extras?.pivot_preference || 'required') ===
        'preferred'
          ? 'preferred'
          : 'required'
      return {
        raw: s.name,
        key: normalizeSkill(s.name),
        preference: preference as 'required' | 'preferred',
      }
    })
    .filter((row) => row.raw)
}

function candidateLocationTokens(profile: CandidateProfile) {
  const tokens: string[] = []
  if (profile.city) tokens.push(normalizePlace(profile.city))
  if (profile.state) tokens.push(normalizePlace(profile.state))
  for (const loc of profile.preferredLocations || []) {
    if (loc?.trim()) tokens.push(normalizePlace(loc))
  }
  return tokens.filter(Boolean)
}

function placeOverlap(candidateTokens: string[], listingCity?: string | null, listingState?: string | null) {
  const listingTokens = [listingCity, listingState].filter(Boolean).map((v) => normalizePlace(String(v)))
  if (!listingTokens.length || !candidateTokens.length) return false
  return candidateTokens.some((token) =>
    listingTokens.some(
      (place) => token === place || token.includes(place) || place.includes(token),
    ),
  )
}

export function calculateMatchScore(profile: CandidateProfile, listing: Listing): MatchScoreResult {
  const weights = MATCH_SCORE_WEIGHTS
  const listingSkills = listingSkillNames(listing)
  const candidateSkills = new Set(candidateSkillNames(profile))
  const hasCandidateSkills = candidateSkills.size > 0
  const hasCandidateExperience = profile.yearsExperience != null && Number(profile.yearsExperience) >= 0
  const candidatePlaces = candidateLocationTokens(profile)
  const hasCandidateLocation = candidatePlaces.length > 0

  const insufficientProfile = !hasCandidateSkills && !hasCandidateExperience && !hasCandidateLocation

  const hasListingSkills = listingSkills.length > 0
  const hasListingExperience = listing.experienceMin != null || listing.experienceMax != null
  const hasListingLocation =
    listing.locationType === 'remote' || !!(listing.city || listing.state)
  const insufficientListing = !hasListingSkills && !hasListingExperience && !hasListingLocation

  const requiredSkills = listingSkills.filter((s) => s.preference === 'required')
  const preferredSkills = listingSkills.filter((s) => s.preference === 'preferred')
  const matchedSkills: string[] = []
  const missingSkills: string[] = []
  for (const skill of requiredSkills.length ? requiredSkills : listingSkills) {
    if (candidateSkills.has(skill.key)) matchedSkills.push(skill.raw)
    else missingSkills.push(skill.raw)
  }
  for (const skill of preferredSkills) {
    if (candidateSkills.has(skill.key)) matchedSkills.push(skill.raw)
  }

  const criteria: MatchCriterion[] = []
  let earned = 0
  let available = 0

  // Skills — required count more than preferred (70/30 of skills weight when both exist)
  if (hasListingSkills) {
    available += weights.skills
    let score = 0
    let detail = 'Add skills to your profile to score this criterion.'
    if (hasCandidateSkills) {
      const reqPool = requiredSkills.length ? requiredSkills : listingSkills
      const reqMatched = reqPool.filter((s) => candidateSkills.has(s.key)).length
      const prefMatched = preferredSkills.filter((s) => candidateSkills.has(s.key)).length
      if (requiredSkills.length && preferredSkills.length) {
        const reqPart = (reqMatched / requiredSkills.length) * weights.skills * 0.7
        const prefPart = (prefMatched / preferredSkills.length) * weights.skills * 0.3
        score = Math.round(reqPart + prefPart)
        detail = `${reqMatched}/${requiredSkills.length} required, ${prefMatched}/${preferredSkills.length} preferred`
      } else {
        score = Math.round((reqMatched / reqPool.length) * weights.skills)
        detail = `${reqMatched}/${reqPool.length} skills matched`
      }
    }
    earned += score
    criteria.push({
      key: 'skills',
      label: 'Skills',
      weight: weights.skills,
      score,
      maxScore: weights.skills,
      applicable: true,
      detail,
    })
  } else {
    criteria.push({
      key: 'skills',
      label: 'Skills',
      weight: weights.skills,
      score: 0,
      maxScore: 0,
      applicable: false,
      detail: 'This listing does not list specific skills.',
    })
  }

  // Experience
  if (hasListingExperience) {
    available += weights.experience
    let score = 0
    let detail = 'Add years of experience to your profile to score this criterion.'
    if (hasCandidateExperience) {
      const years = Number(profile.yearsExperience)
      const min = listing.experienceMin ?? 0
      const max = listing.experienceMax
      if (years >= min && (max == null || years <= max)) {
        score = weights.experience
        detail = `Your ${years} years fit the ${min}${max != null ? `–${max}` : '+'} year range`
      } else if (years < min) {
        score = Math.round((years / Math.max(min, 1)) * weights.experience)
        detail = `Your ${years} years is below the minimum of ${min}`
      } else {
        score = Math.round(weights.experience * 0.85)
        detail = `Your ${years} years is above the preferred maximum of ${max}`
      }
    }
    earned += score
    criteria.push({
      key: 'experience',
      label: 'Experience',
      weight: weights.experience,
      score,
      maxScore: weights.experience,
      applicable: true,
      detail,
    })
  } else {
    criteria.push({
      key: 'experience',
      label: 'Experience',
      weight: weights.experience,
      score: 0,
      maxScore: 0,
      applicable: false,
      detail: 'No experience range specified on this listing.',
    })
  }

  // Location
  if (hasListingLocation) {
    available += weights.location
    let score = 0
    let detail = 'Add location or preferred locations to your profile to score this criterion.'
    if (listing.locationType === 'remote') {
      if (hasCandidateLocation || hasCandidateSkills || hasCandidateExperience) {
        score = weights.location
        detail = 'Remote role — location fully matches'
      } else {
        detail = 'Remote role, but your profile has no location or skills yet'
      }
    } else if (hasCandidateLocation) {
      const hit = placeOverlap(candidatePlaces, listing.city, listing.state)
      score = hit ? weights.location : 0
      detail = hit
        ? 'Your location preferences overlap this role'
        : 'No overlap with the listing location'
    }
    earned += score
    criteria.push({
      key: 'location',
      label: 'Location',
      weight: weights.location,
      score,
      maxScore: weights.location,
      applicable: true,
      detail,
    })
  } else {
    criteria.push({
      key: 'location',
      label: 'Location',
      weight: weights.location,
      score: 0,
      maxScore: 0,
      applicable: false,
      detail: 'No location requirements on this listing.',
    })
  }

  let score: number | null = null
  if (!insufficientProfile && !insufficientListing && available > 0) {
    score = Math.round((earned / available) * 100)
    score = Math.max(0, Math.min(100, score))
  }

  return {
    listingId: listing.id,
    score,
    maxScore: 100,
    insufficientProfile,
    insufficientListing,
    matchedSkills,
    missingSkills,
    criteria,
    explanation:
      'Score is a weighted blend of skills (55%), experience (25%), and location (20%) using only criteria present on the listing. Missing profile data scores as unmatched for that criterion. This is guidance only and does not guarantee selection.',
  }
}
