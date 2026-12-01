<script setup lang="ts">
import { onMounted, ref } from 'vue'
import * as adminApi from '@/api/admin'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { useToast } from 'vue-toastification'
import type { Company } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'
import { safeExternalUrl } from '@/utils/url'

const toast = useToast()
const companies = ref<Company[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const filter = ref<'pending' | 'verified' | 'rejected' | 'all'>('pending')
const busyId = ref<string | null>(null)
const rejectNotes = ref<Record<string, string>>({})

async function load() {
  loading.value = true
  error.value = null
  try {
    const payload = await adminApi.listPendingCompanies({ status: filter.value })
    companies.value = Array.isArray(payload) ? payload : payload.data ?? []
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function approve(company: Company) {
  if (!window.confirm(`Approve verification for ${company.name}?`)) return
  const key = String(company.id)
  busyId.value = key
  try {
    await adminApi.verifyCompany(company.id, { status: 'verified' })
    toast.success('Company approved')
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busyId.value = null
  }
}

async function reject(company: Company) {
  const key = String(company.id)
  const notes = (rejectNotes.value[key] || '').trim()
  if (!notes) {
    toast.error('Rejection reason is required')
    return
  }
  if (!window.confirm(`Reject verification for ${company.name}?`)) return
  busyId.value = key
  try {
    await adminApi.verifyCompany(company.id, { status: 'rejected', notes })
    toast.success('Company rejected')
    rejectNotes.value[key] = ''
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busyId.value = null
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header row">
      <div>
        <h1>Company verification</h1>
        <p>Review recruiter organizations. Approve only when company details look legitimate.</p>
      </div>
      <label class="filter">
        Status
        <select v-model="filter" @change="load()">
          <option value="pending">Pending</option>
          <option value="verified">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="all">All</option>
        </select>
      </label>
    </header>

    <LoadingState v-if="loading" label="Loading companies…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <EmptyState
      v-else-if="!companies.length"
      title="Queue is clear"
      description="No companies match this filter."
    />
    <div v-else class="stack">
      <article v-for="company in companies" :key="company.id" class="card review">
        <div class="review__head">
          <div>
            <h3>{{ company.name }}</h3>
            <StatusBadge :status="company.verificationStatus" />
          </div>
          <p v-if="company.reviewedAt" class="muted">
            Reviewed
            {{ new Date(company.reviewedAt).toLocaleString('en-IN') }}
            <span v-if="company.reviewer?.name"> by {{ company.reviewer.name }}</span>
          </p>
        </div>

        <dl class="details">
          <div v-if="company.industry"><dt>Industry</dt><dd>{{ company.industry }}</dd></div>
          <div v-if="company.location || company.city"><dt>Location</dt><dd>{{ company.location || [company.city, company.state].filter(Boolean).join(', ') }}</dd></div>
          <div v-if="company.size"><dt>Size</dt><dd>{{ company.size }}</dd></div>
          <div v-if="safeExternalUrl(company.website)"><dt>Website</dt><dd><a :href="safeExternalUrl(company.website)" target="_blank" rel="noopener noreferrer">{{ company.website }}</a></dd></div>
          <div v-if="company.description"><dt>Description</dt><dd>{{ company.description }}</dd></div>
          <div v-if="company.verificationNotes"><dt>Notes</dt><dd>{{ company.verificationNotes }}</dd></div>
        </dl>

        <div v-if="company.verificationStatus === 'pending'" class="actions">
          <button
            type="button"
            class="btn btn-primary"
            :disabled="busyId === String(company.id)"
            @click="approve(company)"
          >
            Approve
          </button>
          <label class="reason">
            Rejection reason
            <input
              v-model="rejectNotes[String(company.id)]"
              type="text"
              placeholder="Required to reject"
            />
          </label>
          <button
            type="button"
            class="btn btn-danger"
            :disabled="busyId === String(company.id)"
            @click="reject(company)"
          >
            Reject
          </button>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
  flex-wrap: wrap;
}

.filter {
  display: grid;
  gap: 0.35rem;
  font-size: 0.85rem;
}

.review {
  display: grid;
  gap: 0.85rem;
}

.review__head {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  align-items: flex-start;
}

.review__head h3 {
  margin: 0 0 0.35rem;
}

.details {
  display: grid;
  gap: 0.5rem;
  margin: 0;
}

.details > div {
  display: grid;
  gap: 0.15rem;
}

dt {
  font-size: 0.75rem;
  color: var(--color-muted);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

dd {
  margin: 0;
  white-space: pre-wrap;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: flex-end;
}

.reason {
  display: grid;
  gap: 0.25rem;
  font-size: 0.85rem;
  flex: 1 1 220px;
}

.muted {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.85rem;
}

.error-banner {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
</style>
