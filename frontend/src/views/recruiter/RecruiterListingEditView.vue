<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import * as recruiterApi from '@/api/recruiter'
import { fetchSkills } from '@/api/companies'
import LoadingState from '@/components/LoadingState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ScreeningQuestionsEditor from '@/components/ScreeningQuestionsEditor.vue'
import SkillPicker from '@/components/SkillPicker.vue'
import { useToast } from 'vue-toastification'
import type { Listing, ScreeningQuestion, Skill } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

type DraftQuestion = ScreeningQuestion & { key: string }

const props = defineProps<{ id: string }>()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const listingId = computed(() => props.id || String(route.params.id))
const isNew = computed(() => listingId.value === 'new')

const loading = ref(false)
const saving = ref(false)
const acting = ref(false)
const error = ref<string | null>(null)
const status = ref<string | undefined>()
const catalog = ref<Skill[]>([])
const requiredSkillIds = ref<string[]>([])
const preferredSkillIds = ref<string[]>([])
const duplicates = ref<Listing[]>([])
const screeningQuestions = ref<DraftQuestion[]>([])
const questionsEditor = ref<{ validate: () => string | null } | null>(null)

const form = reactive<Partial<Listing> & { expiresAtLocal?: string }>({
  title: '',
  description: '',
  requirements: '',
  responsibilities: '',
  location: '',
  workMode: 'onsite',
  type: 'job',
  expiresAtLocal: '',
})

function toLocalInput(iso?: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function payloadFromForm() {
  const expiresAt = form.expiresAtLocal ? new Date(form.expiresAtLocal).toISOString() : null
  return {
    title: form.title,
    description: form.description,
    requirements: form.requirements,
    responsibilities: form.responsibilities,
    location: form.location,
    workMode: form.workMode,
    type: form.type,
    expiresAt,
    requiredSkillIds: requiredSkillIds.value.map(Number),
    preferredSkillIds: preferredSkillIds.value.map(Number),
    screeningQuestions: screeningQuestions.value.map((q, index) => ({
      id: q.id,
      questionText: q.questionText.trim(),
      questionType: q.questionType,
      isRequired: q.isRequired,
      options:
        q.questionType === 'single_choice' || q.questionType === 'multiple_choice'
          ? (q.options || []).map((o) => o.trim()).filter(Boolean)
          : undefined,
      sortOrder: index,
    })),
  }
}

async function checkDuplicates() {
  if (!form.title?.trim() || form.title.trim().length < 3) {
    duplicates.value = []
    return
  }
  try {
    duplicates.value = await recruiterApi.findListingDuplicates({
      title: form.title,
      type: form.type,
      excludeId: isNew.value ? undefined : listingId.value,
    })
  } catch {
    duplicates.value = []
  }
}

async function load() {
  loading.value = true
  error.value = null
  try {
    catalog.value = await fetchSkills()
    if (!isNew.value) {
      const listing = await recruiterApi.getRecruiterListing(listingId.value)
      Object.assign(form, listing)
      form.expiresAtLocal = toLocalInput(listing.expiresAt || listing.applyDeadline)
      status.value = listing.status
      requiredSkillIds.value = (listing.skills || [])
        .filter((s) => s.preference !== 'preferred')
        .map((s) => String(s.id))
      preferredSkillIds.value = (listing.skills || [])
        .filter((s) => s.preference === 'preferred')
        .map((s) => String(s.id))
      screeningQuestions.value = (listing.screeningQuestions || []).map((q, i) => ({
        ...q,
        key: `q-${q.id ?? i}`,
        options: q.options ? [...q.options] : undefined,
      }))
    } else {
      screeningQuestions.value = []
    }
    await checkDuplicates()
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function save() {
  const qError = questionsEditor.value?.validate()
  if (qError) {
    toast.error(qError)
    return
  }
  saving.value = true
  try {
    if (isNew.value) {
      const created = await recruiterApi.createListing(payloadFromForm())
      toast.success('Listing created')
      await router.replace(`/recruiter/listings/${created.id}`)
      return
    }
    const updated = await recruiterApi.updateListing(listingId.value, payloadFromForm())
    status.value = updated.status
    form.expiresAtLocal = toLocalInput(updated.expiresAt || updated.applyDeadline)
    screeningQuestions.value = (updated.screeningQuestions || []).map((q, i) => ({
      ...q,
      key: `q-${q.id ?? i}`,
      options: q.options ? [...q.options] : undefined,
    }))
    toast.success('Listing updated')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    saving.value = false
  }
}

async function runAction(action: 'publish' | 'pause' | 'resume' | 'close', confirmMsg?: string) {
  if (confirmMsg && !window.confirm(confirmMsg)) return
  acting.value = true
  try {
    const fn = {
      publish: recruiterApi.publishListing,
      pause: recruiterApi.pauseListing,
      resume: recruiterApi.resumeListing,
      close: recruiterApi.closeListing,
    }[action]
    const updated = await fn(listingId.value)
    status.value = updated.status
    toast.success(`Listing ${action}d`)
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    acting.value = false
  }
}

watch(
  () => [form.title, form.type],
  () => {
    void checkDuplicates()
  },
)

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>{{ isNew ? 'New listing' : 'Edit listing' }}</h1>
      <p v-if="!isNew && status">
        Status: <StatusBadge :status="status" />
      </p>
    </header>

    <LoadingState v-if="loading" />
    <div v-else-if="error" class="error-banner">{{ error }}</div>
    <form v-else class="card form-grid" @submit.prevent="save">
      <div v-if="duplicates.length" class="warn full">
        <p><strong>Possible duplicates</strong> at your company:</p>
        <ul>
          <li v-for="dup in duplicates" :key="dup.id">
            <RouterLink :to="`/recruiter/listings/${dup.id}`">{{ dup.title }}</RouterLink>
            <StatusBadge v-if="dup.status" :status="dup.status" />
          </li>
        </ul>
      </div>

      <label>Title<input v-model="form.title" required /></label>
      <label>
        Type
        <select v-model="form.type">
          <option value="job">Job</option>
          <option value="internship">Internship</option>
        </select>
      </label>
      <label>Location<input v-model="form.location" /></label>
      <label>
        Work mode
        <select v-model="form.workMode">
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
          <option value="onsite">Onsite</option>
        </select>
      </label>
      <label>
        Expiration date
        <input v-model="form.expiresAtLocal" type="datetime-local" />
        <span class="hint">Leave empty for no expiry.</span>
      </label>
      <label class="full">
        Description (Markdown: **bold**, *italic*, lists, [links](https://…))
        <textarea v-model="form.description" rows="6" />
      </label>
      <label class="full">
        Requirements
        <textarea v-model="form.requirements" rows="4" />
      </label>
      <label class="full">
        Responsibilities
        <textarea v-model="form.responsibilities" rows="4" />
      </label>
      <div class="full skill-block">
        <h2>Required skills</h2>
        <SkillPicker
          v-model="requiredSkillIds"
          :catalog="catalog"
          :exclude-ids="preferredSkillIds"
          selected-label="Required skills"
          empty-text="No required skills yet — tap skills below."
        />
      </div>
      <div class="full skill-block">
        <h2>Preferred skills</h2>
        <SkillPicker
          v-model="preferredSkillIds"
          :catalog="catalog"
          :exclude-ids="requiredSkillIds"
          selected-label="Preferred skills"
          empty-text="No preferred skills yet — tap skills below."
        />
      </div>
      <ScreeningQuestionsEditor
        ref="questionsEditor"
        v-model="screeningQuestions"
        class="full"
      />
      <div class="actions full">
        <button type="submit" class="btn btn-primary" :disabled="saving || acting">
          {{ saving ? 'Saving…' : 'Save' }}
        </button>
        <button
          v-if="!isNew && (status === 'draft' || status === 'closed' || status === 'expired')"
          type="button"
          class="btn btn-secondary"
          :disabled="acting"
          @click="runAction('publish')"
        >
          Publish
        </button>
        <button
          v-if="!isNew && status === 'published'"
          type="button"
          class="btn btn-ghost"
          :disabled="acting"
          @click="runAction('pause', 'Pause this listing?')"
        >
          Pause
        </button>
        <button
          v-if="!isNew && status === 'paused'"
          type="button"
          class="btn btn-secondary"
          :disabled="acting"
          @click="runAction('resume')"
        >
          Resume
        </button>
        <button
          v-if="!isNew && (status === 'published' || status === 'paused')"
          type="button"
          class="btn btn-ghost"
          :disabled="acting"
          @click="runAction('close', 'Close this listing?')"
        >
          Close
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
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
.hint {
  font-size: 0.8rem;
  color: var(--color-muted);
}
.skill-block {
  display: grid;
  gap: 0.5rem;
}
.skill-block h2 {
  margin: 0;
  font-size: 1rem;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.warn {
  padding: 0.75rem;
  border-radius: var(--radius-md, 0.5rem);
  background: #fef3c7;
  color: #92400e;
}
.warn ul {
  margin: 0.35rem 0 0;
  padding-left: 1.1rem;
}
@media (min-width: 720px) {
  .form-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
