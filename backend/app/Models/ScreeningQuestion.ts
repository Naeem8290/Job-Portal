import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import Listing from 'App/Models/Listing'

export type ScreeningQuestionType =
  | 'short_text'
  | 'yes_no'
  | 'single_choice'
  | 'multiple_choice'

export default class ScreeningQuestion extends BaseModel {
  @column({ isPrimary: true })
  public id: number

  @column()
  public listingId: number

  @column()
  public questionText: string

  @column()
  public questionType: ScreeningQuestionType

  @column()
  public isRequired: boolean

  @column({
    prepare: (value: string[] | null) => (value == null ? null : JSON.stringify(value)),
    consume: (value: string | string[] | null) => {
      if (value == null) return null
      if (Array.isArray(value)) return value
      try {
        const parsed = JSON.parse(value)
        return Array.isArray(parsed) ? parsed.map(String) : null
      } catch {
        return null
      }
    },
  })
  public options: string[] | null

  @column()
  public sortOrder: number

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => Listing)
  public listing: BelongsTo<typeof Listing>
}
