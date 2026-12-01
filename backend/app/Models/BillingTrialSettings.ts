import { DateTime } from 'luxon'
import { BaseModel, column } from '@ioc:Adonis/Lucid/Orm'

export default class BillingTrialSettings extends BaseModel {
  public static table = 'billing_trial_settings'

  @column({ isPrimary: true })
  public id: number

  @column()
  public trialsEnabled: boolean

  @column()
  public durationDays: number

  @column()
  public planScope: 'all_paid' | 'selected'

  @column()
  public eligibilityPolicy: 'one_per_company' | 'one_per_plan'

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null
}
