import { schema, rules } from '@ioc:Adonis/Core/Validator'
import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'

const workModes = ['remote', 'hybrid', 'onsite'] as const
const sortFields = [
  'published_at',
  'title',
  'salary_min',
  'salary_max',
  'stipend_min',
  'stipend_max',
  'experience_min',
  'duration_months',
] as const
const postedWithin = ['1d', '7d', '30d'] as const

export default class PublicListingQueryValidator {
  constructor(protected ctx: HttpContextContract) {}

  public schema = schema.create({
    page: schema.number.optional([rules.range(1, 100000)]),
    perPage: schema.number.optional([rules.range(1, 50)]),
    search: schema.string.optional({ trim: true }, [rules.maxLength(120)]),
    location: schema.string.optional({ trim: true }, [rules.maxLength(120)]),
    workMode: schema.enum.optional(workModes),
    experienceMin: schema.number.optional([rules.range(0, 50)]),
    experienceMax: schema.number.optional([rules.range(0, 50)]),
    salaryMin: schema.number.optional([rules.range(0, 100000000)]),
    salaryMax: schema.number.optional([rules.range(0, 100000000)]),
    stipendMin: schema.number.optional([rules.range(0, 100000000)]),
    stipendMax: schema.number.optional([rules.range(0, 100000000)]),
    durationMonths: schema.number.optional([rules.range(1, 36)]),
    paid: schema.enum.optional(['true', 'false', '1', '0'] as const),
    postedWithin: schema.enum.optional(postedWithin),
    sortBy: schema.enum.optional(sortFields),
    sortOrder: schema.enum.optional(['asc', 'desc'] as const),
  })

  public messages = {
    'workMode.enum': 'workMode must be remote, hybrid, or onsite',
    'sortBy.enum': 'Invalid sortBy value',
    'postedWithin.enum': 'postedWithin must be 1d, 7d, or 30d',
  }
}
