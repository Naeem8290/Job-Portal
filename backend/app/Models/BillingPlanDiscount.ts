import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import BillingPlan from 'App/Models/BillingPlan'

export default class BillingPlanDiscount extends BaseModel {
  public static table = 'billing_plan_discounts'

  @column({ isPrimary: true })
  public id: number

  @column()
  public planId: number

  @column()
  public label: string

  @column()
  public discountType: 'percentage' | 'fixed'

  /** Percent 0–100, or fixed amount in paise. */
  @column()
  public discountValue: number

  @column()
  public minDiscountPaise: number | null

  @column()
  public maxDiscountPaise: number | null

  @column()
  public isEnabled: boolean

  @column.dateTime()
  public startsAt: DateTime | null

  @column.dateTime()
  public endsAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => BillingPlan, { foreignKey: 'planId' })
  public plan: BelongsTo<typeof BillingPlan>
}
