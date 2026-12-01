import { DateTime } from 'luxon'
import Report from 'App/Models/Report'
import User from 'App/Models/User'
import Listing from 'App/Models/Listing'
import Company from 'App/Models/Company'
import AuditService from 'App/Services/AuditService'
import Database from '@ioc:Adonis/Lucid/Database'

export const REPORT_REASONS = [
  'fake_listing',
  'misleading_information',
  'suspicious_company',
  'inappropriate_content',
  'duplicate_listing',
  'other',
] as const

export type ReportReason = (typeof REPORT_REASONS)[number]

const ACTIVE_STATUSES = ['open', 'under_review'] as const
const REVIEW_STATUSES = ['open', 'under_review', 'resolved', 'dismissed'] as const

function serializeReport(report: Report, opts?: { includeReporter?: boolean }) {
  return {
    id: report.id,
    targetType: report.targetType,
    targetId: report.targetId,
    reason: report.reason,
    description: report.description || undefined,
    status: report.status,
    adminNotes: report.adminNotes || undefined,
    resolvedBy: report.resolvedBy ?? undefined,
    resolvedAt: report.resolvedAt?.toISO() ?? undefined,
    createdAt: report.createdAt?.toISO(),
    updatedAt: report.updatedAt?.toISO() ?? undefined,
    reporter:
      opts?.includeReporter && report.reporter
        ? { id: report.reporter.id, name: report.reporter.name, email: report.reporter.email }
        : undefined,
  }
}

export default class ReportService {
  public static async create(
    user: User,
    payload: { targetType: string; targetId: number; reason: string; description?: string | null }
  ) {
    if (!['listing', 'company'].includes(payload.targetType)) {
      throw Object.assign(new Error('Invalid target type'), { status: 422 })
    }
    if (!REPORT_REASONS.includes(payload.reason as ReportReason)) {
      throw Object.assign(new Error('Invalid report reason'), { status: 422 })
    }

    const description = payload.description?.trim() || null
    if (description && description.length > 2000) {
      throw Object.assign(new Error('Description is too long'), { status: 422 })
    }

    await this.assertTargetExists(payload.targetType, payload.targetId)

    const duplicate = await Report.query()
      .where('reporter_id', user.id)
      .where('target_type', payload.targetType)
      .where('target_id', payload.targetId)
      .whereIn('status', [...ACTIVE_STATUSES])
      .first()

    if (duplicate) {
      throw Object.assign(new Error('You already have an open report for this item'), { status: 422 })
    }

    const report = await Report.create({
      reporterId: user.id,
      targetType: payload.targetType as Report['targetType'],
      targetId: payload.targetId,
      reason: payload.reason,
      description,
      status: 'open',
    })

    await AuditService.log({
      actorId: user.id,
      action: 'report.create',
      entityType: payload.targetType,
      entityId: payload.targetId,
      metadata: { reportId: report.id, reason: payload.reason },
    })

    return serializeReport(report)
  }

  public static async listForAdmin(query: Record<string, any>) {
    const page = Number(query.page || 1)
    const builder = Report.query().preload('reporter').orderBy('created_at', 'desc')

    if (query.status && query.status !== 'all') {
      builder.where('status', query.status)
    }
    if (query.targetType && query.targetType !== 'all') {
      builder.where('target_type', query.targetType)
    }

    const result = await builder.paginate(page, 20)
    return {
      data: result.all().map((row) => serializeReport(row, { includeReporter: true })),
      meta: {
        currentPage: result.currentPage,
        lastPage: result.lastPage,
        perPage: result.perPage,
        total: result.total,
      },
    }
  }

  public static async updateStatus(
    reportId: number,
    status: string,
    adminNotes: string | undefined,
    actorId: number
  ) {
    if (!REVIEW_STATUSES.includes(status as (typeof REVIEW_STATUSES)[number])) {
      throw Object.assign(new Error('Invalid status'), { status: 422 })
    }

    const report = await Database.transaction(async (trx) => {
      const row = await Report.query({ client: trx }).where('id', reportId).forUpdate().firstOrFail()
      row.status = status as Report['status']
      if (adminNotes !== undefined) {
        row.adminNotes = adminNotes.trim() || null
      }
      if (status === 'resolved' || status === 'dismissed') {
        row.resolvedBy = actorId
        row.resolvedAt = DateTime.now()
      } else if (status === 'under_review') {
        row.resolvedBy = actorId
        row.resolvedAt = null
      } else {
        row.resolvedBy = null
        row.resolvedAt = null
      }
      await row.useTransaction(trx).save()
      return row
    })

    await report.load('reporter')

    await AuditService.log({
      actorId,
      action: 'admin.report.status',
      entityType: 'report',
      entityId: report.id,
      metadata: { status, adminNotes: adminNotes?.trim() || null },
    })

    return serializeReport(report, { includeReporter: true })
  }

  private static async assertTargetExists(targetType: string, targetId: number) {
    if (targetType === 'listing') {
      const listing = await Listing.query().where('id', targetId).whereNull('deleted_at').first()
      if (!listing) {
        throw Object.assign(new Error('Listing not found'), { status: 404 })
      }
      return
    }
    if (targetType === 'company') {
      const company = await Company.query().where('id', targetId).whereNull('deleted_at').first()
      if (!company) {
        throw Object.assign(new Error('Company not found'), { status: 404 })
      }
    }
  }
}
