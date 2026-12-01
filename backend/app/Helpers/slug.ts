import slugify from 'slugify'

export function makeSlug(value: string, suffix?: string | number) {
  const base = slugify(value, { lower: true, strict: true }) || 'item'
  return suffix != null ? `${base}-${suffix}` : base
}

export async function uniqueSlug(
  value: string,
  exists: (slug: string) => Promise<boolean>
) {
  let slug = makeSlug(value)
  let i = 0
  while (await exists(slug)) {
    i += 1
    slug = makeSlug(value, i)
  }
  return slug
}
