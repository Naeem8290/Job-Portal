import { DateTime } from 'luxon'
import {
  BaseModel,
  belongsTo,
  BelongsTo,
  column,
  hasMany,
  HasMany,
  manyToMany,
  ManyToMany,
} from '@ioc:Adonis/Lucid/Orm'
import CompanyMember from 'App/Models/CompanyMember'
import Listing from 'App/Models/Listing'
import User from 'App/Models/User'

export default class Company extends BaseModel {
  @column({ isPrimary: true })
  public id: number

  @column()
  public name: string

  @column()
  public slug: string

  @column()
  public logoKey: string | null

  @column()
  public website: string | null

  @column()
  public description: string | null

  @column()
  public industry: string | null

  @column()
  public size: string | null

  @column()
  public city: string | null

  @column()
  public state: string | null

  @column()
  public verificationStatus: 'pending' | 'verified' | 'rejected'

  @column.dateTime()
  public verifiedAt: DateTime | null

  @column.dateTime()
  public verificationExpiresAt: DateTime | null

  @column()
  public verificationNotes: string | null

  @column()
  public reviewedBy: number | null

  @column.dateTime()
  public reviewedAt: DateTime | null

  @column.dateTime()
  public deletedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'reviewedBy' })
  public reviewer: BelongsTo<typeof User>

  @hasMany(() => CompanyMember)
  public members: HasMany<typeof CompanyMember>

  @hasMany(() => Listing)
  public listings: HasMany<typeof Listing>

  @manyToMany(() => User, {
    pivotTable: 'company_members',
    pivotColumns: ['member_role'],
  })
  public users: ManyToMany<typeof User>
}
