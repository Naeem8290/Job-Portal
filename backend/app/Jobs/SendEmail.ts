import Logger from '@ioc:Adonis/Core/Logger'

export default class SendEmail {
  public static async handle(payload: {
    to: string
    subject: string
    template?: string
    data?: Record<string, unknown>
  }) {
    Logger.info({ email: payload }, 'SendEmail job')
  }
}
