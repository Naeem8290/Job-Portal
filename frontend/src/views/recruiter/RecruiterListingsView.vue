<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import * as recruiterApi from '@/api/recruiter'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { useToast } from 'vue-toastification'
import type { Listing } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const toast = useToast()
const listings = ref<Listing[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const actingId = ref<string | null>(null)

function formatExpiry(listing: Listing) {
  const raw = listing.expiresAt || listing.applyDeadline
  if (!raw) return 'No expiry'
  return new Date(raw).toLocaleString()
}

async function load() {
  loading.value = true
  error.value = null
  try {
    const payload = await recruiterApi.listRecruiterListings()
    listings.value = Array.isArray(payload) ? payload : payload.data ?? []
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function act(listing: Listing, action: 'pause' | 'resume' | 'close') {
  const messages = {
    pause: 'Pause this listing?',
    resume: 'Resume this listing?',
    close: 'Close this listing? It will stop accepting new applications.',
  }
  if (!window.confirm(messages[action])) return
  actingId.value = String(listing.id)
  try {
    const fn = {
      pause: recruiterApi.pauseListing,
      resume: recruiterApi.resumeListing,
      close: recruiterApi.closeListing,
    }[action]
    await fn(listing.id)
    toast.success(`Listing ${action}d`)
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    actingId.value = null
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Listings</h1>
      <p>Publish, pause, resume, close, and set expiration for jobs and internships.</p>
    </header>

    <RouterLink to="/recruiter/listings/new" class="btn btn-primary">New listing</RouterLink>

    <LoadingState v-if="loading" class="mt" />
    <div v-else-if="error" class="error-banner mt">{{ error }}</div>
    <EmptyState v-else-if="!listings.length" class="mt" title="No listings" description="Create your first listing to start hiring." />
    <div v-else class="stack mt">
      <article v-for="listing in listings" :key="listing.id" class="card row">
        <div>
          <h3>{{ listing.title }}</h3>
          <div class="meta">
            <StatusBadge :status="listing.status" />
            <span class="expiry">Expires: {{ formatExpiry(listing) }}</span>
            <span v-if="listing.type" class="type">{{ listing.type }}</span>
          </div>
        </div>
        <div class="actions">
          <RouterLink :to="`/recruiter/listings/${listing.id}`" class="btn btn-ghost">Edit</RouterLink>
          <RouterLink :to="`/recruiter/listings/${listing.id}/applicants`" class="btn btn-ghost">Applicants</RouterLink>
          <button
            v-if="listing.status === 'published'"
            type="button"
            class="btn btn-ghost"
            :disabled="actingId === String(listing.id)"
            @click="act(listing, 'pause')"
          >
            Pause
          </button>
          <button
            v-if="listing.status === 'paused'"
            type="button"
            class="btn btn-ghost"
            :disabled="actingId === String(listing.id)"
            @click="act(listing, 'resume')"
          >
            Resume
          </button>
          <button
            v-if="listing.status === 'published' || listing.status === 'paused'"
            type="button"
            class="btn btn-ghost"
            :disabled="actingId === String(listing.id)"
            @click="act(listing, 'close')"
          >
            Close
          </button>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.mt { margin-top: 1rem; }
.row { display: flex; justify-content: space-between; gap: 1rem; align-items: center; flex-wrap: wrap; }
.actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.meta { display: flex; flex-wrap: wrap; gap: 0.5rem 0.75rem; align-items: center; margin-top: 0.35rem; }
.expiry, .type { font-size: 0.85rem; color: var(--color-muted); }
h3 { margin: 0; }
</style>
