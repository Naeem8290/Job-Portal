<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import * as hiringApi from '@/api/hiringFeed'
import type { HiringPostPayload } from '@/api/hiringFeed'
import LoadingState from '@/components/LoadingState.vue'
import { useToast } from 'vue-toastification'
import { getApiErrorMessage } from '@/utils/errors'

const props = defineProps<{ id?: string }>()
const router = useRouter()
const toast = useToast()
const loading = ref(Boolean(props.id))
const saving = ref(false)
const error = ref<string | null>(null)
const skillsText = ref('')

const form = reactive({
  title: '',
  hiringCompanyName: '',
  description: '',
  experienceMin: 0,
  experienceMax: null as number | null,
  location: '',
  employmentType: 'full_time',
  applicationMethod: 'url',
  applicationUrl: '',
  applicationInstructions: '',
  salaryMin: null as number | null,
  salaryMax: null as number | null,
  salaryCurrency: 'INR',
  workMode: '' as string,
  openings: null as number | null,
  lastApplicationDate: '',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
})

function toPayload(): HiringPostPayload {
  return {
    title: form.title,
    hiringCompanyName: form.hiringCompanyName,
    description: form.description,
    requiredSkills: skillsText.value
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean),
    experienceMin: Number(form.experienceMin) || 0,
    experienceMax:
      form.experienceMax == null || String(form.experienceMax) === ''
        ? null
        : Number(form.experienceMax),
    location: form.location,
    employmentType: form.employmentType,
    applicationMethod: form.applicationMethod,
    applicationUrl: form.applicationUrl || null,
    applicationInstructions: form.applicationInstructions || null,
    salaryMin: form.salaryMin == null ? null : Number(form.salaryMin),
    salaryMax: form.salaryMax == null ? null : Number(form.salaryMax),
    salaryCurrency: form.salaryCurrency || 'INR',
    workMode: form.workMode || null,
    openings: form.openings == null ? null : Number(form.openings),
    lastApplicationDate: form.lastApplicationDate || null,
    contactName: form.contactName || null,
    contactEmail: form.contactEmail || null,
    contactPhone: form.contactPhone || null,
  }
}

async function load() {
  if (!props.id) return
  loading.value = true
  try {
    const post = await hiringApi.fetchMyHiringPost(props.id)
    form.title = post.title
    form.hiringCompanyName = post.hiringCompanyName
    form.description = post.description
    form.experienceMin = post.experienceMin
    form.experienceMax = post.experienceMax ?? null
    form.location = post.location
    form.employmentType = post.employmentType
    form.applicationMethod = post.applicationMethod
    form.applicationUrl = post.applicationUrl || ''
    form.applicationInstructions = post.applicationInstructions || ''
    form.salaryMin = post.salaryMin ?? null
    form.salaryMax = post.salaryMax ?? null
    form.salaryCurrency = post.salaryCurrency || 'INR'
    form.workMode = post.workMode || ''
    form.openings = post.openings ?? null
    form.lastApplicationDate = post.lastApplicationDate || ''
    form.contactName = post.contactName || ''
    form.contactEmail = post.contactEmail || ''
    form.contactPhone = post.contactPhone || ''
    skillsText.value = (post.requiredSkills || []).join(', ')
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function save(andSubmit = false) {
  error.value = null
  const payload = toPayload()
  if (!payload.requiredSkills.length) {
    error.value = 'Add at least one required skill'
    return
  }
  saving.value = true
  try {
    const post = props.id
      ? await hiringApi.updateHiringPost(props.id, payload)
      : await hiringApi.createHiringPost(payload)
    if (andSubmit) {
      await hiringApi.submitHiringPost(post.id)
      toast.success('Saved and submitted for approval')
    } else {
      toast.success('Draft saved')
    }
    await router.push({ name: 'hiring-feed-manage' })
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    saving.value = false
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>{{ id ? 'Edit hiring post' : 'New hiring post' }}</h1>
      <p>You are announcing a role at another company — not posting as that employer.</p>
    </header>

    <LoadingState v-if="loading" />
    <form v-else class="card form-grid" @submit.prevent="save(false)">
      <p v-if="error" class="error-banner">{{ error }}</p>

      <label>Job title <input v-model="form.title" required maxlength="200" /></label>
      <label>Hiring company name <input v-model="form.hiringCompanyName" required maxlength="191" /></label>
      <label class="full">
        Job description
        <textarea v-model="form.description" required rows="8" />
      </label>
      <label class="full">
        Required skills (comma-separated)
        <input v-model="skillsText" required placeholder="React, TypeScript, MySQL" />
      </label>
      <label>Experience min <input v-model.number="form.experienceMin" type="number" min="0" required /></label>
      <label>Experience max <input v-model.number="form.experienceMax" type="number" min="0" /></label>
      <label>Location <input v-model="form.location" required /></label>
      <label>
        Employment type
        <select v-model="form.employmentType" required>
          <option value="full_time">Full time</option>
          <option value="part_time">Part time</option>
          <option value="contract">Contract</option>
          <option value="internship">Internship</option>
          <option value="freelance">Freelance</option>
        </select>
      </label>
      <label>
        Work mode
        <select v-model="form.workMode">
          <option value="">Not specified</option>
          <option value="onsite">Onsite</option>
          <option value="hybrid">Hybrid</option>
          <option value="remote">Remote</option>
        </select>
      </label>
      <label>Openings <input v-model.number="form.openings" type="number" min="1" /></label>
      <label>Last application date <input v-model="form.lastApplicationDate" type="date" /></label>
      <label>Salary min <input v-model.number="form.salaryMin" type="number" min="0" /></label>
      <label>Salary max <input v-model.number="form.salaryMax" type="number" min="0" /></label>

      <label>
        Application method
        <select v-model="form.applicationMethod" required>
          <option value="url">Official URL</option>
          <option value="email">Email</option>
          <option value="instructions">Instructions</option>
        </select>
      </label>
      <label v-if="form.applicationMethod === 'url'" class="full">
        Application / job URL
        <input v-model="form.applicationUrl" type="url" placeholder="https://" />
      </label>
      <label v-if="form.applicationMethod === 'instructions'" class="full">
        Application instructions
        <textarea v-model="form.applicationInstructions" rows="4" />
      </label>
      <label>Contact name <input v-model="form.contactName" /></label>
      <label>Contact email <input v-model="form.contactEmail" type="email" /></label>
      <label>Contact phone <input v-model="form.contactPhone" /></label>

      <div class="actions full">
        <button type="submit" class="btn btn-ghost" :disabled="saving">Save draft</button>
        <button type="button" class="btn btn-primary" :disabled="saving" @click="save(true)">
          Save &amp; submit
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.full {
  grid-column: 1 / -1;
}

.actions {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

@media (max-width: 720px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
