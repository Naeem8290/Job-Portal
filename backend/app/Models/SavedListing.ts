import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import User from 'App/Models/User'
import Listing from 'App/Models/Listing'

export default class SavedListing extends BaseModel {
  public static table = 'saved_listings'
  public static updatedAtColumn = null

  @column()
  public userId: number

  @column()
  public listingId: number

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @belongsTo(() => User)
  public user: BelongsTo<typeof User>

  @belongsTo(() => Listing)
  public listing: BelongsTo<typeof Listing>
}
