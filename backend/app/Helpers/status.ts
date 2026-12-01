import type { ApplicationStatus } from 'App/Models/Application'

const ALIASES: Record<string, ApplicationStatus> = {
  reviewing: 'under_review',
  under_review: 'under_review',
  accepted: 'offered',
  offered: 'offered',
  hired: 'hired',
  submitted: 'submitted',
  shortlisted: 'shortlisted',
  interview: 'interview',
  rejected: 'rejected',
  withdrawn: 'withdrawn',
}

const ALLOWED: Record<ApplicationStatus, ApplicationStatus[]> = {
  submitted: ['under_review', 'shortlisted', 'interview', 'offered', 'hired', 'rejected', 'withdrawn'],
  under_review: ['shortlisted', 'interview', 'offered', 'hired', 'rejected', 'withdrawn'],
  shortlisted: ['interview', 'offered', 'hired', 'rejected', 'withdrawn'],
  interview: ['offered', 'hired', 'rejected', 'withdrawn'],
  offered: ['hired', 'rejected', 'withdrawn'],
  hired: [],
  rejected: [],
  withdrawn: [],
}

export function normalizeApplicationStatus(status: string): ApplicationStatus | null {
  return ALIASES[status] || null
}

export function canTransition(from: ApplicationStatus, to: ApplicationStatus, byCandidate = false) {
  if (byCandidate) {
    return to === 'withdrawn' && ['submitted', 'under_review', 'shortlisted', 'interview', 'offered'].includes(from)
  }
  return ALLOWED[from]?.includes(to) ?? false
}
