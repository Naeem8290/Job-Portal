<script setup lang="ts">
import { onMounted, ref } from 'vue'
import * as recruiterApi from '@/api/recruiter'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import type { CandidateProfile } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const candidates = ref<CandidateProfile[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const search = ref('')

async function load() {
  loading.value = true
  error.value = null
  try {
    const payload = await recruiterApi.discoverCandidates({ search: search.value || undefined })
    candidates.value = Array.isArray(payload) ? payload : payload.data ?? []
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Discover candidates</h1>
      <p>Search profiles by skills, location, and experience.</p>
    </header>

    <form class="card form-grid" @submit.prevent="load">
      <label>Search<input v-model="search" type="search" placeholder="Skill, headline, location…" /></label>
      <button type="submit" class="btn btn-primary">Search</button>
    </form>

    <LoadingState v-if="loading" />
    <div v-else-if="error" class="error-banner">{{ error }}</div>
    <EmptyState v-else-if="!candidates.length" title="No matches" description="Try a different search term." />
    <div v-else class="stack">
      <article v-for="candidate in candidates" :key="candidate.id ?? candidate.user?.email" class="card">
        <h3>{{ candidate.user?.name ?? candidate.headline ?? 'Candidate' }}</h3>
        <p>{{ candidate.headline }}</p>
        <p class="muted">{{ candidate.location }}</p>
      </article>
    </div>
  </div>
</template>

<style scoped>
h3 { margin: 0 0 0.35rem; }
.muted { color: var(--color-muted); margin: 0; }
</style>
