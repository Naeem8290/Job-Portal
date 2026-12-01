<script setup lang="ts">
import { onMounted, ref } from 'vue'
import * as candidateApi from '@/api/candidate'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import ResumePreviewModal from '@/components/ResumePreviewModal.vue'
import { useToast } from 'vue-toastification'
import type { Resume } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const toast = useToast()
const resumes = ref<Resume[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const uploading = ref(false)
const busyId = ref<string | null>(null)
const previewOpen = ref(false)
const previewResume = ref<Resume | null>(null)

function openPreview(resume: Resume) {
  previewResume.value = resume
  previewOpen.value = true
}

async function load() {
  loading.value = true
  error.value = null
  try {
    resumes.value = await candidateApi.listResumes()
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    await candidateApi.uploadResume(file)
    toast.success('Resume uploaded')
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    uploading.value = false
    input.value = ''
  }
}

async function makePrimary(id: number | string) {
  busyId.value = String(id)
  try {
    await candidateApi.setPrimaryResume(id)
    toast.success('Primary resume updated')
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busyId.value = null
  }
}

async function remove(id: number | string) {
  if (!window.confirm('Delete this resume?')) return
  busyId.value = String(id)
  try {
    await candidateApi.deleteResume(id)
    toast.success('Resume deleted')
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busyId.value = null
  }
}

async function download(id: number | string, filename: string) {
  try {
    const blob = await candidateApi.downloadResume(id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header row">
      <div>
        <h1>Resumes</h1>
        <p>Upload PDF resumes and choose a primary resume for applications.</p>
      </div>
      <label class="btn btn-primary upload-btn">
        {{ uploading ? 'Uploading…' : 'Upload resume' }}
        <input type="file" accept=".pdf,.doc,.docx" hidden :disabled="uploading" @change="onFileChange" />
      </label>
    </header>

    <LoadingState v-if="loading" />
    <div v-else-if="error" class="error-banner">{{ error }}</div>
    <EmptyState
      v-else-if="!resumes.length"
      title="No resumes yet"
      description="Upload your first resume to start applying."
    />
    <ul v-else class="list stack">
      <li v-for="resume in resumes" :key="resume.id" class="card resume-card">
        <div class="meta">
          <span class="filename" :title="resume.filename">{{ resume.filename }}</span>
          <span v-if="resume.isDefault" class="primary-flag">Primary</span>
        </div>
        <div class="actions">
          <button
            v-if="!resume.isDefault"
            type="button"
            class="btn btn-ghost"
            :disabled="busyId === String(resume.id)"
            @click="makePrimary(resume.id)"
          >
            Set primary
          </button>
          <button type="button" class="btn btn-ghost" @click="openPreview(resume)">Preview</button>
          <button type="button" class="btn btn-ghost" @click="download(resume.id, resume.filename)">
            Download
          </button>
          <button
            type="button"
            class="btn btn-danger"
            :disabled="busyId === String(resume.id)"
            @click="remove(resume.id)"
          >
            Delete
          </button>
        </div>
      </li>
    </ul>

    <ResumePreviewModal
      :open="previewOpen"
      :resume-id="previewResume?.id ?? null"
      :filename="previewResume?.filename"
      :mime-type="previewResume?.mimeType"
      :fetch-blob="candidateApi.downloadResume"
      @close="previewOpen = false"
    />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
}

.upload-btn {
  flex-shrink: 0;
  width: fit-content;
  flex-direction: row;
  font-weight: 600;
  cursor: pointer;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.resume-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem 1.25rem;
  flex-wrap: wrap;
  padding: 0.9rem 1.1rem;
}

.meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  flex: 1 1 12rem;
}

.filename {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}

.actions {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.primary-flag {
  flex-shrink: 0;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  background: #d1fae5;
  color: #065f46;
  font-size: 0.72rem;
  font-weight: 700;
}

@media (max-width: 640px) {
  .resume-card {
    align-items: flex-start;
  }

  .actions {
    width: 100%;
  }
}
</style>
