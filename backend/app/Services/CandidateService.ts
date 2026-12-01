import { DateTime } from 'luxon'
import CandidateProfile from 'App/Models/CandidateProfile'
import Education from 'App/Models/Education'
import Experience from 'App/Models/Experience'
import Project from 'App/Models/Project'
import User from 'App/Models/User'
import {
  serializeCandidateProfile,
  serializeEducation,
  serializeExperience,
  serializeProject,
  serializePublicPortfolio,
  serializeSkill,
} from 'App/Helpers/serializers'
import { calculateProfileCompletion } from 'App/Helpers/profileCompletion'
import { uniqueSlug } from 'App/Helpers/slug'
import { normalizeHttpUrl, parseTechnologies } from 'App/Helpers/urls'
import Database from '@ioc:Adonis/Lucid/Database'

function parseLocation(location?: string, city?: string, state?: string) {
  if (city || state) return { city: city ?? null, state: state ?? null }
  if (location) {
    const parts = location.split(',').map((p) => p.trim())
    return { city: parts[0] || null, state: parts[1] || null }
  }
  return null
}

export default class CandidateService {
  public static async getOrCreateProfile(user: User) {
    let profile = await CandidateProfile.query()
      .where('user_id', user.id)
      .preload('user')
      .preload('educations')
      .preload('experiences')
      .preload('projects')
      .preload('skills')
      .preload('resumes')
      .first()

    if (!profile) {
      profile = await CandidateProfile.create({
        userId: user.id,
        fullName: user.name,
        isSearchable: false,
        portfolioVisibility: 'private',
      })
      await profile.load('user')
      await profile.load('educations')
      await profile.load('experiences')
      await profile.load('projects')
      await profile.load('skills')
      await profile.load('resumes')
    }

    return profile
  }

  public static async getProfile(user: User) {
    const profile = await this.getOrCreateProfile(user)
    const serialized = serializeCandidateProfile(profile)
    const completion = calculateProfileCompletion(profile, profile.resumes?.length || 0)
    return { ...serialized, completion }
  }

  public static async getCompletion(user: User) {
    const profile = await this.getOrCreateProfile(user)
    return calculateProfileCompletion(profile, profile.resumes?.length || 0)
  }

  public static async updateProfile(user: User, payload: Record<string, any>) {
    const profile = await this.getOrCreateProfile(user)
    const loc = parseLocation(payload.location, payload.city, payload.state)

    if (payload.portfolioVisibility != null) {
      if (!['public', 'private'].includes(payload.portfolioVisibility)) {
        throw Object.assign(new Error('Invalid portfolio visibility'), { status: 422 })
      }
      profile.portfolioVisibility = payload.portfolioVisibility
    }

    if (payload.portfolioSlug !== undefined) {
      const nextSlug = String(payload.portfolioSlug || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '')
      if (nextSlug && nextSlug !== profile.portfolioSlug) {
        if (nextSlug.length < 3 || nextSlug.length > 80) {
          throw Object.assign(new Error('Portfolio slug must be 3–80 characters'), { status: 422 })
        }
        const taken = await CandidateProfile.query()
          .where('portfolio_slug', nextSlug)
          .whereNot('id', profile.id)
          .first()
        if (taken) {
          throw Object.assign(new Error('Portfolio slug already taken'), { status: 422 })
        }
        profile.portfolioSlug = nextSlug
      }
    }

    if (
      profile.portfolioVisibility === 'public' &&
      !profile.portfolioSlug &&
      payload.portfolioSlug === undefined
    ) {
      const base = profile.fullName || user.name || 'candidate'
      profile.portfolioSlug = await uniqueSlug(base, async (s) => {
        return !!(await CandidateProfile.query().where('portfolio_slug', s).first())
      })
    }

    profile.merge({
      fullName: payload.fullName ?? payload.name ?? profile.fullName,
      phone: payload.phone ?? profile.phone,
      headline: payload.headline ?? profile.headline,
      summary: payload.summary ?? profile.summary,
      yearsExperience: payload.yearsExperience ?? profile.yearsExperience,
      preferredLocations: payload.preferredLocations ?? profile.preferredLocations,
      isSearchable: payload.isSearchable ?? profile.isSearchable,
      photoUrl:
        payload.photoUrl !== undefined ? normalizeHttpUrl(payload.photoUrl) : profile.photoUrl,
      githubUrl:
        payload.githubUrl !== undefined ? normalizeHttpUrl(payload.githubUrl) : profile.githubUrl,
      linkedinUrl:
        payload.linkedinUrl !== undefined
          ? normalizeHttpUrl(payload.linkedinUrl)
          : profile.linkedinUrl,
      websiteUrl:
        payload.websiteUrl !== undefined ? normalizeHttpUrl(payload.websiteUrl) : profile.websiteUrl,
      ...(loc ? { city: loc.city, state: loc.state } : {}),
    })
    await profile.save()
    await profile.load('user')
    await profile.load('educations')
    await profile.load('experiences')
    await profile.load('projects')
    await profile.load('skills')
    await profile.load('resumes')
    const serialized = serializeCandidateProfile(profile)
    return {
      ...serialized,
      completion: calculateProfileCompletion(profile, profile.resumes?.length || 0),
    }
  }

  public static async getPublicPortfolio(slug: string) {
    const profile = await CandidateProfile.query()
      .where('portfolio_slug', slug)
      .where('portfolio_visibility', 'public')
      .preload('educations')
      .preload('experiences')
      .preload('projects', (q) =>
        q.orderBy('is_featured', 'desc').orderBy('sort_order', 'asc').orderBy('created_at', 'desc'),
      )
      .preload('skills')
      .first()

    if (!profile) {
      throw Object.assign(new Error('Portfolio not found'), { status: 404 })
    }

    return serializePublicPortfolio(profile)
  }

  public static async listEducations(user: User) {
    const profile = await this.getOrCreateProfile(user)
    const rows = await Education.query().where('candidate_profile_id', profile.id)
    return rows.map(serializeEducation)
  }

  public static async createEducation(user: User, payload: Record<string, any>) {
    const profile = await this.getOrCreateProfile(user)
    const row = await Education.create({
      candidateProfileId: profile.id,
      school: payload.institution || payload.school,
      degree: payload.degree ?? null,
      fieldOfStudy: payload.field || payload.fieldOfStudy || null,
      startYear: payload.startYear ?? null,
      endYear: payload.endYear ?? null,
      description: payload.description ?? null,
    })
    return serializeEducation(row)
  }

  public static async updateEducation(user: User, id: number, payload: Record<string, any>) {
    const profile = await this.getOrCreateProfile(user)
    const row = await Education.query()
      .where('id', id)
      .where('candidate_profile_id', profile.id)
      .firstOrFail()
    row.merge({
      school: payload.institution || payload.school || row.school,
      degree: payload.degree ?? row.degree,
      fieldOfStudy: payload.field || payload.fieldOfStudy || row.fieldOfStudy,
      startYear: payload.startYear ?? row.startYear,
      endYear: payload.endYear ?? row.endYear,
      description: payload.description ?? row.description,
    })
    await row.save()
    return serializeEducation(row)
  }

  public static async deleteEducation(user: User, id: number) {
    const profile = await this.getOrCreateProfile(user)
    const row = await Education.query()
      .where('id', id)
      .where('candidate_profile_id', profile.id)
      .firstOrFail()
    await row.delete()
  }

  public static async listExperiences(user: User) {
    const profile = await this.getOrCreateProfile(user)
    const rows = await Experience.query().where('candidate_profile_id', profile.id)
    return rows.map(serializeExperience)
  }

  public static async createExperience(user: User, payload: Record<string, any>) {
    const profile = await this.getOrCreateProfile(user)
    const row = await Experience.create({
      candidateProfileId: profile.id,
      company: payload.company,
      title: payload.title,
      location: payload.location ?? null,
      startDate: payload.startDate ? DateTime.fromISO(payload.startDate) : null,
      endDate: payload.endDate ? DateTime.fromISO(payload.endDate) : null,
      isCurrent: !!payload.isCurrent,
      description: payload.description ?? null,
    })
    return serializeExperience(row)
  }

  public static async updateExperience(user: User, id: number, payload: Record<string, any>) {
    const profile = await this.getOrCreateProfile(user)
    const row = await Experience.query()
      .where('id', id)
      .where('candidate_profile_id', profile.id)
      .firstOrFail()
    row.merge({
      company: payload.company ?? row.company,
      title: payload.title ?? row.title,
      location: payload.location ?? row.location,
      startDate: payload.startDate ? DateTime.fromISO(payload.startDate) : row.startDate,
      endDate: payload.endDate ? DateTime.fromISO(payload.endDate) : row.endDate,
      isCurrent: payload.isCurrent ?? row.isCurrent,
      description: payload.description ?? row.description,
    })
    await row.save()
    return serializeExperience(row)
  }

  public static async deleteExperience(user: User, id: number) {
    const profile = await this.getOrCreateProfile(user)
    const row = await Experience.query()
      .where('id', id)
      .where('candidate_profile_id', profile.id)
      .firstOrFail()
    await row.delete()
  }

  public static async listProjects(user: User) {
    const profile = await this.getOrCreateProfile(user)
    const rows = await Project.query()
      .where('candidate_profile_id', profile.id)
      .orderBy('is_featured', 'desc')
      .orderBy('sort_order', 'asc')
      .orderBy('created_at', 'desc')
    return rows.map(serializeProject)
  }

  public static async createProject(user: User, payload: Record<string, any>) {
    const profile = await this.getOrCreateProfile(user)
    if (!payload.name?.trim()) {
      throw Object.assign(new Error('Project title is required'), { status: 422 })
    }
    if (String(payload.name).length > 160) {
      throw Object.assign(new Error('Project title is too long'), { status: 422 })
    }
    const demo = payload.demoUrl ?? payload.url
    const maxOrder = await Project.query()
      .where('candidate_profile_id', profile.id)
      .max('sort_order as max')
    const nextOrder = Number(maxOrder[0].$extras.max ?? 0) + 1
    const row = await Project.create({
      candidateProfileId: profile.id,
      name: String(payload.name).trim(),
      description: payload.description?.trim() || null,
      url: demo !== undefined ? normalizeHttpUrl(demo) : null,
      githubUrl: payload.githubUrl !== undefined ? normalizeHttpUrl(payload.githubUrl) : null,
      imageUrl: payload.imageUrl !== undefined ? normalizeHttpUrl(payload.imageUrl) : null,
      technologies: parseTechnologies(payload.technologies),
      isFeatured: Boolean(payload.isFeatured),
      sortOrder: Number.isFinite(Number(payload.sortOrder)) ? Number(payload.sortOrder) : nextOrder,
    })
    return serializeProject(row)
  }

  public static async updateProject(user: User, id: number, payload: Record<string, any>) {
    const profile = await this.getOrCreateProfile(user)
    const row = await Project.query()
      .where('id', id)
      .where('candidate_profile_id', profile.id)
      .firstOrFail()
    if (payload.name != null) {
      if (!String(payload.name).trim()) {
        throw Object.assign(new Error('Project title is required'), { status: 422 })
      }
      row.name = String(payload.name).trim()
    }
    if (payload.description !== undefined) {
      row.description = payload.description?.trim() || null
    }
    if (payload.demoUrl !== undefined || payload.url !== undefined) {
      row.url = normalizeHttpUrl(payload.demoUrl ?? payload.url)
    }
    if (payload.githubUrl !== undefined) {
      row.githubUrl = normalizeHttpUrl(payload.githubUrl)
    }
    if (payload.imageUrl !== undefined) {
      row.imageUrl = normalizeHttpUrl(payload.imageUrl)
    }
    if (payload.technologies !== undefined) {
      row.technologies = parseTechnologies(payload.technologies)
    }
    if (payload.isFeatured !== undefined) {
      row.isFeatured = Boolean(payload.isFeatured)
    }
    if (payload.sortOrder !== undefined && Number.isFinite(Number(payload.sortOrder))) {
      row.sortOrder = Number(payload.sortOrder)
    }
    await row.save()
    return serializeProject(row)
  }

  public static async reorderProjects(user: User, orderedIds: number[]) {
    const profile = await this.getOrCreateProfile(user)
    const rows = await Project.query().where('candidate_profile_id', profile.id)
    const owned = new Set(rows.map((r) => r.id))
    const ids = orderedIds.filter((id) => owned.has(id))
    await Database.transaction(async (trx) => {
      for (let i = 0; i < ids.length; i++) {
        await Project.query({ client: trx }).where('id', ids[i]).update({ sort_order: i + 1 })
      }
    })
    return this.listProjects(user)
  }

  public static async deleteProject(user: User, id: number) {
    const profile = await this.getOrCreateProfile(user)
    const row = await Project.query()
      .where('id', id)
      .where('candidate_profile_id', profile.id)
      .firstOrFail()
    await row.delete()
  }

  public static async listSkills(user: User) {
    const profile = await this.getOrCreateProfile(user)
    await profile.load('skills')
    return profile.skills.map(serializeSkill)
  }

  public static async syncSkills(user: User, skillIds: (number | string)[]) {
    const profile = await this.getOrCreateProfile(user)
    const ids = skillIds.map(Number).filter(Boolean)
    await Database.transaction(async (trx) => {
      profile.useTransaction(trx)
      await profile.related('skills').sync(ids)
    })
    await profile.load('skills')
    return profile.skills.map(serializeSkill)
  }

  public static async discover(query: Record<string, any>) {
    const page = Number(query.page || 1)
    const builder = CandidateProfile.query()
      .where('is_searchable', true)
      .preload('user')
      .preload('skills')
      .orderBy('updated_at', 'desc')

    if (query.search) {
      builder.where((q) => {
        q.whereILike('headline', `%${query.search}%`)
          .orWhereILike('summary', `%${query.search}%`)
          .orWhereILike('full_name', `%${query.search}%`)
      })
    }

    if (query.skill) {
      builder.whereHas('skills', (q) => {
        q.whereILike('name', `%${query.skill}%`).orWhere('skills.id', query.skill)
      })
    }

    const result = await builder.paginate(page, 20)
    return {
      data: result.all().map(serializeCandidateProfile),
      meta: {
        currentPage: result.currentPage,
        lastPage: result.lastPage,
        total: result.total,
        perPage: result.perPage,
        page: result.currentPage,
      },
    }
  }
}
