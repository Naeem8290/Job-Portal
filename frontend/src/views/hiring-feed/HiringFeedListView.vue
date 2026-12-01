<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import * as hiringApi from '@/api/hiringFeed'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import HiringPostEngagement from '@/components/HiringPostEngagement.vue'
import { useAuthStore } from '@/stores/auth'
import type { HiringPost } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'
import {
  formatEmploymentType,
  formatExperienceRange,
  formatSalaryPackage,
} from '@/utils/listingFormat'
import { safeExternalUrl } from '@/utils/url'

const auth = useAuthStore()
const { isAuthenticated } = storeToRefs(auth)
const router = useRouter()
const route = useRoute()

const posts = ref<HiringPost[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const page = ref(1)
const lastPage = ref(1)
const total = ref(0)
const expanded = ref<Record<string, boolean>>({})

const filters = reactive({
  q: '',
  location: '',
  employmentType: '',
  workMode: '',
  experienceMin: '',
})

function experienceLabel(post: HiringPost) {
  return formatExperienceRange(post.experienceMin, post.experienceMax)
}

function packageLabel(post: HiringPost) {
  return formatSalaryPackage(post.salaryMin, post.salaryMax, post.salaryCurrency)
}

function employmentLabel(type: string) {
  return formatEmploymentType(type)
}

function toggle(id: string | number) {
  const key = String(id)
  expanded.value[key] = !expanded.value[key]
}

function patchPost(id: string | number, patch: Partial<HiringPost>) {
  const idx = posts.value.findIndex((p) => String(p.id) === String(id))
  const current = idx >= 0 ? posts.value[idx] : undefined
  if (current) posts.value[idx] = { ...current, ...patch }
}

async function onContact(postId: string | number) {
  try {
    await hiringApi.trackHiringContactClick(postId)
  } catch {
    // non-blocking
  }
}

function openPublisher(post: HiringPost) {
  if (!post.publisher?.id) return
  if (!isAuthenticated.value) {
    void router.push({
      name: 'login',
      query: { redirect: `/hiring-feed/publishers/${post.publisher.id}` },
    })
    return
  }
  void router.push({ name: 'hiring-feed-publisher', params: { id: String(post.publisher.id) } })
}

async function load(nextPage = 1) {
  loading.value = true
  error.value = null
  try {
    const res = await hiringApi.fetchHiringFeed({
      page: nextPage,
      q: filters.q || undefined,
      location: filters.location || undefined,
      employmentType: filters.employmentType || undefined,
      workMode: filters.workMode || undefined,
      experienceMin: filters.experienceMin || undefined,
    })
    posts.value = res.data ?? []
    page.value = res.meta?.currentPage ?? nextPage
    lastPage.value = res.meta?.lastPage ?? 1
    total.value = res.meta?.total ?? posts.value.length
    const focusSlug = typeof route.query.post === 'string' ? route.query.post : ''
    if (focusSlug) {
      const match = posts.value.find((p) => p.slug === focusSlug)
      if (match) expanded.value[String(match.id)] = true
    }
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

function apply() {
  void load(1)
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Hiring Feed</h1>
      <p>
        Community hiring announcements for opportunities at other companies. These are not
        verified employer listings on this portal.
      </p>
    </header>

    <form class="filters card" @submit.prevent="apply">
      <label>
        Keyword
        <input v-model="filters.q" type="search" placeholder="Title, company, skill…" />
      </label>
      <label>
        Location
        <input v-model="filters.location" type="text" placeholder="City or state" />
      </label>
      <label>
        Employment type
        <select v-model="filters.employmentType">
          <option value="">Any</option>
          <option value="full_time">Full time</option>
          <option value="part_time">Part time</option>
          <option value="contract">Contract</option>
          <option value="internship">Internship</option>
          <option value="freelance">Freelance</option>
        </select>
      </label>
      <label>
        Work mode
        <select v-model="filters.workMode">
          <option value="">Any</option>
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
          <option value="onsite">Onsite</option>
        </select>
      </label>
      <label>
        Exp min
        <input v-model="filters.experienceMin" type="number" min="0" />
      </label>
      <button type="submit" class="btn btn-primary">Search</button>
    </form>

    <p v-if="!loading" class="meta">{{ total }} result{{ total === 1 ? '' : 's' }}</p>
    <LoadingState v-if="loading" />
    <p v-else-if="error" class="error-banner">{{ error }}</p>
    <EmptyState v-else-if="!posts.length" title="No hiring posts yet" message="Check back soon for new announcements." />
    <div v-else class="stack">
      <article v-for="post in posts" :key="post.id" class="card post-card">
        <button
          v-if="post.publisher"
          type="button"
          class="publisher"
          @click="openPublisher(post)"
        >
          <UserAvatar
            :name="post.publisher.name"
            :gender="post.publisher.gender"
            :avatar-url="post.publisher.avatarUrl"
            size="md"
          />
          <span class="publisher-name">{{ post.publisher.name }}</span>
        </button>
        <p v-else class="publisher-name muted">Hiring Feed</p>

        <h2 class="title">{{ post.title }}</h2>
        <p class="company">{{ post.hiringCompanyName }}</p>

        <p class="tags">
          <span v-if="post.location">{{ post.location }}</span>
          <span v-if="post.workMode">{{ post.workMode }}</span>
          <span>{{ employmentLabel(post.employmentType) }}</span>
          <span>{{ experienceLabel(post) }}</span>
          <span v-if="packageLabel(post)">{{ packageLabel(post) }}</span>
          <span v-if="post.openings">{{ post.openings }} opening{{ post.openings === 1 ? '' : 's' }}</span>
        </p>

        <p class="skills-label">Required skills</p>
        <p class="tags skills">
          <span v-for="skill in post.requiredSkills" :key="skill">{{ skill }}</span>
        </p>

        <button type="button" class="glass-btn" @click="toggle(post.id)">
          {{ expanded[String(post.id)] ? 'Show less' : 'Show more' }}
        </button>

        <div v-if="expanded[String(post.id)]" class="extra">
          <section>
            <h3>Description</h3>
            <p class="body">{{ post.description }}</p>
          </section>

          <section v-if="post.contactName || post.contactEmail || post.contactPhone">
            <h3>Contact</h3>
            <p v-if="post.contactName">{{ post.contactName }}</p>
            <p v-if="post.contactEmail">
              <a :href="`mailto:${post.contactEmail}`" @click="onContact(post.id)">{{ post.contactEmail }}</a>
            </p>
            <p v-if="post.contactPhone">{{ post.contactPhone }}</p>
          </section>

          <section class="apply">
            <h3>How to apply</h3>
            <p v-if="post.applicationMethod === 'url' && safeExternalUrl(post.applicationUrl)">
              <a
                :href="safeExternalUrl(post.applicationUrl)"
                target="_blank"
                rel="noopener noreferrer"
                @click="onContact(post.id)"
              >
                {{ post.applicationUrl }}
              </a>
            </p>
            <p v-else-if="post.applicationMethod === 'email' && post.contactEmail">
              Email
              <a :href="`mailto:${post.contactEmail}`" @click="onContact(post.id)">{{ post.contactEmail }}</a>
            </p>
            <p v-else-if="post.applicationInstructions" class="body">{{ post.applicationInstructions }}</p>
            <p v-else class="muted">Application details are not available for this post.</p>
            <p v-if="post.lastApplicationDate" class="muted">Apply by {{ post.lastApplicationDate }}</p>
          </section>

          <p class="notice">{{ post.publisherNotice }}</p>
        </div>

        <HiringPostEngagement
          :post="post"
          :expanded="Boolean(expanded[String(post.id)])"
          @update="(patch) => patchPost(post.id, patch)"
        />
      </article>
      <PaginationBar :page="page" :last-page="lastPage" @change="load" />
    </div>
  </div>
</template>

<style scoped>
.filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 0.75rem;
  align-items: end;
  margin-bottom: 1rem;
}

.meta {
  color: var(--color-muted);
  margin: 0 0 0.75rem;
}

.publisher {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0 0 0.75rem;
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
  color: inherit;
  cursor: pointer;
  text-align: left;
}

.publisher:hover .publisher-name {
  color: var(--color-teal-dark);
}

.publisher-name {
  font-weight: 600;
  color: var(--color-heading);
}

.title {
  margin: 0 0 0.25rem;
  font-size: 1.25rem;
}

.company {
  margin: 0 0 0.75rem;
  color: var(--color-teal-dark);
  font-weight: 600;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin: 0 0 0.75rem;
  color: var(--color-muted);
  font-size: 0.88rem;
}

.tags span {
  background: var(--color-bg-accent);
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
}

.skills-label {
  margin: 0 0 0.35rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-heading);
}

.skills span {
  background: color-mix(in srgb, var(--color-navy) 8%, #fff);
  color: var(--color-heading);
}

.glass-btn {
  margin-top: 0.35rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.45rem 1rem;
  border: 1px solid color-mix(in srgb, var(--color-teal) 35%, var(--color-border));
  border-radius: 999px;
  background: linear-gradient(
    180deg,
    rgb(255 255 255 / 72%),
    color-mix(in srgb, var(--color-teal) 12%, rgb(255 255 255 / 55%))
  );
  backdrop-filter: blur(10px);
  color: var(--color-teal-dark);
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 1px 0 rgb(255 255 255 / 70%) inset, 0 4px 14px rgb(11 37 69 / 6%);
}

.glass-btn:hover {
  border-color: var(--color-teal);
  background: linear-gradient(
    180deg,
    rgb(255 255 255 / 85%),
    color-mix(in srgb, var(--color-teal) 20%, rgb(255 255 255 / 65%))
  );
}

.extra {
  margin-top: 0.85rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.extra h3 {
  margin: 0 0 0.35rem;
  font-size: 1rem;
}

.body {
  white-space: pre-wrap;
  margin: 0;
}

.muted {
  color: var(--color-muted);
}

.notice {
  margin: 0;
  font-size: 0.85rem;
  color: var(--color-muted);
}

.apply a {
  word-break: break-all;
}
</style>
