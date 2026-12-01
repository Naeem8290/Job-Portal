import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import User from 'App/Models/User'
import HiringPost from 'App/Models/HiringPost'

export default class HiringPostComment extends BaseModel {
  public static table = 'hiring_post_comments'

  @column({ isPrimary: true })
  public id: number

  @column()
  public hiringPostId: number

  @column()
  public userId: number

  @column()
  public body: string

  @column.dateTime()
  public deletedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => HiringPost)
  public post: BelongsTo<typeof HiringPost>

  @belongsTo(() => User)
  public user: BelongsTo<typeof User>
}
