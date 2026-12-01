import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import CompanyService from 'App/Services/CompanyService'
import ListingService from 'App/Services/ListingService'
import ApplicationService from 'App/Services/ApplicationService'
import InterviewService from 'App/Services/InterviewService'
import CandidateService from 'App/Services/CandidateService'
import ResumeService from 'App/Services/ResumeService'
import { handleServiceError } from 'App/Helpers/http'

export default class RecruiterController {
  public async createCompany({ auth, request, response }: HttpContextContract) {
    try {
      return response.created(await CompanyService.createForRecruiter(auth.user!, request.body()))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async company({ companyMember, response }: HttpContextContract) {
    return response.ok(await CompanyService.getForMember(companyMember.company!))
  }

  public async updateCompany({ companyMember, request, response }: HttpContextContract) {
    try {
      return response.ok(await CompanyService.updateForMember(companyMember.company!, request.body()))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async submitVerification({ companyMember, response }: HttpContextContract) {
    try {
      return response.ok(
        await CompanyService.submitVerification(companyMember.company!, companyMember.membership!)
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async members({ companyMember, response }: HttpContextContract) {
    return response.ok(await CompanyService.listMembers(companyMember.company!.id))
  }

  public async inviteMember({ companyMember, request, response }: HttpContextContract) {
    try {
      return response.created(
        await CompanyService.inviteMember(companyMember.company!, companyMember.membership!, {
          email: request.input('email'),
          role: request.input('role'),
        })
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async updateMember({ companyMember, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await CompanyService.updateMember(
          companyMember.company!,
          companyMember.membership!,
          Number(params.id),
          request.body()
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async removeMember({ companyMember, params, response }: HttpContextContract) {
    try {
      await CompanyService.removeMember(
        companyMember.company!,
        companyMember.membership!,
        Number(params.id)
      )
      return response.noContent()
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async listings({ companyMember, request, response }: HttpContextContract) {
    return response.ok(await ListingService.listForCompany(companyMember.company!.id, request.qs()))
  }

  public async showListing({ companyMember, params, response }: HttpContextContract) {
    try {
      return response.ok(
        await ListingService.findForCompany(companyMember.company!.id, Number(params.id))
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async storeListing({ auth, companyMember, request, response }: HttpContextContract) {
    try {
      return response.created(
        await ListingService.create(
          companyMember.company!,
          auth.user!.id,
          request.body() as Parameters<typeof ListingService.create>[2]
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async listingDuplicates({ companyMember, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await ListingService.findLikelyDuplicates(
          companyMember.company!.id,
          String(request.input('title') || ''),
          request.input('type'),
          request.input('excludeId') ? Number(request.input('excludeId')) : undefined
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async updateListing({ companyMember, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await ListingService.update(
          companyMember.company!.id,
          Number(params.id),
          request.body() as Parameters<typeof ListingService.update>[2]
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async destroyListing({ companyMember, params, response }: HttpContextContract) {
    try {
      await ListingService.softDelete(companyMember.company!.id, Number(params.id))
      return response.noContent()
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async publishListing({ companyMember, params, response }: HttpContextContract) {
    try {
      return response.ok(await ListingService.publish(companyMember.company!.id, Number(params.id)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async closeListing({ companyMember, params, response }: HttpContextContract) {
    try {
      return response.ok(await ListingService.close(companyMember.company!.id, Number(params.id)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async pauseListing({ companyMember, params, response }: HttpContextContract) {
    try {
      return response.ok(await ListingService.pause(companyMember.company!.id, Number(params.id)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async resumeListing({ companyMember, params, response }: HttpContextContract) {
    try {
      return response.ok(await ListingService.resume(companyMember.company!.id, Number(params.id)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async listingApplications({ companyMember, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await ApplicationService.listForListing(
          companyMember.company!.id,
          Number(params.id),
          request.qs()
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async updateApplicationStatus({
    auth,
    companyMember,
    params,
    request,
    response,
  }: HttpContextContract) {
    try {
      return response.ok(
        await ApplicationService.updateStatus(
          companyMember.company!.id,
          Number(params.applicationId),
          auth.user!.id,
          request.input('status'),
          request.input('note')
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async downloadResume({ auth, params, request, response }: HttpContextContract) {
    try {
      const { stream, resume } = await ResumeService.downloadStream(auth.user!, Number(params.id))
      const inline =
        request.input('inline') === true ||
        request.input('inline') === 'true' ||
        request.input('inline') === '1'
      const safeName = String(resume.originalName || 'resume').replace(/"/g, '')
      response.header('Content-Type', resume.mimeType || 'application/octet-stream')
      response.header(
        'Content-Disposition',
        `${inline ? 'inline' : 'attachment'}; filename="${safeName}"`,
      )
      response.header('X-Content-Type-Options', 'nosniff')
      return response.stream(stream)
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async interviews({ companyMember, request, response }: HttpContextContract) {
    return response.ok(
      await InterviewService.listForCompany(
        companyMember.company!.id,
        Number(request.input('page', 1))
      )
    )
  }

  public async storeInterview({ auth, companyMember, request, response }: HttpContextContract) {
    try {
      return response.created(
        await InterviewService.create(companyMember.company!.id, auth.user!.id, request.body())
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async updateInterview({ companyMember, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await InterviewService.update(companyMember.company!.id, Number(params.id), request.body())
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async destroyInterview({ companyMember, params, response }: HttpContextContract) {
    try {
      await InterviewService.destroy(companyMember.company!.id, Number(params.id))
      return response.noContent()
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async candidates({ request, response }: HttpContextContract) {
    return response.ok(await CandidateService.discover(request.qs()))
  }
}
