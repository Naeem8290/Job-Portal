import Env from '@ioc:Adonis/Core/Env'
import Logger from '@ioc:Adonis/Core/Logger'
import SendEmail from 'App/Jobs/SendEmail'

const driver = Env.get('QUEUE_DRIVER', 'sync')

if (driver === 'bull') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Bull = require('bull') as typeof import('bull')
    const queue = new Bull('default', {
      redis: {
        host: Env.get('REDIS_HOST'),
        port: Env.get('REDIS_PORT'),
        password: Env.get('REDIS_PASSWORD') || undefined,
      },
    })

    queue.process(async (job) => {
      if (job.name === 'SendEmail' || job.data?.jobName === 'SendEmail') {
        await SendEmail.handle(job.data)
      }
    })

    const shutdown = () => {
      void queue.close()
    }
    process.once('SIGINT', shutdown)
    process.once('SIGTERM', shutdown)

    Logger.info('Bull queue worker started')
  } catch (error) {
    Logger.warn({ err: error }, 'Failed to start Bull queue — falling back to sync logging')
  }
} else {
  Logger.info('QUEUE_DRIVER=sync — Bull worker not started')
}
