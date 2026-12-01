<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { getApiErrorMessage } from '@/utils/errors'

const props = defineProps<{
  open: boolean
  resumeId: number | string | null
  filename?: string
  mimeType?: string
  fetchBlob: (id: number | string, inline?: boolean) => Promise<Blob>
}>()

const emit = defineEmits<{ close: [] }>()

const loading = ref(false)
const error = ref<string | null>(null)
const objectUrl = ref<string | null>(null)
const blobType = ref('')

function isPdf(filename?: string, mime?: string) {
  const type = (mime || blobType.value || '').toLowerCase()
  if (type) return type.includes('pdf')
  return (filename || '').toLowerCase().endsWith('.pdf')
}

const canPreview = computed(() => isPdf(props.filename, props.mimeType || blobType.value))

function revokeUrl() {
  if (objectUrl.value) {
    URL.revokeObjectURL(objectUrl.value)
    objectUrl.value = null
  }
}

async function loadPreview() {
  revokeUrl()
  error.value = null
  blobType.value = ''
  if (!props.open || props.resumeId == null) return

  loading.value = true
  try {
    const blob = await props.fetchBlob(props.resumeId, true)
    blobType.value = blob.type || props.mimeType || ''
    // Ensure PDF blob has a usable type for iframe viewers
    const typed =
      isPdf(props.filename, blobType.value) && !blob.type.includes('pdf')
        ? new Blob([blob], { type: 'application/pdf' })
        : blob
    objectUrl.value = URL.createObjectURL(typed)
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Could not load resume preview')
  } finally {
    loading.value = false
  }
}

function onClose() {
  revokeUrl()
  emit('close')
}

async function downloadFallback() {
  if (!objectUrl.value || !props.resumeId) return
  const a = document.createElement('a')
  a.href = objectUrl.value
  a.download = props.filename || 'resume'
  a.click()
}

watch(
  () => [props.open, props.resumeId] as const,
  ([open]) => {
    if (open) void loadPreview()
    else revokeUrl()
  },
)

onBeforeUnmount(() => revokeUrl())
</script>

<template>
  <div
    v-if="open"
    class="overlay"
    role="dialog"
    aria-modal="true"
    aria-label="Resume preview"
    @click.self="onClose"
  >
    <div class="modal card">
      <header class="modal__head">
        <div>
          <h2>Resume preview</h2>
          <p v-if="filename" class="muted">{{ filename }}</p>
        </div>
        <button type="button" class="btn btn-ghost" @click="onClose">Close</button>
      </header>

      <p v-if="loading" class="muted">Loading preview…</p>
      <div v-else-if="error" class="error-box">
        <p>{{ error }}</p>
        <button type="button" class="btn btn-primary" @click="loadPreview">Retry</button>
      </div>
      <template v-else-if="objectUrl">
        <iframe
          v-if="canPreview"
          class="viewer"
          :src="objectUrl"
          title="Resume PDF preview"
        />
        <div v-else class="fallback">
          <p>
            This file type cannot be previewed in the browser
            {{ filename ? `(${filename})` : '' }}. Download it to open locally.
          </p>
          <button type="button" class="btn btn-primary" @click="downloadFallback">Download</button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  background: rgb(11 31 58 / 45%);
  display: grid;
  place-items: center;
  padding: 1rem;
  z-index: 60;
}

.modal {
  width: min(920px, 100%);
  max-height: min(90vh, 900px);
  display: grid;
  gap: 0.85rem;
  padding: 1.1rem;
  overflow: hidden;
}

.modal__head {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  align-items: flex-start;
}

.modal__head h2 {
  margin: 0;
  font-size: 1.1rem;
}

.muted {
  margin: 0.25rem 0 0;
  color: var(--color-muted);
  font-size: 0.88rem;
}

.viewer {
  width: 100%;
  height: min(70vh, 720px);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md, 0.5rem);
  background: #fff;
}

.fallback,
.error-box {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}

.error-box p {
  margin: 0;
  color: #b91c1c;
}
</style>
