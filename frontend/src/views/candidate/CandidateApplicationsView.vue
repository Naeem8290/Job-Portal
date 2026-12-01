<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import * as candidateApi from '@/api/candidate'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import { useToast } from 'vue-toastification'
import type { Application } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'
import { formatPostedDate } from '@/utils/listingFormat'

const toast = useToast()
const applications = ref<Application[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const page = ref(1)
const lastPage = ref(1)
const expanded = ref<Set<string>>(new Set())

function listingPath(app: Application) {
  const listing = app.listing
  if (!listing?.slug) return null
  return `/${listing.type === 'internship' ? 'internships' : 'jobs'}/${listing.slug}`
}

function formatDate(iso?: string) {
  return formatPostedDate(iso) || '—'
}

function canWithdraw(status: string) {
  return ['submitted', 'under_review', 'shortlisted', 'interview', 'offered'].includes(status)
}

function toggleHistory(id: number | string) {
  const key = String(id)
  const next = new Set(expanded.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expanded.value = next
}

async function load(nextPage = page.value) {
  loading.value = true
  error.value = null
  try {
    const payload = await candidateApi.listApplications({ page: nextPage })
    if (Array.isArray(payload)) {
      applications.value = payload
      page.value = 1
      lastPage.value = 1
    } else {
      applications.value = payload.data ?? []
      page.value = payload.meta?.currentPage || nextPage
      lastPage.value = payload.meta?.lastPage || 1
    }
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function withdraw(id: number | string) {
  try {
    await candidateApi.withdrawApplication(id)
    toast.success('Application withdrawn')
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Applications</h1>
      <p>Track status updates and review your application history.</p>
    </header>

    <LoadingState v-if="loading" label="Loading applications…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <EmptyState
      v-else-if="!applications.length"
      title="No applications yet"
      description="Apply to jobs or internships to track them here."
    />
    <div v-else class="stack">
      <article v-for="app in applications" :key="app.id" class="card app-card">
        <div class="app-card__head">
          <div>
            <h3>
              <RouterLink v-if="listingPath(app)" :to="listingPath(app)!">
                {{ app.listing?.title ?? `Application #${app.id}` }}
              </RouterLink>
              <span v-else>{{ app.listing?.title ?? `Application #${app.id}` }}</span>
            </h3>
            <p class="muted">
              {{ app.listing?.company?.name || 'Company' }}
              · Applied {{ formatDate(app.createdAt) }}
              <span v-if="app.updatedAt"> · Updated {{ formatDate(app.updatedAt) }}</span>
            </p>
            <StatusBadge :status="app.status" />
          </div>
          <div class="actions">
            <button type="button" class="btn btn-ghost" @click="toggleHistory(app.id)">
              {{ expanded.has(String(app.id)) ? 'Hide history' : 'History' }}
            </button>
            <button
              v-if="canWithdraw(app.status)"
              type="button"
              class="btn btn-ghost"
              @click="withdraw(app.id)"
            >
              Withdraw
            </button>
          </div>
        </div>
        <ol v-if="expanded.has(String(app.id))" class="timeline">
          <li v-if="!app.statusHistories?.length" class="muted">No history recorded.</li>
          <li v-for="item in app.statusHistories || []" :key="item.id">
            <StatusBadge :status="item.toStatus" />
            <span class="muted">{{ formatDate(item.createdAt) }}</span>
            <span v-if="item.fromStatus" class="muted">from {{ item.fromStatus }}</span>
          </li>
        </ol>
      </article>
      <PaginationBar :page="page" :last-page="lastPage" @change="(p) => load(p)" />
    </div>
  </div>
</template>

<style scoped>
.app-card {
  display: grid;
  gap: 0.75rem;
}
.app-card__head {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}
h3 {
  margin: 0 0 0.35rem;
  font-size: 1rem;
}
h3 a {
  color: inherit;
  text-decoration: none;
}
h3 a:hover {
  color: var(--color-teal);
}
.muted {
  margin: 0 0 0.4rem;
  color: var(--color-muted);
  font-size: 0.88rem;
}
.actions {
  display: flex;
  gap: 0.35rem;
  flex-wrap: wrap;
}
.timeline {
  list-style: none;
  margin: 0;
  padding: 0.5rem 0 0;
  display: grid;
  gap: 0.45rem;
  border-top: 1px solid var(--color-border);
}
.timeline li {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}
.error-banner {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
</style>
