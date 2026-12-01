import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import Application from 'App/Models/Application'
import User from 'App/Models/User'

export default class ApplicationStatusHistory extends BaseModel {
  public static table = 'application_status_histories'
  public static updatedAtColumn = null

  @column({ isPrimary: true })
  public id: number

  @column()
  public applicationId: number

  @column()
  public fromStatus: string | null

  @column()
  public toStatus: string

  @column()
  public changedBy: number | null

  @column()
  public note: string | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @belongsTo(() => Application)
  public application: BelongsTo<typeof Application>

  @belongsTo(() => User, { foreignKey: 'changedBy' })
  public changer: BelongsTo<typeof User>
}
