import Logger from '@ioc:Adonis/Core/Logger'
import HttpExceptionHandler from '@ioc:Adonis/Core/HttpExceptionHandler'
import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'

export default class ExceptionHandler extends HttpExceptionHandler {
  constructor() {
    super(Logger)
  }

  public async handle(error: any, ctx: HttpContextContract) {
    if (error.code === 'E_VALIDATION_FAILURE') {
      return ctx.response.status(422).send({
        message: 'Validation failed',
        errors: error.messages?.errors || error.messages,
      })
    }

    if (error.code === 'E_UNAUTHORIZED_ACCESS') {
      return ctx.response.unauthorized({ message: error.message || 'Unauthorized' })
    }

    if (error.code === 'E_ROW_NOT_FOUND') {
      return ctx.response.notFound({ message: 'Not found' })
    }

    if (error.status && error.status >= 400 && error.status < 500) {
      return ctx.response.status(error.status).send({ message: error.message })
    }

    return super.handle(error, ctx)
  }
}
