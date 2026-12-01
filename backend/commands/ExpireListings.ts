import { BaseCommand } from '@adonisjs/core/build/standalone'
import ListingService from 'App/Services/ListingService'

export default class ExpireListings extends BaseCommand {
  public static commandName = 'listings:expire'
  public static description = 'Mark published/paused listings past apply_deadline as expired'
  public static settings = {
    loadApp: true,
    stayAlive: false,
  }

  public async run() {
    const result = await ListingService.expireDueListings()
    this.logger.info(`Expired ${result.expired} listing(s)`)
  }
}
