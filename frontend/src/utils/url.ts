/**
 * Validate external HTTP(S) URLs to prevent javascript:/data: XSS in anchor bindings.
 * Returns undefined when the URL is missing or uses a disallowed scheme.
 */
export function safeExternalUrl(raw?: string | null): string | undefined {
  const value = (raw || '').trim()
  if (!value) return undefined
  try {
    const parsed = new URL(value)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href
    }
    return undefined
  } catch {
    return undefined
  }
}

