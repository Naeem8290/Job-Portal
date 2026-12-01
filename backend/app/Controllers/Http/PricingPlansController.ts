import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import PricingPlanService from 'App/Services/PricingPlanService'
import { handleServiceError } from 'App/Helpers/http'

export default class PricingPlansController {
  public async publicIndex({ response }: HttpContextContract) {
    return response.ok({ data: await PricingPlanService.listPublic() })
  }

  public async adminIndex({ request, response }: HttpContextContract) {
    const includeArchived =
      request.input('includeArchived') === true ||
      request.input('includeArchived') === 'true' ||
      request.input('includeArchived') === '1'
    return response.ok({ data: await PricingPlanService.listAdmin({ includeArchived }) })
  }

  public async adminShow({ params, response }: HttpContextContract) {
    try {
      return response.ok(await PricingPlanService.getAdmin(Number(params.id)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async adminStore({ auth, request, response }: HttpContextContract) {
    try {
      return response.created(await PricingPlanService.create(request.only([
        'name',
        'code',
        'description',
        'isActive',
        'displayOrder',
        'billingInterval',
        'customIntervalCount',
        'customIntervalUnit',
        'currency',
        'price',
        'pricePaise',
        'isPublic',
        'isFeatured',
        'isRecommended',
        'effectiveFrom',
        'effectiveUntil',
      ]), auth.user!.id))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async adminUpdate({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await PricingPlanService.update(
          Number(params.id),
          request.only([
            'name',
            'code',
            'description',
            'isActive',
            'displayOrder',
            'billingInterval',
            'customIntervalCount',
            'customIntervalUnit',
            'currency',
            'price',
            'pricePaise',
            'isPublic',
            'isFeatured',
            'isRecommended',
            'effectiveFrom',
            'effectiveUntil',
          ]),
          auth.user!.id
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async adminArchive({ auth, params, response }: HttpContextContract) {
    try {
      return response.ok(await PricingPlanService.archive(Number(params.id), auth.user!.id))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async adminRestore({ auth, params, response }: HttpContextContract) {
    try {
      return response.ok(await PricingPlanService.restore(Number(params.id), auth.user!.id))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }
}
