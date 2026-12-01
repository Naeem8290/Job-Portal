import Company from 'App/Models/Company'
import CompanyMember from 'App/Models/CompanyMember'
import User from 'App/Models/User'
import Listing from 'App/Models/Listing'
import { uniqueSlug } from 'App/Helpers/slug'
import { paginateMeta, serializeCompany, serializeListing, serializeTeamMember } from 'App/Helpers/serializers'
import Database from '@ioc:Adonis/Lucid/Database'
import AuditService from 'App/Services/AuditService'
import { DateTime } from 'luxon'

export default class CompanyService {
  public static async listPublic(query: Record<string, any>) {
    const page = Number(query.page || 1)
    const builder = Company.query()
      .whereNull('deleted_at')
      .where('verification_status', 'verified')
      .orderBy('name', 'asc')

    if (query.search) {
      builder.whereILike('name', `%${query.search}%`)
    }

    const result = await builder.paginate(page, 20)
    const data = await Promise.all(
      result.all().map(async (c) => {
        const count = await Listing.query()
          .where('company_id', c.id)
          .where('status', 'published')
          .whereNull('deleted_at')
          .count('* as total')
        return serializeCompany(c, Number(count[0].$extras.total))
      })
    )

    return { data, meta: paginateMeta(result) }
  }

  public static async findPublicBySlug(slug: string) {
    const company = await Company.query()
      .where('slug', slug)
      .whereNull('deleted_at')
      .firstOrFail()

    const now = DateTime.now().toSQL()!
    const listings = await Listing.query()
      .where('company_id', company.id)
      .where('status', 'published')
      .whereNull('deleted_at')
      .where((q) => {
        q.whereNull('apply_deadline').orWhere('apply_deadline', '>=', now)
      })
      .preload('company')
      .preload('skills')
      .orderBy('published_at', 'desc')
      .limit(50)

    return {
      ...serializeCompany(company, listings.length),
      listings: listings.map(serializeListing),
    }
  }

  public static async createForRecruiter(user: User, payload: Record<string, any>) {
    const existing = await CompanyMember.query().where('user_id', user.id).first()
    if (existing) {
      throw Object.assign(new Error('You already belong to a company'), { status: 422 })
    }

    const slug = await uniqueSlug(payload.name || payload.companyName || 'company', async (s) => {
      return !!(await Company.findBy('slug', s))
    })

    const company = await Database.transaction(async (trx) => {
      const created = await Company.create(
        {
          name: payload.name || payload.companyName,
          slug,
          website: payload.website ?? null,
          description: payload.description ?? null,
          industry: payload.industry ?? null,
          size: payload.size ?? null,
          city: payload.city ?? null,
          state: payload.state ?? null,
          verificationStatus: 'pending',
        },
        { client: trx }
      )

      await CompanyMember.create(
        {
          companyId: created.id,
          userId: user.id,
          memberRole: 'owner',
        },
        { client: trx }
      )

      return created
    })

    return serializeCompany(company)
  }

  public static async getForMember(company: Company) {
    if (company.reviewedBy) {
      await company.load('reviewer')
    }
    return serializeCompany(company)
  }

  public static async updateForMember(company: Company, payload: Record<string, any>) {
    const next = {
      name: payload.name ?? company.name,
      website: payload.website ?? company.website,
      description: payload.description ?? company.description,
      industry: payload.industry ?? company.industry,
      size: payload.size ?? company.size,
      city: payload.city ?? company.city,
      state: payload.state ?? company.state,
    }

    const materialChanged =
      next.name !== company.name ||
      (next.website ?? null) !== (company.website ?? null) ||
      (next.description ?? null) !== (company.description ?? null) ||
      (next.industry ?? null) !== (company.industry ?? null) ||
      (next.size ?? null) !== (company.size ?? null) ||
      (next.city ?? null) !== (company.city ?? null) ||
      (next.state ?? null) !== (company.state ?? null)

    company.merge(next)

    if (materialChanged && company.verificationStatus === 'verified') {
      company.verificationStatus = 'pending'
      company.verifiedAt = null
      company.verificationExpiresAt = null
      company.verificationNotes =
        'Company details changed after approval. Re-verification required.'
      company.reviewedBy = null
      company.reviewedAt = null
    }

    await company.save()
    return serializeCompany(company)
  }

  public static async submitVerification(company: Company, membership: CompanyMember) {
    if (!['owner', 'admin'].includes(membership.memberRole)) {
      throw Object.assign(new Error('Only company owners or admins can request verification'), {
        status: 403,
      })
    }

    if (company.verificationStatus === 'pending') {
      throw Object.assign(new Error('Verification request already pending'), { status: 422 })
    }
    if (company.verificationStatus === 'verified') {
      throw Object.assign(new Error('Company is already verified'), { status: 422 })
    }

    if (!company.name?.trim() || !company.description?.trim() || !company.industry?.trim()) {
      throw Object.assign(
        new Error('Complete company name, industry, and description before requesting verification'),
        { status: 422 }
      )
    }

    company.verificationStatus = 'pending'
    company.verificationNotes = null
    company.verifiedAt = null
    company.verificationExpiresAt = null
    company.reviewedBy = null
    company.reviewedAt = null
    await company.save()

    await AuditService.log({
      actorId: membership.userId,
      action: 'recruiter.company.verification_submit',
      entityType: 'company',
      entityId: company.id,
      metadata: {},
    })

    return serializeCompany(company)
  }

  public static async listMembers(companyId: number) {
    const members = await CompanyMember.query()
      .where('company_id', companyId)
      .preload('user')
      .orderBy('id', 'asc')
    return members.map(serializeTeamMember)
  }

  public static async inviteMember(
    company: Company,
    actor: CompanyMember,
    payload: { email: string; role?: string }
  ) {
    if (!['owner', 'admin'].includes(actor.memberRole)) {
      throw Object.assign(new Error('Only owners/admins can invite'), { status: 403 })
    }

    const user = await User.findBy('email', payload.email.toLowerCase())
    if (!user) {
      throw Object.assign(new Error('User not found'), { status: 404 })
    }
    if (user.role !== 'recruiter') {
      throw Object.assign(new Error('User must be a recruiter'), { status: 422 })
    }

    const existing = await CompanyMember.query().where('user_id', user.id).first()
    if (existing) {
      throw Object.assign(new Error('User already in a company'), { status: 422 })
    }

    const member = await CompanyMember.create({
      companyId: company.id,
      userId: user.id,
      memberRole: (payload.role as CompanyMember['memberRole']) || 'recruiter',
    })
    await member.load('user')
    return serializeTeamMember(member)
  }

  public static async updateMember(
    company: Company,
    actor: CompanyMember,
    memberId: number,
    payload: Record<string, any>
  ) {
    if (!['owner', 'admin'].includes(actor.memberRole)) {
      throw Object.assign(new Error('Forbidden'), { status: 403 })
    }

    const member = await CompanyMember.query()
      .where('id', memberId)
      .where('company_id', company.id)
      .preload('user')
      .firstOrFail()

    if (payload.role) {
      member.memberRole = payload.role
      await member.save()
    }
    return serializeTeamMember(member)
  }

  public static async removeMember(company: Company, actor: CompanyMember, memberId: number) {
    if (!['owner', 'admin'].includes(actor.memberRole)) {
      throw Object.assign(new Error('Forbidden'), { status: 403 })
    }

    const member = await CompanyMember.query()
      .where('id', memberId)
      .where('company_id', company.id)
      .firstOrFail()

    if (member.memberRole === 'owner') {
      throw Object.assign(new Error('Cannot remove owner'), { status: 422 })
    }

    await member.delete()
  }

  public static async verify(companyId: number, status: string, notes: string | undefined, actorId: number) {
    if (!['verified', 'rejected'].includes(status)) {
      throw Object.assign(new Error('Status must be verified or rejected'), { status: 422 })
    }
    if (status === 'rejected' && !String(notes || '').trim()) {
      throw Object.assign(new Error('Rejection reason is required'), { status: 422 })
    }

    const company = await Database.transaction(async (trx) => {
      const row = await Company.query({ client: trx }).where('id', companyId).forUpdate().firstOrFail()
      if (row.verificationStatus !== 'pending') {
        throw Object.assign(new Error('Only pending verification requests can be reviewed'), {
          status: 422,
        })
      }

      const now = DateTime.now()
      row.verificationStatus = status as Company['verificationStatus']
      row.verificationNotes = notes?.trim() || null
      row.verifiedAt = status === 'verified' ? now : null
      row.verificationExpiresAt = status === 'verified' ? now.plus({ days: 365 }) : null
      row.reviewedBy = actorId
      row.reviewedAt = now
      await row.useTransaction(trx).save()
      return row
    })

    await company.load('reviewer')

    await AuditService.log({
      actorId,
      action: 'admin.company.verify',
      entityType: 'company',
      entityId: company.id,
      metadata: { status, notes: notes?.trim() || null },
    })

    return serializeCompany(company)
  }

  /** Idempotent: verified companies past verification_expires_at return to pending. */
  public static async expireDueVerifications() {
    const now = DateTime.now().toSQL()!
    const due = await Company.query()
      .where('verification_status', 'verified')
      .whereNotNull('verification_expires_at')
      .where('verification_expires_at', '<', now)
      .whereNull('deleted_at')

    let expired = 0
    for (const company of due) {
      company.verificationStatus = 'pending'
      company.verifiedAt = null
      company.verificationExpiresAt = null
      company.verificationNotes = 'Verification expired. Please submit for renewal.'
      await company.save()
      expired += 1
    }
    return { expired }
  }
}
