<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import * as recruiterApi from '@/api/recruiter'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useToast } from 'vue-toastification'
import type { TeamMember } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const toast = useToast()
const members = ref<TeamMember[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const invite = reactive({ email: '', role: 'recruiter' })

async function load() {
  loading.value = true
  error.value = null
  try {
    members.value = await recruiterApi.listMembers()
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function add() {
  try {
    await recruiterApi.addMember(invite)
    invite.email = ''
    toast.success('Member invited')
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}

async function remove(id: number | string) {
  try {
    await recruiterApi.removeMember(id)
    toast.success('Member removed')
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Team</h1>
      <p>Invite colleagues to help manage listings and applicants.</p>
    </header>

    <form class="card form-grid" @submit.prevent="add">
      <label>Email<input v-model="invite.email" type="email" required /></label>
      <label>Role<input v-model="invite.role" /></label>
      <button type="submit" class="btn btn-primary">Invite member</button>
    </form>

    <LoadingState v-if="loading" />
    <div v-else-if="error" class="error-banner">{{ error }}</div>
    <EmptyState
      v-else-if="!members.length"
      title="No team members"
      description="Invite your first teammate above."
    />
    <ul v-else class="card stack list">
      <li v-for="member in members" :key="member.id" class="row">
        <span>{{ member.name ?? member.email }} · {{ member.role }}</span>
        <button type="button" class="btn btn-ghost" @click="remove(member.id)">Remove</button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.list {
  list-style: none;
  margin: 1rem 0 0;
}
.row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}
</style>
