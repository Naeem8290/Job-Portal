<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import * as hiringApi from '@/api/hiringFeed'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import type { HiringPost } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const props = defineProps<{ id: string }>()

const publisher = ref<{
  id: number | string
  name: string
  gender?: 'male' | 'female' | 'other'
  avatarUrl?: string
} | null>(null)
const posts = ref<HiringPost[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const page = ref(1)
const lastPage = ref(1)

async function load(nextPage = 1) {
  loading.value = true
  error.value = null
  try {
    const res = await hiringApi.fetchHiringPublisher(props.id, { page: nextPage })
    publisher.value = res.publisher
    posts.value = res.data ?? []
    page.value = res.meta?.currentPage ?? nextPage
    lastPage.value = res.meta?.lastPage ?? 1
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

watch(
  () => props.id,
  () => void load(1),
)

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <p class="back">
      <RouterLink :to="{ name: 'hiring-feed' }">← Hiring Feed</RouterLink>
    </p>

    <LoadingState v-if="loading" />
    <p v-else-if="error" class="error-banner">{{ error }}</p>
    <template v-else-if="publisher">
      <header class="profile card">
        <UserAvatar
          :name="publisher.name"
          :gender="publisher.gender"
          :avatar-url="publisher.avatarUrl"
          size="lg"
        />
        <div>
          <h1>{{ publisher.name }}</h1>
          <p>Hiring Feed publisher — third-party announcements, not verified employers.</p>
        </div>
      </header>

      <h2 class="section-title">Published posts</h2>
      <EmptyState
        v-if="!posts.length"
        title="No published posts"
        message="This publisher has no active hiring posts right now."
      />
      <div v-else class="stack">
        <article v-for="post in posts" :key="post.id" class="card">
          <h3>{{ post.title }}</h3>
          <p class="company">{{ post.hiringCompanyName }}</p>
          <p class="tags">
            <span>{{ post.location }}</span>
            <span v-if="post.workMode">{{ post.workMode }}</span>
            <span>{{ post.employmentType.replace(/_/g, ' ') }}</span>
          </p>
          <RouterLink class="btn btn-ghost" :to="{ name: 'hiring-feed' }">View in feed</RouterLink>
        </article>
        <PaginationBar :page="page" :last-page="lastPage" @change="load" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.back {
  margin-bottom: 1rem;
}

.profile {
  display: flex;
  gap: 1rem;
  align-items: center;
  margin-bottom: 1.5rem;
}

.profile h1 {
  margin: 0 0 0.25rem;
  font-size: 1.6rem;
}

.profile p {
  margin: 0;
  color: var(--color-muted);
}

.section-title {
  margin: 0 0 0.75rem;
  font-size: 1.15rem;
}

.company {
  margin: 0.25rem 0 0.5rem;
  color: var(--color-teal-dark);
  font-weight: 600;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0 0 0.75rem;
}

.tags span {
  background: var(--color-bg-accent);
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  font-size: 0.85rem;
  color: var(--color-muted);
}

h3 {
  margin: 0;
  font-size: 1.1rem;
}
</style>
