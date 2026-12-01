import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import User from 'App/Models/User'
import HiringPost from 'App/Models/HiringPost'

export default class HiringPostLike extends BaseModel {
  public static table = 'hiring_post_likes'
  public static updatedAtColumn = null

  @column({ isPrimary: true })
  public id: number

  @column()
  public hiringPostId: number

  @column()
  public userId: number

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @belongsTo(() => HiringPost)
  public post: BelongsTo<typeof HiringPost>

  @belongsTo(() => User)
  public user: BelongsTo<typeof User>
}
