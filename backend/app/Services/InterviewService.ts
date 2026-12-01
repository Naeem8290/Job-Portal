import { DateTime } from 'luxon'
import Interview from 'App/Models/Interview'
import Application from 'App/Models/Application'
import Listing from 'App/Models/Listing'
import { paginateMeta, serializeInterview } from 'App/Helpers/serializers'
import QueueService from 'App/Services/QueueService'

export default class InterviewService {
  public static async listForCompany(companyId: number, page = 1) {
    const listingIds = (
      await Listing.query().where('company_id', companyId).select('id')
    ).map((l) => l.id)

    if (!listingIds.length) {
      return { data: [], meta: { currentPage: 1, lastPage: 1, total: 0, perPage: 20, page: 1 } }
    }

    const applicationIds = (
      await Application.query().whereIn('listing_id', listingIds).select('id')
    ).map((a) => a.id)

    if (!applicationIds.length) {
      return { data: [], meta: { currentPage: 1, lastPage: 1, total: 0, perPage: 20, page: 1 } }
    }

    const result = await Interview.query()
      .whereIn('application_id', applicationIds)
      .orderBy('scheduled_at', 'desc')
      .paginate(page, 20)

    return {
      data: result.all().map(serializeInterview),
      meta: paginateMeta(result),
    }
  }

  public static async create(companyId: number, userId: number, payload: Record<string, any>) {
    const application = await Application.query()
      .where('id', payload.applicationId)
      .preload('listing')
      .firstOrFail()

    if (application.listing.companyId !== companyId) {
      throw Object.assign(new Error('Forbidden'), { status: 403 })
    }

    const interview = await Interview.create({
      applicationId: application.id,
      scheduledBy: userId,
      scheduledAt: DateTime.fromISO(payload.scheduledAt),
      mode: payload.mode || 'video',
      location: payload.location ?? null,
      notes: payload.notes ?? null,
      status: payload.status || 'scheduled',
    })

    await QueueService.dispatch('SendEmail', {
      jobName: 'SendEmail',
      subject: 'Interview scheduled',
      data: { interviewId: interview.id },
    })

    return serializeInterview(interview)
  }

  public static async update(companyId: number, id: number, payload: Record<string, any>) {
    const interview = await Interview.query().where('id', id).preload('application', (q) => q.preload('listing')).firstOrFail()
    if (interview.application.listing.companyId !== companyId) {
      throw Object.assign(new Error('Forbidden'), { status: 403 })
    }

    interview.merge({
      scheduledAt: payload.scheduledAt ? DateTime.fromISO(payload.scheduledAt) : interview.scheduledAt,
      mode: payload.mode ?? interview.mode,
      location: payload.location ?? interview.location,
      notes: payload.notes ?? interview.notes,
      status: payload.status ?? interview.status,
    })
    await interview.save()
    return serializeInterview(interview)
  }

  public static async destroy(companyId: number, id: number) {
    const interview = await Interview.query().where('id', id).preload('application', (q) => q.preload('listing')).firstOrFail()
    if (interview.application.listing.companyId !== companyId) {
      throw Object.assign(new Error('Forbidden'), { status: 403 })
    }
    await interview.delete()
  }
}
