import CandidateProfile from 'App/Models/CandidateProfile'

export type CompletionSection = {
  key: string
  label: string
  weight: number
  complete: boolean
  actionPath: string
  hint: string
}

export type ProfileCompletion = {
  percent: number
  completedCount: number
  totalCount: number
  sections: CompletionSection[]
}

function filled(value: unknown) {
  if (value === null || value === undefined) return false
  if (typeof value === 'string') return value.trim().length > 0
  if (typeof value === 'number') return !Number.isNaN(value)
  if (Array.isArray(value)) return value.length > 0
  return Boolean(value)
}

function hasValidEducation(profile: CandidateProfile) {
  return (profile.educations || []).some((row) => filled(row.school))
}

function hasValidExperience(profile: CandidateProfile) {
  return (profile.experiences || []).some((row) => filled(row.company) && filled(row.title))
}

/**
 * Weights total 100.
 * - basic 20: full name + phone + city/state
 * - headline 10
 * - summary 15: summary with at least 20 characters
 * - skills 15: ≥1 skill
 * - education 15: ≥1 education with school
 * - experience 15: ≥1 experience with company + title
 * - resume 10: ≥1 uploaded resume
 */
export function calculateProfileCompletion(
  profile: CandidateProfile,
  resumeCount: number
): ProfileCompletion {
  const hasLocation = filled(profile.city) || filled(profile.state)
  const summaryOk = filled(profile.summary) && String(profile.summary).trim().length >= 20

  const sections: CompletionSection[] = [
    {
      key: 'basic',
      label: 'Basic information',
      weight: 20,
      complete: filled(profile.fullName) && filled(profile.phone) && hasLocation,
      actionPath: '/candidate/profile?section=basic',
      hint: 'Add your name, phone, and location',
    },
    {
      key: 'headline',
      label: 'Professional headline',
      weight: 10,
      complete: filled(profile.headline),
      actionPath: '/candidate/profile?section=basic',
      hint: 'Add a short professional headline',
    },
    {
      key: 'summary',
      label: 'Summary',
      weight: 15,
      complete: summaryOk,
      actionPath: '/candidate/profile?section=basic',
      hint: 'Write a summary (at least 20 characters)',
    },
    {
      key: 'skills',
      label: 'Skills',
      weight: 15,
      complete: (profile.skills?.length || 0) > 0,
      actionPath: '/candidate/profile?section=skills',
      hint: 'Add at least one skill',
    },
    {
      key: 'education',
      label: 'Education',
      weight: 15,
      complete: hasValidEducation(profile),
      actionPath: '/candidate/profile?section=education',
      hint: 'Add at least one education entry',
    },
    {
      key: 'experience',
      label: 'Work experience',
      weight: 15,
      complete: hasValidExperience(profile),
      actionPath: '/candidate/profile?section=experience',
      hint: 'Add at least one role with company and title',
    },
    {
      key: 'resume',
      label: 'Resume',
      weight: 10,
      complete: resumeCount > 0,
      actionPath: '/candidate/resumes',
      hint: 'Upload a resume',
    },
  ]

  const earned = sections.reduce((sum, s) => sum + (s.complete ? s.weight : 0), 0)
  const percent = Math.max(0, Math.min(100, earned))

  return {
    percent,
    completedCount: sections.filter((s) => s.complete).length,
    totalCount: sections.length,
    sections,
  }
}
