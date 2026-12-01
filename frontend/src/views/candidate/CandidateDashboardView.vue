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

onMounted(() => {
  void loadCompletion()
  void loadRecommendations()
})
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Candidate dashboard</h1>
      <p>Welcome back, {{ user?.name ?? 'there' }}.</p>
    </header>

    <ProfileCompletionMeter
      :completion="completion"
      :loading="loading"
      :error="error"
      @retry="loadCompletion"
    />

    <section class="recommend">
      <header class="recommend__head">
        <h2>Recommended for you</h2>
        <p>Based on your skills, experience, and location preferences.</p>
      </header>
      <p v-if="recLoading" class="muted">Loading recommendations…</p>
      <div v-else-if="insufficientProfile" class="card empty">
        <p>Add skills, experience, or preferred locations to unlock match-based recommendations.</p>
        <RouterLink to="/candidate/profile" class="btn btn-primary">Complete profile</RouterLink>
      </div>
      <p v-else-if="!recommended.length" class="muted">
        No strong matches right now. Browse jobs and keep your profile updated.
      </p>
      <div v-else class="rec-grid">
        <div v-for="listing in recommended" :key="listing.id" class="rec-item">
          <span v-if="listing.matchScore != null" class="match">{{ listing.matchScore }}% match</span>
          <ListingCard :listing="listing" />
        </div>
      </div>
    </section>

    <div class="grid">
      <RouterLink to="/candidate/profile" class="card tile">Complete profile</RouterLink>
      <RouterLink to="/candidate/portfolio" class="card tile">Portfolio</RouterLink>
      <RouterLink to="/candidate/resumes" class="card tile">Manage resumes</RouterLink>
      <RouterLink to="/candidate/applications" class="card tile">Track applications</RouterLink>
      <RouterLink to="/candidate/saved" class="card tile">Saved listings</RouterLink>
      <RouterLink to="/recently-viewed" class="card tile">Recently viewed</RouterLink>
      <RouterLink to="/jobs" class="card tile">Browse jobs</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
}
.tile {
  text-decoration: none;
  color: var(--color-heading);
  font-weight: 600;
}
.recommend {
  margin: 1.25rem 0 1.5rem;
  display: grid;
  gap: 0.75rem;
}
.recommend__head h2 {
  margin: 0;
}
.recommend__head p,
.muted {
  margin: 0.3rem 0 0;
  color: var(--color-muted);
}
.empty {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
.rec-grid {
  display: grid;
  gap: 0.85rem;
}
.rec-item {
  display: grid;
  gap: 0.35rem;
}
.match {
  justify-self: start;
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-teal) 14%, #fff);
  color: var(--color-teal-dark, #0f766e);
  font-size: 0.75rem;
  font-weight: 700;
}
</style>
