import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import BillingPlan from 'App/Models/BillingPlan'
import Company from 'App/Models/Company'
import CompanySubscription from 'App/Models/CompanySubscription'
import User from 'App/Models/User'

export type TrialStatus = 'active' | 'expired' | 'revoked' | 'converted'

export default class CompanyTrial extends BaseModel {
  public static table = 'company_trials'

  @column({ isPrimary: true })
  public id: number

  @column()
  public companyId: number

  @column()
  public planId: number

  @column()
  public subscriptionId: number | null

  @column()
  public status: TrialStatus

  @column()
  public durationDays: number

  @column.dateTime()
  public startsAt: DateTime

  @column.dateTime()
  public endsAt: DateTime

  @column()
  public grantedBy: number | null

  @column()
  public revokedBy: number | null

  @column()
  public reason: string | null

  @column()
  public isAdminGrant: boolean

  @column.dateTime()
  public revokedAt: DateTime | null

  @column.dateTime()
  public convertedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => Company)
  public company: BelongsTo<typeof Company>

  @belongsTo(() => BillingPlan, { foreignKey: 'planId' })
  public plan: BelongsTo<typeof BillingPlan>

  @belongsTo(() => CompanySubscription, { foreignKey: 'subscriptionId' })
  public subscription: BelongsTo<typeof CompanySubscription>

  @belongsTo(() => User, { foreignKey: 'grantedBy' })
  public granter: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'revokedBy' })
  public revoker: BelongsTo<typeof User>
}
