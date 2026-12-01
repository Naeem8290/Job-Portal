<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import * as adminApi from '@/api/admin'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import { lastPageFromMeta, normalizeList, pageFromMeta } from '@/utils/pagination'
import type { AuditLog } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const logs = ref<AuditLog[]>([])
const page = ref(1)
const lastPage = ref(1)
const loading = ref(false)
const error = ref<string | null>(null)
const actionPrefix = ref('admin')
const entityType = ref('all')

async function load() {
  loading.value = true
  error.value = null
  try {
    const payload = await adminApi.fetchAuditLogs({
      page: page.value,
      actionPrefix: actionPrefix.value || undefined,
      entityType: entityType.value,
    })
    const normalized = normalizeList(payload)
    logs.value = normalized.items
    page.value = pageFromMeta(normalized.meta, page.value)
    lastPage.value = lastPageFromMeta(normalized.meta, 1)
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

watch([actionPrefix, entityType], () => {
  page.value = 1
  void load()
})
onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header row">
      <div>
        <h1>Audit log</h1>
        <p>Admin moderation and user-management actions (reuses audit_logs).</p>
      </div>
      <div class="filters">
        <label>
          Scope
          <select v-model="actionPrefix">
            <option value="admin">Admin actions</option>
            <option value="">All actions</option>
            <option value="report">Reports</option>
            <option value="recruiter">Recruiter</option>
          </select>
        </label>
        <label>
          Entity
          <select v-model="entityType">
            <option value="all">All</option>
            <option value="company">Company</option>
            <option value="listing">Listing</option>
            <option value="report">Report</option>
            <option value="user">User</option>
          </select>
        </label>
      </div>
    </header>

    <LoadingState v-if="loading" />
    <div v-else-if="error" class="error-banner">{{ error }}</div>
    <EmptyState
      v-else-if="!logs.length"
      title="No audit entries"
      description="No actions match this filter."
    />
    <div v-else class="table-wrap card">
      <table class="data-table">
        <thead>
          <tr>
            <th>When</th>
            <th>Action</th>
            <th>Actor</th>
            <th>Target</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="log in logs" :key="log.id">
            <td>{{ log.createdAt ?? '—' }}</td>
            <td>{{ log.action }}</td>
            <td>{{ log.actor ?? '—' }}</td>
            <td>{{ log.target ?? '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <PaginationBar
      :page="page"
      :last-page="lastPage"
      @change="
        (p) => {
          page = p
          load()
        }
      "
    />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}
.filters {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.filters label {
  display: grid;
  gap: 0.25rem;
  font-size: 0.85rem;
}
</style>
