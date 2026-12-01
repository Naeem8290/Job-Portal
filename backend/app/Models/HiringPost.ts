import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import User from 'App/Models/User'

export type HiringPostStatus =
  | 'draft'
  | 'pending_approval'
  | 'published'
  | 'rejected'
  | 'closed'
  | 'expired'

export type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'internship' | 'freelance'
export type ApplicationMethod = 'url' | 'email' | 'instructions'
export type WorkMode = 'onsite' | 'hybrid' | 'remote'

export default class HiringPost extends BaseModel {
  public static table = 'hiring_posts'

  @column({ isPrimary: true })
  public id: number

  @column()
  public createdBy: number

  @column()
  public title: string

  @column()
  public slug: string

  @column()
  public hiringCompanyName: string

  @column()
  public description: string

  @column({
    prepare: (value: string[]) => JSON.stringify(value ?? []),
    consume: (value: string | string[] | null) => {
      if (!value) return []
      if (Array.isArray(value)) return value
      try {
        const parsed = JSON.parse(value)
        return Array.isArray(parsed) ? parsed : []
      } catch {
        return []
      }
    },
  })
  public requiredSkills: string[]

  @column()
  public experienceMin: number

  @column()
  public experienceMax: number | null

  @column()
  public location: string

  @column()
  public employmentType: EmploymentType

  @column()
  public applicationMethod: ApplicationMethod

  @column()
  public applicationUrl: string | null

  @column()
  public applicationInstructions: string | null

  @column()
  public salaryMin: number | null

  @column()
  public salaryMax: number | null

  @column()
  public salaryCurrency: string

  @column()
  public workMode: WorkMode | null

  @column()
  public openings: number | null

  @column.date()
  public lastApplicationDate: DateTime | null

  @column()
  public contactName: string | null

  @column()
  public contactEmail: string | null

  @column()
  public contactPhone: string | null

  @column()
  public status: HiringPostStatus

  @column()
  public rejectionReason: string | null

  @column()
  public moderatedBy: number | null

  @column.dateTime()
  public moderatedAt: DateTime | null

  @column.dateTime()
  public publishedAt: DateTime | null

  @column.dateTime()
  public closedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'createdBy' })
  public creator: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'moderatedBy' })
  public moderator: BelongsTo<typeof User>
}
