import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import BillingPlan from 'App/Models/BillingPlan'
import Company from 'App/Models/Company'

export type SubscriptionStatus = 'free' | 'trial' | 'active' | 'past_due' | 'cancelled' | 'expired'
export type BillingSource = 'none' | 'trial' | 'paid' | 'admin'

export default class CompanySubscription extends BaseModel {
  public static table = 'company_subscriptions'

  @column({ isPrimary: true })
  public id: number

  @column()
  public companyId: number

  @column()
  public planId: number | null

  @column()
  public status: SubscriptionStatus

  @column()
  public billingSource: BillingSource

  @column()
  public planCodeSnapshot: string | null

  @column()
  public planNameSnapshot: string | null

  @column()
  public pricePaiseSnapshot: number | null

  @column()
  public currencySnapshot: string | null

  @column()
  public activeTrialId: number | null

  @column.dateTime()
  public currentPeriodStart: DateTime | null

  @column.dateTime()
  public currentPeriodEnd: DateTime | null

  @column.dateTime()
  public cancelledAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => Company)
  public company: BelongsTo<typeof Company>

  @belongsTo(() => BillingPlan, { foreignKey: 'planId' })
  public plan: BelongsTo<typeof BillingPlan>
}
