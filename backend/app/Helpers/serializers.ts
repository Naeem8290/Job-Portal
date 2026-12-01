import Application from 'App/Models/Application'
import CandidateProfile from 'App/Models/CandidateProfile'
import Company from 'App/Models/Company'
import CompanyMember from 'App/Models/CompanyMember'
import Education from 'App/Models/Education'
import Experience from 'App/Models/Experience'
import Interview from 'App/Models/Interview'
import Listing from 'App/Models/Listing'
import Project from 'App/Models/Project'
import Resume from 'App/Models/Resume'
import Skill from 'App/Models/Skill'
import User from 'App/Models/User'
import AuditLog from 'App/Models/AuditLog'
import HiringPost from 'App/Models/HiringPost'
import ScreeningQuestionService from 'App/Services/ScreeningQuestionService'
import { permissionsForRole } from 'App/Helpers/permissions'

export function formatLocation(city?: string | null, state?: string | null) {
  return [city, state].filter(Boolean).join(', ') || undefined
}

export function userAvatarUrl(user: User) {
  return user.avatarKey ? `/api/v1/users/${user.id}/avatar` : undefined
}

export function serializeUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    gender: user.gender || undefined,
    avatarUrl: userAvatarUrl(user),
    status: user.status,
    permissions: permissionsForRole(user.role),
    createdAt: user.createdAt?.toISO() ?? undefined,
  }
}

function hiringPostBase(post: HiringPost) {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    hiringCompanyName: post.hiringCompanyName,
    description: post.description,
    requiredSkills: post.requiredSkills || [],
    experienceMin: post.experienceMin,
    experienceMax: post.experienceMax ?? undefined,
    location: post.location,
    employmentType: post.employmentType,
    applicationMethod: post.applicationMethod,
    applicationUrl: post.applicationUrl || undefined,
    applicationInstructions: post.applicationInstructions || undefined,
    salaryMin: post.salaryMin ?? undefined,
    salaryMax: post.salaryMax ?? undefined,
    salaryCurrency: post.salaryCurrency,
    workMode: post.workMode || undefined,
    openings: post.openings ?? undefined,
    lastApplicationDate: post.lastApplicationDate?.toISODate() ?? undefined,
    contactName: post.contactName || undefined,
    contactEmail: post.contactEmail || undefined,
    contactPhone: post.contactPhone || undefined,
    status: post.status,
    publishedAt: post.publishedAt?.toISO() ?? undefined,
    createdAt: post.createdAt?.toISO() ?? undefined,
    updatedAt: post.updatedAt?.toISO() ?? undefined,
    publisherNotice:
      'This is a third-party hiring announcement. The publisher is not the hiring company.',
  }
}

/** Public feed — publisher name/id only (no email / moderation internals). */
export function serializeHiringPostPublic(post: HiringPost) {
  return {
    ...hiringPostBase(post),
    publisher: post.creator
      ? {
          id: post.creator.id,
          name: post.creator.name,
          gender: post.creator.gender || undefined,
          avatarUrl: userAvatarUrl(post.creator),
        }
      : undefined,
  }
}

/** Owner / admin view — includes moderation fields. */
export function serializeHiringPostOwner(post: HiringPost) {
  return {
    ...hiringPostBase(post),
    rejectionReason: post.rejectionReason || undefined,
    moderatedAt: post.moderatedAt?.toISO() ?? undefined,
    closedAt: post.closedAt?.toISO() ?? undefined,
    creator: post.creator
      ? { id: post.creator.id, name: post.creator.name, email: post.creator.email }
      : undefined,
  }
}

export function serializeSkill(skill: Skill & { $extras?: Record<string, unknown> }) {
  const level = skill.$extras?.pivot_level
  const preference = skill.$extras?.pivot_preference
  return {
    id: skill.id,
    name: skill.name,
    ...(level ? { level: String(level) } : {}),
    ...(preference ? { preference: String(preference) } : {}),
  }
}

export function serializeCompany(company: Company, listingsCount?: number) {
  const reviewer = company.reviewer
  return {
    id: company.id,
    slug: company.slug,
    name: company.name,
    logoUrl: company.logoKey || undefined,
    industry: company.industry || undefined,
    location: formatLocation(company.city, company.state),
    city: company.city || undefined,
    state: company.state || undefined,
    verificationStatus: company.verificationStatus,
    verifiedAt: company.verifiedAt?.toISO() ?? undefined,
    verificationExpiresAt: company.verificationExpiresAt?.toISO() ?? undefined,
    verificationNotes: company.verificationNotes || undefined,
    reviewedAt: company.reviewedAt?.toISO() ?? undefined,
    reviewedBy: company.reviewedBy ?? undefined,
    reviewer: reviewer
      ? { id: reviewer.id, name: reviewer.name, email: reviewer.email }
      : undefined,
    description: company.description || undefined,
    website: company.website || undefined,
    size: company.size || undefined,
    ...(listingsCount !== undefined ? { listingsCount } : {}),
  }
}

export function serializeListing(listing: Listing) {
  const experienceLevel =
    listing.experienceMin != null || listing.experienceMax != null
      ? `${listing.experienceMin ?? 0}-${listing.experienceMax ?? '+'} years`
      : undefined

  return {
    id: listing.id,
    slug: listing.slug,
    title: listing.title,
    type: listing.type,
    status: listing.status,
    location: formatLocation(listing.city, listing.state),
    workMode: listing.locationType,
    experienceLevel,
    experienceMin: listing.experienceMin ?? undefined,
    experienceMax: listing.experienceMax ?? undefined,
    salaryMin: listing.salaryMin ?? undefined,
    salaryMax: listing.salaryMax ?? undefined,
    stipendMin: listing.stipendMin ?? undefined,
    stipendMax: listing.stipendMax ?? undefined,
    durationMonths: listing.durationMonths ?? undefined,
    description: listing.description,
    requirements: listing.requirements || undefined,
    responsibilities: listing.responsibilities || undefined,
    publishedAt: listing.publishedAt?.toISO() ?? undefined,
    expiresAt: listing.applyDeadline?.toISO() ?? undefined,
    applyDeadline: listing.applyDeadline?.toISO() ?? undefined,
    createdAt: listing.createdAt?.toISO() ?? undefined,
    company: listing.company ? serializeCompany(listing.company) : undefined,
    skills: listing.skills ? listing.skills.map(serializeSkill) : undefined,
    screeningQuestions: listing.screeningQuestions
      ? listing.screeningQuestions.map((q) => ScreeningQuestionService.serializeQuestion(q))
      : undefined,
  }
}

export function serializeEducation(education: Education) {
  return {
    id: education.id,
    institution: education.school,
    degree: education.degree || undefined,
    field: education.fieldOfStudy || undefined,
    startYear: education.startYear ?? undefined,
    endYear: education.endYear ?? undefined,
    description: education.description || undefined,
  }
}

export function serializeExperience(experience: Experience) {
  return {
    id: experience.id,
    company: experience.company,
    title: experience.title,
    location: experience.location || undefined,
    startDate: experience.startDate?.toISODate() ?? undefined,
    endDate: experience.endDate?.toISODate() ?? undefined,
    isCurrent: experience.isCurrent,
    description: experience.description || undefined,
  }
}

export function serializeProject(project: Project) {
  return {
    id: project.id,
    name: project.name,
    description: project.description || undefined,
    url: project.url || undefined,
    demoUrl: project.url || undefined,
    githubUrl: project.githubUrl || undefined,
    imageUrl: project.imageUrl || undefined,
    technologies: project.technologies || undefined,
    isFeatured: project.isFeatured ?? false,
    sortOrder: project.sortOrder ?? 0,
  }
}

export function serializeResume(resume: Resume) {
  return {
    id: resume.id,
    filename: resume.originalName,
    mimeType: resume.mimeType || undefined,
    isDefault: resume.isPrimary,
    createdAt: resume.createdAt?.toISO() ?? undefined,
  }
}

export function serializeCandidateProfile(profile: CandidateProfile) {
  return {
    id: profile.id,
    headline: profile.headline || undefined,
    summary: profile.summary || undefined,
    location: formatLocation(profile.city, profile.state),
    phone: profile.phone || undefined,
    fullName: profile.fullName || undefined,
    yearsExperience: profile.yearsExperience ?? undefined,
    preferredLocations: profile.preferredLocations || undefined,
    isSearchable: profile.isSearchable,
    portfolioSlug: profile.portfolioSlug || undefined,
    portfolioVisibility: profile.portfolioVisibility || 'private',
    photoUrl: profile.photoUrl || undefined,
    githubUrl: profile.githubUrl || undefined,
    linkedinUrl: profile.linkedinUrl || undefined,
    websiteUrl: profile.websiteUrl || undefined,
    user: profile.user ? serializeUser(profile.user) : undefined,
    educations: profile.educations?.map(serializeEducation),
    experiences: profile.experiences?.map(serializeExperience),
    projects: profile.projects?.map(serializeProject),
    skills: profile.skills?.map(serializeSkill),
  }
}

/** Public portfolio payload — never includes phone, email, resumes, or user auth fields. */
export function serializePublicPortfolio(profile: CandidateProfile) {
  return {
    slug: profile.portfolioSlug,
    fullName: profile.fullName || undefined,
    headline: profile.headline || undefined,
    summary: profile.summary || undefined,
    location: formatLocation(profile.city, profile.state),
    yearsExperience: profile.yearsExperience ?? undefined,
    photoUrl: profile.photoUrl || undefined,
    githubUrl: profile.githubUrl || undefined,
    linkedinUrl: profile.linkedinUrl || undefined,
    websiteUrl: profile.websiteUrl || undefined,
    skills: profile.skills?.map(serializeSkill) ?? [],
    educations: profile.educations?.map(serializeEducation) ?? [],
    experiences: profile.experiences?.map(serializeExperience) ?? [],
    projects: profile.projects?.map(serializeProject) ?? [],
  }
}

export function serializeApplication(application: Application, includeNotes = false) {
  return {
    id: application.id,
    status: application.status,
    coverLetter: application.coverLetter || undefined,
    resumeId: application.resumeId ?? undefined,
    createdAt: application.createdAt?.toISO() ?? undefined,
    updatedAt: application.updatedAt?.toISO() ?? undefined,
    listing: application.listing ? serializeListing(application.listing) : undefined,
    candidate: application.user
      ? {
          ...serializeUser(application.user),
          profile: application.user.candidateProfile
            ? serializeCandidateProfile(application.user.candidateProfile)
            : undefined,
        }
      : undefined,
    statusHistories: application.statusHistories
      ? application.statusHistories.map((h) => ({
          id: h.id,
          fromStatus: h.fromStatus,
          toStatus: h.toStatus,
          note: includeNotes ? h.note : undefined,
          createdAt: h.createdAt?.toISO() ?? undefined,
        }))
      : undefined,
    screeningAnswers: application.screeningAnswers
      ? application.screeningAnswers.map((a) => ScreeningQuestionService.serializeAnswer(a))
      : undefined,
  }
}

export function serializeTeamMember(member: CompanyMember) {
  return {
    id: member.id,
    email: member.user?.email,
    name: member.user?.name,
    role: member.memberRole,
  }
}

export function serializeInterview(interview: Interview) {
  return {
    id: interview.id,
    applicationId: interview.applicationId,
    scheduledAt: interview.scheduledAt?.toISO() ?? undefined,
    mode: interview.mode,
    location: interview.location || undefined,
    notes: interview.notes || undefined,
    status: interview.status,
  }
}

export function serializeAuditLog(log: AuditLog) {
  return {
    id: log.id,
    action: log.action,
    actor: log.actor?.email || log.actor?.name || undefined,
    target: log.entityType && log.entityId != null ? `${log.entityType}:${log.entityId}` : undefined,
    createdAt: log.createdAt?.toISO() ?? undefined,
  }
}

export function paginateMeta(page: {
  currentPage: number
  lastPage: number
  total: number
  perPage: number
}) {
  return {
    currentPage: page.currentPage,
    lastPage: page.lastPage,
    total: page.total,
    perPage: page.perPage,
    page: page.currentPage,
  }
}
