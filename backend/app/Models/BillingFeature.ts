import { DateTime } from 'luxon'
import { BaseModel, column, manyToMany, ManyToMany } from '@ioc:Adonis/Lucid/Orm'
import BillingPlan from 'App/Models/BillingPlan'

export type FeatureValueType = 'boolean' | 'limit' | 'period_limit'

export default class BillingFeature extends BaseModel {
  public static table = 'billing_features'

  @column({ isPrimary: true })
  public id: number

  @column()
  public key: string

  @column()
  public name: string

  @column()
  public description: string | null

  @column()
  public valueType: FeatureValueType

  @column()
  public periodUnit: string | null

  @column()
  public isActive: boolean

  @column()
  public displayOrder: number

  /** True only when app code enforces this key. */
  @column()
  public isImplemented: boolean

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @manyToMany(() => BillingPlan, {
    pivotTable: 'billing_plan_features',
    localKey: 'id',
    pivotForeignKey: 'feature_id',
    relatedKey: 'id',
    pivotRelatedForeignKey: 'plan_id',
    pivotColumns: ['is_enabled', 'is_unlimited', 'limit_value', 'display_order'],
  })
  public plans: ManyToMany<typeof BillingPlan>
}
