import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import { schema, rules } from '@ioc:Adonis/Core/Validator'
import HiringFeedEngagementService from 'App/Services/HiringFeedEngagementService'
import { handleServiceError } from 'App/Helpers/http'
import { rateLimit } from 'App/Helpers/rateLimit'

async function optionalUserId(auth: HttpContextContract['auth']) {
  try {
    if (await auth.use('api').check()) return auth.user?.id ?? null
  } catch {
    // guest
  }
  return null
}

function clientKey(request: HttpContextContract['request'], userId: number | null) {
  return userId ? `u:${userId}` : `g:${request.header('x-forwarded-for') || request.ip() || 'anon'}`
}

export default class HiringFeedEngagementController {
  public async trackView({ auth, params, request, response }: HttpContextContract) {
    const userId = await optionalUserId(auth)
    if (!rateLimit(`hf-view:${clientKey(request, userId)}`, 60, 60_000)) {
      return response.tooManyRequests({ message: 'Too many requests' })
    }
    const payload = await request.validate({
      schema: schema.create({
        viewerKey: schema.string.optional({ trim: true }, [rules.maxLength(128)]),
      }),
    })
    try {
      return response.ok(
        await HiringFeedEngagementService.trackView(Number(params.id), {
          userId,
          viewerKey: payload.viewerKey,
        })
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async trackContact({ auth, params, request, response }: HttpContextContract) {
    const userId = await optionalUserId(auth)
    if (!rateLimit(`hf-contact:${clientKey(request, userId)}`, 30, 60_000)) {
      return response.tooManyRequests({ message: 'Too many requests' })
    }
    const payload = await request.validate({
      schema: schema.create({
        viewerKey: schema.string.optional({ trim: true }, [rules.maxLength(128)]),
      }),
    })
    try {
      return response.ok(
        await HiringFeedEngagementService.trackContactClick(Number(params.id), {
          userId,
          viewerKey: payload.viewerKey,
        })
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async trackShare({ auth, params, request, response }: HttpContextContract) {
    const userId = await optionalUserId(auth)
    if (!rateLimit(`hf-share:${clientKey(request, userId)}`, 20, 60_000)) {
      return response.tooManyRequests({ message: 'Too many requests' })
    }
    const payload = await request.validate({
      schema: schema.create({
        viewerKey: schema.string.optional({ trim: true }, [rules.maxLength(128)]),
      }),
    })
    try {
      return response.ok(
        await HiringFeedEngagementService.trackShare(Number(params.id), {
          userId,
          viewerKey: payload.viewerKey,
        })
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async like({ auth, params, response }: HttpContextContract) {
    try {
      return response.ok(await HiringFeedEngagementService.like(auth.user!, Number(params.id)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async unlike({ auth, params, response }: HttpContextContract) {
    try {
      return response.ok(await HiringFeedEngagementService.unlike(auth.user!, Number(params.id)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async save({ auth, params, response }: HttpContextContract) {
    try {
      return response.ok(await HiringFeedEngagementService.save(auth.user!, Number(params.id)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async unsave({ auth, params, response }: HttpContextContract) {
    try {
      return response.ok(await HiringFeedEngagementService.unsave(auth.user!, Number(params.id)))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async saved({ auth, request, response }: HttpContextContract) {
    try {
      const page = Number(request.input('page', 1))
      return response.ok(await HiringFeedEngagementService.listSaved(auth.user!, page))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async comments({ params, request, response }: HttpContextContract) {
    try {
      const page = Number(request.input('page', 1))
      return response.ok(await HiringFeedEngagementService.listComments(Number(params.id), page))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async createComment({ auth, params, request, response }: HttpContextContract) {
    if (!rateLimit(`hf-comment:${auth.user!.id}`, 20, 60_000)) {
      return response.tooManyRequests({ message: 'Too many requests' })
    }
    const payload = await request.validate({
      schema: schema.create({
        body: schema.string({ trim: true }, [rules.minLength(1), rules.maxLength(1000)]),
      }),
    })
    try {
      return response.created(
        await HiringFeedEngagementService.createComment(auth.user!, Number(params.id), payload.body)
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async deleteComment({ auth, params, response }: HttpContextContract) {
    try {
      return response.ok(
        await HiringFeedEngagementService.deleteComment(auth.user!, Number(params.commentId))
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async analytics({ auth, params, request, response }: HttpContextContract) {
    try {
      return response.ok(
        await HiringFeedEngagementService.analytics(auth.user!, Number(params.id), {
          from: request.input('from'),
          to: request.input('to'),
        })
      )
    } catch (error) {
      return handleServiceError(response, error)
    }
  }
}
