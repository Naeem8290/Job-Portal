import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import ReportService, { REPORT_REASONS } from 'App/Services/ReportService'
import { handleServiceError } from 'App/Helpers/http'
import { rules, schema } from '@ioc:Adonis/Core/Validator'

export default class ReportsController {
  public async store({ auth, request, response }: HttpContextContract) {
    const payload = await request.validate({
      schema: schema.create({
        targetType: schema.enum(['listing', 'company'] as const),
        targetId: schema.number(),
        reason: schema.enum(REPORT_REASONS),
        description: schema.string.optional([rules.maxLength(2000)]),
      }),
    })

    try {
      return response.created(await ReportService.create(auth.user!, payload))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }
}
