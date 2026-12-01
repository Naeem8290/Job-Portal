import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'

export default class SecurityHeaders {
  public async handle({ response }: HttpContextContract, next: () => Promise<void>) {
    await next()
    response.header('X-Content-Type-Options', 'nosniff')
    response.header('X-Frame-Options', 'DENY')
    response.header('Referrer-Policy', 'strict-origin-when-cross-origin')
    response.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  }
}

