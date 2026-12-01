import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import User from 'App/Models/User'

export default class Report extends BaseModel {
  @column({ isPrimary: true })
  public id: number

  @column()
  public reporterId: number

  @column()
  public targetType: 'listing' | 'company' | 'user'

  @column()
  public targetId: number

  @column()
  public reason: string

  @column()
  public description: string | null

  @column()
  public status: 'open' | 'under_review' | 'resolved' | 'dismissed'

  @column()
  public adminNotes: string | null

  @column()
  public resolvedBy: number | null

  @column.dateTime()
  public resolvedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'reporterId' })
  public reporter: BelongsTo<typeof User>
}
