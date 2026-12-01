import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'

export function handleServiceError(response: HttpContextContract['response'], error: unknown) {
  const err = error as { status?: number; message?: string; code?: string }
  if (err?.code === 'E_ROW_NOT_FOUND') {
    return response.notFound({ message: 'Not found' })
  }
  const status = err?.status || 500
  if (status >= 400 && status < 500) {
    return response.status(status).json({ message: err.message || 'Request failed' })
  }
  throw error
}

/** Soft-auth: returns user id when Bearer token is valid, else null. */
export async function optionalAuthUserId(auth: HttpContextContract['auth']) {
  try {
    if (await auth.use('api').check()) return auth.user?.id ?? null
  } catch {
    // guest
  }
  return null
}
