<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import * as adminApi from '@/api/admin'
import LoadingState from '@/components/LoadingState.vue'
import { getApiErrorMessage } from '@/utils/errors'

const loading = ref(false)
const error = ref<string | null>(null)
const stats = ref<{
  pendingCompanies: number
  openReports: number
  underReviewReports: number
  suspendedUsers: number
  publishedListings: number
} | null>(null)

async function load() {
  loading.value = true
  error.value = null
  try {
    stats.value = await adminApi.fetchAdminDashboard()
  } catch (err) {
    error.value = getApiErrorMessage(err)
    stats.value = null
  } finally {
    loading.value = false
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Admin console</h1>
      <p>Pending work and platform health at a glance.</p>
    </header>

    <LoadingState v-if="loading" label="Loading dashboard…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <div v-else-if="stats" class="stats">
      <RouterLink to="/admin/companies" class="card tile">
        <strong>{{ stats.pendingCompanies }}</strong>
        <span>Pending company verifications</span>
      </RouterLink>
      <RouterLink to="/admin/reports" class="card tile">
        <strong>{{ stats.openReports }}</strong>
        <span>Open reports</span>
      </RouterLink>
      <RouterLink to="/admin/reports" class="card tile">
        <strong>{{ stats.underReviewReports }}</strong>
        <span>Reports under review</span>
      </RouterLink>
      <RouterLink to="/admin/users" class="card tile">
        <strong>{{ stats.suspendedUsers }}</strong>
        <span>Suspended users</span>
      </RouterLink>
      <div class="card tile static">
        <strong>{{ stats.publishedListings }}</strong>
        <span>Published listings</span>
      </div>
      <RouterLink to="/admin/audit" class="card tile">
        <strong>Audit</strong>
        <span>Admin action history</span>
      </RouterLink>
    </div>
  </div>
</template>

<style scoped>
.stats {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
}
.tile {
  text-decoration: none;
  color: var(--color-heading);
  display: grid;
  gap: 0.35rem;
}
.tile strong {
  font-size: 1.6rem;
  color: var(--color-teal-dark, #0f766e);
}
.static {
  cursor: default;
}
.error-banner {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
</style>
