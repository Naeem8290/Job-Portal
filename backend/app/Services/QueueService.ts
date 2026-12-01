import Env from '@ioc:Adonis/Core/Env'
import Logger from '@ioc:Adonis/Core/Logger'
import type Queue from 'bull'

type JobPayload = Record<string, unknown>

class QueueService {
  private queues = new Map<string, Queue.Queue>()
  private driver = Env.get('QUEUE_DRIVER', 'sync')

  private getQueue(name: string) {
    if (this.queues.has(name)) {
      return this.queues.get(name)!
    }

    // Lazy-require bull so sync mode works without Redis
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Bull = require('bull') as typeof import('bull')
    const queue = new Bull(name, {
      redis: {
        host: Env.get('REDIS_HOST'),
        port: Env.get('REDIS_PORT'),
        password: Env.get('REDIS_PASSWORD') || undefined,
      },
    })
    this.queues.set(name, queue)
    return queue
  }

  public async dispatch(jobName: string, payload: JobPayload) {
    if (this.driver === 'sync') {
      Logger.info({ jobName, payload }, 'queue:sync')
      return
    }

    const queue = this.getQueue('default')
    await queue.add(jobName, payload)
  }

  public async shutdown() {
    for (const queue of this.queues.values()) {
      await queue.close()
    }
  }
}

export default new QueueService()
