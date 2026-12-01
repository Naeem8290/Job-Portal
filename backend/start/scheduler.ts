import Logger from '@ioc:Adonis/Core/Logger'
import ListingService from 'App/Services/ListingService'
import CompanyService from 'App/Services/CompanyService'

const INTERVAL_MS = 5 * 60 * 1000
let timer: NodeJS.Timeout | null = null
let running = false

async function tick() {
  if (running) return
  running = true
  try {
    const listings = await ListingService.expireDueListings()
    if (listings.expired > 0) {
      Logger.info({ expired: listings.expired }, 'listings:expire scheduler')
    }
    const verifications = await CompanyService.expireDueVerifications()
    if (verifications.expired > 0) {
      Logger.info({ expired: verifications.expired }, 'company:verification expire scheduler')
    }
  } catch (error) {
    Logger.error({ err: error }, 'scheduler tick failed')
  } finally {
    running = false
  }
}

timer = setInterval(() => {
  void tick()
}, INTERVAL_MS)
timer.unref()

void tick()

Logger.info(`Listing expiry scheduler started (every ${INTERVAL_MS / 1000}s)`)

process.once('SIGINT', () => {
  if (timer) clearInterval(timer)
})
process.once('SIGTERM', () => {
  if (timer) clearInterval(timer)
})
