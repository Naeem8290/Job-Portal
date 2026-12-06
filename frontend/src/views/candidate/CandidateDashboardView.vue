<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import * as candidateApi from '@/api/candidate'
import ProfileCompletionMeter from '@/components/ProfileCompletionMeter.vue'
import ListingCard from '@/components/ListingCard.vue'
import type { Listing, ProfileCompletion } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const { user } = storeToRefs(useAuthStore())
const completion = ref<ProfileCompletion | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
const recommended = ref<Array<Listing & { matchScore?: number }>>([])
const recLoading = ref(false)
const insufficientProfile = ref(false)

async function loadCompletion() {
  loading.value = true
  error.value = null
  try {
    completion.value = await candidateApi.getProfileCompletion()
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Unable to load profile completion')
    completion.value = null
  } finally {
    loading.value = false
  }
}

async function loadRecommendations() {
  recLoading.value = true
  try {
    const payload = await candidateApi.fetchRecommendations(6)
    recommended.value = payload.data || []
    insufficientProfile.value = Boolean(payload.insufficientProfile)
  } catch {
    recommended.value = []
  } finally {
    recLoading.value = false
  }
}

const quickLinks = [
  { to: '/candidate/profile', label: 'Complete profile', meta: 'Skills & preferences' },
  { to: '/candidate/applications', label: 'Applications', meta: 'Status & interviews' },
  { to: '/candidate/resumes', label: 'Resumes', meta: 'Upload & manage' },
  { to: '/candidate/portfolio', label: 'Portfolio', meta: 'Projects & links' },
  { to: '/candidate/saved', label: 'Saved listings', meta: 'Bookmarked roles' },
  { to: '/recently-viewed', label: 'Recently viewed', meta: 'Browsing history' },
  { to: '/jobs', label: 'Browse jobs', meta: 'All open roles' },
]

onMounted(() => {
  void loadCompletion()
  void loadRecommendations()
})
</script>

<template>
  <div class="container page">
    <header class="page-header dash-head">
      <div>
        <h1>Candidate dashboard</h1>
        <p>{{ user?.name ? `${user.name} · Profile readiness and matched roles` : 'Profile readiness and matched roles' }}</p>
      </div>
      <RouterLink to="/jobs" class="btn btn-primary">Browse jobs</RouterLink>
    </header>

    <div class="dash-layout">
      <div class="dash-main">
        <ProfileCompletionMeter
          :completion="completion"
          :loading="loading"
          :error="error"
          @retry="loadCompletion"
        />

        <section class="recommend" aria-labelledby="recommend-heading">
          <header class="recommend__head">
            <div>
              <h2 id="recommend-heading">Recommended roles</h2>
              <p>Matched against your skills, experience, and location preferences</p>
            </div>
            <span v-if="!recLoading && recommended.length" class="count-tag">
              {{ recommended.length }} {{ recommended.length === 1 ? 'role' : 'roles' }}
            </span>
          </header>

          <p v-if="recLoading" class="muted">Loading recommendations…</p>
          <div v-else-if="insufficientProfile" class="card empty">
            <p>Add skills, experience, or preferred locations to unlock match-based recommendations</p>
            <RouterLink to="/candidate/profile" class="btn btn-primary">Complete profile</RouterLink>
          </div>
          <div v-else-if="!recommended.length" class="card empty">
            <p>No strong matches right now. Browse open jobs and keep your profile updated</p>
            <RouterLink to="/jobs" class="btn btn-ghost">Explore open jobs</RouterLink>
          </div>
          <div v-else class="rec-grid">
            <ListingCard v-for="listing in recommended" :key="listing.id" :listing="listing" />
          </div>
        </section>
      </div>

      <aside class="dash-rail" aria-label="Workspace shortcuts">
        <section class="card rail-card">
          <h2 class="rail-title">Workspace</h2>
          <nav class="rail-nav">
            <RouterLink v-for="item in quickLinks" :key="item.to" :to="item.to" class="rail-link">
              <span class="rail-link__text">
                <span class="rail-link__label">{{ item.label }}</span>
                <span class="rail-link__meta">{{ item.meta }}</span>
              </span>
              <svg class="rail-link__arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </RouterLink>
          </nav>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.dash-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.dash-layout {
  display: grid;
  gap: 1.5rem;
  align-items: start;
}

@media (min-width: 960px) {
  .dash-layout {
    grid-template-columns: minmax(0, 1fr) 280px;
  }
}

.dash-main {
  min-width: 0;
}

.recommend {
  display: grid;
  gap: 1rem;
}

.recommend__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
}

.recommend__head h2 {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 500;
}

.recommend__head p,
.muted {
  margin: 0.25rem 0 0;
  color: var(--color-secondary);
  font-size: var(--text-sm);
}

.count-tag {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xs);
  color: var(--color-muted);
  white-space: nowrap;
}

.empty {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}

.empty p {
  margin: 0;
  color: var(--color-secondary);
  font-size: var(--text-sm);
}

.rec-grid {
  display: grid;
  gap: 0.75rem;
}

.rail-card {
  padding: 1rem;
}

.rail-title {
  margin: 0 0 0.75rem;
  padding-inline: 0.5rem;
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--color-secondary);
}

.rail-nav {
  display: grid;
  gap: 0.25rem;
}

.rail-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.5rem;
  border-radius: var(--radius-md);
  text-decoration: none;
  color: var(--color-heading);
  transition: background-color 150ms var(--ease-out);
}

.rail-link:hover {
  background: var(--color-surface-raised);
}

.rail-link:focus-visible {
  outline: 2px solid var(--color-teal);
  outline-offset: 2px;
}

.rail-link__text {
  display: grid;
  gap: 0.125rem;
  min-width: 0;
}

.rail-link__label {
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--color-heading);
}

.rail-link__meta {
  font-size: var(--text-xs);
  color: var(--color-muted);
}

.rail-link__arrow {
  color: var(--color-muted);
  flex-shrink: 0;
}
</style>
