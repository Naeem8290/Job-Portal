import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import TrialService, { serializeTrial } from 'App/Services/TrialService'
import TrialSettingsService from 'App/Services/TrialSettingsService'
import { handleServiceError } from 'App/Helpers/http'

export default class TrialController {
  /** Public, non-sensitive trial config for pricing page copy/CTAs. */
  public async publicTrialInfo({ response }: HttpContextContract) {
    const settings = await TrialSettingsService.getPublic()
    return response.ok({
      trialsEnabled: settings.trialsEnabled,
      durationDays: settings.durationDays,
      planScope: settings.planScope,
      eligiblePlanIds: settings.eligiblePlanIds,
    })
  }

  public async adminSettingsShow({ response }: HttpContextContract) {
    return response.ok(await TrialSettingsService.getPublic())
  }

  public async adminSettingsUpdate({ auth, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await TrialSettingsService.update(
          request.only([
            'trialsEnabled',
            'durationDays',
            'planScope',
            'eligibilityPolicy',
            'eligiblePlanIds',
          ]),
          auth.user!.id
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async adminIndex({ request, response }: HttpContextContract) {
    return response.ok(
      await TrialService.listAdmin({
        status: request.input('status'),
        companyId: request.input('companyId')
          ? Number(request.input('companyId'))
          : undefined,
        page: Number(request.input('page', 1)),
      })
    )
  }

  public async adminGrant({ auth, request, response }: HttpContextContract) {
    try {
      return response.created(
        await TrialService.adminGrant({
          companyId: Number(request.input('companyId')),
          planId: Number(request.input('planId')),
          reason: request.input('reason'),
          durationDays: request.input('durationDays'),
          actorId: auth.user!.id,
        })
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async adminRevoke({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await TrialService.adminRevoke(Number(params.id), request.input('reason'), auth.user!.id)
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async recruiterStatus({ companyMember, response }: HttpContextContract) {
    return response.ok(await TrialService.getCompanyBilling(companyMember.company!.id))
  }

  public async recruiterEligiblePlans({ companyMember, response }: HttpContextContract) {
    return response.ok({
      data: await TrialService.listEligiblePlansForCompany(companyMember.company!.id),
    })
  }

  public async recruiterStart({ auth, companyMember, request, response }: HttpContextContract) {
    try {
      // Ignore any client-supplied duration/price — server settings only.
      const planId = Number(request.input('planId'))
      if (!planId) {
        return response.unprocessableEntity({ message: 'planId is required' })
      }
      const { trial, subscription } = await TrialService.startSelfServeTrial(
        companyMember.company!.id,
        planId,
        auth.user!.id
      )
      return response.created({
        trial: serializeTrial(trial),
        subscription: {
          id: subscription.id,
          status: subscription.status,
          planId: subscription.planId,
          currentPeriodEnd: subscription.currentPeriodEnd?.toISO(),
        },
      })
    } catch (error) {
      return handleServiceError(response, error)
    }
  }
}
