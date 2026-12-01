import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import CandidateProfile from 'App/Models/CandidateProfile'

export default class Project extends BaseModel {
  @column({ isPrimary: true })
  public id: number

  @column()
  public candidateProfileId: number

  @column()
  public name: string

  @column()
  public description: string | null

  @column()
  public url: string | null

  @column({
    prepare: (value: string[] | null) => (value ? JSON.stringify(value) : null),
    consume: (value: string | string[] | null) => {
      if (!value) return null
      if (Array.isArray(value)) return value
      try {
        return JSON.parse(value)
      } catch {
        return null
      }
    },
  })
  public technologies: string[] | null

  @column()
  public githubUrl: string | null

  @column()
  public imageUrl: string | null

  @column()
  public isFeatured: boolean

  @column()
  public sortOrder: number

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => CandidateProfile)
  public candidateProfile: BelongsTo<typeof CandidateProfile>
}
