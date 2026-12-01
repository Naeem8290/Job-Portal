import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import CompanyService from 'App/Services/CompanyService'
import { handleServiceError } from 'App/Helpers/http'

export default class PublicCompaniesController {
  public async index({ request, response }: HttpContextContract) {
    return response.ok(await CompanyService.listPublic(request.qs()))
  }

  public async show({ params, response }: HttpContextContract) {
    try {
      return response.ok(await CompanyService.findPublicBySlug(params.slug))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }
}
