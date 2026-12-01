import { TransactionClientContract } from '@ioc:Adonis/Lucid/Database'
import ScreeningQuestion, { ScreeningQuestionType } from 'App/Models/ScreeningQuestion'
import ApplicationScreeningAnswer from 'App/Models/ApplicationScreeningAnswer'

const QUESTION_TYPES: ScreeningQuestionType[] = [
  'short_text',
  'yes_no',
  'single_choice',
  'multiple_choice',
]

export type ScreeningQuestionInput = {
  id?: number
  questionText?: string
  questionType?: string
  isRequired?: boolean
  options?: string[] | null
  sortOrder?: number
}

export type ScreeningAnswerInput = {
  questionId?: number
  value?: unknown
}

function fail(message: string): never {
  throw Object.assign(new Error(message), { status: 422 })
}

function normalizeOptions(raw: unknown, type: ScreeningQuestionType): string[] | null {
  if (type === 'short_text' || type === 'yes_no') return null
  if (!Array.isArray(raw)) fail('Choice questions require options')
  const options = raw
    .map((o) => String(o ?? '').trim())
    .filter((o) => o.length > 0)
  const unique = [...new Set(options)]
  if (unique.length < 2) fail('Choice questions need at least 2 options')
  if (unique.length > 20) fail('Choice questions support at most 20 options')
  return unique
}

function normalizeQuestion(raw: ScreeningQuestionInput, index: number) {
  const questionText = String(raw.questionText ?? '').trim()
  if (!questionText) fail(`Question ${index + 1}: text is required`)
  if (questionText.length > 500) fail(`Question ${index + 1}: text is too long`)

  const questionType = String(raw.questionType || '') as ScreeningQuestionType
  if (!QUESTION_TYPES.includes(questionType)) {
    fail(`Question ${index + 1}: invalid type`)
  }

  const options = normalizeOptions(raw.options, questionType)
  const isRequired = raw.isRequired !== false
  const sortOrder = Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : index
  const id = raw.id != null && Number(raw.id) > 0 ? Number(raw.id) : undefined

  return { id, questionText, questionType, isRequired, options, sortOrder }
}

function isEmptyAnswer(value: unknown) {
  if (value == null) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  return false
}

function normalizeAnswerValue(question: ScreeningQuestion, value: unknown): unknown {
  const empty = isEmptyAnswer(value)
  if (empty) {
    if (question.isRequired) fail(`Answer required: ${question.questionText}`)
    return null
  }

  switch (question.questionType) {
    case 'short_text': {
      const text = String(value).trim()
      if (text.length > 2000) fail(`Answer too long: ${question.questionText}`)
      return text
    }
    case 'yes_no': {
      const raw = String(value).trim().toLowerCase()
      if (raw !== 'yes' && raw !== 'no') fail(`Answer must be yes or no: ${question.questionText}`)
      return raw
    }
    case 'single_choice': {
      const choice = String(value).trim()
      const options = question.options || []
      if (!options.includes(choice)) fail(`Invalid choice: ${question.questionText}`)
      return choice
    }
    case 'multiple_choice': {
      if (!Array.isArray(value)) fail(`Select one or more options: ${question.questionText}`)
      const options = question.options || []
      const selected = [...new Set(value.map((v) => String(v).trim()).filter(Boolean))]
      if (!selected.length) {
        if (question.isRequired) fail(`Answer required: ${question.questionText}`)
        return null
      }
      if (selected.some((s) => !options.includes(s))) {
        fail(`Invalid choice: ${question.questionText}`)
      }
      return selected
    }
    default:
      fail('Unsupported question type')
  }
}

export default class ScreeningQuestionService {
  public static serializeQuestion(question: ScreeningQuestion) {
    return {
      id: question.id,
      questionText: question.questionText,
      questionType: question.questionType,
      isRequired: question.isRequired,
      options: question.options ?? undefined,
      sortOrder: question.sortOrder,
    }
  }

  public static serializeAnswer(answer: ApplicationScreeningAnswer) {
    return {
      id: answer.id,
      questionId: answer.screeningQuestionId ?? undefined,
      questionText: answer.questionText,
      questionType: answer.questionType,
      options: answer.options ?? undefined,
      answer: answer.answerValue ?? null,
    }
  }

  public static async syncForListing(
    listingId: number,
    questions: ScreeningQuestionInput[] | undefined,
    trx?: TransactionClientContract
  ) {
    if (questions === undefined) return

    if (!Array.isArray(questions)) fail('screeningQuestions must be an array')
    if (questions.length > 30) fail('At most 30 screening questions allowed')

    const normalized = questions.map((q, i) => normalizeQuestion(q, i))

    let existingQuery = ScreeningQuestion.query().where('listing_id', listingId)
    if (trx) existingQuery = existingQuery.useTransaction(trx)
    const existing = await existingQuery
    const byId = new Map(existing.map((row) => [row.id, row]))
    const keepIds = new Set(normalized.filter((q) => q.id).map((q) => q.id!))

    for (const row of existing) {
      if (!keepIds.has(row.id)) {
        if (trx) row.useTransaction(trx)
        await row.delete()
      }
    }

    for (let i = 0; i < normalized.length; i++) {
      const q = normalized[i]
      const sortOrder = i
      if (q.id) {
        const row = byId.get(q.id)
        if (!row) fail(`Unknown screening question id ${q.id}`)
        if (trx) row.useTransaction(trx)
        row.merge({
          questionText: q.questionText,
          questionType: q.questionType,
          isRequired: q.isRequired,
          options: q.options,
          sortOrder,
        })
        await row.save()
      } else {
        await ScreeningQuestion.create(
          {
            listingId,
            questionText: q.questionText,
            questionType: q.questionType,
            isRequired: q.isRequired,
            options: q.options,
            sortOrder,
          },
          { client: trx }
        )
      }
    }
  }

  public static async validateAndBuildAnswers(
    listingId: number,
    answersInput: ScreeningAnswerInput[] | undefined
  ) {
    const questions = await ScreeningQuestion.query()
      .where('listing_id', listingId)
      .orderBy('sort_order', 'asc')
      .orderBy('id', 'asc')

    if (!questions.length) {
      if (answersInput?.length) fail('This listing has no screening questions')
      return [] as Array<{
        screeningQuestionId: number
        questionText: string
        questionType: ScreeningQuestionType
        options: string[] | null
        answerValue: unknown
      }>
    }

    const answers = Array.isArray(answersInput) ? answersInput : []
    const byQuestionId = new Map<number, unknown>()
    for (const item of answers) {
      const questionId = Number(item.questionId)
      if (!Number.isFinite(questionId) || questionId <= 0) fail('Invalid screening answer questionId')
      if (!questions.some((q) => q.id === questionId)) {
        fail('Screening answer does not belong to this listing')
      }
      byQuestionId.set(questionId, item.value)
    }

    return questions.map((question) => {
      const value = byQuestionId.has(question.id) ? byQuestionId.get(question.id) : undefined
      return {
        screeningQuestionId: question.id,
        questionText: question.questionText,
        questionType: question.questionType,
        options: question.options,
        answerValue: normalizeAnswerValue(question, value),
      }
    })
  }

  public static async saveAnswers(
    applicationId: number,
    rows: Awaited<ReturnType<typeof ScreeningQuestionService.validateAndBuildAnswers>>,
    trx?: TransactionClientContract
  ) {
    for (const row of rows) {
      await ApplicationScreeningAnswer.create(
        {
          applicationId,
          screeningQuestionId: row.screeningQuestionId,
          questionText: row.questionText,
          questionType: row.questionType,
          options: row.options,
          answerValue: row.answerValue,
        },
        { client: trx }
      )
    }
  }
}
