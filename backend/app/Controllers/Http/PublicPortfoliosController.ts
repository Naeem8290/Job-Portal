import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import CandidateService from 'App/Services/CandidateService'
import { handleServiceError } from 'App/Helpers/http'

export default class PublicPortfoliosController {
  public async show({ params, response }: HttpContextContract) {
    try {
      return response.ok(await CandidateService.getPublicPortfolio(params.slug))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }
}
