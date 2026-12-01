import { DateTime } from 'luxon'
import HiringPost from 'App/Models/HiringPost'
import User from 'App/Models/User'
import { uniqueSlug } from 'App/Helpers/slug'
import { userHasPermission } from 'App/Helpers/permissions'
import AuditService from 'App/Services/AuditService'
import {
  serializeHiringPostOwner,
  serializeHiringPostPublic,
  userAvatarUrl,
} from 'App/Helpers/serializers'
import HiringFeedEngagementService from 'App/Services/HiringFeedEngagementService'

export type HiringPostPayload = {
  title: string
  hiringCompanyName: string
  description: string
  requiredSkills: string[]
  experienceMin: number
  experienceMax?: number | null
  location: string
  employmentType: HiringPost['employmentType']
  applicationMethod: HiringPost['applicationMethod']
  applicationUrl?: string | null
  applicationInstructions?: string | null
  salaryMin?: number | null
  salaryMax?: number | null
  salaryCurrency?: string
  workMode?: HiringPost['workMode'] | null
  openings?: number | null
  lastApplicationDate?: string | null
  contactName?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
}

function assertManage(user: User) {
  if (!userHasPermission(user, 'hiring_feed.manage')) {
    throw Object.assign(new Error('Forbidden'), { status: 403 })
  }
}

function assertModerate(user: User) {
  if (!userHasPermission(user, 'hiring_feed.moderate')) {
    throw Object.assign(new Error('Forbidden'), { status: 403 })
  }
}

function validateApplicationFields(payload: HiringPostPayload) {
  if (payload.applicationMethod === 'url' && !payload.applicationUrl) {
    throw Object.assign(new Error('Application URL is required for URL method'), { status: 422 })
  }
  if (payload.applicationMethod === 'email' && !payload.contactEmail) {
    throw Object.assign(new Error('Contact email is required for email method'), { status: 422 })
  }
  if (payload.applicationMethod === 'instructions' && !payload.applicationInstructions) {
    throw Object.assign(new Error('Application instructions are required'), { status: 422 })
  }
  if (
    payload.experienceMax != null &&
    payload.experienceMin != null &&
    payload.experienceMax < payload.experienceMin
  ) {
    throw Object.assign(new Error('Experience max must be >= min'), { status: 422 })
  }
  if (
    payload.salaryMin != null &&
    payload.salaryMax != null &&
    payload.salaryMax < payload.salaryMin
  ) {
    throw Object.assign(new Error('Salary max must be >= min'), { status: 422 })
  }
}

function applyPayload(post: HiringPost, payload: HiringPostPayload) {
  post.title = payload.title.trim()
  post.hiringCompanyName = payload.hiringCompanyName.trim()
  post.description = payload.description.trim()
  post.requiredSkills = (payload.requiredSkills || []).map((s) => s.trim()).filter(Boolean)
  post.experienceMin = payload.experienceMin
  post.experienceMax = payload.experienceMax ?? null
  post.location = payload.location.trim()
  post.employmentType = payload.employmentType
  post.applicationMethod = payload.applicationMethod
  post.applicationUrl = payload.applicationUrl?.trim() || null
  post.applicationInstructions = payload.applicationInstructions?.trim() || null
  post.salaryMin = payload.salaryMin ?? null
  post.salaryMax = payload.salaryMax ?? null
  post.salaryCurrency = payload.salaryCurrency || 'INR'
  post.workMode = payload.workMode ?? null
  post.openings = payload.openings ?? null
  post.lastApplicationDate = payload.lastApplicationDate
    ? DateTime.fromISO(payload.lastApplicationDate)
    : null
  post.contactName = payload.contactName?.trim() || null
  post.contactEmail = payload.contactEmail?.trim() || null
  post.contactPhone = payload.contactPhone?.trim() || null
}

function isPubliclyVisible(post: HiringPost) {
  if (post.status !== 'published') return false
  if (post.lastApplicationDate && post.lastApplicationDate.endOf('day') < DateTime.now()) {
    return false
  }
  return true
}

export default class HiringFeedService {
  public static async listPublic(
    page = 1,
    filters: Record<string, string | undefined> = {},
    userId?: number | null
  ) {
    const today = DateTime.now().toISODate()
    const builder = HiringPost.query()
      .where('status', 'published')
      .where((q) => {
        q.whereNull('last_application_date').orWhere('last_application_date', '>=', today!)
      })
      .orderBy('published_at', 'desc')

    if (filters.q) {
      const term = `%${filters.q}%`
      builder.where((q) => {
        q.whereILike('title', term)
          .orWhereILike('hiring_company_name', term)
          .orWhereILike('description', term)
          .orWhereILike('location', term)
      })
    }
    if (filters.location) builder.whereILike('location', `%${filters.location}%`)
    if (filters.employmentType) builder.where('employment_type', filters.employmentType)
    if (filters.workMode) builder.where('work_mode', filters.workMode)
    if (filters.experienceMin) {
      builder.where((q) => {
        q.whereNull('experience_max').orWhere('experience_max', '>=', Number(filters.experienceMin))
      })
    }
    if (filters.experienceMax) {
      builder.where('experience_min', '<=', Number(filters.experienceMax))
    }

    const result = await builder.preload('creator').paginate(page, 12)
    const posts = result.all()
    const summaries = await HiringFeedEngagementService.engagementSummariesBatch(
      posts.map((p) => p.id),
      userId
    )
    const data: Record<string, unknown>[] = posts.map((post) => ({
      ...serializeHiringPostPublic(post),
      ...summaries.get(post.id),
    }))
    return {
      data,
      meta: result.getMeta(),
    }
  }

  public static async showPublic(slug: string, userId?: number | null) {
    const post = await HiringPost.query().where('slug', slug).preload('creator').firstOrFail()
    if (!isPubliclyVisible(post)) {
      throw Object.assign(new Error('Not found'), { status: 404 })
    }
    const engagement = await HiringFeedEngagementService.engagementSummary(post.id, userId)
    return { ...serializeHiringPostPublic(post), ...engagement }
  }

  public static async showPublisher(publisherId: number, page = 1) {
    const publisher = await User.find(publisherId)
    if (!publisher) {
      throw Object.assign(new Error('Not found'), { status: 404 })
    }

    const today = DateTime.now().toISODate()
    const result = await HiringPost.query()
      .where('created_by', publisher.id)
      .where('status', 'published')
      .where((q) => {
        q.whereNull('last_application_date').orWhere('last_application_date', '>=', today!)
      })
      .preload('creator')
      .orderBy('published_at', 'desc')
      .paginate(page, 12)

    if (
      result.total === 0 &&
      !userHasPermission(publisher, 'hiring_feed.manage')
    ) {
      throw Object.assign(new Error('Not found'), { status: 404 })
    }

    return {
      publisher: {
        id: publisher.id,
        name: publisher.name,
        gender: publisher.gender || undefined,
        avatarUrl: userAvatarUrl(publisher),
      },
      data: result.all().map(serializeHiringPostPublic),
      meta: result.getMeta(),
    }
  }

  public static async listMine(user: User, page = 1, status?: string) {
    assertManage(user)
    const builder = HiringPost.query().where('created_by', user.id).orderBy('updated_at', 'desc')
    if (status) builder.where('status', status)
    const result = await builder.paginate(page, 20)
    return {
      data: result.all().map(serializeHiringPostOwner),
      meta: result.getMeta(),
    }
  }

  public static async showMine(user: User, id: number) {
    assertManage(user)
    const post = await HiringPost.query().where('id', id).where('created_by', user.id).firstOrFail()
    return serializeHiringPostOwner(post)
  }

  public static async create(user: User, payload: HiringPostPayload, ip?: string) {
    assertManage(user)
    validateApplicationFields(payload)
    const slug = await uniqueSlug(payload.title, async (s) => Boolean(await HiringPost.findBy('slug', s)))
    const post = new HiringPost()
    post.createdBy = user.id
    post.slug = slug
    post.status = 'draft'
    applyPayload(post, payload)
    await post.save()
    await AuditService.log({
      actorId: user.id,
      action: 'hiring_feed.create',
      entityType: 'hiring_post',
      entityId: post.id,
      ipAddress: ip,
    })
    return serializeHiringPostOwner(post)
  }

  public static async update(user: User, id: number, payload: HiringPostPayload, ip?: string) {
    assertManage(user)
    validateApplicationFields(payload)
    const post = await HiringPost.query().where('id', id).where('created_by', user.id).firstOrFail()
    if (!['draft', 'rejected', 'pending_approval'].includes(post.status)) {
      throw Object.assign(new Error('Only draft, rejected, or pending posts can be edited'), {
        status: 422,
      })
    }
    applyPayload(post, payload)
    if (post.status === 'rejected') {
      post.status = 'draft'
      post.rejectionReason = null
    }
    await post.save()
    await AuditService.log({
      actorId: user.id,
      action: 'hiring_feed.update',
      entityType: 'hiring_post',
      entityId: post.id,
      ipAddress: ip,
    })
    return serializeHiringPostOwner(post)
  }

  public static async submit(user: User, id: number, ip?: string) {
    assertManage(user)
    const post = await HiringPost.query().where('id', id).where('created_by', user.id).firstOrFail()
    if (!['draft', 'rejected'].includes(post.status)) {
      throw Object.assign(new Error('Only draft or rejected posts can be submitted'), { status: 422 })
    }
    validateApplicationFields({
      title: post.title,
      hiringCompanyName: post.hiringCompanyName,
      description: post.description,
      requiredSkills: post.requiredSkills,
      experienceMin: post.experienceMin,
      experienceMax: post.experienceMax,
      location: post.location,
      employmentType: post.employmentType,
      applicationMethod: post.applicationMethod,
      applicationUrl: post.applicationUrl,
      applicationInstructions: post.applicationInstructions,
      contactEmail: post.contactEmail,
    })
    post.status = 'pending_approval'
    post.rejectionReason = null
    await post.save()
    await AuditService.log({
      actorId: user.id,
      action: 'hiring_feed.submit',
      entityType: 'hiring_post',
      entityId: post.id,
      ipAddress: ip,
    })
    return serializeHiringPostOwner(post)
  }

  public static async close(user: User, id: number, ip?: string) {
    assertManage(user)
    const post = await HiringPost.query().where('id', id).where('created_by', user.id).firstOrFail()
    if (post.status !== 'published') {
      throw Object.assign(new Error('Only published posts can be closed'), { status: 422 })
    }
    post.status = 'closed'
    post.closedAt = DateTime.now()
    await post.save()
    await AuditService.log({
      actorId: user.id,
      action: 'hiring_feed.close',
      entityType: 'hiring_post',
      entityId: post.id,
      ipAddress: ip,
    })
    return serializeHiringPostOwner(post)
  }

  public static async listForAdmin(page = 1, status = 'pending_approval') {
    const builder = HiringPost.query()
      .preload('creator')
      .orderBy('updated_at', 'desc')
    if (status && status !== 'all') builder.where('status', status)
    const result = await builder.paginate(page, 20)
    return {
      data: result.all().map(serializeHiringPostOwner),
      meta: result.getMeta(),
    }
  }

  public static async showForAdmin(id: number) {
    const post = await HiringPost.query().where('id', id).preload('creator').firstOrFail()
    return serializeHiringPostOwner(post)
  }

  public static async approve(user: User, id: number, ip?: string) {
    assertModerate(user)
    const post = await HiringPost.findOrFail(id)
    if (post.status !== 'pending_approval') {
      throw Object.assign(new Error('Only pending posts can be approved'), { status: 422 })
    }
    post.status = 'published'
    post.publishedAt = DateTime.now()
    post.moderatedBy = user.id
    post.moderatedAt = DateTime.now()
    post.rejectionReason = null
    await post.save()
    await AuditService.log({
      actorId: user.id,
      action: 'hiring_feed.approve',
      entityType: 'hiring_post',
      entityId: post.id,
      ipAddress: ip,
    })
    return serializeHiringPostOwner(post)
  }

  public static async reject(user: User, id: number, reason: string, ip?: string) {
    assertModerate(user)
    if (!reason?.trim()) {
      throw Object.assign(new Error('Rejection reason is required'), { status: 422 })
    }
    const post = await HiringPost.findOrFail(id)
    if (post.status !== 'pending_approval') {
      throw Object.assign(new Error('Only pending posts can be rejected'), { status: 422 })
    }
    post.status = 'rejected'
    post.rejectionReason = reason.trim()
    post.moderatedBy = user.id
    post.moderatedAt = DateTime.now()
    await post.save()
    await AuditService.log({
      actorId: user.id,
      action: 'hiring_feed.reject',
      entityType: 'hiring_post',
      entityId: post.id,
      metadata: { reason: reason.trim() },
      ipAddress: ip,
    })
    return serializeHiringPostOwner(post)
  }
}
