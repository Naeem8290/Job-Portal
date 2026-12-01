<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import * as recruiterApi from '@/api/recruiter'
import LoadingState from '@/components/LoadingState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { useToast } from 'vue-toastification'
import type { Company } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const toast = useToast()
const loading = ref(false)
const saving = ref(false)
const submitting = ref(false)
const error = ref<string | null>(null)
const company = ref<Company | null>(null)
const exists = ref(false)
const form = reactive<Partial<Company>>({})

const canRequestVerification = computed(
  () => exists.value && company.value?.verificationStatus === 'rejected',
)

async function load() {
  loading.value = true
  error.value = null
  try {
    const data = await recruiterApi.getCompany()
    company.value = data
    Object.assign(form, data)
    exists.value = true
  } catch (err) {
    exists.value = false
    company.value = null
    error.value = getApiErrorMessage(err, 'No company profile yet')
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  try {
    if (exists.value) {
      company.value = await recruiterApi.updateCompany(form)
      Object.assign(form, company.value)
    } else {
      company.value = await recruiterApi.createCompany(form)
      Object.assign(form, company.value)
      exists.value = true
    }
    toast.success('Company saved')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    saving.value = false
  }
}

async function requestVerification() {
  submitting.value = true
  try {
    company.value = await recruiterApi.submitVerificationRequest()
    Object.assign(form, company.value)
    toast.success('Verification request submitted')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    submitting.value = false
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Company</h1>
      <p>Information shown on your public company page and listings.</p>
    </header>

    <LoadingState v-if="loading" />
    <template v-else>
      <section v-if="exists && company" class="card status-card">
        <div class="status-row">
          <h2>Verification</h2>
          <StatusBadge :status="company.verificationStatus" />
        </div>
        <p v-if="company.verificationStatus === 'pending'" class="muted">
          Your verification request is awaiting admin review.
        </p>
        <p v-else-if="company.verificationStatus === 'verified'" class="muted">
          Your company is verified. Changing key company details will require re-verification.
        </p>
        <p v-else-if="company.verificationStatus === 'rejected'" class="warn">
          Rejected{{ company.verificationNotes ? `: ${company.verificationNotes}` : '.' }}
          Update your profile and request verification again.
        </p>
        <button
          v-if="canRequestVerification"
          type="button"
          class="btn btn-primary"
          :disabled="submitting"
          @click="requestVerification"
        >
          {{ submitting ? 'Submitting…' : 'Request verification' }}
        </button>
      </section>

      <form class="card form-grid" @submit.prevent="save">
        <div v-if="error && !exists" class="error-banner">{{ error }}</div>
        <label>Name<input v-model="form.name" required /></label>
        <label>Industry<input v-model="form.industry" /></label>
        <label>Size<input v-model="form.size" placeholder="e.g. 51-200" /></label>
        <label>City<input v-model="form.city" /></label>
        <label>State<input v-model="form.state" /></label>
        <label>Website<input v-model="form.website" type="url" /></label>
        <label class="full">Description<textarea v-model="form.description" /></label>
        <button type="submit" class="btn btn-primary" :disabled="saving">
          {{ saving ? 'Saving…' : exists ? 'Update company' : 'Create company' }}
        </button>
      </form>
    </template>
  </div>
</template>

<style scoped>
.status-card {
  display: grid;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.status-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.status-row h2 {
  margin: 0;
  font-size: 1.05rem;
}

.muted {
  margin: 0;
  color: var(--color-muted);
}

.warn {
  margin: 0;
  color: #92400e;
}

.form-grid {
  display: grid;
  gap: 0.85rem;
}

.form-grid label {
  display: grid;
  gap: 0.35rem;
}

.full {
  grid-column: 1 / -1;
}

@media (min-width: 720px) {
  .form-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
