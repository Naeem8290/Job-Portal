export function normalizeHttpUrl(value?: string | null, maxLength = 500): string | null {
  if (value == null) return null
  const trimmed = String(value).trim()
  if (!trimmed) return null
  if (trimmed.length > maxLength) {
    throw Object.assign(new Error('URL is too long'), { status: 422 })
  }
  let url = trimmed
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`
  }
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('invalid')
    }
    return parsed.toString()
  } catch {
    throw Object.assign(new Error('Invalid URL'), { status: 422 })
  }
}

export function parseTechnologies(value: unknown): string[] | null {
  if (value == null || value === '') return null
  let list: string[] = []
  if (Array.isArray(value)) {
    list = value.map((item) => String(item))
  } else if (typeof value === 'string') {
    list = value.split(',')
  } else {
    throw Object.assign(new Error('Invalid technologies'), { status: 422 })
  }
  const cleaned = [
    ...new Set(
      list
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 20),
    ),
  ]
  return cleaned.length ? cleaned : null
}
