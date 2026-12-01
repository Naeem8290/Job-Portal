/**
 * Simple in-memory rate limiter (no Redis). Process-local; resets on restart.
 * Evicts expired buckets when map grows to avoid unbounded memory growth.
 */
type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()
const MAX_BUCKETS = 5000

function pruneExpired(now: number) {
  for (const [k, b] of buckets.entries()) {
    if (now >= b.resetAt) buckets.delete(k)
  }
}

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  if (buckets.size >= MAX_BUCKETS) {
    pruneExpired(now)
  }
  const bucket = buckets.get(key)
  if (!bucket || now >= bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (bucket.count >= limit) return false
  bucket.count += 1
  return true
}
