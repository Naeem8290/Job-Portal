import { REMEMBER_STORAGE_KEY, TOKEN_STORAGE_KEY } from '@/constants/auth'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setStoredToken(token: string, remember: boolean) {
  localStorage.setItem(REMEMBER_STORAGE_KEY, remember ? '1' : '0')
  if (remember) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
    sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  } else {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  }
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  localStorage.removeItem(REMEMBER_STORAGE_KEY)
}

export function getRememberPreference(): boolean {
  const stored = localStorage.getItem(REMEMBER_STORAGE_KEY)
  if (stored === '0') return false
  if (stored === '1') return true
  return Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
}
