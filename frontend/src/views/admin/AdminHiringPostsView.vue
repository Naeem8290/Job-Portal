<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import * as hiringApi from '@/api/hiringFeed'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import { useToast } from 'vue-toastification'
import type { HiringPost } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'
import { formatEmploymentType } from '@/utils/listingFormat'
import { safeExternalUrl } from '@/utils/url'

const toast = useToast()
const posts = ref<HiringPost[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const statusFilter = ref('pending_approval')
const page = ref(1)
const lastPage = ref(1)
const busyId = ref<string | null>(null)
const reasons = ref<Record<string, string>>({})

async function load(nextPage = 1) {
  loading.value = true
  error.value = null
  try {
    const res = await hiringApi.fetchAdminHiringPosts({
      page: nextPage,
      status: statusFilter.value,
    })
    posts.value = res.data ?? []
    page.value = res.meta?.currentPage ?? nextPage
    lastPage.value = res.meta?.lastPage ?? 1
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function approve(post: HiringPost) {
  if (!window.confirm(`Approve “${post.title}”?`)) return
  busyId.value = String(post.id)
  try {
    await hiringApi.approveHiringPost(post.id)
    toast.success('Post approved')
    await load(page.value)
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busyId.value = null
  }
}

async function reject(post: HiringPost) {
  const reason = (reasons.value[String(post.id)] || '').trim()
  if (!reason) {
    toast.error('Add a rejection reason')
    return
  }
  busyId.value = String(post.id)
  try {
    await hiringApi.rejectHiringPost(post.id, reason)
    toast.success('Post rejected')
    await load(page.value)
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busyId.value = null
  }
}

watch(statusFilter, () => void load(1))
onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Hiring Feed moderation</h1>
      <p>Review third-party hiring announcements before they appear publicly.</p>
    </header>

    <label class="filter">
      Status
      <select v-model="statusFilter">
        <option value="pending_approval">Pending approval</option>
        <option value="published">Published</option>
        <option value="rejected">Rejected</option>
        <option value="draft">Draft</option>
        <option value="closed">Closed</option>
        <option value="all">All</option>
      </select>
    </label>

    <LoadingState v-if="loading" />
    <p v-else-if="error" class="error-banner">{{ error }}</p>
    <EmptyState v-else-if="!posts.length" title="No posts" message="Nothing to review for this filter." />
    <div v-else class="stack">
      <article v-for="post in posts" :key="post.id" class="card">
        <div class="head">
          <h2>{{ post.title }}</h2>
          <StatusBadge :status="post.status.replace('_', ' ')" />
        </div>
        <p class="muted">
          Hiring company: <strong>{{ post.hiringCompanyName }}</strong>
          <span v-if="post.creator"> · Posted by {{ post.creator.name || post.creator.email }}</span>
        </p>
        <p class="muted">{{ post.location }} · {{ formatEmploymentType(post.employmentType) }}</p>
        <p class="desc">{{ post.description.slice(0, 280) }}{{ post.description.length > 280 ? '…' : '' }}</p>
        <p class="skills">Skills: {{ post.requiredSkills.join(', ') }}</p>
        <p v-if="safeExternalUrl(post.applicationUrl)">
          URL:
          <a :href="safeExternalUrl(post.applicationUrl)" target="_blank" rel="noopener noreferrer">{{ post.applicationUrl }}</a>
        </p>

        <div v-if="post.status === 'pending_approval'" class="actions">
          <button
            type="button"
            class="btn btn-primary"
            :disabled="busyId === String(post.id)"
            @click="approve(post)"
          >
            Approve
          </button>
          <label class="reason">
            Rejection reason
            <input v-model="reasons[String(post.id)]" type="text" placeholder="Why is this rejected?" />
          </label>
          <button
            type="button"
            class="btn btn-danger"
            :disabled="busyId === String(post.id)"
            @click="reject(post)"
          >
            Reject
          </button>
        </div>
        <p v-if="post.rejectionReason" class="error-banner">{{ post.rejectionReason }}</p>
      </article>
      <PaginationBar :page="page" :last-page="lastPage" @change="load" />
    </div>
  </div>
</template>

<style scoped>
.filter {
  max-width: 240px;
  margin-bottom: 1rem;
}

.head {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  align-items: flex-start;
}

.head h2 {
  margin: 0;
  font-size: 1.2rem;
}

.muted {
  color: var(--color-muted);
  margin: 0.35rem 0;
}

.desc,
.skills {
  margin: 0.5rem 0;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: end;
  margin-top: 0.75rem;
}

.reason {
  flex: 1 1 220px;
}
</style>
