import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import PricingDiscountService from 'App/Services/PricingDiscountService'
import { handleServiceError } from 'App/Helpers/http'

export default class PricingDiscountsController {
  public async adminIndex({ request, response }: HttpContextContract) {
    const planId = request.input('planId')
    return response.ok({
      data: await PricingDiscountService.list(planId ? Number(planId) : undefined),
    })
  }

  public async adminStore({ auth, request, response }: HttpContextContract) {
    try {
      return response.created(
        await PricingDiscountService.create(
          request.only([
            'planId',
            'label',
            'discountType',
            'discountValue',
            'discountMajor',
            'minDiscountPaise',
            'maxDiscountPaise',
            'minDiscountMajor',
            'maxDiscountMajor',
            'isEnabled',
            'startsAt',
            'endsAt',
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
        await PricingDiscountService.update(
          Number(params.id),
          request.only([
            'label',
            'discountType',
            'discountValue',
            'discountMajor',
            'minDiscountPaise',
            'maxDiscountPaise',
            'minDiscountMajor',
            'maxDiscountMajor',
            'isEnabled',
            'startsAt',
            'endsAt',
          ]),
          auth.user!.id
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async adminDestroy({ auth, params, response }: HttpContextContract) {
    try {
      return response.ok(await PricingDiscountService.destroy(Number(params.id), auth.user!.id))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }
}
