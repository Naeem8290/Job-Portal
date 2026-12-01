<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { fetchPublicPortfolio } from '@/api/portfolios'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from 'vue-toastification'
import type { PublicPortfolio } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'
import { companyInitials } from '@/utils/listingFormat'
import { safeExternalUrl } from '@/utils/url'

const props = defineProps<{ slug: string }>()
const route = useRoute()
const auth = useAuthStore()
const toast = useToast()

const portfolio = ref<PublicPortfolio | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
const slug = computed(() => props.slug || String(route.params.slug))
const initials = computed(() => companyInitials(portfolio.value?.fullName))

async function load() {
  loading.value = true
  error.value = null
  try {
    portfolio.value = await fetchPublicPortfolio(slug.value)
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Portfolio not found')
    portfolio.value = null
  } finally {
    loading.value = false
  }
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    toast.success('Link copied')
  } catch {
    toast.error('Could not copy link')
  }
}

watch(slug, () => void load(), { immediate: true })
</script>

<template>
  <div class="container page">
    <LoadingState v-if="loading" label="Loading portfolio…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <template v-else-if="portfolio">
      <header class="hero card">
        <div class="hero__row">
          <div class="identity">
            <div class="avatar" aria-hidden="true">
              <img v-if="portfolio.photoUrl" :src="portfolio.photoUrl" alt="" />
              <span v-else>{{ initials }}</span>
            </div>
            <div>
              <h1>{{ portfolio.fullName || 'Candidate' }}</h1>
              <p v-if="portfolio.headline" class="headline">{{ portfolio.headline }}</p>
              <p class="meta">
                <span v-if="portfolio.location">{{ portfolio.location }}</span>
                <span v-if="portfolio.yearsExperience != null">
                  <span v-if="portfolio.location"> · </span>
                  {{ portfolio.yearsExperience }} yrs experience
                </span>
              </p>
            </div>
          </div>
          <div class="actions">
            <button type="button" class="btn btn-ghost" @click="copyLink">Copy link</button>
            <RouterLink
              v-if="auth.isCandidate"
              to="/candidate/portfolio"
              class="btn btn-secondary"
            >
              Edit portfolio
            </RouterLink>
          </div>
        </div>
        <p v-if="portfolio.summary" class="summary">{{ portfolio.summary }}</p>
        <div v-if="safeExternalUrl(portfolio.githubUrl) || safeExternalUrl(portfolio.linkedinUrl) || safeExternalUrl(portfolio.websiteUrl)" class="links">
          <a
            v-if="safeExternalUrl(portfolio.githubUrl)"
            :href="safeExternalUrl(portfolio.githubUrl)"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <a
            v-if="safeExternalUrl(portfolio.linkedinUrl)"
            :href="safeExternalUrl(portfolio.linkedinUrl)"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>
          <a
            v-if="safeExternalUrl(portfolio.websiteUrl)"
            :href="safeExternalUrl(portfolio.websiteUrl)"
            target="_blank"
            rel="noopener noreferrer"
          >
            Website
          </a>
        </div>
      </header>

      <section v-if="portfolio.skills?.length" class="section">
        <h2>Skills</h2>
        <ul class="chips">
          <li v-for="skill in portfolio.skills" :key="skill.id">{{ skill.name }}</li>
        </ul>
      </section>

      <section v-if="portfolio.experiences?.length" class="section">
        <h2>Experience</h2>
        <article v-for="exp in portfolio.experiences" :key="exp.id" class="card item">
          <h3>{{ exp.title }} · {{ exp.company }}</h3>
          <p v-if="exp.description" class="muted">{{ exp.description }}</p>
        </article>
      </section>

      <section v-if="portfolio.educations?.length" class="section">
        <h2>Education</h2>
        <article v-for="edu in portfolio.educations" :key="edu.id" class="card item">
          <h3>{{ edu.institution }}</h3>
          <p class="muted">
            {{ [edu.degree, edu.field].filter(Boolean).join(' · ') }}
          </p>
        </article>
      </section>

      <section class="section">
        <h2>Projects</h2>
        <EmptyState
          v-if="!portfolio.projects?.length"
          title="No projects listed"
          description="This candidate has not added portfolio projects yet."
        />
        <div v-else class="project-grid">
          <article v-for="project in portfolio.projects" :key="project.id" class="card project">
            <img
              v-if="project.imageUrl"
              :src="project.imageUrl"
              :alt="project.name"
              class="project__img"
            />
            <h3>
              {{ project.name }}
              <span v-if="project.isFeatured" class="featured">Featured</span>
            </h3>
            <p v-if="project.description">{{ project.description }}</p>
            <ul v-if="project.technologies?.length" class="chips">
              <li v-for="tech in project.technologies" :key="tech">{{ tech }}</li>
            </ul>
            <div class="links">
              <a
                v-if="safeExternalUrl(project.githubUrl)"
                :href="safeExternalUrl(project.githubUrl)"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
              </a>
              <a
                v-if="safeExternalUrl(project.demoUrl || project.url)"
                :href="safeExternalUrl(project.demoUrl || project.url)"
                target="_blank"
                rel="noopener noreferrer"
              >
                Live demo
              </a>
            </div>
          </article>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.hero {
  display: grid;
  gap: 1rem;
  padding: 1.25rem;
  margin-bottom: 1.25rem;
}

.hero__row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.identity {
  display: flex;
  gap: 0.85rem;
  align-items: flex-start;
}

.avatar {
  width: 4.5rem;
  height: 4.5rem;
  border-radius: 0.85rem;
  overflow: hidden;
  background: var(--color-navy, #0b1f3a);
  color: #fff;
  display: grid;
  place-items: center;
  font-weight: 700;
  flex-shrink: 0;
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

h1 {
  margin: 0;
  color: var(--color-navy, #0b1f3a);
}

.headline {
  margin: 0.25rem 0 0;
  font-weight: 600;
}

.meta,
.muted,
.summary {
  margin: 0.35rem 0 0;
  color: var(--color-muted);
}

.summary {
  white-space: pre-wrap;
  line-height: 1.55;
  color: var(--color-text);
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.links a {
  color: var(--color-teal-dark, #0f766e);
  font-weight: 600;
}

.section {
  margin-bottom: 1.5rem;
  display: grid;
  gap: 0.75rem;
}

.section h2 {
  margin: 0;
  color: var(--color-navy, #0b1f3a);
}

.chips {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.chips li {
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  background: var(--color-bg-accent, #eef6f8);
  color: var(--color-navy, #0b1f3a);
  font-size: 0.78rem;
  font-weight: 600;
}

.item h3,
.project h3 {
  margin: 0 0 0.35rem;
}

.featured {
  margin-left: 0.35rem;
  padding: 0.1rem 0.4rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-teal) 16%, #fff);
  color: var(--color-teal-dark, #0f766e);
  font-size: 0.7rem;
  font-weight: 700;
}

.project-grid {
  display: grid;
  gap: 0.85rem;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
}

.project {
  display: grid;
  gap: 0.55rem;
}

.project__img {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 0.5rem;
}

.actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.error-banner {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
</style>
