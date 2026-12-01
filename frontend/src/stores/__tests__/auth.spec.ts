import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '../auth'
import * as authApi from '@/api/auth'

vi.mock('@/api/auth', () => ({
  login: vi.fn<() => Promise<unknown>>(),
  registerCandidate: vi.fn<() => Promise<unknown>>(),
  registerRecruiter: vi.fn<() => Promise<unknown>>(),
  logout: vi.fn<() => Promise<unknown>>(),
  fetchMe: vi.fn<() => Promise<unknown>>(),
}))

describe('useAuthStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    sessionStorage.clear()
    vi.clearAllMocks()
  })

  it('tracks role and permission helpers from session', async () => {
    vi.mocked(authApi.login).mockResolvedValue({
      token: 'tok-123',
      user: {
        id: 1,
        name: 'Recruiter',
        email: 'rec@example.com',
        role: 'recruiter',
        permissions: ['hiring_feed.manage'],
      },
    } as Awaited<ReturnType<typeof authApi.login>>)

    const auth = useAuthStore()
    await auth.login({ email: 'rec@example.com', password: 'secret' })

    expect(auth.isAuthenticated).toBe(true)
    expect(auth.isRecruiter).toBe(true)
    expect(auth.isCandidate).toBe(false)
    expect(auth.can('hiring_feed.manage')).toBe(true)
  })

  it('clears session when fetchMe fails', async () => {
    vi.mocked(authApi.fetchMe).mockRejectedValue(new Error('Unauthorized'))
    const auth = useAuthStore()
    auth.token = 'expired-token'

    const me = await auth.fetchMe()
    expect(me).toBeNull()
    expect(auth.token).toBeNull()
    expect(auth.user).toBeNull()
    expect(auth.isAuthenticated).toBe(false)
  })
})
