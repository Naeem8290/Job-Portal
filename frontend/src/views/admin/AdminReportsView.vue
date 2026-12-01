<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import * as adminApi from '@/api/admin'
import { REPORT_REASON_OPTIONS } from '@/api/reports'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { useToast } from 'vue-toastification'
import type { ContentReport } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const toast = useToast()
const reports = ref<ContentReport[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const busyId = ref<string | null>(null)
const statusFilter = ref('open')
const typeFilter = ref('all')
const notes = ref<Record<string, string>>({})

const reasonLabel = Object.fromEntries(REPORT_REASON_OPTIONS.map((r) => [r.value, r.label]))

async function load() {
  loading.value = true
  error.value = null
  try {
    const payload = await adminApi.fetchReports({
      status: statusFilter.value,
      targetType: typeFilter.value,
    })
    reports.value = payload.data ?? []
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function setStatus(report: ContentReport, status: string) {
  const key = String(report.id)
  if (status === 'resolved' || status === 'dismissed') {
    if (!window.confirm(`Mark this report as ${status.replace('_', ' ')}?`)) return
  }
  busyId.value = key
  try {
    await adminApi.updateReport(report.id, {
      status,
      adminNotes: notes.value[key]?.trim() || undefined,
    })
    toast.success(`Report marked ${status.replace('_', ' ')}`)
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busyId.value = null
  }
}

async function closeListing(report: ContentReport) {
  if (report.targetType !== 'listing') return
  if (!window.confirm('Close the reported listing? This does not resolve the report automatically.')) return
  try {
    await adminApi.moderateListing(report.targetId, {
      status: 'closed',
      reason: `Closed from report #${report.id}`,
    })
    toast.success('Listing closed')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}

async function rejectCompany(report: ContentReport) {
  if (report.targetType !== 'company') return
  if (!window.confirm('Reject company verification for the reported company?')) return
  try {
    await adminApi.verifyCompany(report.targetId, {
      status: 'rejected',
      notes: `Rejected from report #${report.id}`,
    })
    toast.success('Company verification rejected')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}

watch([statusFilter, typeFilter], () => void load())
onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header row">
      <div>
        <h1>Reports</h1>
        <p>Review user reports for listings and companies. Submitting a report never auto-suspends content.</p>
      </div>
      <div class="filters">
        <label>
          Status
          <select v-model="statusFilter">
            <option value="open">Open</option>
            <option value="under_review">Under review</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
            <option value="all">All</option>
          </select>
        </label>
        <label>
          Target
          <select v-model="typeFilter">
            <option value="all">All</option>
            <option value="listing">Listing</option>
            <option value="company">Company</option>
          </select>
        </label>
      </div>
    </header>

    <LoadingState v-if="loading" label="Loading reports…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <EmptyState
      v-else-if="!reports.length"
      title="No reports"
      description="Nothing matches this filter."
    />
    <div v-else class="stack">
      <article v-for="report in reports" :key="report.id" class="card report">
        <div class="report__head">
          <div>
            <h3>
              {{ reasonLabel[report.reason] || report.reason }}
              · {{ report.targetType }} #{{ report.targetId }}
            </h3>
            <StatusBadge :status="report.status" />
          </div>
          <p class="muted">
            {{ report.createdAt ? new Date(report.createdAt).toLocaleString('en-IN') : '—' }}
            <span v-if="report.reporter?.email"> · {{ report.reporter.email }}</span>
          </p>
        </div>
        <p v-if="report.description">{{ report.description }}</p>
        <p v-if="report.adminNotes" class="muted">Admin notes: {{ report.adminNotes }}</p>

        <label class="notes">
          Review notes
          <input v-model="notes[String(report.id)]" type="text" placeholder="Optional notes" />
        </label>

        <div class="actions">
          <button
            type="button"
            class="btn btn-ghost"
            :disabled="busyId === String(report.id) || report.status === 'under_review'"
            @click="setStatus(report, 'under_review')"
          >
            Under review
          </button>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="busyId === String(report.id)"
            @click="setStatus(report, 'resolved')"
          >
            Resolve
          </button>
          <button
            type="button"
            class="btn btn-ghost"
            :disabled="busyId === String(report.id)"
            @click="setStatus(report, 'dismissed')"
          >
            Dismiss
          </button>
          <button
            v-if="report.targetType === 'listing'"
            type="button"
            class="btn btn-danger"
            @click="closeListing(report)"
          >
            Close listing
          </button>
          <button
            v-if="report.targetType === 'company'"
            type="button"
            class="btn btn-danger"
            @click="rejectCompany(report)"
          >
            Reject company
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
  flex-wrap: wrap;
  align-items: flex-start;
}

.filters {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.filters label {
  display: grid;
  gap: 0.25rem;
  font-size: 0.85rem;
}

.report {
  display: grid;
  gap: 0.75rem;
}

.report__head {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.report__head h3 {
  margin: 0 0 0.35rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.notes {
  display: grid;
  gap: 0.25rem;
  font-size: 0.85rem;
}

.muted {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.88rem;
}

.error-banner {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
</style>
