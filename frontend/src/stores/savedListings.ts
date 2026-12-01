import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import * as candidateApi from '@/api/candidate'
import { useAuthStore } from '@/stores/auth'

export const useSavedListingsStore = defineStore('savedListings', () => {
  const ids = ref<Set<string>>(new Set())
  const pending = ref<Set<string>>(new Set())
  const loaded = ref(false)
  const loading = ref(false)

  const auth = useAuthStore()

  function key(id: number | string) {
    return String(id)
  }

  const count = computed(() => ids.value.size)

  function isSaved(id: number | string) {
    return ids.value.has(key(id))
  }

  function isPending(id: number | string) {
    return pending.value.has(key(id))
  }

  function clear() {
    ids.value = new Set()
    pending.value = new Set()
    loaded.value = false
  }

  async function hydrate() {
    if (!auth.isCandidate) {
      clear()
      return
    }
    if (loading.value) return
    loading.value = true
    try {
      const list = await candidateApi.listSavedListingIds()
      ids.value = new Set(list.map((id) => key(id)))
      loaded.value = true
    } catch {
      clear()
    } finally {
      loading.value = false
    }
  }

  async function runPending(listingId: number | string, action: () => Promise<void>, nextSaved: boolean) {
    if (!auth.isCandidate) {
      throw new Error('AUTH_REQUIRED')
    }
    const id = key(listingId)
    if (pending.value.has(id)) return isSaved(listingId)

    pending.value = new Set(pending.value).add(id)
    try {
      await action()
      const next = new Set(ids.value)
      if (nextSaved) next.add(id)
      else next.delete(id)
      ids.value = next
      return nextSaved
    } finally {
      const p = new Set(pending.value)
      p.delete(id)
      pending.value = p
    }
  }

  async function toggle(listingId: number | string) {
    if (isSaved(listingId)) {
      return runPending(listingId, async () => {
        await candidateApi.unsaveListing(listingId)
      }, false)
    }
    return runPending(listingId, async () => {
      await candidateApi.saveListing(listingId)
    }, true)
  }

  async function remove(listingId: number | string) {
    return runPending(listingId, async () => {
      await candidateApi.unsaveListing(listingId)
    }, false)
  }

  return {
    ids,
    pending,
    loaded,
    loading,
    count,
    isSaved,
    isPending,
    clear,
    hydrate,
    toggle,
    remove,
  }
})
