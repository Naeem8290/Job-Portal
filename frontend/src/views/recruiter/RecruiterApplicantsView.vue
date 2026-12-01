<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import * as recruiterApi from '@/api/recruiter'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import ResumePreviewModal from '@/components/ResumePreviewModal.vue'
import { useToast } from 'vue-toastification'
import type { Application } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'
import { formatPostedDate } from '@/utils/listingFormat'

const PIPELINE = [
  { value: '', label: 'All' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under review' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'interview', label: 'Interview' },
  { value: 'offered', label: 'Offered' },
  { value: 'hired', label: 'Hired' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
] as const

const ACTIONS: Array<{ status: string; label: string; danger?: boolean }> = [
  { status: 'under_review', label: 'Under review' },
  { status: 'shortlisted', label: 'Shortlist' },
  { status: 'interview', label: 'Interview' },
  { status: 'offered', label: 'Offer' },
  { status: 'hired', label: 'Hire' },
  { status: 'rejected', label: 'Reject', danger: true },
]

const props = defineProps<{ id: string }>()
const route = useRoute()
const toast = useToast()
const listingId = computed(() => props.id || String(route.params.id))

const applications = ref<Application[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const statusFilter = ref('')
const page = ref(1)
const lastPage = ref(1)
const noteDraft = ref<Record<string, string>>({})
const expanded = ref<Set<string>>(new Set())
const previewOpen = ref(false)
const previewResumeId = ref<number | string | null>(null)
const previewFilename = ref('resume.pdf')

function openPreview(app: Application) {
  if (!app.resumeId) {
    toast.error('No resume attached')
    return
  }
  previewResumeId.value = app.resumeId
  previewFilename.value = `resume-${app.resumeId}`
  previewOpen.value = true
}

function candidateName(app: Application) {
  return (
    app.candidate?.profile?.fullName ||
    app.candidate?.name ||
    `Candidate #${app.id}`
  )
}

function formatScreeningAnswer(value: unknown) {
  if (value === 'yes') return 'Yes'
  if (value === 'no') return 'No'
  return String(value)
}

function formatDate(iso?: string) {
  return formatPostedDate(iso) || '—'
}

async function load(nextPage = 1) {
  loading.value = true
  error.value = null
  try {
    const payload = await recruiterApi.listListingApplications(listingId.value, {
      page: nextPage,
      status: statusFilter.value || undefined,
    })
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

async function setStatus(app: Application, status: string) {
  if (app.status === status) return
  try {
    await recruiterApi.updateApplicationStatus(
      app.id,
      status,
      noteDraft.value[String(app.id)]?.trim() || undefined,
    )
    toast.success(`Moved to ${status.replace('_', ' ')}`)
    await load(page.value)
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}

async function downloadResume(app: Application) {
  if (!app.resumeId) {
    toast.error('No resume attached')
    return
  }
  try {
    const blob = await recruiterApi.downloadApplicantResume(app.resumeId)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `resume-${app.resumeId}.pdf`
    a.click()
    URL.revokeObjectURL(url)
  } catch (err) {
    toast.error(getApiErrorMessage(err, 'Could not download resume'))
  }
}

function toggle(id: number | string) {
  const key = String(id)
  const next = new Set(expanded.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expanded.value = next
}

watch(statusFilter, () => void load(1))
onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header row">
      <div>
        <h1>Applicants</h1>
        <p>Filter by pipeline stage, shortlist candidates, and download resumes.</p>
      </div>
      <label class="filter">
        Status
        <select v-model="statusFilter">
          <option v-for="opt in PIPELINE" :key="opt.label" :value="opt.value">{{ opt.label }}</option>
        </select>
      </label>
    </header>

    <LoadingState v-if="loading" label="Loading applicants…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <EmptyState
      v-else-if="!applications.length"
      title="No applicants"
      description="No applications match this filter."
    />
    <div v-else class="stack">
      <article v-for="app in applications" :key="app.id" class="card app">
        <div class="app__head">
          <div>
            <h3>{{ candidateName(app) }}</h3>
            <p class="muted">
              {{ app.candidate?.profile?.headline || app.candidate?.email || 'Candidate' }}
              · Applied {{ formatDate(app.createdAt) }}
            </p>
            <StatusBadge :status="app.status" />
          </div>
          <div class="actions">
            <button
              v-if="app.resumeId"
              type="button"
              class="btn btn-ghost"
              @click="openPreview(app)"
            >
              Preview
            </button>
            <button
              v-if="app.resumeId"
              type="button"
              class="btn btn-ghost"
              @click="downloadResume(app)"
            >
              Download
            </button>
            <button type="button" class="btn btn-ghost" @click="toggle(app.id)">
              {{ expanded.has(String(app.id)) ? 'Hide' : 'Details' }}
            </button>
          </div>
        </div>

        <div class="pipeline">
          <button
            v-for="action in ACTIONS"
            :key="action.status"
            type="button"
            class="btn"
            :class="action.danger ? 'btn-danger' : app.status === action.status ? 'btn-primary' : 'btn-ghost'"
            :disabled="app.status === action.status || ['hired', 'rejected', 'withdrawn'].includes(app.status)"
            @click="setStatus(app, action.status)"
          >
            {{ action.label }}
          </button>
        </div>

        <div v-if="expanded.has(String(app.id))" class="details">
          <label>
            Private note (saved with next status change)
            <input v-model="noteDraft[String(app.id)]" type="text" placeholder="Optional note" />
          </label>
          <p v-if="app.coverLetter"><strong>Cover letter:</strong> {{ app.coverLetter }}</p>
          <div v-if="app.screeningAnswers?.length" class="screening">
            <h4>Screening answers</h4>
            <dl>
              <template v-for="item in app.screeningAnswers" :key="item.id || item.questionText">
                <dt>{{ item.questionText }}</dt>
                <dd>
                  <template v-if="item.answer == null || item.answer === '' || (Array.isArray(item.answer) && !item.answer.length)">
                    <span class="muted">Not answered</span>
                  </template>
                  <template v-else-if="Array.isArray(item.answer)">
                    {{ item.answer.join(', ') }}
                  </template>
                  <template v-else>
                    {{ formatScreeningAnswer(item.answer) }}
                  </template>
                </dd>
              </template>
            </dl>
          </div>
          <ol class="timeline">
            <li v-for="item in app.statusHistories || []" :key="item.id">
              <StatusBadge :status="item.toStatus" />
              <span class="muted">{{ formatDate(item.createdAt) }}</span>
              <span v-if="item.note" class="muted">— {{ item.note }}</span>
            </li>
          </ol>
        </div>
      </article>
      <PaginationBar :page="page" :last-page="lastPage" @change="(p) => load(p)" />
    </div>

    <ResumePreviewModal
      :open="previewOpen"
      :resume-id="previewResumeId"
      :filename="previewFilename"
      :fetch-blob="recruiterApi.downloadApplicantResume"
      @close="previewOpen = false"
    />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}
.filter {
  display: grid;
  gap: 0.25rem;
  font-size: 0.85rem;
}
.app {
  display: grid;
  gap: 0.75rem;
}
.app__head {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}
h3 {
  margin: 0 0 0.3rem;
}
.muted {
  margin: 0 0 0.35rem;
  color: var(--color-muted);
  font-size: 0.88rem;
}
.actions,
.pipeline {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.details {
  display: grid;
  gap: 0.6rem;
  border-top: 1px solid var(--color-border);
  padding-top: 0.75rem;
}
.details label {
  display: grid;
  gap: 0.25rem;
  font-size: 0.85rem;
}
.screening h4 {
  margin: 0 0 0.4rem;
  font-size: 0.95rem;
}
.screening dl {
  margin: 0;
  display: grid;
  gap: 0.45rem;
}
.screening dt {
  font-weight: 600;
  font-size: 0.88rem;
}
.screening dd {
  margin: 0.15rem 0 0;
  font-size: 0.88rem;
}
.timeline {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.4rem;
}
.timeline li {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  align-items: center;
}
.error-banner {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
</style>
