import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import CandidateService from 'App/Services/CandidateService'
import ResumeService from 'App/Services/ResumeService'
import ApplicationService from 'App/Services/ApplicationService'
import SavedListingService from 'App/Services/SavedListingService'
import MatchScoreService from 'App/Services/MatchScoreService'
import { handleServiceError } from 'App/Helpers/http'

export default class CandidateController {
  public async profile({ auth, response }: HttpContextContract) {
    return response.ok(await CandidateService.getProfile(auth.user!))
  }

  public async profileCompletion({ auth, response }: HttpContextContract) {
    return response.ok(await CandidateService.getCompletion(auth.user!))
  }

  public async updateProfile({ auth, request, response }: HttpContextContract) {
    try {
      return response.ok(await CandidateService.updateProfile(auth.user!, request.body()))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async educations({ auth, response }: HttpContextContract) {
    return response.ok(await CandidateService.listEducations(auth.user!))
  }

  public async storeEducation({ auth, request, response }: HttpContextContract) {
    return response.created(await CandidateService.createEducation(auth.user!, request.body()))
  }

  public async updateEducation({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(await CandidateService.updateEducation(auth.user!, params.id, request.body()))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async destroyEducation({ auth, params, response }: HttpContextContract) {
    try {
      await CandidateService.deleteEducation(auth.user!, params.id)
      return response.noContent()
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async experiences({ auth, response }: HttpContextContract) {
    return response.ok(await CandidateService.listExperiences(auth.user!))
  }

  public async storeExperience({ auth, request, response }: HttpContextContract) {
    return response.created(await CandidateService.createExperience(auth.user!, request.body()))
  }

  public async updateExperience({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(await CandidateService.updateExperience(auth.user!, params.id, request.body()))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async destroyExperience({ auth, params, response }: HttpContextContract) {
    try {
      await CandidateService.deleteExperience(auth.user!, params.id)
      return response.noContent()
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async projects({ auth, response }: HttpContextContract) {
    return response.ok(await CandidateService.listProjects(auth.user!))
  }

  public async storeProject({ auth, request, response }: HttpContextContract) {
    try {
      return response.created(await CandidateService.createProject(auth.user!, request.body()))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async updateProject({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(await CandidateService.updateProject(auth.user!, params.id, request.body()))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async destroyProject({ auth, params, response }: HttpContextContract) {
    try {
      await CandidateService.deleteProject(auth.user!, params.id)
      return response.noContent()
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async skills({ auth, response }: HttpContextContract) {
    return response.ok(await CandidateService.listSkills(auth.user!))
  }

  public async syncSkills({ auth, request, response }: HttpContextContract) {
    const skillIds = request.input('skillIds', [])
    return response.ok(await CandidateService.syncSkills(auth.user!, skillIds))
  }

  public async resumes({ auth, response }: HttpContextContract) {
    return response.ok(await ResumeService.list(auth.user!))
  }

  public async uploadResume({ auth, request, response }: HttpContextContract) {
    try {
      const resume = request.file('resume', {
        size: '5mb',
        extnames: ['pdf', 'doc', 'docx'],
      })
      if (!resume) {
        return response.badRequest({ message: 'resume file is required' })
      }
      return response.created(await ResumeService.upload(auth.user!, resume))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async destroyResume({ auth, params, response }: HttpContextContract) {
    try {
      await ResumeService.destroy(auth.user!, params.id)
      return response.noContent()
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async setPrimaryResume({ auth, params, response }: HttpContextContract) {
    try {
      return response.ok(await ResumeService.setPrimary(auth.user!, Number(params.id)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async downloadResume({ auth, params, request, response }: HttpContextContract) {
    try {
      const { stream, resume } = await ResumeService.downloadStream(auth.user!, params.id)
      const inline =
        request.input('inline') === true ||
        request.input('inline') === 'true' ||
        request.input('inline') === '1'
      const safeName = String(resume.originalName || 'resume').replace(/[\r\n"]/g, '')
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

  public async apply({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.created(
        await ApplicationService.apply(auth.user!, Number(params.listingId), {
          resumeId: request.input('resumeId'),
          coverLetter: request.input('coverLetter'),
          screeningAnswers: request.input('screeningAnswers'),
        })
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async applications({ auth, request, response }: HttpContextContract) {
    return response.ok(
      await ApplicationService.listForCandidate(auth.user!.id, Number(request.input('page', 1)))
    )
  }

  public async withdraw({ auth, params, response }: HttpContextContract) {
    try {
      return response.ok(await ApplicationService.withdraw(auth.user!.id, Number(params.id)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async savedListings({ auth, request, response }: HttpContextContract) {
    return response.ok(
      await SavedListingService.list(auth.user!.id, Number(request.input('page', 1)))
    )
  }

  public async savedListingIds({ auth, response }: HttpContextContract) {
    return response.ok(await SavedListingService.listIds(auth.user!.id))
  }

  public async saveListing({ auth, params, response }: HttpContextContract) {
    try {
      return response.ok(await SavedListingService.save(auth.user!.id, Number(params.listingId)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async unsaveListing({ auth, params, response }: HttpContextContract) {
    await SavedListingService.unsave(auth.user!.id, Number(params.listingId))
    return response.noContent()
  }

  public async matchScores({ auth, request, response }: HttpContextContract) {
    const raw = request.input('ids', '')
    const ids = String(raw)
      .split(',')
      .map((part) => Number(part.trim()))
      .filter((n) => Number.isFinite(n))
    const breakdown =
      request.input('breakdown') === true ||
      request.input('breakdown') === 'true' ||
      request.input('breakdown') === '1'
    return response.ok(await MatchScoreService.scoreListings(auth.user!, ids, { breakdown }))
  }

  public async recommendations({ auth, request, response }: HttpContextContract) {
    return response.ok(
      await MatchScoreService.recommendations(auth.user!, Number(request.input('limit', 8)))
    )
  }

  public async reorderProjects({ auth, request, response }: HttpContextContract) {
    try {
      const ids = (request.input('orderedIds') || []).map((id: unknown) => Number(id))
      return response.ok(await CandidateService.reorderProjects(auth.user!, ids))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }
}
