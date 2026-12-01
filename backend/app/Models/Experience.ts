import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import CandidateProfile from 'App/Models/CandidateProfile'

export default class Experience extends BaseModel {
  @column({ isPrimary: true })
  public id: number

  @column()
  public candidateProfileId: number

  @column()
  public company: string

  @column()
  public title: string

  @column()
  public location: string | null

  @column.date()
  public startDate: DateTime | null

  @column.date()
  public endDate: DateTime | null

  @column()
  public isCurrent: boolean

  @column()
  public description: string | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => CandidateProfile)
  public candidateProfile: BelongsTo<typeof CandidateProfile>
}
