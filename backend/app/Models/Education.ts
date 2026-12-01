import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import CandidateProfile from 'App/Models/CandidateProfile'

export default class Education extends BaseModel {
  @column({ isPrimary: true })
  public id: number

  @column()
  public candidateProfileId: number

  @column()
  public school: string

  @column()
  public degree: string | null

  @column()
  public fieldOfStudy: string | null

  @column()
  public startYear: number | null

  @column()
  public endYear: number | null

  @column()
  public description: string | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => CandidateProfile)
  public candidateProfile: BelongsTo<typeof CandidateProfile>
}
