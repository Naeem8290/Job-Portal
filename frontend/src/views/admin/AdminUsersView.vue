<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import * as adminApi from '@/api/admin'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/auth'
import type { User } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const toast = useToast()
const auth = useAuthStore()
const users = ref<User[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const page = ref(1)
const lastPage = ref(1)
const roleFilter = ref('')
const statusFilter = ref('')

async function load(nextPage = 1) {
  loading.value = true
  error.value = null
  try {
    const payload = await adminApi.listUsers({
      page: nextPage,
      role: roleFilter.value || undefined,
      status: statusFilter.value || undefined,
    })
    if (Array.isArray(payload)) {
      users.value = payload
      page.value = 1
      lastPage.value = 1
    } else {
      users.value = payload.data ?? []
      page.value = payload.meta?.currentPage || nextPage
      lastPage.value = payload.meta?.lastPage || 1
    }
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function setStatus(user: User, status: string) {
  if (String(user.id) === String(auth.user?.id)) {
    toast.error('You cannot change your own account status here')
    return
  }
  try {
    await adminApi.updateUserStatus(user.id, status)
    toast.success(`User ${status}`)
    await load(page.value)
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}

watch([roleFilter, statusFilter], () => void load(1))
onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header row">
      <div>
        <h1>Users</h1>
        <p>Filter accounts and suspend or reactivate when needed. Roles are fixed by registration.</p>
      </div>
      <div class="filters">
        <label>
          Role
          <select v-model="roleFilter">
            <option value="">All</option>
            <option value="candidate">Candidate</option>
            <option value="recruiter">Recruiter</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <label>
          Status
          <select v-model="statusFilter">
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </label>
      </div>
    </header>

    <LoadingState v-if="loading" />
    <div v-else-if="error" class="error-banner">{{ error }}</div>
    <EmptyState v-else-if="!users.length" title="No users" description="No accounts match this filter." />
    <div v-else class="table-wrap card">
      <table class="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td>{{ user.name ?? '—' }}</td>
            <td>{{ user.email }}</td>
            <td>{{ user.role }}</td>
            <td><StatusBadge :status="user.status" /></td>
            <td class="actions">
              <button
                type="button"
                class="btn btn-ghost"
                :disabled="user.status === 'active'"
                @click="setStatus(user, 'active')"
              >
                Activate
              </button>
              <button
                type="button"
                class="btn btn-danger"
                :disabled="user.status === 'suspended' || String(user.id) === String(auth.user?.id)"
                @click="setStatus(user, 'suspended')"
              >
                Suspend
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <PaginationBar :page="page" :last-page="lastPage" @change="(p) => load(p)" />
    </div>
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
.actions {
  display: flex;
  gap: 0.35rem;
  flex-wrap: wrap;
}
</style>
