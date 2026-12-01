import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import { schema } from '@ioc:Adonis/Core/Validator'
import AvatarService from 'App/Services/AvatarService'
import { handleServiceError } from 'App/Helpers/http'

export default class AvatarController {
  public async updateMe({ auth, request, response }: HttpContextContract) {
    const payload = await request.validate({
      schema: schema.create({
        name: schema.string.optional({ trim: true }),
        gender: schema.enum.optional(['male', 'female', 'other'] as const),
      }),
    })
    try {
      return response.ok(await AvatarService.updateProfile(auth.user!, payload))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async upload({ auth, request, response }: HttpContextContract) {
    const avatar = request.file('avatar', {
      size: '2mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
    })
    try {
      return response.ok(await AvatarService.upload(auth.user!, avatar!))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async destroy({ auth, response }: HttpContextContract) {
    try {
      return response.ok(await AvatarService.remove(auth.user!))
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async show({ params, response }: HttpContextContract) {
    try {
      const { stream, key } = await AvatarService.stream(Number(params.id))
      const ext = key.split('.').pop()?.toLowerCase()
      const type =
        ext === 'png'
          ? 'image/png'
          : ext === 'webp'
            ? 'image/webp'
            : ext === 'gif'
              ? 'image/gif'
              : 'image/jpeg'
      response.header('Content-Type', type)
      response.header('Cache-Control', 'public, max-age=3600')
      return response.stream(stream as Parameters<typeof response.stream>[0])
    } catch (error) {
      return handleServiceError(response, error)
    }
  }
}
