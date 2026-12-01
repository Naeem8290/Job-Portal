import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import ListingService from 'App/Services/ListingService'
import { handleServiceError } from 'App/Helpers/http'
import PublicListingQueryValidator from 'App/Validators/PublicListingQueryValidator'

export default class PublicListingsController {
  public async jobs({ request, response }: HttpContextContract) {
    const filters = await request.validate(PublicListingQueryValidator)
    const data = await ListingService.listPublic('job', filters)
    return response.ok(data)
  }

  public async job({ params, response }: HttpContextContract) {
    try {
      return response.ok(await ListingService.findPublicBySlug('job', params.slug))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async relatedJobs({ params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await ListingService.findRelatedPublic('job', params.slug, Number(request.input('limit', 6)))
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async internships({ request, response }: HttpContextContract) {
    const filters = await request.validate(PublicListingQueryValidator)
    const data = await ListingService.listPublic('internship', filters)
    return response.ok(data)
  }

  public async internship({ params, response }: HttpContextContract) {
    try {
      return response.ok(await ListingService.findPublicBySlug('internship', params.slug))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async relatedInternships({ params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await ListingService.findRelatedPublic(
          'internship',
          params.slug,
          Number(request.input('limit', 6))
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async skills({ response }: HttpContextContract) {
    return response.ok(await ListingService.listSkills())
  }

  public async batch({ request, response }: HttpContextContract) {
    const raw = request.input('ids', '')
    const ids = String(raw)
      .split(',')
      .map((part) => Number(part.trim()))
      .filter((n) => Number.isFinite(n))
    return response.ok(await ListingService.listPublicByIds(ids))
  }
}
