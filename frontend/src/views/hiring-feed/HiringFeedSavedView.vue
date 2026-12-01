<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import * as hiringApi from '@/api/hiringFeed'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import type { HiringPost } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const posts = ref<HiringPost[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const page = ref(1)
const lastPage = ref(1)

async function load(nextPage = 1) {
  loading.value = true
  error.value = null
  try {
    const res = await hiringApi.fetchSavedHiringPosts({ page: nextPage })
    posts.value = res.data ?? []
    page.value = res.meta?.currentPage ?? nextPage
    lastPage.value = res.meta?.lastPage ?? 1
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
      <h1>Saved Hiring Feed posts</h1>
      <p>Posts you saved from the public Hiring Feed.</p>
    </header>

    <LoadingState v-if="loading" />
    <p v-else-if="error" class="error-banner">{{ error }}</p>
    <EmptyState
      v-else-if="!posts.length"
      title="No saved posts"
      message="Save posts from the Hiring Feed to find them here."
    />
    <div v-else class="stack">
      <article v-for="post in posts" :key="post.id" class="card">
        <h2>{{ post.title }}</h2>
        <p class="company">{{ post.hiringCompanyName }}</p>
        <p class="muted">{{ post.location }}</p>
        <RouterLink
          class="btn btn-ghost"
          :to="{ name: 'hiring-feed', query: { post: post.slug } }"
        >
          Open in feed
        </RouterLink>
      </article>
      <PaginationBar :page="page" :last-page="lastPage" @change="load" />
    </div>
  </div>
</template>

<style scoped>
h2 {
  margin: 0 0 0.25rem;
  font-size: 1.15rem;
}

.company {
  margin: 0 0 0.35rem;
  color: var(--color-teal-dark);
  font-weight: 600;
}

.muted {
  color: var(--color-muted);
  margin: 0 0 0.75rem;
}
</style>
