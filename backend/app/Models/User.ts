import { DateTime } from 'luxon'
import Hash from '@ioc:Adonis/Core/Hash'
import { BaseModel, beforeSave, column, hasOne, HasOne, hasMany, HasMany } from '@ioc:Adonis/Lucid/Orm'
import CandidateProfile from 'App/Models/CandidateProfile'
import CompanyMember from 'App/Models/CompanyMember'

export default class User extends BaseModel {
  @column({ isPrimary: true })
  public id: number

  @column()
  public email: string

  @column({ serializeAs: null })
  public password: string

  @column()
  public name: string

  @column()
  public role: 'candidate' | 'recruiter' | 'admin' | 'hiring_feed_editor'

  @column()
  public gender: 'male' | 'female' | 'other' | null

  @column()
  public avatarKey: string | null

  @column()
  public status: 'active' | 'suspended'

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @hasOne(() => CandidateProfile)
  public candidateProfile: HasOne<typeof CandidateProfile>

  @hasMany(() => CompanyMember)
  public companyMemberships: HasMany<typeof CompanyMember>

  @beforeSave()
  public static async hashPassword(user: User) {
    if (user.$dirty.password) {
      user.password = await Hash.make(user.password)
    }
  }
}
