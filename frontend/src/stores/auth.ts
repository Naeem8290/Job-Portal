import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import * as authApi from '@/api/auth'
import type { Permission, User } from '@/types'
import type { LoginPayload, RegisterCandidatePayload, RegisterRecruiterPayload } from '@/api/auth'
import { useSavedListingsStore } from '@/stores/savedListings'
import { useMatchScoresStore } from '@/stores/matchScores'
import {
  clearStoredToken,
  getRememberPreference,
  getStoredToken,
  setStoredToken,
} from '@/utils/tokenStorage'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const token = ref<string | null>(getStoredToken())
  const loading = ref(false)

  const isAuthenticated = computed(() => Boolean(token.value && user.value))
  const isCandidate = computed(() => user.value?.role === 'candidate')
  const isRecruiter = computed(() => user.value?.role === 'recruiter')
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isHiringFeedEditor = computed(() => user.value?.role === 'hiring_feed_editor')

  function can(permission: Permission) {
    return Boolean(user.value?.permissions?.includes(permission))
  }

  function setSession(nextToken: string, nextUser: User, remember = true) {
    token.value = nextToken
    user.value = nextUser
    setStoredToken(nextToken, remember)
  }

  function clearSession() {
    token.value = null
    user.value = null
    clearStoredToken()
  }

  async function syncSaved() {
    const saved = useSavedListingsStore()
    if (user.value?.role === 'candidate') await saved.hydrate()
    else saved.clear()
  }

  async function login(payload: LoginPayload & { rememberMe?: boolean }) {
    loading.value = true
    try {
      const data = await authApi.login(payload)
      setSession(data.token, data.user, payload.rememberMe !== false)
      await syncSaved()
      return data
    } finally {
      loading.value = false
    }
  }

  async function registerCandidate(payload: RegisterCandidatePayload & { rememberMe?: boolean }) {
    loading.value = true
    try {
      const data = await authApi.registerCandidate(payload)
      setSession(data.token, data.user, payload.rememberMe !== false)
      await syncSaved()
      return data
    } finally {
      loading.value = false
    }
  }

  async function registerRecruiter(payload: RegisterRecruiterPayload & { rememberMe?: boolean }) {
    loading.value = true
    try {
      const data = await authApi.registerRecruiter(payload)
      setSession(data.token, data.user, payload.rememberMe !== false)
      useSavedListingsStore().clear()
      return data
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    try {
      await authApi.logout()
    } catch {
      // ignore network errors on logout
    } finally {
      clearSession()
      useSavedListingsStore().clear()
      useMatchScoresStore().clear()
    }
  }

  async function fetchMe() {
    if (!token.value) return null
    loading.value = true
    try {
      const me = await authApi.fetchMe()
      user.value = me
      return me
    } catch {
      clearSession()
      return null
    } finally {
      loading.value = false
    }
  }

  return {
    user,
    token,
    loading,
    isAuthenticated,
    isCandidate,
    isRecruiter,
    isAdmin,
    isHiringFeedEditor,
    can,
    login,
    registerCandidate,
    registerRecruiter,
    logout,
    fetchMe,
    clearSession,
    getRememberPreference,
  }
})
