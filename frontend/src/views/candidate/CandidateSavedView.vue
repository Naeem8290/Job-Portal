<script setup lang="ts">
import { onMounted, ref } from 'vue'
import * as candidateApi from '@/api/candidate'
import ListingCard from '@/components/ListingCard.vue'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useSavedListingsStore } from '@/stores/savedListings'
import { useToast } from 'vue-toastification'
import type { Listing } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const toast = useToast()
const saved = useSavedListingsStore()
const items = ref<Listing[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const removing = ref<Set<string>>(new Set())

async function load() {
  loading.value = true
  error.value = null
  try {
    const payload = await candidateApi.listSavedListings()
    items.value = Array.isArray(payload) ? payload : payload.data ?? []
    await saved.hydrate()
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function unsave(id: number | string) {
  const key = String(id)
  if (removing.value.has(key)) return
  removing.value = new Set(removing.value).add(key)
  try {
    await saved.remove(id)
    items.value = items.value.filter((item) => String(item.id) !== key)
    toast.success('Removed from saved')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    const next = new Set(removing.value)
    next.delete(key)
    removing.value = next
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Saved listings</h1>
      <p>Jobs and internships you bookmarked.</p>
    </header>

    <LoadingState v-if="loading" label="Loading saved listings…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <EmptyState
      v-else-if="!items.length"
      title="Nothing saved yet"
      description="Save jobs or internships while browsing to review them later."
    />
    <div v-else class="stack">
      <div v-for="listing in items" :key="listing.id" class="saved-row">
        <ListingCard :listing="listing" />
        <button
          type="button"
          class="btn btn-ghost"
          :disabled="removing.has(String(listing.id))"
          @click="unsave(listing.id)"
        >
          {{ removing.has(String(listing.id)) ? 'Removing…' : 'Remove' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.saved-row {
  display: grid;
  gap: 0.5rem;
}

.error-banner {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
</style>
