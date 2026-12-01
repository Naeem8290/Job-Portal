import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import Database from '@ioc:Adonis/Lucid/Database'

export default class HealthController {
  public async show({ response }: HttpContextContract) {
    let database = 'ok'
    try {
      await Database.rawQuery('SELECT 1')
    } catch {
      database = 'error'
    }

    return response.ok({
      status: database === 'ok' ? 'ok' : 'degraded',
      database,
      timestamp: new Date().toISOString(),
    })
  }
}
