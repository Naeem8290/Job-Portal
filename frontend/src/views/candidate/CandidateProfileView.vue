<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as candidateApi from '@/api/candidate'
import { fetchSkills } from '@/api/companies'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import SkillPicker from '@/components/SkillPicker.vue'
import ProfileAvatarEditor from '@/components/ProfileAvatarEditor.vue'
import { useToast } from 'vue-toastification'
import type { CandidateProfile, Education, Experience, Skill } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

type Section = 'basic' | 'skills' | 'education' | 'experience'

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'basic', label: 'Basic info' },
  { id: 'skills', label: 'Skills' },
  { id: 'education', label: 'Education' },
  { id: 'experience', label: 'Experience' },
]

const route = useRoute()
const router = useRouter()
const toast = useToast()

const loading = ref(false)
const saving = ref(false)
const error = ref<string | null>(null)
const form = reactive<Partial<CandidateProfile>>({})
const catalog = ref<Skill[]>([])
const selectedSkillIds = ref<string[]>([])
const educations = ref<Education[]>([])
const experiences = ref<Experience[]>([])

const eduForm = reactive({
  institution: '',
  degree: '',
  field: '',
  startYear: '' as string | number,
  endYear: '' as string | number,
})
const expForm = reactive({
  company: '',
  title: '',
  startDate: '',
  endDate: '',
  description: '',
})

const section = computed<Section>(() => {
  const raw = String(route.query.section || 'basic')
  return (SECTIONS.some((s) => s.id === raw) ? raw : 'basic') as Section
})

function goSection(id: Section) {
  void router.replace({ query: { ...route.query, section: id } })
}

async function load() {
  loading.value = true
  error.value = null
  try {
    const [profile, skillsCatalog, eduRows, expRows, mySkills] = await Promise.all([
      candidateApi.getProfile(),
      fetchSkills(),
      candidateApi.listEducations(),
      candidateApi.listExperiences(),
      candidateApi.listCandidateSkills(),
    ])
    Object.assign(form, profile)
    catalog.value = skillsCatalog
    educations.value = eduRows
    experiences.value = expRows
    selectedSkillIds.value = (mySkills.length ? mySkills : profile.skills || []).map((s) => String(s.id))
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function saveBasic() {
  saving.value = true
  try {
    await candidateApi.updateProfile(form)
    toast.success('Profile updated')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    saving.value = false
  }
}

async function saveSkills() {
  saving.value = true
  try {
    const skills = await candidateApi.syncCandidateSkills(selectedSkillIds.value)
    selectedSkillIds.value = skills.map((s) => String(s.id))
    toast.success('Skills saved')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    saving.value = false
  }
}

async function addEducation() {
  if (!eduForm.institution.trim()) {
    toast.error('Institution is required')
    return
  }
  saving.value = true
  try {
    await candidateApi.createEducation({
      institution: eduForm.institution.trim(),
      degree: eduForm.degree || undefined,
      field: eduForm.field || undefined,
      startYear: eduForm.startYear ? Number(eduForm.startYear) : undefined,
      endYear: eduForm.endYear ? Number(eduForm.endYear) : undefined,
    })
    eduForm.institution = ''
    eduForm.degree = ''
    eduForm.field = ''
    eduForm.startYear = ''
    eduForm.endYear = ''
    educations.value = await candidateApi.listEducations()
    toast.success('Education added')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    saving.value = false
  }
}

async function removeEducation(id?: number | string) {
  if (id == null || !window.confirm('Delete this education entry?')) return
  saving.value = true
  try {
    await candidateApi.deleteEducation(id)
    educations.value = await candidateApi.listEducations()
    toast.success('Education removed')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    saving.value = false
  }
}

async function addExperience() {
  if (!expForm.company.trim() || !expForm.title.trim()) {
    toast.error('Company and title are required')
    return
  }
  saving.value = true
  try {
    await candidateApi.createExperience({
      company: expForm.company.trim(),
      title: expForm.title.trim(),
      startDate: expForm.startDate || undefined,
      endDate: expForm.endDate || undefined,
      description: expForm.description || undefined,
    })
    expForm.company = ''
    expForm.title = ''
    expForm.startDate = ''
    expForm.endDate = ''
    expForm.description = ''
    experiences.value = await candidateApi.listExperiences()
    toast.success('Experience added')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    saving.value = false
  }
}

async function removeExperience(id?: number | string) {
  if (id == null || !window.confirm('Delete this experience entry?')) return
  saving.value = true
  try {
    await candidateApi.deleteExperience(id)
    experiences.value = await candidateApi.listExperiences()
    toast.success('Experience removed')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    saving.value = false
  }
}

watch(
  () => route.query.section,
  (value) => {
    const raw = String(value || 'basic')
    if (!SECTIONS.some((s) => s.id === raw)) goSection('basic')
  },
)

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Your profile</h1>
      <p>Help recruiters understand your experience and goals.</p>
    </header>

    <nav class="tabs" aria-label="Profile sections">
      <button
        v-for="tab in SECTIONS"
        :key="tab.id"
        type="button"
        class="tab"
        :class="{ 'tab--active': section === tab.id }"
        @click="goSection(tab.id)"
      >
        {{ tab.label }}
      </button>
    </nav>

    <LoadingState v-if="loading" />
    <div v-else-if="error" class="error-banner">{{ error }}</div>

    <form v-else-if="section === 'basic'" class="card form-grid" @submit.prevent="saveBasic">
      <ProfileAvatarEditor :name="form.fullName" />
      <label>Full name<input v-model="form.fullName" /></label>
      <label>Headline<input v-model="form.headline" /></label>
      <label>Location<input v-model="form.location" placeholder="City, State" /></label>
      <label>Phone<input v-model="form.phone" /></label>
      <label class="full">Summary<textarea v-model="form.summary" rows="4" /></label>
      <button type="submit" class="btn btn-primary full" :disabled="saving">
        {{ saving ? 'Saving…' : 'Save profile' }}
      </button>
    </form>

    <div v-else-if="section === 'skills'" class="card stack">
      <SkillPicker v-model="selectedSkillIds" :catalog="catalog" selected-label="Your skills" />
      <button type="button" class="btn btn-primary" :disabled="saving" @click="saveSkills">
        {{ saving ? 'Saving…' : 'Save skills' }}
      </button>
    </div>

    <div v-else-if="section === 'education'" class="stack">
      <form class="card form-grid" @submit.prevent="addEducation">
        <h2 class="full">Add education</h2>
        <label>Institution<input v-model="eduForm.institution" required /></label>
        <label>Degree<input v-model="eduForm.degree" /></label>
        <label>Field<input v-model="eduForm.field" /></label>
        <label>Start year<input v-model="eduForm.startYear" type="number" min="1950" max="2100" /></label>
        <label>End year<input v-model="eduForm.endYear" type="number" min="1950" max="2100" /></label>
        <button type="submit" class="btn btn-primary full" :disabled="saving">
          {{ saving ? 'Saving…' : 'Add education' }}
        </button>
      </form>
      <EmptyState
        v-if="!educations.length"
        title="No education yet"
        description="Add at least one school or college entry."
      />
      <ul v-else class="list stack">
        <li v-for="row in educations" :key="row.id" class="card row">
          <div>
            <strong>{{ row.institution }}</strong>
            <p class="muted">
              {{ [row.degree, row.field].filter(Boolean).join(' · ') || 'Education' }}
              <span v-if="row.startYear || row.endYear">
                · {{ row.startYear || '—' }}–{{ row.endYear || '—' }}
              </span>
            </p>
          </div>
          <button type="button" class="btn btn-danger" :disabled="saving" @click="removeEducation(row.id)">
            Delete
          </button>
        </li>
      </ul>
    </div>

    <div v-else-if="section === 'experience'" class="stack">
      <form class="card form-grid" @submit.prevent="addExperience">
        <h2 class="full">Add experience</h2>
        <label>Company<input v-model="expForm.company" required /></label>
        <label>Title<input v-model="expForm.title" required /></label>
        <label>Start date<input v-model="expForm.startDate" type="date" /></label>
        <label>End date<input v-model="expForm.endDate" type="date" /></label>
        <label class="full">Description<textarea v-model="expForm.description" rows="3" /></label>
        <button type="submit" class="btn btn-primary full" :disabled="saving">
          {{ saving ? 'Saving…' : 'Add experience' }}
        </button>
      </form>
      <EmptyState
        v-if="!experiences.length"
        title="No experience yet"
        description="Add at least one role with company and title."
      />
      <ul v-else class="list stack">
        <li v-for="row in experiences" :key="row.id" class="card row">
          <div>
            <strong>{{ row.title }}</strong>
            <p class="muted">
              {{ row.company }}
              <span v-if="row.startDate || row.endDate">
                · {{ row.startDate || '—' }} → {{ row.endDate || 'Present' }}
              </span>
            </p>
          </div>
          <button type="button" class="btn btn-danger" :disabled="saving" @click="removeExperience(row.id)">
            Delete
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-bottom: 1rem;
}

.tab {
  border: 1px solid var(--color-border);
  background: #fff;
  color: var(--color-heading);
  border-radius: var(--radius-md, 0.5rem);
  padding: 0.45rem 0.85rem;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.tab--active {
  border-color: var(--color-teal);
  color: var(--color-teal-dark, var(--color-teal));
  background: color-mix(in srgb, var(--color-teal) 12%, #fff);
}

.form-grid {
  display: grid;
  gap: 0.85rem;
}

.form-grid label,
.stack > label {
  display: grid;
  gap: 0.35rem;
}

.full {
  grid-column: 1 / -1;
}

.stack {
  display: grid;
  gap: 1rem;
}

.muted {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.88rem;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
}

h2 {
  margin: 0;
  font-size: 1rem;
}

@media (min-width: 720px) {
  .form-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
