import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import User from 'App/Models/User'

export default class AuditLog extends BaseModel {
  public static table = 'audit_logs'
  public static updatedAtColumn = null

  @column({ isPrimary: true })
  public id: number

  @column()
  public actorId: number | null

  @column()
  public action: string

  @column()
  public entityType: string | null

  @column()
  public entityId: number | null

  @column({
    prepare: (value: Record<string, unknown> | null) => (value ? JSON.stringify(value) : null),
    consume: (value: string | Record<string, unknown> | null) => {
      if (!value) return null
      if (typeof value === 'object') return value
      try {
        return JSON.parse(value)
      } catch {
        return null
      }
    },
  })
  public metadata: Record<string, unknown> | null

  @column()
  public ipAddress: string | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @belongsTo(() => User, { foreignKey: 'actorId' })
  public actor: BelongsTo<typeof User>
}
