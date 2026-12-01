import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import PricingFeatureService from 'App/Services/PricingFeatureService'
import { handleServiceError } from 'App/Helpers/http'

export default class PricingFeaturesController {
  public async adminIndex({ request, response }: HttpContextContract) {
    const includeInactive =
      request.input('includeInactive') === true ||
      request.input('includeInactive') === 'true' ||
      request.input('includeInactive') === '1'
    return response.ok({ data: await PricingFeatureService.listFeatures(includeInactive) })
  }

  public async adminStore({ auth, request, response }: HttpContextContract) {
    try {
      return response.created(
        await PricingFeatureService.createFeature(
          request.only([
            'key',
            'name',
            'description',
            'valueType',
            'periodUnit',
            'isActive',
            'displayOrder',
            'isImplemented',
          ]),
          auth.user!.id
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async adminUpdate({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await PricingFeatureService.updateFeature(
          Number(params.id),
          request.only([
            'key',
            'name',
            'description',
            'valueType',
            'periodUnit',
            'isActive',
            'displayOrder',
            'isImplemented',
          ]),
          auth.user!.id
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async adminPlanFeatures({ params, response }: HttpContextContract) {
    try {
      return response.ok({ data: await PricingFeatureService.listPlanFeatures(Number(params.planId)) })
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async adminUpsertPlanFeature({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await PricingFeatureService.upsertPlanFeature(
          Number(params.planId),
          request.only(['featureId', 'isEnabled', 'isUnlimited', 'limitValue', 'displayOrder']),
          auth.user!.id
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async adminRemovePlanFeature({ auth, params, response }: HttpContextContract) {
    try {
      return response.ok(
        await PricingFeatureService.removePlanFeature(
          Number(params.planId),
          Number(params.featureId),
          auth.user!.id
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }
}
