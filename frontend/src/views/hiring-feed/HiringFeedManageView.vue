<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import * as hiringApi from '@/api/hiringFeed'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import { useToast } from 'vue-toastification'
import type { HiringPost } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const toast = useToast()
const posts = ref<HiringPost[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const page = ref(1)
const lastPage = ref(1)
const busyId = ref<string | null>(null)

async function load(nextPage = 1) {
  loading.value = true
  error.value = null
  try {
    const res = await hiringApi.fetchMyHiringPosts({ page: nextPage })
    posts.value = res.data ?? []
    page.value = res.meta?.currentPage ?? nextPage
    lastPage.value = res.meta?.lastPage ?? 1
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function submit(post: HiringPost) {
  busyId.value = String(post.id)
  try {
    await hiringApi.submitHiringPost(post.id)
    toast.success('Submitted for admin approval')
    await load(page.value)
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busyId.value = null
  }
}

async function close(post: HiringPost) {
  if (!window.confirm('Close this published post?')) return
  busyId.value = String(post.id)
  try {
    await hiringApi.closeHiringPost(post.id)
    toast.success('Post closed')
    await load(page.value)
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busyId.value = null
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header row">
      <div>
        <h1>Hiring Feed posts</h1>
        <p>Create third-party hiring announcements. New posts require admin approval before they go public.</p>
      </div>
      <RouterLink class="btn btn-primary" :to="{ name: 'hiring-feed-create' }">New post</RouterLink>
    </header>

    <LoadingState v-if="loading" />
    <p v-else-if="error" class="error-banner">{{ error }}</p>
    <EmptyState
      v-else-if="!posts.length"
      title="No posts yet"
      message="Create a draft and submit it for approval."
    />
    <div v-else class="stack">
      <article v-for="post in posts" :key="post.id" class="card post">
        <div>
          <h2>{{ post.title }}</h2>
          <p class="muted">{{ post.hiringCompanyName }} · {{ post.location }}</p>
          <StatusBadge :status="post.status.replace('_', ' ')" />
          <p v-if="post.rejectionReason" class="error-banner reason">{{ post.rejectionReason }}</p>
        </div>
        <div class="actions">
          <RouterLink
            v-if="['draft', 'rejected', 'pending_approval'].includes(post.status)"
            class="btn btn-ghost"
            :to="{ name: 'hiring-feed-edit', params: { id: post.id } }"
          >
            Edit
          </RouterLink>
          <button
            v-if="['draft', 'rejected'].includes(post.status)"
            type="button"
            class="btn btn-primary"
            :disabled="busyId === String(post.id)"
            @click="submit(post)"
          >
            Submit
          </button>
          <button
            v-if="post.status === 'published'"
            type="button"
            class="btn btn-ghost"
            :disabled="busyId === String(post.id)"
            @click="close(post)"
          >
            Close
          </button>
          <RouterLink
            v-if="post.status === 'published'"
            class="btn btn-ghost"
            :to="{ name: 'hiring-feed', query: { post: post.slug } }"
          >
            View public
          </RouterLink>
          <RouterLink
            class="btn btn-ghost"
            :to="{ name: 'hiring-feed-analytics', params: { id: post.id } }"
          >
            Analytics
          </RouterLink>
        </div>
      </article>
      <PaginationBar :page="page" :last-page="lastPage" @change="load" />
    </div>
  </div>
</template>

<style scoped>
.row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
  flex-wrap: wrap;
}

.post {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.post h2 {
  margin: 0 0 0.35rem;
  font-size: 1.15rem;
}

.muted {
  color: var(--color-muted);
  margin: 0 0 0.5rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: flex-start;
}

.reason {
  margin-top: 0.75rem;
}
</style>
