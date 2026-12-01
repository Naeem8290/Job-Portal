import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'

export default class Role {
  public async handle(
    { auth, response }: HttpContextContract,
    next: () => Promise<void>,
    roles: string[]
  ) {
    const user = auth.user
    if (!user || !roles.includes(user.role)) {
      return response.forbidden({ message: 'Forbidden' })
    }
    await next()
  }
}
