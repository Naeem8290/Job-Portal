import { DateTime } from 'luxon'
import Listing from 'App/Models/Listing'
import Skill from 'App/Models/Skill'
import Company from 'App/Models/Company'
import { uniqueSlug } from 'App/Helpers/slug'
import { paginateMeta, serializeListing } from 'App/Helpers/serializers'
import { assertTransition, ListingStatus } from 'App/Helpers/listingLifecycle'
import Database from '@ioc:Adonis/Lucid/Database'
import ScreeningQuestionService, {
  ScreeningQuestionInput,
} from 'App/Services/ScreeningQuestionService'

type ListingInput = {
  title: string
  type?: 'job' | 'internship'
  description?: string
  requirements?: string
  responsibilities?: string
  workMode?: string
  locationType?: string
  location?: string
  city?: string
  state?: string
  experienceMin?: number
  experienceMax?: number
  salaryMin?: number
  salaryMax?: number
  stipendMin?: number
  stipendMax?: number
  durationMonths?: number
  skillIds?: number[]
  requiredSkillIds?: number[]
  preferredSkillIds?: number[]
  status?: string
  expiresAt?: string | null
  applyDeadline?: string | null
  screeningQuestions?: ScreeningQuestionInput[]
}

function skillPivotMap(payload: ListingInput) {
  const map: Record<number, { preference: 'required' | 'preferred' }> = {}
  const required = payload.requiredSkillIds?.length
    ? payload.requiredSkillIds
    : payload.skillIds || []
  const preferred = payload.preferredSkillIds || []
  for (const id of required) {
    if (Number.isFinite(Number(id))) map[Number(id)] = { preference: 'required' }
  }
  for (const id of preferred) {
    if (Number.isFinite(Number(id))) map[Number(id)] = { preference: 'preferred' }
  }
  return map
}

function parseExpiry(payload: ListingInput) {
  const raw = payload.expiresAt !== undefined ? payload.expiresAt : payload.applyDeadline
  if (raw === undefined) return undefined
  if (raw === null || raw === '') return null
  const dt = DateTime.fromISO(String(raw))
  if (!dt.isValid) {
    throw Object.assign(new Error('Invalid expiration date'), { status: 422 })
  }
  return dt
}

function parseLocation(input: ListingInput) {
  if (input.city || input.state) {
    return { city: input.city ?? null, state: input.state ?? null }
  }
  if (input.location) {
    const parts = input.location.split(',').map((p) => p.trim())
    return { city: parts[0] || null, state: parts[1] || null }
  }
  return { city: null, state: null }
}

const TITLE_STOP_WORDS = new Set([
  'and',
  'the',
  'for',
  'with',
  'job',
  'jobs',
  'role',
  'roles',
  'senior',
  'junior',
  'intern',
  'internship',
  'full',
  'time',
  'part',
])

function tokenizeTitle(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/[\s/-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !TITLE_STOP_WORDS.has(t))
}

function scoreRelatedListing(
  source: Listing,
  candidate: Listing,
  sourceSkillIds: number[],
  sourceTokens: string[]
) {
  let score = 0
  const candidateSkillIds = new Set((candidate.skills || []).map((s) => s.id))
  let sharedSkills = 0
  for (const id of sourceSkillIds) {
    if (candidateSkillIds.has(id)) sharedSkills += 1
  }
  score += Math.min(sharedSkills * 10, 40)

  if (source.type === candidate.type) score += 5

  const candidateTokens = new Set(tokenizeTitle(candidate.title))
  let titleHits = 0
  for (const token of sourceTokens) {
    if (candidateTokens.has(token)) titleHits += 1
  }
  score += Math.min(titleHits * 8, 24)

  if (source.locationType && source.locationType === candidate.locationType) score += 6

  const sourceCity = source.city?.trim().toLowerCase()
  const sourceState = source.state?.trim().toLowerCase()
  const candCity = candidate.city?.trim().toLowerCase()
  const candState = candidate.state?.trim().toLowerCase()
  if (sourceCity && candCity && sourceCity === candCity) score += 8
  else if (sourceState && candState && sourceState === candState) score += 4

  return score
}

export default class ListingService {
  public static async listPublic(type: 'job' | 'internship', query: Record<string, any>) {
    const page = Number(query.page || 1)
    const perPage = Math.min(Number(query.perPage || 20), 50)
    const now = DateTime.now().toSQL()!

    const sortWhitelist = [
      'published_at',
      'title',
      'salary_min',
      'salary_max',
      'stipend_min',
      'stipend_max',
      'experience_min',
      'duration_months',
    ] as const
    const sortBy = sortWhitelist.includes(query.sortBy as typeof sortWhitelist[number])
      ? (query.sortBy as string)
      : 'published_at'
    const sortOrder = query.sortOrder === 'asc' ? 'asc' : 'desc'

    const builder = Listing.query()
      .where('type', type)
      .where('status', 'published')
      .whereNull('deleted_at')
      .where((q) => {
        q.whereNull('apply_deadline').orWhere('apply_deadline', '>=', now)
      })
      .preload('company')
      .preload('skills')

    if (query.search) {
      const term = String(query.search).trim()
      builder.where((q) => {
        q.whereILike('title', `%${term}%`)
          .orWhereILike('description', `%${term}%`)
          .orWhereHas('company', (cq) => {
            cq.whereILike('name', `%${term}%`)
          })
          .orWhereHas('skills', (sq) => {
            sq.whereILike('name', `%${term}%`)
          })
      })
    }

    if (query.location) {
      const loc = String(query.location).trim()
      builder.where((q) => {
        q.whereILike('city', `%${loc}%`).orWhereILike('state', `%${loc}%`)
      })
    }

    if (query.workMode) {
      builder.where('location_type', query.workMode)
    }

    if (query.experienceMin !== undefined && query.experienceMin !== null) {
      const min = Number(query.experienceMin)
      builder.where((q) => {
        q.whereNull('experience_max').orWhere('experience_max', '>=', min)
      })
    }

    if (query.experienceMax !== undefined && query.experienceMax !== null) {
      const max = Number(query.experienceMax)
      builder.where((q) => {
        q.whereNull('experience_min').orWhere('experience_min', '<=', max)
      })
    }

    if (type === 'job') {
      if (query.salaryMin !== undefined && query.salaryMin !== null) {
        const min = Number(query.salaryMin)
        builder.where((q) => {
          q.whereNull('salary_max').orWhere('salary_max', '>=', min)
        })
      }
      if (query.salaryMax !== undefined && query.salaryMax !== null) {
        const max = Number(query.salaryMax)
        builder.where((q) => {
          q.whereNull('salary_min').orWhere('salary_min', '<=', max)
        })
      }
    }

    if (type === 'internship') {
      if (query.stipendMin !== undefined && query.stipendMin !== null) {
        const min = Number(query.stipendMin)
        builder.where((q) => {
          q.whereNull('stipend_max').orWhere('stipend_max', '>=', min)
        })
      }
      if (query.stipendMax !== undefined && query.stipendMax !== null) {
        const max = Number(query.stipendMax)
        builder.where((q) => {
          q.whereNull('stipend_min').orWhere('stipend_min', '<=', max)
        })
      }
      if (query.durationMonths !== undefined && query.durationMonths !== null) {
        builder.where('duration_months', Number(query.durationMonths))
      }
      if (query.paid === 'true' || query.paid === '1') {
        builder.where((q) => {
          q.where('stipend_min', '>', 0).orWhere('stipend_max', '>', 0)
        })
      } else if (query.paid === 'false' || query.paid === '0') {
        builder.where((q) => {
          q.where((inner) => {
            inner.whereNull('stipend_min').orWhere('stipend_min', 0)
          }).andWhere((inner) => {
            inner.whereNull('stipend_max').orWhere('stipend_max', 0)
          })
        })
      }
    }

    if (query.postedWithin) {
      const days = query.postedWithin === '1d' ? 1 : query.postedWithin === '7d' ? 7 : 30
      const since = DateTime.now().minus({ days }).toSQL()!
      builder.where('published_at', '>=', since)
    }

    builder.orderBy(sortBy, sortOrder)

    const result = await builder.paginate(page, perPage)
    return {
      data: result.all().map(serializeListing),
      meta: paginateMeta(result),
    }
  }

  public static async findPublicBySlug(type: 'job' | 'internship', slug: string) {
    const listing = await Listing.query()
      .where('slug', slug)
      .where('type', type)
      .where('status', 'published')
      .whereNull('deleted_at')
      .preload('company')
      .preload('skills')
      .preload('screeningQuestions', (q) => q.orderBy('sort_order', 'asc').orderBy('id', 'asc'))
      .firstOrFail()
    return serializeListing(listing)
  }

  /**
   * Related public listings scored by shared skills, title overlap, and location/work mode.
   * Returns both jobs and internships when relevant. Empty data when nothing scores.
   */
  public static async findRelatedPublic(type: 'job' | 'internship', slug: string, limit = 6) {
    const take = Math.min(Math.max(Number(limit) || 6, 1), 12)
    const source = await Listing.query()
      .where('slug', slug)
      .where('type', type)
      .whereNull('deleted_at')
      .preload('skills')
      .firstOrFail()

    const skillIds = source.skills.map((s) => s.id)
    const titleTokens = tokenizeTitle(source.title)
    const now = DateTime.now().toSQL()!

    const builder = Listing.query()
      .whereNot('id', source.id)
      .where('status', 'published')
      .whereNull('deleted_at')
      .where((q) => {
        q.whereNull('apply_deadline').orWhere('apply_deadline', '>=', now)
      })
      .preload('company')
      .preload('skills')
      .orderBy('published_at', 'desc')
      .limit(80)

    builder.where((q) => {
      let narrowed = false
      if (skillIds.length) {
        q.orWhereHas('skills', (sq) => {
          sq.whereIn('skills.id', skillIds)
        })
        narrowed = true
      }
      if (source.locationType) {
        q.orWhere('location_type', source.locationType)
        narrowed = true
      }
      if (source.city) {
        q.orWhereILike('city', source.city)
        narrowed = true
      }
      if (source.state) {
        q.orWhereILike('state', source.state)
        narrowed = true
      }
      for (const token of titleTokens.slice(0, 4)) {
        q.orWhereILike('title', `%${token}%`)
        narrowed = true
      }
      if (!narrowed) {
        q.where('type', source.type)
      }
    })

    const rows = await builder
    const scored = rows
      .map((row) => ({
        row,
        score: scoreRelatedListing(source, row, skillIds, titleTokens),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score
        const aPub = a.row.publishedAt?.toMillis() ?? 0
        const bPub = b.row.publishedAt?.toMillis() ?? 0
        return bPub - aPub
      })
      .slice(0, take)

    return { data: scored.map((item) => serializeListing(item.row)) }
  }

  public static async listPublicByIds(ids: number[]) {
    const unique = [...new Set(ids.filter((id) => Number.isFinite(id) && id > 0))].slice(0, 20)
    if (!unique.length) return { data: [] as ReturnType<typeof serializeListing>[] }

    const now = DateTime.now().toSQL()!
    const rows = await Listing.query()
      .whereIn('id', unique)
      .where('status', 'published')
      .whereNull('deleted_at')
      .where((q) => {
        q.whereNull('apply_deadline').orWhere('apply_deadline', '>=', now)
      })
      .preload('company')
      .preload('skills')

    const order = new Map(unique.map((id, index) => [id, index]))
    const sorted = rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
    return { data: sorted.map(serializeListing) }
  }

  public static async listForCompany(companyId: number, query: Record<string, any>) {
    const page = Number(query.page || 1)
    const builder = Listing.query()
      .where('company_id', companyId)
      .whereNull('deleted_at')
      .preload('company')
      .preload('skills')
      .orderBy('created_at', 'desc')

    if (query.status) {
      builder.where('status', query.status)
    }

    const result = await builder.paginate(page, 20)
    return {
      data: result.all().map(serializeListing),
      meta: paginateMeta(result),
    }
  }

  public static async findForCompany(companyId: number, id: number) {
    const listing = await Listing.query()
      .where('id', id)
      .where('company_id', companyId)
      .whereNull('deleted_at')
      .preload('company')
      .preload('skills')
      .preload('screeningQuestions', (q) => q.orderBy('sort_order', 'asc').orderBy('id', 'asc'))
      .firstOrFail()
    return serializeListing(listing)
  }

  public static async create(company: Company, userId: number, payload: ListingInput) {
    const type = payload.type || 'job'
    const { city, state } = parseLocation(payload)
    const slug = await uniqueSlug(payload.title, async (s) => !!(await Listing.findBy('slug', s)))

    const expiry = parseExpiry(payload)

    const listing = await Database.transaction(async (trx) => {
      const created = await Listing.create(
        {
          companyId: company.id,
          createdBy: userId,
          type,
          title: payload.title,
          slug,
          description: payload.description || '',
          requirements: payload.requirements || null,
          responsibilities: payload.responsibilities || null,
          locationType: (payload.workMode || payload.locationType || 'onsite') as Listing['locationType'],
          city,
          state,
          experienceMin: payload.experienceMin ?? null,
          experienceMax: payload.experienceMax ?? null,
          salaryMin: payload.salaryMin ?? null,
          salaryMax: payload.salaryMax ?? null,
          stipendMin: payload.stipendMin ?? null,
          stipendMax: payload.stipendMax ?? null,
          durationMonths: payload.durationMonths ?? null,
          applyDeadline: expiry === undefined ? null : expiry,
          status: 'draft',
        },
        { client: trx }
      )

      const pivots = skillPivotMap(payload)
      if (Object.keys(pivots).length) {
        await created.related('skills').attach(pivots, trx)
      }

      await ScreeningQuestionService.syncForListing(created.id, payload.screeningQuestions, trx)

      return created
    })

    await listing.load('company')
    await listing.load('skills')
    await listing.load('screeningQuestions', (q) => q.orderBy('sort_order', 'asc').orderBy('id', 'asc'))
    return serializeListing(listing)
  }

  public static async findLikelyDuplicates(
    companyId: number,
    title: string,
    type?: string,
    excludeId?: number
  ) {
    const normalized = title.trim().toLowerCase().replace(/\s+/g, ' ')
    if (normalized.length < 3) return { data: [] as ReturnType<typeof serializeListing>[] }

    const builder = Listing.query()
      .where('company_id', companyId)
      .whereNull('deleted_at')
      .whereNotIn('status', ['archived'])
      .preload('company')
      .preload('skills')
      .limit(8)

    if (type) builder.where('type', type)
    if (excludeId) builder.whereNot('id', excludeId)

    const rows = await builder
    const matches = rows.filter((row) => {
      const other = row.title.trim().toLowerCase().replace(/\s+/g, ' ')
      return other === normalized || other.includes(normalized) || normalized.includes(other)
    })
    return { data: matches.map(serializeListing) }
  }

  public static async update(companyId: number, id: number, payload: ListingInput) {
    const listing = await Listing.query()
      .where('id', id)
      .where('company_id', companyId)
      .whereNull('deleted_at')
      .firstOrFail()

    const { city, state } = parseLocation(payload)
    const expiry = parseExpiry(payload)

    await Database.transaction(async (trx) => {
      listing.useTransaction(trx)
      listing.merge({
        title: payload.title ?? listing.title,
        description: payload.description ?? listing.description,
        requirements: payload.requirements ?? listing.requirements,
        responsibilities: payload.responsibilities ?? listing.responsibilities,
        locationType: (payload.workMode || payload.locationType || listing.locationType) as Listing['locationType'],
        city: city ?? listing.city,
        state: state ?? listing.state,
        experienceMin: payload.experienceMin ?? listing.experienceMin,
        experienceMax: payload.experienceMax ?? listing.experienceMax,
        salaryMin: payload.salaryMin ?? listing.salaryMin,
        salaryMax: payload.salaryMax ?? listing.salaryMax,
        stipendMin: payload.stipendMin ?? listing.stipendMin,
        stipendMax: payload.stipendMax ?? listing.stipendMax,
        durationMonths: payload.durationMonths ?? listing.durationMonths,
        ...(expiry !== undefined ? { applyDeadline: expiry } : {}),
      })

      await listing.save()

      if (
        payload.skillIds !== undefined ||
        payload.requiredSkillIds !== undefined ||
        payload.preferredSkillIds !== undefined
      ) {
        await listing.related('skills').sync(skillPivotMap(payload), false, trx)
      }

      await ScreeningQuestionService.syncForListing(listing.id, payload.screeningQuestions, trx)
    })

    await listing.load('company')
    await listing.load('skills')
    await listing.load('screeningQuestions', (q) => q.orderBy('sort_order', 'asc').orderBy('id', 'asc'))
    return serializeListing(listing)
  }

  public static async softDelete(companyId: number, id: number) {
    const listing = await Listing.query()
      .where('id', id)
      .where('company_id', companyId)
      .whereNull('deleted_at')
      .firstOrFail()
    listing.deletedAt = DateTime.now()
    listing.status = 'archived'
    await listing.save()
  }

  private static async loadOwned(companyId: number, id: number) {
    return Listing.query()
      .where('id', id)
      .where('company_id', companyId)
      .whereNull('deleted_at')
      .firstOrFail()
  }

  private static async serializeOwned(listing: Listing) {
    await listing.load('company')
    await listing.load('skills')
    return serializeListing(listing)
  }

  public static async publish(companyId: number, id: number) {
    const listing = await this.loadOwned(companyId, id)
    assertTransition(listing.status as ListingStatus, 'publish')
    if (listing.applyDeadline && listing.applyDeadline < DateTime.now()) {
      throw Object.assign(new Error('Set a future expiration date before publishing'), { status: 422 })
    }
    listing.status = 'published'
    listing.publishedAt = listing.publishedAt ?? DateTime.now()
    await listing.save()
    return this.serializeOwned(listing)
  }

  public static async pause(companyId: number, id: number) {
    const listing = await this.loadOwned(companyId, id)
    assertTransition(listing.status as ListingStatus, 'pause')
    listing.status = 'paused'
    await listing.save()
    return this.serializeOwned(listing)
  }

  public static async resume(companyId: number, id: number) {
    const listing = await this.loadOwned(companyId, id)
    assertTransition(listing.status as ListingStatus, 'resume')
    if (listing.applyDeadline && listing.applyDeadline < DateTime.now()) {
      throw Object.assign(new Error('Listing expiration date has passed; update expiry before resuming'), {
        status: 422,
      })
    }
    listing.status = 'published'
    await listing.save()
    return this.serializeOwned(listing)
  }

  public static async close(companyId: number, id: number) {
    const listing = await this.loadOwned(companyId, id)
    assertTransition(listing.status as ListingStatus, 'close')
    listing.status = 'closed'
    await listing.save()
    return this.serializeOwned(listing)
  }

  /** Idempotent: mark published/paused listings past apply_deadline as expired. */
  public static async expireDueListings() {
    const now = DateTime.now().toSQL()!
    const due = await Listing.query()
      .whereIn('status', ['published', 'paused'])
      .whereNotNull('apply_deadline')
      .where('apply_deadline', '<', now)
      .whereNull('deleted_at')

    let count = 0
    for (const listing of due) {
      listing.status = 'expired'
      await listing.save()
      count++
    }
    return { expired: count }
  }

  public static async listSkills() {
    const skills = await Skill.query().orderBy('name', 'asc')
    return skills.map((s) => ({ id: s.id, name: s.name }))
  }
}
