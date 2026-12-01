<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import * as candidateApi from '@/api/candidate'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useToast } from 'vue-toastification'
import type { CandidateProfile, Project } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const toast = useToast()
const loading = ref(false)
const saving = ref(false)
const projectSaving = ref(false)
const error = ref<string | null>(null)
const profile = ref<CandidateProfile | null>(null)
const projects = ref<Project[]>([])
const editingId = ref<number | string | null>(null)

const form = reactive({
  fullName: '',
  headline: '',
  summary: '',
  photoUrl: '',
  githubUrl: '',
  linkedinUrl: '',
  websiteUrl: '',
  portfolioSlug: '',
  portfolioVisibility: 'private' as 'public' | 'private',
})

const projectForm = reactive({
  name: '',
  description: '',
  technologies: '',
  githubUrl: '',
  demoUrl: '',
  imageUrl: '',
  isFeatured: false,
})

const publicUrl = computed(() => {
  if (!form.portfolioSlug || typeof window === 'undefined') return ''
  return `${window.location.origin}/portfolios/${form.portfolioSlug}`
})

function resetProjectForm() {
  editingId.value = null
  projectForm.name = ''
  projectForm.description = ''
  projectForm.technologies = ''
  projectForm.githubUrl = ''
  projectForm.demoUrl = ''
  projectForm.imageUrl = ''
  projectForm.isFeatured = false
}

async function load() {
  loading.value = true
  error.value = null
  try {
    const data = await candidateApi.getProfile()
    profile.value = data
    form.fullName = data.fullName || ''
    form.headline = data.headline || ''
    form.summary = data.summary || ''
    form.photoUrl = data.photoUrl || ''
    form.githubUrl = data.githubUrl || ''
    form.linkedinUrl = data.linkedinUrl || ''
    form.websiteUrl = data.websiteUrl || ''
    form.portfolioSlug = data.portfolioSlug || ''
    form.portfolioVisibility =
      data.portfolioVisibility === 'public' ? 'public' : 'private'
    projects.value = data.projects || (await candidateApi.listProjects())
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function savePortfolio() {
  saving.value = true
  try {
    const data = await candidateApi.updateProfile({
      fullName: form.fullName,
      headline: form.headline,
      summary: form.summary,
      photoUrl: form.photoUrl || null,
      githubUrl: form.githubUrl || null,
      linkedinUrl: form.linkedinUrl || null,
      websiteUrl: form.websiteUrl || null,
      portfolioSlug: form.portfolioSlug || undefined,
      portfolioVisibility: form.portfolioVisibility,
    } as Partial<CandidateProfile>)
    profile.value = data
    form.portfolioSlug = data.portfolioSlug || form.portfolioSlug
    form.portfolioVisibility =
      data.portfolioVisibility === 'public' ? 'public' : 'private'
    toast.success('Portfolio saved')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    saving.value = false
  }
}

async function copyLink() {
  if (!publicUrl.value) {
    toast.error('Save a public portfolio with a slug first')
    return
  }
  try {
    await navigator.clipboard.writeText(publicUrl.value)
    toast.success('Portfolio link copied')
  } catch {
    toast.error('Could not copy link')
  }
}

function editProject(project: Project) {
  editingId.value = project.id ?? null
  projectForm.name = project.name
  projectForm.description = project.description || ''
  projectForm.technologies = (project.technologies || []).join(', ')
  projectForm.githubUrl = project.githubUrl || ''
  projectForm.demoUrl = project.demoUrl || project.url || ''
  projectForm.imageUrl = project.imageUrl || ''
  projectForm.isFeatured = Boolean(project.isFeatured)
}

async function moveProject(index: number, direction: -1 | 1) {
  const next = index + direction
  if (next < 0 || next >= projects.value.length) return
  const ordered = [...projects.value]
  const [item] = ordered.splice(index, 1)
  if (!item) return
  ordered.splice(next, 0, item)
  try {
    projects.value = await candidateApi.reorderProjects(ordered.map((p) => p.id!))
    toast.success('Project order updated')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}

async function saveProject() {
  if (!projectForm.name.trim()) {
    toast.error('Project title is required')
    return
  }
  projectSaving.value = true
  try {
    const payload = {
      name: projectForm.name.trim(),
      description: projectForm.description.trim() || undefined,
      technologies: projectForm.technologies
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      githubUrl: projectForm.githubUrl || undefined,
      demoUrl: projectForm.demoUrl || undefined,
      imageUrl: projectForm.imageUrl || undefined,
      isFeatured: projectForm.isFeatured,
    }
    if (editingId.value != null) {
      const updated = await candidateApi.updateProject(editingId.value, payload)
      projects.value = projects.value.map((p) =>
        String(p.id) === String(editingId.value) ? updated : p,
      )
      toast.success('Project updated')
    } else {
      const created = await candidateApi.createProject(payload)
      projects.value = [...projects.value, created]
      toast.success('Project added')
    }
    resetProjectForm()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    projectSaving.value = false
  }
}

async function removeProject(id: number | string) {
  if (!window.confirm('Delete this project?')) return
  try {
    await candidateApi.deleteProject(id)
    projects.value = projects.value.filter((p) => String(p.id) !== String(id))
    if (String(editingId.value) === String(id)) resetProjectForm()
    toast.success('Project deleted')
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
        <h1>Portfolio</h1>
        <p>Showcase your skills, experience, and projects. Private by default.</p>
      </div>
      <div class="actions">
        <button
          v-if="form.portfolioVisibility === 'public' && form.portfolioSlug"
          type="button"
          class="btn btn-ghost"
          @click="copyLink"
        >
          Copy link
        </button>
        <RouterLink
          v-if="form.portfolioVisibility === 'public' && form.portfolioSlug"
          :to="`/portfolios/${form.portfolioSlug}`"
          class="btn btn-secondary"
          target="_blank"
        >
          View portfolio
        </RouterLink>
      </div>
    </header>

    <LoadingState v-if="loading" label="Loading portfolio…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <template v-else>
      <form class="card form-grid" @submit.prevent="savePortfolio">
        <h2>Profile & visibility</h2>
        <label>Name<input v-model="form.fullName" required /></label>
        <label>Headline<input v-model="form.headline" /></label>
        <label class="full">Summary<textarea v-model="form.summary" rows="4" /></label>
        <label>Photo URL<input v-model="form.photoUrl" type="url" placeholder="https://" /></label>
        <label>GitHub<input v-model="form.githubUrl" type="url" /></label>
        <label>LinkedIn<input v-model="form.linkedinUrl" type="url" /></label>
        <label>Website<input v-model="form.websiteUrl" type="url" /></label>
        <label>
          Portfolio slug
          <input v-model="form.portfolioSlug" placeholder="your-name" pattern="[a-z0-9-]*" />
        </label>
        <label>
          Visibility
          <select v-model="form.portfolioVisibility">
            <option value="private">Private</option>
            <option value="public">Public</option>
          </select>
        </label>
        <p v-if="publicUrl && form.portfolioVisibility === 'public'" class="muted full">
          Public URL: {{ publicUrl }}
        </p>
        <p class="muted full">
          Skills, education, and experience come from your
          <RouterLink to="/candidate/profile">profile</RouterLink>. Resumes and phone stay private.
        </p>
        <button type="submit" class="btn btn-primary" :disabled="saving">
          {{ saving ? 'Saving…' : 'Save portfolio' }}
        </button>
      </form>

      <section class="card stack">
        <h2>Projects</h2>
        <EmptyState
          v-if="!projects.length"
          title="No projects yet"
          description="Add projects with tech stack, GitHub, and demo links."
        />
        <article v-for="(project, index) in projects" :key="project.id" class="project-row">
          <div>
            <h3>
              {{ project.name }}
              <span v-if="project.isFeatured" class="featured">Featured</span>
            </h3>
            <p v-if="project.technologies?.length" class="muted">
              {{ project.technologies.join(', ') }}
            </p>
          </div>
          <div class="actions">
            <button type="button" class="btn btn-ghost" :disabled="index === 0" @click="moveProject(index, -1)">
              Up
            </button>
            <button
              type="button"
              class="btn btn-ghost"
              :disabled="index === projects.length - 1"
              @click="moveProject(index, 1)"
            >
              Down
            </button>
            <button type="button" class="btn btn-ghost" @click="editProject(project)">Edit</button>
            <button type="button" class="btn btn-danger" @click="removeProject(project.id!)">
              Delete
            </button>
          </div>
        </article>

        <form class="form-grid nested" @submit.prevent="saveProject">
          <h3>{{ editingId != null ? 'Edit project' : 'Add project' }}</h3>
          <label>Title<input v-model="projectForm.name" required /></label>
          <label>
            Technologies
            <input v-model="projectForm.technologies" placeholder="Vue, AdonisJS, MySQL" />
          </label>
          <label class="full">Description<textarea v-model="projectForm.description" rows="3" /></label>
          <label>GitHub URL<input v-model="projectForm.githubUrl" type="url" /></label>
          <label>Live demo URL<input v-model="projectForm.demoUrl" type="url" /></label>
          <label class="full">Image URL<input v-model="projectForm.imageUrl" type="url" /></label>
          <label class="full checkbox">
            <input v-model="projectForm.isFeatured" type="checkbox" />
            Feature this project on my public portfolio
          </label>
          <div class="actions full">
            <button
              v-if="editingId != null"
              type="button"
              class="btn btn-ghost"
              @click="resetProjectForm"
            >
              Cancel
            </button>
            <button type="submit" class="btn btn-primary" :disabled="projectSaving">
              {{ projectSaving ? 'Saving…' : editingId != null ? 'Update project' : 'Add project' }}
            </button>
          </div>
        </form>
      </section>
    </template>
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

.actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.form-grid {
  display: grid;
  gap: 0.85rem;
  margin-bottom: 1rem;
}

.form-grid h2,
.stack h2,
.nested h3 {
  margin: 0;
  grid-column: 1 / -1;
}

.form-grid label {
  display: grid;
  gap: 0.35rem;
}

.full {
  grid-column: 1 / -1;
}

.stack {
  display: grid;
  gap: 0.85rem;
}

.project-row {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  align-items: flex-start;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--color-border);
}

.project-row h3 {
  margin: 0 0 0.25rem;
}

.featured {
  margin-left: 0.4rem;
  padding: 0.1rem 0.4rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-teal) 16%, #fff);
  color: var(--color-teal-dark, #0f766e);
  font-size: 0.7rem;
  font-weight: 700;
}

.checkbox {
  display: flex !important;
  align-items: center;
  gap: 0.5rem;
}

.nested {
  margin-top: 0.5rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--color-border);
}

.muted {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}

.error-banner {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}

@media (min-width: 720px) {
  .form-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
