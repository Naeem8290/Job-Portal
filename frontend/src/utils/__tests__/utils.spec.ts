import { describe, expect, it } from 'vitest'
import { getApiErrorMessage } from '../errors'
import {
  companyInitials,
  formatDurationMonths,
  formatEmploymentType,
  formatExperienceRange,
  formatInrRange,
  formatSalaryPackage,
  formatWorkMode,
} from '../listingFormat'
import { renderSafeMarkdown } from '../markdown'
import { lastPageFromMeta, normalizeList, pageFromMeta } from '../pagination'
import { safeExternalUrl } from '../url'

describe('getApiErrorMessage', () => {
  it('prefers response.data.message', () => {
    expect(getApiErrorMessage({ response: { data: { message: 'Invalid login' } } })).toBe('Invalid login')
  })

  it('falls back to first validation error', () => {
    expect(
      getApiErrorMessage({ response: { data: { errors: [{ message: 'Email required' }] } } }),
    ).toBe('Email required')
  })

  it('uses fallback when no message exists', () => {
    expect(getApiErrorMessage({}, 'Fallback')).toBe('Fallback')
  })
})

describe('pagination helpers', () => {
  it('normalizes array payloads', () => {
    expect(normalizeList([1, 2])).toEqual({
      items: [1, 2],
      meta: { currentPage: 1, lastPage: 1, total: 2 },
    })
  })

  it('reads page and lastPage with fallbacks', () => {
    expect(pageFromMeta({ page: 3 })).toBe(3)
    expect(pageFromMeta({}, 1)).toBe(1)
    expect(lastPageFromMeta({ lastPage: 5 })).toBe(5)
    expect(lastPageFromMeta({}, 1)).toBe(1)
  })
})

describe('listingFormat helpers', () => {
  it('formats work modes and durations', () => {
    expect(formatWorkMode('onsite')).toBe('On-site')
    expect(formatWorkMode('remote')).toBe('Remote')
    expect(formatDurationMonths(1)).toBe('1 month')
    expect(formatDurationMonths(6)).toBe('6 months')
  })

  it('extracts company initials', () => {
    expect(companyInitials('Acme Corp')).toBe('AC')
    expect(companyInitials('')).toBe('?')
  })

  it('formats INR ranges', () => {
    expect(formatInrRange(undefined, undefined)).toBe('')
    expect(formatInrRange(500000, undefined)).toContain('From')
  })

  it('formats hiring feed experience, package, and employment type', () => {
    expect(formatExperienceRange(2, 5)).toBe('2–5 yrs')
    expect(formatExperienceRange(3, null)).toBe('3+ yrs')
    expect(formatSalaryPackage(600000, 1200000, 'INR')).toBe('INR 6,00,000 – 12,00,000')
    expect(formatSalaryPackage(null, null)).toBeNull()
    expect(formatEmploymentType('full_time')).toBe('full time')
  })
})

describe('renderSafeMarkdown', () => {
  it('escapes raw HTML and blocks non-http links', () => {
    const out = renderSafeMarkdown('<script>alert(1)</script> [bad](javascript:alert(1)) **bold**')
    expect(out).not.toContain('<script>')
    expect(out).toContain('&lt;script&gt;')
    expect(out).not.toContain('href="javascript:')
    expect(out).toContain('<strong>bold</strong>')
  })

  it('allows https links with noopener noreferrer', () => {
    const out = renderSafeMarkdown('[Docs](https://example.com)')
    expect(out).toContain('<a href="https://example.com" target="_blank" rel="noopener noreferrer">Docs</a>')
  })
})

describe('safeExternalUrl', () => {
  it('allows http and https URLs and blocks unsafe schemes', () => {
    expect(safeExternalUrl('https://example.com/path')).toBe('https://example.com/path')
    expect(safeExternalUrl('http://localhost:5174')).toBe('http://localhost:5174/')
    expect(safeExternalUrl('javascript:alert(1)')).toBeUndefined()
    expect(safeExternalUrl('data:text/html,<script>')).toBeUndefined()
    expect(safeExternalUrl('')).toBeUndefined()
  })
})

