<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { fetchListingsByIds } from '@/api/listings'
import ListingCard from '@/components/ListingCard.vue'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useToast } from 'vue-toastification'
import type { Listing } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'
import {
  clearRecentlyViewed,
  getRecentlyViewed,
  removeRecentlyViewed,
  replaceRecentlyViewed,
  type RecentViewEntry,
} from '@/utils/recentlyViewed'

const toast = useToast()
const items = ref<Listing[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const history = ref<RecentViewEntry[]>([])

async function load() {
  loading.value = true
  error.value = null
  history.value = getRecentlyViewed()
  if (!history.value.length) {
    items.value = []
    loading.value = false
    return
  }
  try {
    const fetched = await fetchListingsByIds(history.value.map((row) => row.id))
    const byId = new Map(fetched.map((row) => [Number(row.id), row]))
    const available: Listing[] = []
    const keep: RecentViewEntry[] = []
    for (const entry of history.value) {
      const listing = byId.get(entry.id)
      if (!listing || listing.status !== 'published') continue
      if (listing.type && listing.type !== entry.type) continue
      available.push(listing)
      keep.push(entry)
    }
    items.value = available
    if (keep.length !== history.value.length) {
      history.value = replaceRecentlyViewed(keep)
    }
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Could not load recently viewed listings')
    items.value = []
  } finally {
    loading.value = false
  }
}

function removeOne(listing: Listing) {
  const id = Number(listing.id)
  const type = listing.type === 'internship' ? 'internship' : 'job'
  history.value = removeRecentlyViewed(id, type)
  items.value = items.value.filter((row) => Number(row.id) !== id)
  toast.success('Removed from history')
}

function clearAll() {
  clearRecentlyViewed()
  history.value = []
  items.value = []
  toast.success('History cleared')
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header row">
      <div>
        <h1>Recently viewed</h1>
        <p>Jobs and internships you opened recently on this device.</p>
      </div>
      <button
        v-if="items.length || history.length"
        type="button"
        class="btn btn-ghost"
        @click="clearAll"
      >
        Clear history
      </button>
    </header>

    <LoadingState v-if="loading" label="Loading recently viewed…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <EmptyState
      v-else-if="!items.length"
      title="No recently viewed listings"
      description="Open a job or internship detail page to start building your history."
    />
    <div v-else class="stack">
      <div v-for="listing in items" :key="`${listing.type}-${listing.id}`" class="recent-row">
        <ListingCard :listing="listing" />
        <button type="button" class="btn btn-ghost" @click="removeOne(listing)">Remove</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.recent-row {
  display: grid;
  gap: 0.5rem;
}

.error-banner {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
</style>
