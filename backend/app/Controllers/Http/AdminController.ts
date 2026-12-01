import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import AdminService from 'App/Services/AdminService'
import ReportService from 'App/Services/ReportService'
import { handleServiceError } from 'App/Helpers/http'

export default class AdminController {
  public async companies({ request, response }: HttpContextContract) {
    return response.ok(
      await AdminService.listCompanies(Number(request.input('page', 1)), request.input('status'))
    )
  }

  public async verifyCompany({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await AdminService.verifyCompany(
          Number(params.id),
          request.input('status'),
          request.input('notes'),
          auth.user!.id
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async reports({ request, response }: HttpContextContract) {
    return response.ok(await ReportService.listForAdmin(request.qs()))
  }

  public async reportSummary({ response }: HttpContextContract) {
    return response.ok(await AdminService.reportSummary())
  }

  public async dashboard({ response }: HttpContextContract) {
    return response.ok(await AdminService.dashboard())
  }

  public async updateReport({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await ReportService.updateStatus(
          Number(params.id),
          request.input('status'),
          request.input('adminNotes') ?? request.input('notes'),
          auth.user!.id
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async auditLogs({ request, response }: HttpContextContract) {
    return response.ok(
      await AdminService.auditLogs(Number(request.input('page', 1)), {
        actionPrefix: request.input('actionPrefix'),
        entityType: request.input('entityType'),
      })
    )
  }

  public async users({ request, response }: HttpContextContract) {
    return response.ok(await AdminService.listUsers(request.qs()))
  }

  public async updateUserStatus({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await AdminService.updateUserStatus(
          Number(params.id),
          request.input('status'),
          auth.user!.id
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async moderateListing({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await AdminService.moderateListing(
          Number(params.id),
          request.input('status'),
          request.input('reason'),
          auth.user!.id
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }
}
