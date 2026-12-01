import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import { userHasPermission, type Permission } from 'App/Helpers/permissions'

export default class PermissionMiddleware {
  public async handle(
    { auth, response }: HttpContextContract,
    next: () => Promise<void>,
    permissions: string[]
  ) {
    const user = auth.user
    const required = permissions as Permission[]
    if (!user || !required.every((p) => userHasPermission(user, p))) {
      return response.forbidden({ message: 'Forbidden' })
    }
    await next()
  }
}
