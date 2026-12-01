import { DateTime } from 'luxon'
import Company from 'App/Models/Company'
import User from 'App/Models/User'
import Listing from 'App/Models/Listing'
import Report from 'App/Models/Report'
import AuditLog from 'App/Models/AuditLog'
import {
  paginateMeta,
  serializeAuditLog,
  serializeCompany,
  serializeListing,
  serializeUser,
} from 'App/Helpers/serializers'
import AuditService from 'App/Services/AuditService'
import CompanyService from 'App/Services/CompanyService'

export default class AdminService {
  public static async listCompanies(page = 1, status?: string) {
    const builder = Company.query().whereNull('deleted_at').orderBy('updated_at', 'desc')
    const filter = status || 'pending'
    if (filter !== 'all') {
      builder.where('verification_status', filter)
    }
    const result = await builder.preload('reviewer').paginate(page, 20)
    return {
      data: result.all().map((c) => serializeCompany(c)),
      meta: paginateMeta(result),
    }
  }

  public static verifyCompany(id: number, status: string, notes: string | undefined, actorId: number) {
    return CompanyService.verify(id, status, notes, actorId)
  }

  public static async reportSummary() {
    const rows = await Report.query().select('target_type').count('* as total').groupBy('target_type')
    return rows.map((r) => ({
      type: r.targetType || r.$extras.target_type,
      count: Number(r.$extras.total),
      label: String(r.targetType || r.$extras.target_type),
    }))
  }

  public static async dashboard() {
    const [pendingCompanies, openReports, underReviewReports, suspendedUsers, publishedListings] =
      await Promise.all([
        Company.query().whereNull('deleted_at').where('verification_status', 'pending').count('* as total'),
        Report.query().where('status', 'open').count('* as total'),
        Report.query().where('status', 'under_review').count('* as total'),
        User.query().where('status', 'suspended').count('* as total'),
        Listing.query().where('status', 'published').whereNull('deleted_at').count('* as total'),
      ])

    const reportByType = await this.reportSummary()

    return {
      pendingCompanies: Number(pendingCompanies[0].$extras.total),
      openReports: Number(openReports[0].$extras.total),
      underReviewReports: Number(underReviewReports[0].$extras.total),
      suspendedUsers: Number(suspendedUsers[0].$extras.total),
      publishedListings: Number(publishedListings[0].$extras.total),
      reportsByType: reportByType,
    }
  }

  public static async auditLogs(page = 1, filters?: { actionPrefix?: string; entityType?: string }) {
    const builder = AuditLog.query().preload('actor').orderBy('created_at', 'desc')
    if (filters?.actionPrefix === 'admin') {
      builder.whereILike('action', 'admin.%')
    } else if (filters?.actionPrefix) {
      builder.whereILike('action', `${filters.actionPrefix}%`)
    }
    if (filters?.entityType && filters.entityType !== 'all') {
      builder.where('entity_type', filters.entityType)
    }
    const result = await builder.paginate(page, 20)
    return {
      data: result.all().map(serializeAuditLog),
      meta: paginateMeta(result),
    }
  }

  public static async listUsers(query: Record<string, any>) {
    const page = Number(query.page || 1)
    const builder = User.query().orderBy('created_at', 'desc')
    if (query.role) builder.where('role', query.role)
    if (query.status) builder.where('status', query.status)
    const result = await builder.paginate(page, 20)
    return {
      data: result.all().map(serializeUser),
      meta: paginateMeta(result),
    }
  }

  public static async updateUserStatus(id: number, status: string, actorId: number) {
    if (!['active', 'suspended'].includes(status)) {
      throw Object.assign(new Error('Invalid status'), { status: 422 })
    }
    const user = await User.findOrFail(id)
    user.status = status as User['status']
    await user.save()
    await AuditService.log({
      actorId,
      action: 'admin.user.status',
      entityType: 'user',
      entityId: user.id,
      metadata: { status },
    })
    return serializeUser(user)
  }

  public static async moderateListing(id: number, status: string, reason: string | undefined, actorId: number) {
    if (!['published', 'closed', 'archived', 'draft'].includes(status)) {
      throw Object.assign(new Error('Invalid status'), { status: 422 })
    }
    const listing = await Listing.findOrFail(id)
    listing.status = status as Listing['status']
    listing.moderationReason = reason ?? null
    if (status === 'published' && !listing.publishedAt) {
      listing.publishedAt = DateTime.now()
    }
    await listing.save()
    await listing.load('company')
    await listing.load('skills')
    await AuditService.log({
      actorId,
      action: 'admin.listing.moderate',
      entityType: 'listing',
      entityId: listing.id,
      metadata: { status, reason },
    })
    return serializeListing(listing)
  }
}
