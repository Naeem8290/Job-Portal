<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import * as hiringApi from '@/api/hiringFeed'
import LoadingState from '@/components/LoadingState.vue'
import type { HiringPostAnalytics } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const route = useRoute()
const loading = ref(false)
const error = ref<string | null>(null)
const analytics = ref<HiringPostAnalytics | null>(null)
const range = reactive({
  from: '',
  to: '',
})

async function load() {
  loading.value = true
  error.value = null
  try {
    analytics.value = await hiringApi.fetchHiringPostAnalytics(String(route.params.id), {
      from: range.from || undefined,
      to: range.to || undefined,
    })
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
    <p class="back">
      <RouterLink :to="{ name: 'hiring-feed-manage' }">← My posts</RouterLink>
    </p>
    <header class="page-header">
      <h1>Post analytics</h1>
      <p v-if="analytics">{{ analytics.title }}</p>
    </header>

    <form class="card filters" @submit.prevent="load">
      <label>From <input v-model="range.from" type="date" /></label>
      <label>To <input v-model="range.to" type="date" /></label>
      <button type="submit" class="btn btn-primary">Apply</button>
    </form>

    <LoadingState v-if="loading" />
    <p v-else-if="error" class="error-banner">{{ error }}</p>
    <div v-else-if="analytics" class="stack">
      <p class="muted">
        Period {{ analytics.from }} → {{ analytics.to }}. CTR = contact clicks ÷ views × 100.
      </p>
      <div class="grid">
        <div class="card metric"><span>Views</span><strong>{{ analytics.period.views }}</strong></div>
        <div class="card metric">
          <span>Unique viewers</span><strong>{{ analytics.period.uniqueViewers }}</strong>
        </div>
        <div class="card metric"><span>Likes (period)</span><strong>{{ analytics.period.likes }}</strong></div>
        <div class="card metric">
          <span>Comments (period)</span><strong>{{ analytics.period.comments }}</strong>
        </div>
        <div class="card metric"><span>Saves (period)</span><strong>{{ analytics.period.saves }}</strong></div>
        <div class="card metric"><span>Shares</span><strong>{{ analytics.period.shares }}</strong></div>
        <div class="card metric">
          <span>Contact clicks</span><strong>{{ analytics.period.contactClicks }}</strong>
        </div>
        <div class="card metric">
          <span>CTR</span><strong>{{ analytics.period.clickThroughRate }}%</strong>
        </div>
      </div>
      <div class="card">
        <h2>Current totals</h2>
        <p>
          Likes {{ analytics.currentTotals.likeCount }} · Comments
          {{ analytics.currentTotals.commentCount }} · Saves {{ analytics.currentTotals.saveCount }}
        </p>
        <p v-if="analytics.notes?.shares" class="muted">{{ analytics.notes.shares }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.back {
  margin-bottom: 1rem;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: end;
  margin-bottom: 1rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 0.75rem;
}

.metric span {
  display: block;
  color: var(--color-muted);
  font-size: 0.85rem;
}

.metric strong {
  font-size: 1.4rem;
  color: var(--color-heading);
}

.muted {
  color: var(--color-muted);
}

h2 {
  margin: 0 0 0.5rem;
  font-size: 1.1rem;
}
</style>
