<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useToast } from 'vue-toastification'
import { createReport, REPORT_REASON_OPTIONS } from '@/api/reports'
import { getApiErrorMessage } from '@/utils/errors'

const props = defineProps<{
  open: boolean
  targetType: 'listing' | 'company'
  targetId: number | string
  targetLabel?: string
}>()

const emit = defineEmits<{ close: []; submitted: [] }>()

const auth = useAuthStore()
const toast = useToast()
const router = useRouter()

const reason = ref('')
const description = ref('')
const submitting = ref(false)
const error = ref<string | null>(null)

const title = computed(() =>
  props.targetType === 'company' ? 'Report company' : 'Report listing',
)

watch(
  () => props.open,
  (open) => {
    if (open) {
      reason.value = ''
      description.value = ''
      error.value = null
      submitting.value = false
    }
  },
)

function onClose() {
  if (submitting.value) return
  emit('close')
}

async function submit() {
  if (!auth.isAuthenticated) {
    await router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
    return
  }
  if (!reason.value) {
    error.value = 'Select a reason'
    return
  }
  submitting.value = true
  error.value = null
  try {
    await createReport({
      targetType: props.targetType,
      targetId: Number(props.targetId),
      reason: reason.value,
      description: description.value.trim() || undefined,
    })
    toast.success('Report submitted')
    emit('submitted')
    emit('close')
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Could not submit report')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div
    v-if="open"
    class="overlay"
    role="dialog"
    aria-modal="true"
    :aria-label="title"
    @click.self="onClose"
  >
    <div class="modal card">
      <header class="modal__head">
        <h2>{{ title }}</h2>
        <button type="button" class="btn btn-ghost" :disabled="submitting" @click="onClose">
          Close
        </button>
      </header>
      <p v-if="targetLabel" class="muted">Reporting: {{ targetLabel }}</p>
      <p v-if="!auth.isAuthenticated" class="warn">
        You need to log in before submitting a report.
      </p>

      <form class="form" @submit.prevent="submit">
        <label>
          Reason
          <select v-model="reason" required>
            <option disabled value="">Select a reason</option>
            <option v-for="opt in REPORT_REASON_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </label>
        <label>
          Details (optional)
          <textarea
            v-model="description"
            rows="4"
            maxlength="2000"
            placeholder="Add any context that helps moderators review this report"
          />
        </label>
        <p v-if="error" class="error-text">{{ error }}</p>
        <div class="actions">
          <button type="button" class="btn btn-ghost" :disabled="submitting" @click="onClose">
            Cancel
          </button>
          <button type="submit" class="btn btn-primary" :disabled="submitting">
            {{ submitting ? 'Submitting…' : auth.isAuthenticated ? 'Submit report' : 'Login to report' }}
          </button>
        </div>
      </form>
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
  z-index: 50;
}

.modal {
  width: min(480px, 100%);
  display: grid;
  gap: 0.85rem;
  padding: 1.15rem;
}

.modal__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
}

.modal__head h2 {
  margin: 0;
  font-size: 1.15rem;
}

.form {
  display: grid;
  gap: 0.75rem;
}

label {
  display: grid;
  gap: 0.35rem;
  font-size: 0.9rem;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.muted {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}

.warn {
  margin: 0;
  color: #92400e;
  font-size: 0.9rem;
}

.error-text {
  margin: 0;
  color: #b91c1c;
  font-size: 0.88rem;
}
</style>
