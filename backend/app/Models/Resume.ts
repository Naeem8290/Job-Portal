import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import CandidateProfile from 'App/Models/CandidateProfile'

export default class Resume extends BaseModel {
  @column({ isPrimary: true })
  public id: number

  @column()
  public candidateProfileId: number

  @column()
  public originalName: string

  @column()
  public storageKey: string

  @column()
  public mimeType: string | null

  @column()
  public size: number

  @column()
  public isPrimary: boolean

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => CandidateProfile)
  public candidateProfile: BelongsTo<typeof CandidateProfile>
}
