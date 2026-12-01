import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as candidateApi from '@/api/candidate'
import type { MatchScore } from '@/types'

export const useMatchScoresStore = defineStore('matchScores', () => {
  const byId = ref<Record<string, MatchScore>>({})
  const pending = ref<Set<number>>(new Set())
  let timer: ReturnType<typeof setTimeout> | null = null
  let inflight: Promise<void> | null = null

  function get(id: number | string) {
    return byId.value[String(id)]
  }

  function clear() {
    byId.value = {}
    pending.value = new Set()
    if (timer) clearTimeout(timer)
    timer = null
  }

  async function fetchMany(ids: Array<number | string>, breakdown = false) {
    const numeric = [...new Set(ids.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0))]
    if (!numeric.length) return

    const need = breakdown
      ? numeric
      : numeric.filter((id) => !byId.value[String(id)])

    if (!need.length) return

    const rows = await candidateApi.fetchMatchScores(need, breakdown)
    const next = { ...byId.value }
    for (const row of rows) {
      next[String(row.listingId)] = row
    }
    byId.value = next
  }

  function ensure(ids: Array<number | string>) {
    for (const id of ids) {
      const n = Number(id)
      if (!Number.isFinite(n) || n <= 0) continue
      if (byId.value[String(n)]) continue
      pending.value.add(n)
    }
    if (!pending.value.size) return
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      void flush()
    }, 40)
  }

  async function flush() {
    const ids = [...pending.value]
    pending.value = new Set()
    if (!ids.length) return
    if (inflight) await inflight
    inflight = fetchMany(ids, false).finally(() => {
      inflight = null
    })
    await inflight
  }

  async function fetchBreakdown(id: number | string) {
    await fetchMany([id], true)
    return get(id)
  }

  return { byId, get, clear, ensure, fetchMany, fetchBreakdown }
})
