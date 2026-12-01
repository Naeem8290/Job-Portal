import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import BillingFeature from 'App/Models/BillingFeature'
import BillingPlan from 'App/Models/BillingPlan'

export default class BillingPlanFeature extends BaseModel {
  public static table = 'billing_plan_features'

  @column({ isPrimary: true })
  public id: number

  @column()
  public planId: number

  @column()
  public featureId: number

  @column()
  public isEnabled: boolean

  @column()
  public isUnlimited: boolean

  @column()
  public limitValue: number | null

  @column()
  public displayOrder: number

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => BillingPlan, { foreignKey: 'planId' })
  public plan: BelongsTo<typeof BillingPlan>

  @belongsTo(() => BillingFeature, { foreignKey: 'featureId' })
  public feature: BelongsTo<typeof BillingFeature>
}
