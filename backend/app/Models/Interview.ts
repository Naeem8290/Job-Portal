import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import Application from 'App/Models/Application'
import User from 'App/Models/User'

export default class Interview extends BaseModel {
  @column({ isPrimary: true })
  public id: number

  @column()
  public applicationId: number

  @column()
  public scheduledBy: number | null

  @column.dateTime()
  public scheduledAt: DateTime

  @column()
  public mode: 'video' | 'phone' | 'onsite'

  @column()
  public location: string | null

  @column()
  public notes: string | null

  @column()
  public status: 'scheduled' | 'completed' | 'cancelled'

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => Application)
  public application: BelongsTo<typeof Application>

  @belongsTo(() => User, { foreignKey: 'scheduledBy' })
  public scheduler: BelongsTo<typeof User>
}
