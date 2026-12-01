import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import User from 'App/Models/User'
import HiringPost from 'App/Models/HiringPost'

export type HiringAnalyticsEventType = 'view' | 'contact_click' | 'share'

export default class HiringPostAnalyticsEvent extends BaseModel {
  public static table = 'hiring_post_analytics_events'
  public static updatedAtColumn = null

  @column({ isPrimary: true })
  public id: number

  @column()
  public hiringPostId: number

  @column()
  public eventType: HiringAnalyticsEventType

  @column()
  public userId: number | null

  @column()
  public viewerKey: string | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @belongsTo(() => HiringPost)
  public post: BelongsTo<typeof HiringPost>

  @belongsTo(() => User)
  public user: BelongsTo<typeof User>
}
