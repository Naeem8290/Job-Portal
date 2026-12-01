import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column, hasMany, HasMany, manyToMany, ManyToMany } from '@ioc:Adonis/Lucid/Orm'
import Company from 'App/Models/Company'
import User from 'App/Models/User'
import Skill from 'App/Models/Skill'
import Application from 'App/Models/Application'
import ScreeningQuestion from 'App/Models/ScreeningQuestion'

export default class Listing extends BaseModel {
  @column({ isPrimary: true })
  public id: number

  @column()
  public companyId: number

  @column()
  public createdBy: number | null

  @column()
  public type: 'job' | 'internship'

  @column()
  public title: string

  @column()
  public slug: string

  @column()
  public description: string

  @column()
  public requirements: string | null

  @column()
  public responsibilities: string | null

  @column()
  public locationType: 'remote' | 'hybrid' | 'onsite'

  @column()
  public city: string | null

  @column()
  public state: string | null

  @column()
  public experienceMin: number | null

  @column()
  public experienceMax: number | null

  @column()
  public salaryMin: number | null

  @column()
  public salaryMax: number | null

  @column()
  public salaryCurrency: string

  @column()
  public stipendMin: number | null

  @column()
  public stipendMax: number | null

  @column()
  public durationMonths: number | null

  @column.dateTime()
  public applyDeadline: DateTime | null

  @column()
  public status: 'draft' | 'published' | 'paused' | 'closed' | 'expired' | 'archived'

  @column()
  public moderationReason: string | null

  @column.dateTime()
  public publishedAt: DateTime | null

  @column.dateTime()
  public deletedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => Company)
  public company: BelongsTo<typeof Company>

  @belongsTo(() => User, { foreignKey: 'createdBy' })
  public creator: BelongsTo<typeof User>

  @hasMany(() => Application)
  public applications: HasMany<typeof Application>

  @hasMany(() => ScreeningQuestion)
  public screeningQuestions: HasMany<typeof ScreeningQuestion>

  @manyToMany(() => Skill, {
    pivotTable: 'listing_skills',
    pivotColumns: ['preference'],
  })
  public skills: ManyToMany<typeof Skill>
}
