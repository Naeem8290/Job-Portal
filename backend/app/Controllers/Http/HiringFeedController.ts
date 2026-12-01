import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import { schema, rules } from '@ioc:Adonis/Core/Validator'
import HiringFeedService from 'App/Services/HiringFeedService'
import { handleServiceError } from 'App/Helpers/http'

const employmentTypes = ['full_time', 'part_time', 'contract', 'internship', 'freelance'] as const
const applicationMethods = ['url', 'email', 'instructions'] as const
const workModes = ['onsite', 'hybrid', 'remote'] as const

function postSchema() {
  return schema.create({
    title: schema.string({ trim: true }, [rules.maxLength(200)]),
    hiringCompanyName: schema.string({ trim: true }, [rules.maxLength(191)]),
    description: schema.string({ trim: true }, [rules.maxLength(20000)]),
    requiredSkills: schema.array([rules.minLength(1)]).members(schema.string({ trim: true })),
    experienceMin: schema.number([rules.range(0, 50)]),
    experienceMax: schema.number.optional([rules.range(0, 50)]),
    location: schema.string({ trim: true }, [rules.maxLength(191)]),
    employmentType: schema.enum(employmentTypes),
    applicationMethod: schema.enum(applicationMethods),
    applicationUrl: schema.string.optional({ trim: true }, [rules.url(), rules.maxLength(500)]),
    applicationInstructions: schema.string.optional({ trim: true }, [rules.maxLength(5000)]),
    salaryMin: schema.number.optional([rules.range(0, 100000000)]),
    salaryMax: schema.number.optional([rules.range(0, 100000000)]),
    salaryCurrency: schema.string.optional({ trim: true }, [rules.maxLength(3)]),
    workMode: schema.enum.optional(workModes),
    openings: schema.number.optional([rules.range(1, 10000)]),
    lastApplicationDate: schema.date.optional({ format: 'yyyy-MM-dd' }),
    contactName: schema.string.optional({ trim: true }, [rules.maxLength(191)]),
    contactEmail: schema.string.optional({ trim: true }, [rules.email(), rules.maxLength(191)]),
    contactPhone: schema.string.optional({ trim: true }, [rules.maxLength(40)]),
  })
}

function toPayload(data: Record<string, any>) {
  const date = data.lastApplicationDate
  return {
    ...data,
    lastApplicationDate: date?.toISODate?.() ?? (typeof date === 'string' ? date : null),
  } as Parameters<typeof HiringFeedService.create>[1]
}

async function optionalUserId(auth: HttpContextContract['auth']) {
  try {
    if (await auth.use('api').check()) return auth.user?.id ?? null
  } catch {
    // guest
  }
  return null
}

export default class HiringFeedController {
  public async index({ auth, request, response }: HttpContextContract) {
    try {
      const page = Number(request.input('page', 1))
      const userId = await optionalUserId(auth)
      const result = await HiringFeedService.listPublic(
        page,
        {
          q: request.input('q'),
          location: request.input('location'),
          employmentType: request.input('employmentType'),
          workMode: request.input('workMode'),
          experienceMin: request.input('experienceMin'),
          experienceMax: request.input('experienceMax'),
        },
        userId
      )
      return response.ok(result)
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async show({ auth, params, response }: HttpContextContract) {
    try {
      const userId = await optionalUserId(auth)
      return response.ok(await HiringFeedService.showPublic(params.slug, userId))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async publisher({ params, request, response }: HttpContextContract) {
    try {
      const page = Number(request.input('page', 1))
      return response.ok(await HiringFeedService.showPublisher(Number(params.id), page))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async mine({ auth, request, response }: HttpContextContract) {
    try {
      const page = Number(request.input('page', 1))
      return response.ok(
        await HiringFeedService.listMine(auth.user!, page, request.input('status'))
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async showMine({ auth, params, response }: HttpContextContract) {
    try {
      return response.ok(await HiringFeedService.showMine(auth.user!, Number(params.id)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async store({ auth, request, response }: HttpContextContract) {
    const payload = await request.validate({ schema: postSchema() })
    try {
      return response.created(
        await HiringFeedService.create(auth.user!, toPayload(payload as any), request.ip())
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async update({ auth, params, request, response }: HttpContextContract) {
    const payload = await request.validate({ schema: postSchema() })
    try {
      return response.ok(
        await HiringFeedService.update(
          auth.user!,
          Number(params.id),
          toPayload(payload as any),
          request.ip()
        )
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async submit({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await HiringFeedService.submit(auth.user!, Number(params.id), request.ip())
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async close({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await HiringFeedService.close(auth.user!, Number(params.id), request.ip())
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async adminIndex({ request, response }: HttpContextContract) {
    try {
      const page = Number(request.input('page', 1))
      return response.ok(
        await HiringFeedService.listForAdmin(page, request.input('status', 'pending_approval'))
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async adminShow({ params, response }: HttpContextContract) {
    try {
      return response.ok(await HiringFeedService.showForAdmin(Number(params.id)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async approve({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await HiringFeedService.approve(auth.user!, Number(params.id), request.ip())
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async reject({ auth, params, request, response }: HttpContextContract) {
    const payload = await request.validate({
      schema: schema.create({
        reason: schema.string({ trim: true }, [rules.maxLength(2000)]),
      }),
    })
    try {
      return response.ok(
        await HiringFeedService.reject(auth.user!, Number(params.id), payload.reason, request.ip())
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }
}
