import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column, hasMany, HasMany, manyToMany, ManyToMany } from '@ioc:Adonis/Lucid/Orm'
import User from 'App/Models/User'
import Education from 'App/Models/Education'
import Experience from 'App/Models/Experience'
import Project from 'App/Models/Project'
import Resume from 'App/Models/Resume'
import Skill from 'App/Models/Skill'

export default class CandidateProfile extends BaseModel {
  @column({ isPrimary: true })
  public id: number

  @column()
  public userId: number

  @column()
  public fullName: string | null

  @column()
  public phone: string | null

  @column()
  public city: string | null

  @column()
  public state: string | null

  @column()
  public headline: string | null

  @column()
  public summary: string | null

  @column()
  public yearsExperience: number | null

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
  public preferredLocations: string[] | null

  @column()
  public isSearchable: boolean

  @column()
  public portfolioSlug: string | null

  @column()
  public portfolioVisibility: 'public' | 'private'

  @column()
  public photoUrl: string | null

  @column()
  public githubUrl: string | null

  @column()
  public linkedinUrl: string | null

  @column()
  public websiteUrl: string | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => User)
  public user: BelongsTo<typeof User>

  @hasMany(() => Education)
  public educations: HasMany<typeof Education>

  @hasMany(() => Experience)
  public experiences: HasMany<typeof Experience>

  @hasMany(() => Project)
  public projects: HasMany<typeof Project>

  @hasMany(() => Resume)
  public resumes: HasMany<typeof Resume>

  @manyToMany(() => Skill, {
    pivotTable: 'candidate_skills',
    pivotColumns: ['level'],
  })
  public skills: ManyToMany<typeof Skill>
}
