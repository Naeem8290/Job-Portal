<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import * as hiringApi from '@/api/hiringFeed'
import LoadingState from '@/components/LoadingState.vue'
import type { HiringPost } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'
import { formatEmploymentType } from '@/utils/listingFormat'
import { safeExternalUrl } from '@/utils/url'

const props = defineProps<{ slug: string }>()

const post = ref<HiringPost | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)

async function load() {
  loading.value = true
  error.value = null
  try {
    post.value = await hiringApi.fetchHiringPost(props.slug)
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
      <RouterLink :to="{ name: 'hiring-feed' }">← Hiring Feed</RouterLink>
    </p>
    <LoadingState v-if="loading" />
    <p v-else-if="error" class="error-banner">{{ error }}</p>
    <article v-else-if="post" class="stack">
      <header class="page-header">
        <h1>{{ post.title }}</h1>
        <p>
          Hiring company: <strong>{{ post.hiringCompanyName }}</strong>
        </p>
        <p class="notice">{{ post.publisherNotice }}</p>
      </header>

      <div class="card meta-grid">
        <div><span>Location</span><strong>{{ post.location }}</strong></div>
        <div v-if="post.workMode"><span>Work mode</span><strong>{{ post.workMode }}</strong></div>
        <div>
          <span>Employment</span>
          <strong>{{ formatEmploymentType(post.employmentType) }}</strong>
        </div>
        <div>
          <span>Experience</span>
          <strong>
            {{ post.experienceMin }}{{ post.experienceMax != null ? `–${post.experienceMax}` : '+' }} years
          </strong>
        </div>
        <div v-if="post.salaryMin || post.salaryMax">
          <span>Package</span>
          <strong>
            {{ post.salaryCurrency || 'INR' }}
            {{ post.salaryMin?.toLocaleString?.() ?? '—' }}
            –
            {{ post.salaryMax?.toLocaleString?.() ?? '—' }}
          </strong>
        </div>
        <div v-if="post.openings"><span>Openings</span><strong>{{ post.openings }}</strong></div>
        <div v-if="post.lastApplicationDate">
          <span>Apply by</span>
          <strong>{{ post.lastApplicationDate }}</strong>
        </div>
      </div>

      <section class="card">
        <h2>Description</h2>
        <p class="body">{{ post.description }}</p>
      </section>

      <section class="card">
        <h2>Required skills</h2>
        <p class="skills">{{ post.requiredSkills.join(' · ') }}</p>
      </section>

      <section class="card apply">
        <h2>How to apply</h2>
        <p v-if="post.applicationMethod === 'url' && safeExternalUrl(post.applicationUrl)">
          Apply on the original posting:
          <a :href="safeExternalUrl(post.applicationUrl)" target="_blank" rel="noopener noreferrer">{{ post.applicationUrl }}</a>
        </p>
        <p v-else-if="post.applicationMethod === 'email' && post.contactEmail">
          Email {{ post.contactName || 'the contact' }} at
          <a :href="`mailto:${post.contactEmail}`">{{ post.contactEmail }}</a>
          <span v-if="post.contactPhone"> · {{ post.contactPhone }}</span>
        </p>
        <p v-else-if="post.applicationInstructions" class="body">{{ post.applicationInstructions }}</p>
        <p v-else class="muted">Application details are not available for this post.</p>
      </section>
    </article>
  </div>
</template>

<style scoped>
.back {
  margin-bottom: 1rem;
}

.notice {
  color: var(--color-muted);
  font-size: 0.95rem;
}

.meta-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 1rem;
}

.meta-grid span {
  display: block;
  color: var(--color-muted);
  font-size: 0.8rem;
  margin-bottom: 0.2rem;
}

.body {
  white-space: pre-wrap;
  margin: 0;
}

.skills {
  margin: 0;
}

.muted {
  color: var(--color-muted);
}

.apply a {
  word-break: break-all;
}
</style>
