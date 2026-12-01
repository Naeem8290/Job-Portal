import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import AuthService from 'App/Services/AuthService'
import { handleServiceError } from 'App/Helpers/http'
import { rateLimit } from 'App/Helpers/rateLimit'
import { schema, rules } from '@ioc:Adonis/Core/Validator'

const AUTH_WINDOW_MS = 15 * 60 * 1000
const AUTH_MAX_ATTEMPTS = 30

function enforceAuthRateLimit(ip: string, action: string) {
  if (process.env.NODE_ENV === 'test') return true
  return rateLimit(`auth:${action}:${ip}`, AUTH_MAX_ATTEMPTS, AUTH_WINDOW_MS)
}

export default class AuthController {
  public async registerCandidate({ request, auth, response }: HttpContextContract) {
    if (!enforceAuthRateLimit(request.ip(), 'register')) {
      return response.tooManyRequests({ message: 'Too many registration attempts. Please try again later.' })
    }
    const payload = await request.validate({
      schema: schema.create({
        name: schema.string({ trim: true }),
        email: schema.string({ trim: true }, [rules.email()]),
        password: schema.string({}, [rules.minLength(6)]),
      }),
    })

    try {
      const result = await AuthService.registerCandidate(auth, payload, request.ip())
      return response.created(result)
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async registerRecruiter({ request, auth, response }: HttpContextContract) {
    if (!enforceAuthRateLimit(request.ip(), 'register')) {
      return response.tooManyRequests({ message: 'Too many registration attempts. Please try again later.' })
    }
    const payload = await request.validate({
      schema: schema.create({
        name: schema.string({ trim: true }),
        email: schema.string({ trim: true }, [rules.email()]),
        password: schema.string({}, [rules.minLength(6)]),
        companyName: schema.string.optional({ trim: true }),
      }),
    })

    try {
      const result = await AuthService.registerRecruiter(auth, payload, request.ip())
      return response.created(result)
    } catch (error) {
      return handleServiceError(response, error)
    }
  }

  public async login({ request, auth, response }: HttpContextContract) {
    if (!enforceAuthRateLimit(request.ip(), 'login')) {
      return response.tooManyRequests({ message: 'Too many login attempts. Please try again later.' })
    }
    const payload = await request.validate({
      schema: schema.create({
        email: schema.string({ trim: true }, [rules.email()]),
        password: schema.string(),
      }),
    })

    try {
      const result = await AuthService.login(auth, payload)
      return response.ok(result)
    } catch (error) {
      return response.unauthorized({ message: 'Invalid credentials' })
    }
  }

  public async logout({ auth, response }: HttpContextContract) {
    const result = await AuthService.logout(auth)
    return response.ok(result)
  }

  public async me({ auth, response }: HttpContextContract) {
    return response.ok(AuthService.me(auth.user!))
  }
}
