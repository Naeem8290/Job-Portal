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
    <header class="page-header dash-head">
      <div>
        <h1>Admin console</h1>
        <p>Moderation queues and platform health</p>
      </div>
      <RouterLink to="/admin/audit" class="btn btn-ghost">View audit log</RouterLink>
    </header>

    <LoadingState v-if="loading" label="Loading dashboard…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <div v-else-if="stats" class="admin-sections">
      <section aria-label="Platform metrics" class="stats">
        <RouterLink to="/admin/companies" class="card stat-card stat-card--link">
          <span class="stat-label">Pending company verifications</span>
          <strong class="stat-value" :class="{ 'stat-value--accent': stats.pendingCompanies > 0 }">
            {{ stats.pendingCompanies }}
          </strong>
          <span class="stat-meta">Review queue</span>
        </RouterLink>

        <RouterLink to="/admin/reports" class="card stat-card stat-card--link">
          <span class="stat-label">Open reports</span>
          <strong class="stat-value" :class="{ 'stat-value--accent': stats.openReports > 0 }">
            {{ stats.openReports }}
          </strong>
          <span class="stat-meta">Needs triage</span>
        </RouterLink>

        <RouterLink to="/admin/reports" class="card stat-card stat-card--link">
          <span class="stat-label">Reports under review</span>
          <strong class="stat-value">{{ stats.underReviewReports }}</strong>
          <span class="stat-meta">In progress</span>
        </RouterLink>

        <RouterLink to="/admin/users" class="card stat-card stat-card--link">
          <span class="stat-label">Suspended users</span>
          <strong class="stat-value">{{ stats.suspendedUsers }}</strong>
          <span class="stat-meta">Account status</span>
        </RouterLink>

        <div class="card stat-card">
          <span class="stat-label">Published listings</span>
          <strong class="stat-value">{{ stats.publishedListings }}</strong>
          <span class="stat-meta">Live on portal</span>
        </div>
      </section>

      <RouterLink to="/admin/audit" class="card audit-row">
        <div>
          <h2>Admin action history</h2>
          <p>Inspect moderation decisions, company approvals, and account changes</p>
        </div>
        <span class="audit-row__cta">
          <span>Open audit log</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
      </RouterLink>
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

.admin-sections {
  display: grid;
  gap: 1.5rem;
}

.stats {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
}

.stat-card {
  display: grid;
  gap: 0.5rem;
  align-content: space-between;
  color: var(--color-heading);
  text-decoration: none;
  transition: border-color 150ms var(--ease-out);
}

.stat-card--link:hover {
  border-color: var(--color-border-strong);
}

.stat-card--link:focus-visible,
.audit-row:focus-visible {
  outline: 2px solid var(--color-teal);
  outline-offset: 2px;
}

.stat-label {
  font-size: var(--text-sm);
  color: var(--color-secondary);
}

.stat-value {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 1.75rem;
  font-weight: 500;
  line-height: 1.1;
  letter-spacing: var(--tracking-tight);
  color: var(--color-heading);
}

.stat-value--accent {
  color: var(--color-teal-dark);
}

.stat-meta {
  font-size: var(--text-xs);
  color: var(--color-muted);
}

.audit-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  text-decoration: none;
  color: var(--color-heading);
  transition: border-color 150ms var(--ease-out);
}

.audit-row:hover {
  border-color: var(--color-border-strong);
}

.audit-row h2 {
  margin: 0 0 0.25rem;
  font-size: var(--text-base);
  font-weight: 500;
}

.audit-row p {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--color-secondary);
}

.audit-row__cta {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--color-teal-dark);
}

.error-banner {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
</style>
