import { DateTime } from 'luxon'
import { BaseModel, belongsTo, BelongsTo, column } from '@ioc:Adonis/Lucid/Orm'
import Application from 'App/Models/Application'
import ScreeningQuestion, { ScreeningQuestionType } from 'App/Models/ScreeningQuestion'

export default class ApplicationScreeningAnswer extends BaseModel {
  @column({ isPrimary: true })
  public id: number

  @column()
  public applicationId: number

  @column()
  public screeningQuestionId: number | null

  @column()
  public questionText: string

  @column()
  public questionType: ScreeningQuestionType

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

  @column({
    prepare: (value: unknown) => (value === undefined ? null : JSON.stringify(value)),
    consume: (value: unknown) => {
      if (value == null) return null
      if (typeof value === 'string') {
        try {
          return JSON.parse(value)
        } catch {
          return value
        }
      }
      return value
    },
  })
  public answerValue: unknown

  @column.dateTime({ autoCreate: true })
  public createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  public updatedAt: DateTime | null

  @belongsTo(() => Application)
  public application: BelongsTo<typeof Application>

  @belongsTo(() => ScreeningQuestion)
  public screeningQuestion: BelongsTo<typeof ScreeningQuestion>
}
