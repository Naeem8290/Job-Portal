import { DateTime } from 'luxon'
import { BaseModel, column } from '@ioc:Adonis/Lucid/Orm'

export type BillingInterval = 'monthly' | 'yearly' | 'custom'
export type CustomIntervalUnit = 'day' | 'week' | 'month' | 'year'

export default class BillingPlan extends BaseModel {
  public static table = 'billing_plans'

  @column({ isPrimary: true })
  public id: number

  @column()
  public name: string

  @column()
  public code: string

  @column()
  public description: string | null

  @column()
  public isActive: boolean

  @column()
  public displayOrder: number

  @column()
  public billingInterval: BillingInterval

  @column()
  public customIntervalCount: number | null

  @column()
  public customIntervalUnit: CustomIntervalUnit | null

  @column()
  public currency: string

  @column()
  public pricePaise: number

  @column()
  public isPublic: boolean

  @column()
  public isFeatured: boolean

  @column()
  public isRecommended: boolean

  @column.dateTime()
  public effectiveFrom: DateTime | null

  @column.dateTime()
  public effectiveUntil: DateTime | null

  @column.dateTime()
  public archivedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null
}
