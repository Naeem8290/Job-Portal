import Database from '@ioc:Adonis/Lucid/Database'
import Application from 'App/Models/Application'
import ApplicationStatusHistory from 'App/Models/ApplicationStatusHistory'
import Listing from 'App/Models/Listing'
import Resume from 'App/Models/Resume'
import CandidateProfile from 'App/Models/CandidateProfile'
import { canTransition, normalizeApplicationStatus } from 'App/Helpers/status'
import { paginateMeta, serializeApplication } from 'App/Helpers/serializers'
import QueueService from 'App/Services/QueueService'
import User from 'App/Models/User'
import { listingAcceptsApplications } from 'App/Helpers/listingLifecycle'
import { DateTime } from 'luxon'
import ScreeningQuestionService, {
  ScreeningAnswerInput,
} from 'App/Services/ScreeningQuestionService'

export default class ApplicationService {
  public static async apply(
    user: User,
    listingId: number,
    payload: {
      resumeId?: number
      coverLetter?: string
      screeningAnswers?: ScreeningAnswerInput[]
    }
  ) {
    const listing = await Listing.query().where('id', listingId).whereNull('deleted_at').firstOrFail()

    if (!listingAcceptsApplications(listing)) {
      throw Object.assign(new Error('This listing is not accepting applications'), { status: 422 })
    }

    // Defense in depth if status still published but deadline just passed
    if (listing.applyDeadline && listing.applyDeadline < DateTime.now()) {
      listing.status = 'expired'
      await listing.save()
      throw Object.assign(new Error('This listing has expired'), { status: 422 })
    }

    const existing = await Application.query()
      .where('listing_id', listing.id)
      .where('user_id', user.id)
      .first()

    if (existing) {
      throw Object.assign(new Error('You have already applied to this listing'), { status: 422 })
    }

    // Resume is optional on applications; recruiters review resumes/portfolio from the candidate profile.
    let resumeId: number | null = null
    if (payload.resumeId) {
      const profile = await CandidateProfile.findByOrFail('user_id', user.id)
      const resume = await Resume.query()
        .where('id', payload.resumeId)
        .where('candidate_profile_id', profile.id)
        .first()
      if (!resume) {
        throw Object.assign(new Error('Invalid resume'), { status: 422 })
      }
      resumeId = resume.id
    }

    const answerRows = await ScreeningQuestionService.validateAndBuildAnswers(
      listing.id,
      payload.screeningAnswers
    )

    const application = await Database.transaction(async (trx) => {
      const created = await Application.create(
        {
          listingId: listing.id,
          userId: user.id,
          resumeId,
          coverLetter: payload.coverLetter ?? null,
          status: 'submitted',
        },
        { client: trx }
      )

      await ApplicationStatusHistory.create(
        {
          applicationId: created.id,
          fromStatus: null,
          toStatus: 'submitted',
          changedBy: user.id,
          note: null,
        },
        { client: trx }
      )

      await ScreeningQuestionService.saveAnswers(created.id, answerRows, trx)

      return created
    })

    await QueueService.dispatch('SendEmail', {
      jobName: 'SendEmail',
      to: user.email,
      subject: 'Application submitted',
      template: 'application_submitted',
      data: { listingId: listing.id, applicationId: application.id },
    })

    await application.load('listing', (q) => q.preload('company').preload('skills'))
    await application.load('screeningAnswers')
    return serializeApplication(application)
  }

  public static async listForCandidate(userId: number, page = 1) {
    const result = await Application.query()
      .where('user_id', userId)
      .preload('listing', (q) => q.preload('company').preload('skills'))
      .preload('statusHistories', (q) => q.orderBy('created_at', 'asc'))
      .orderBy('created_at', 'desc')
      .paginate(page, 20)

    return {
      data: result.all().map((a) => serializeApplication(a)),
      meta: paginateMeta(result),
    }
  }

  public static async withdraw(userId: number, applicationId: number) {
    const application = await Application.query()
      .where('id', applicationId)
      .where('user_id', userId)
      .firstOrFail()

    if (!canTransition(application.status, 'withdrawn', true)) {
      throw Object.assign(new Error('Cannot withdraw application in current status'), { status: 422 })
    }

    await Database.transaction(async (trx) => {
      const from = application.status
      application.useTransaction(trx)
      application.status = 'withdrawn'
      await application.save()

      await ApplicationStatusHistory.create(
        {
          applicationId: application.id,
          fromStatus: from,
          toStatus: 'withdrawn',
          changedBy: userId,
          note: null,
        },
        { client: trx }
      )
    })

    await application.load('listing', (q) => q.preload('company').preload('skills'))
    return serializeApplication(application)
  }

  public static async listForListing(companyId: number, listingId: number, query: Record<string, any>) {
    const listing = await Listing.query()
      .where('id', listingId)
      .where('company_id', companyId)
      .firstOrFail()

    const page = Number(query.page || 1)
    const builder = Application.query()
      .where('listing_id', listing.id)
      .preload('listing', (q) => q.preload('company'))
      .preload('user', (q) => q.preload('candidateProfile'))
      .preload('statusHistories')
      .preload('screeningAnswers')
      .orderBy('created_at', 'desc')

    if (query.status) {
      const status = normalizeApplicationStatus(String(query.status)) || query.status
      builder.where('status', status)
    }

    const result = await builder.paginate(page, 20)
    return {
      data: result.all().map((a) => serializeApplication(a, true)),
      meta: paginateMeta(result),
    }
  }

  public static async updateStatus(
    companyId: number,
    applicationId: number,
    actorId: number,
    statusInput: string,
    note?: string
  ) {
    const toStatus = normalizeApplicationStatus(statusInput)
    if (!toStatus) {
      throw Object.assign(new Error('Invalid status'), { status: 422 })
    }

    const application = await Application.query()
      .where('id', applicationId)
      .preload('listing')
      .firstOrFail()

    if (application.listing.companyId !== companyId) {
      throw Object.assign(new Error('Forbidden'), { status: 403 })
    }

    if (!canTransition(application.status, toStatus, false)) {
      throw Object.assign(new Error(`Invalid transition from ${application.status} to ${toStatus}`), {
        status: 422,
      })
    }

    await Database.transaction(async (trx) => {
      const from = application.status
      application.useTransaction(trx)
      application.status = toStatus
      await application.save()

      await ApplicationStatusHistory.create(
        {
          applicationId: application.id,
          fromStatus: from,
          toStatus,
          changedBy: actorId,
          note: note ?? null,
        },
        { client: trx }
      )
    })

    await QueueService.dispatch('SendEmail', {
      jobName: 'SendEmail',
      to: 'candidate',
      subject: 'Application status updated',
      data: { applicationId: application.id, status: toStatus },
    })

    await application.load('listing', (q) => q.preload('company').preload('skills'))
    await application.load('user', (q) => q.preload('candidateProfile'))
    await application.load('statusHistories')
    return serializeApplication(application, true)
  }
}
