import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column, hasMany, HasMany } from '@ioc:Adonis/Lucid/Orm'
import Listing from 'App/Models/Listing'
import User from 'App/Models/User'
import Resume from 'App/Models/Resume'
import ApplicationStatusHistory from 'App/Models/ApplicationStatusHistory'
import Interview from 'App/Models/Interview'
import ApplicationScreeningAnswer from 'App/Models/ApplicationScreeningAnswer'

export type ApplicationStatus = 'submitted' | 'under_review' | 'shortlisted' | 'interview' | 'offered' | 'hired' | 'rejected' | 'withdrawn'

export default class Application extends BaseModel {
  @column({ isPrimary: true })
  public id: number

  @column()
  public listingId: number

  @column()
  public userId: number

  @column()
  public resumeId: number | null

  @column()
  public coverLetter: string | null

  @column()
  public status: ApplicationStatus

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => Listing)
  public listing: BelongsTo<typeof Listing>

  @belongsTo(() => User)
  public user: BelongsTo<typeof User>

  @belongsTo(() => Resume)
  public resume: BelongsTo<typeof Resume>

  @hasMany(() => ApplicationStatusHistory)
  public statusHistories: HasMany<typeof ApplicationStatusHistory>

  @hasMany(() => Interview)
  public interviews: HasMany<typeof Interview>

  @hasMany(() => ApplicationScreeningAnswer)
  public screeningAnswers: HasMany<typeof ApplicationScreeningAnswer>
}
