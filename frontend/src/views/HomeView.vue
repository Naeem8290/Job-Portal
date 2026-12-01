<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import ListingCard from '@/components/ListingCard.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import { fetchJobs } from '@/api/listings'
import { fetchHiringFeed } from '@/api/hiringFeed'
import { useAuthStore } from '@/stores/auth'
import type { HiringPost, Listing } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const router = useRouter()
const auth = useAuthStore()
const { isAuthenticated, isRecruiter } = storeToRefs(auth)

const hero = reactive({ search: '', location: '' })
const jobs = ref<Listing[]>([])
const feed = ref<HiringPost[]>([])
const jobsLoading = ref(false)
const feedLoading = ref(false)
const jobsError = ref<string | null>(null)
const feedError = ref<string | null>(null)

const postJobTo = computed(() => {
  if (isRecruiter.value) return { name: 'recruiter-listings' as const }
  if (isAuthenticated.value) return { name: 'home' as const }
  return { path: '/register', query: { type: 'recruiter' } }
})

const roles = [
  { title: 'Frontend', search: 'Frontend', skills: 'Vue · React · TypeScript', tone: 'mint', icon: 'frontend' },
  { title: 'Backend', search: 'Backend', skills: 'Node · Java · APIs', tone: 'sky', icon: 'backend' },
  { title: 'Full Stack', search: 'Full Stack', skills: 'End-to-end product work', tone: 'navy', icon: 'fullstack' },
  { title: 'Data & AI', search: 'Data', skills: 'Python · SQL · ML', tone: 'violet', icon: 'data' },
  { title: 'DevOps', search: 'DevOps', skills: 'AWS · Docker · CI/CD', tone: 'mint', icon: 'devops' },
  { title: 'UI/UX', search: 'UI/UX', skills: 'Figma · Design systems', tone: 'sky', icon: 'design' },
] as const

const benefits = [
  { title: 'Fresh opportunities', text: 'New IT jobs and internships published regularly.' },
  { title: 'IT roles across skills', text: 'Frontend, backend, data, DevOps, and design.' },
  { title: 'Career community', text: 'Hiring updates shared through the Hiring Feed.' },
  { title: 'Trusted companies', text: 'Verified employers marked clearly on listings.' },
]

function submitSearch() {
  void router.push({
    name: 'jobs',
    query: {
      ...(hero.search.trim() ? { search: hero.search.trim() } : {}),
      ...(hero.location.trim() ? { location: hero.location.trim() } : {}),
    },
  })
}

function roleTo(search: string) {
  return { name: 'jobs' as const, query: { search } }
}

async function loadJobs() {
  jobsLoading.value = true
  jobsError.value = null
  try {
    const res = await fetchJobs({ page: 1, perPage: 4, sortBy: 'published_at', sortOrder: 'desc' })
    jobs.value = Array.isArray(res) ? res.slice(0, 4) : (res.data ?? []).slice(0, 4)
  } catch (err) {
    jobsError.value = getApiErrorMessage(err)
  } finally {
    jobsLoading.value = false
  }
}

async function loadFeed() {
  feedLoading.value = true
  feedError.value = null
  try {
    const res = await fetchHiringFeed({ page: 1 })
    feed.value = (res.data ?? []).slice(0, 2)
  } catch (err) {
    feedError.value = getApiErrorMessage(err)
  } finally {
    feedLoading.value = false
  }
}

onMounted(() => {
  void loadJobs()
  void loadFeed()
})
</script>

<template>
  <div class="home">
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <p class="eyebrow">India’s tech career network</p>
          <h1>Your next big move starts here.</h1>
          <p class="lead">
            Connect with developers, designers, and IT professionals across India — discover jobs,
            internships, and hiring updates in one place.
          </p>

          <form class="search-panel" @submit.prevent="submitSearch">
            <label class="sr-only" for="home-search">Keyword</label>
            <input
              id="home-search"
              v-model="hero.search"
              type="search"
              placeholder="Title, skill, or company"
            />
            <label class="sr-only" for="home-location">Location</label>
            <input
              id="home-location"
              v-model="hero.location"
              type="text"
              placeholder="City or state"
            />
            <button type="submit" class="btn btn-primary">Search jobs</button>
          </form>

          <div class="hero-cta">
            <RouterLink to="/jobs" class="btn btn-primary">Browse jobs</RouterLink>
            <RouterLink to="/internships" class="btn btn-ghost">Explore internships</RouterLink>
          </div>
        </div>

        <div class="hero-visual" aria-hidden="true">
          <div class="orbit">
            <span class="node n1">Vue</span>
            <span class="node n2">Node</span>
            <span class="node n3">SQL</span>
            <span class="node n4">AWS</span>
            <span class="node n5">UI</span>
            <div class="core">
              <strong>IT</strong>
              <small>Careers</small>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="benefits">
      <div class="container benefits-grid">
        <article v-for="item in benefits" :key="item.title" class="benefit">
          <span class="benefit-dot" aria-hidden="true" />
          <div>
            <h2>{{ item.title }}</h2>
            <p>{{ item.text }}</p>
          </div>
        </article>
      </div>
    </section>

    <section class="container section">
      <header class="section-head">
        <div>
          <h2>Explore by role</h2>
          <p>Jump into roles that match how you build.</p>
        </div>
        <RouterLink to="/jobs" class="text-link">View all roles</RouterLink>
      </header>
      <div class="roles">
        <RouterLink
          v-for="role in roles"
          :key="role.title"
          :to="roleTo(role.search)"
          class="role-card"
          :class="`tone-${role.tone}`"
        >
          <span class="role-icon" aria-hidden="true">
            <svg v-if="role.icon === 'frontend'" viewBox="0 0 24 24" fill="none">
              <path d="M4 6h16M4 12h10M4 18h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
            <svg v-else-if="role.icon === 'backend'" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="4" width="18" height="6" rx="1.5" stroke="currentColor" stroke-width="2" />
              <rect x="3" y="14" width="18" height="6" rx="1.5" stroke="currentColor" stroke-width="2" />
              <circle cx="7" cy="7" r="1" fill="currentColor" />
              <circle cx="7" cy="17" r="1" fill="currentColor" />
            </svg>
            <svg v-else-if="role.icon === 'fullstack'" viewBox="0 0 24 24" fill="none">
              <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13 5l-2 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <svg v-else-if="role.icon === 'data'" viewBox="0 0 24 24" fill="none">
              <ellipse cx="12" cy="6" rx="7" ry="3" stroke="currentColor" stroke-width="2" />
              <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" stroke="currentColor" stroke-width="2" />
            </svg>
            <svg v-else-if="role.icon === 'devops'" viewBox="0 0 24 24" fill="none">
              <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              <circle cx="12" cy="12" r="3.5" stroke="currentColor" stroke-width="2" />
            </svg>
            <svg v-else viewBox="0 0 24 24" fill="none">
              <rect x="3" y="4" width="18" height="14" rx="2" stroke="currentColor" stroke-width="2" />
              <path d="M8 18v2h8v-2M9 10h2.5l1 2 1-4 1.5 2H17" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          <h3>{{ role.title }}</h3>
          <p>{{ role.skills }}</p>
        </RouterLink>
      </div>
    </section>

    <section class="container section opportunities">
      <div class="jobs-col">
        <header class="section-head">
          <div>
            <h2>Fresh opportunities</h2>
            <p>Latest published roles from the portal.</p>
          </div>
          <RouterLink to="/jobs" class="text-link">View all jobs</RouterLink>
        </header>
        <LoadingState v-if="jobsLoading" />
        <p v-else-if="jobsError" class="error-banner">{{ jobsError }}</p>
        <EmptyState
          v-else-if="!jobs.length"
          title="No jobs yet"
          description="Check back soon for new listings."
        />
        <div v-else class="job-stack">
          <ListingCard v-for="job in jobs" :key="job.id" :listing="job" base-path="jobs" />
        </div>
      </div>

      <aside class="feed-col">
        <header class="section-head">
          <div>
            <h2>Hiring Feed</h2>
            <p>Community hiring announcements.</p>
          </div>
          <RouterLink to="/hiring-feed" class="text-link">Open feed</RouterLink>
        </header>
        <LoadingState v-if="feedLoading" />
        <p v-else-if="feedError" class="error-banner">{{ feedError }}</p>
        <EmptyState
          v-else-if="!feed.length"
          title="No announcements"
          description="Published hiring posts will appear here."
        />
        <div v-else class="feed-stack">
          <article v-for="post in feed" :key="post.id" class="feed-card">
            <div class="feed-pub">
              <UserAvatar
                :name="post.publisher?.name"
                :gender="post.publisher?.gender"
                :avatar-url="post.publisher?.avatarUrl"
                size="sm"
              />
              <div>
                <p class="pub-name">{{ post.publisher?.name || 'Hiring Feed' }}</p>
                <p class="pub-tag">{{ post.publisherNotice || 'Hiring announcement' }}</p>
              </div>
            </div>
            <h3>
              <RouterLink :to="{ name: 'hiring-feed-detail', params: { slug: post.slug } }">
                {{ post.title }}
              </RouterLink>
            </h3>
            <p class="company">{{ post.hiringCompanyName }}</p>
            <p class="excerpt">{{ post.description.slice(0, 120) }}{{ post.description.length > 120 ? '…' : '' }}</p>
            <p class="chips">
              <span>{{ post.location }}</span>
              <span>{{ post.employmentType.replace(/_/g, ' ') }}</span>
            </p>
          </article>
        </div>
      </aside>
    </section>

    <section class="container section">
      <div class="recruiter-banner">
        <div>
          <h2>Hiring tech talent?</h2>
          <p>Reach developers, designers, and IT professionals looking for their next role.</p>
        </div>
        <RouterLink :to="postJobTo" class="btn btn-primary">Post a job</RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home {
  --home-navy: #102a43;
  color: var(--home-navy);
}

.hero {
  padding: clamp(2.5rem, 6vw, 4.5rem) 0 clamp(2rem, 4vw, 3rem);
  background:
    radial-gradient(700px 320px at 12% 0%, rgb(13 148 136 / 16%), transparent 60%),
    radial-gradient(560px 280px at 90% 10%, rgb(56 189 248 / 14%), transparent 55%),
    linear-gradient(180deg, #f7fbfd 0%, #ffffff 70%);
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 2rem;
  align-items: center;
}

.eyebrow {
  margin: 0 0 0.75rem;
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #0d9488;
}

.hero-copy h1 {
  margin: 0 0 0.85rem;
  font-size: var(--text-hero);
  font-weight: 700;
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-tight);
  color: var(--home-navy);
}

.lead {
  margin: 0 0 1.35rem;
  max-width: 36rem;
  color: #486581;
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.search-panel {
  display: grid;
  grid-template-columns: 1.3fr 1fr auto;
  gap: 0.6rem;
  padding: 0.65rem;
  margin-bottom: 1rem;
  background: #fff;
  border: 1px solid #d9e2ec;
  border-radius: 1rem;
  box-shadow: 0 10px 30px rgb(16 42 67 / 6%);
}

.search-panel input {
  border: 0;
  background: #f7fafc;
  border-radius: 0.75rem;
  padding: 0.75rem 0.9rem;
}

.hero-cta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.hero-visual {
  display: flex;
  justify-content: center;
}

.orbit {
  position: relative;
  width: min(100%, 340px);
  aspect-ratio: 1;
  border-radius: 50%;
  background:
    radial-gradient(circle at 50% 50%, #fff 0 28%, transparent 29%),
    conic-gradient(from 180deg, rgb(13 148 136 / 18%), rgb(56 189 248 / 16%), rgb(124 58 237 / 12%), rgb(13 148 136 / 18%));
  border: 1px solid #d9e2ec;
  box-shadow: 0 18px 40px rgb(16 42 67 / 8%);
  animation: spin 28s linear infinite;
}

.core {
  position: absolute;
  inset: 34%;
  display: grid;
  place-content: center;
  text-align: center;
  border-radius: 50%;
  background: #102a43;
  color: #fff;
  animation: spin 28s linear infinite reverse;
}

.core strong {
  font-size: 1.4rem;
  line-height: 1;
}

.core small {
  opacity: 0.8;
  font-size: 0.75rem;
}

.node {
  position: absolute;
  padding: 0.35rem 0.65rem;
  border-radius: 999px;
  background: #fff;
  border: 1px solid #d9e2ec;
  font-size: 0.75rem;
  font-weight: 700;
  color: #0f766e;
  animation: spin 28s linear infinite reverse;
}

.n1 { top: 8%; left: 42%; }
.n2 { top: 28%; right: 6%; }
.n3 { bottom: 18%; right: 16%; }
.n4 { bottom: 10%; left: 22%; }
.n5 { top: 36%; left: 4%; }

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  .orbit,
  .core,
  .node {
    animation: none;
  }
}

.benefits {
  border-block: 1px solid #e6eef5;
  background: #fff;
  padding: 1.25rem 0;
}

.benefits-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
}

.benefit {
  display: flex;
  gap: 0.7rem;
  align-items: flex-start;
}

.benefit-dot {
  width: 0.65rem;
  height: 0.65rem;
  margin-top: 0.35rem;
  border-radius: 999px;
  background: #0d9488;
  flex-shrink: 0;
}

.benefit h2 {
  margin: 0 0 0.2rem;
  font-size: 0.95rem;
}

.benefit p,
.section-head p,
.excerpt,
.pub-tag {
  margin: 0;
  color: #627d98;
  font-size: 0.9rem;
}

.section {
  padding: 2.5rem 0;
}

.section-head {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: end;
  margin-bottom: 1.25rem;
}

.section-head h2 {
  margin: 0 0 0.25rem;
  font-size: var(--text-2xl);
  font-weight: 600;
  color: var(--home-navy);
}

.text-link {
  color: #0f766e;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
}

.text-link:hover {
  text-decoration: underline;
}

.roles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.9rem;
}

.role-card {
  display: block;
  padding: 1.1rem;
  border-radius: 1rem;
  border: 1px solid #d9e2ec;
  background: #fff;
  text-decoration: none;
  color: inherit;
  transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
}

.role-card:hover,
.role-card:focus-visible {
  transform: translateY(-2px);
  border-color: #0d9488;
  box-shadow: 0 12px 28px rgb(16 42 67 / 8%);
  outline: none;
}

.role-card h3 {
  margin: 0 0 0.35rem;
  font-size: var(--text-lg);
  font-weight: 600;
}

.role-card p {
  margin: 0;
  color: #627d98;
  font-size: 0.88rem;
}

.role-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  margin-bottom: 0.65rem;
  border-radius: 0.55rem;
}

.role-icon svg {
  width: 1.15rem;
  height: 1.15rem;
}

.tone-mint .role-icon { background: #d1fae5; color: #065f46; }
.tone-sky .role-icon { background: #e0f2fe; color: #075985; }
.tone-navy .role-icon { background: #dbeafe; color: #1e3a8a; }
.tone-violet .role-icon { background: #ede9fe; color: #5b21b6; }

.opportunities {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(280px, 0.85fr);
  gap: 1.5rem;
  align-items: start;
}

.job-stack,
.feed-stack {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.feed-card {
  padding: 1rem;
  border: 1px solid #d9e2ec;
  border-radius: 1rem;
  background: #fff;
  transition: box-shadow 0.15s ease, border-color 0.15s ease;
}

.feed-card:hover {
  border-color: #9fb3c8;
  box-shadow: 0 10px 24px rgb(16 42 67 / 7%);
}

.feed-pub {
  display: flex;
  gap: 0.55rem;
  align-items: center;
  margin-bottom: 0.7rem;
}

.pub-name {
  margin: 0;
  font-weight: 600;
  font-size: 0.9rem;
}

.feed-card h3 {
  margin: 0 0 0.25rem;
  font-size: var(--text-lg);
  font-weight: 600;
}

.feed-card h3 a {
  color: inherit;
  text-decoration: none;
}

.feed-card h3 a:hover {
  color: #0f766e;
}

.company {
  margin: 0 0 0.45rem;
  color: #0f766e;
  font-weight: 600;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0.65rem 0 0;
}

.chips span {
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  background: #f0f4f8;
  color: #486581;
  font-size: 0.8rem;
}

.recruiter-banner {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
  padding: 1.4rem 1.5rem;
  border-radius: 1.1rem;
  background:
    linear-gradient(135deg, #102a43 0%, #243b53 55%, #0f766e 140%);
  color: #fff;
}

.recruiter-banner h2 {
  margin: 0 0 0.25rem;
  font-size: var(--text-2xl);
  font-weight: 600;
  color: #fff;
}

.recruiter-banner p {
  margin: 0;
  color: rgb(255 255 255 / 82%);
  max-width: 36rem;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}

@media (max-width: 1024px) {
  .hero-grid,
  .opportunities,
  .roles {
    grid-template-columns: 1fr 1fr;
  }

  .opportunities {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .hero-grid,
  .benefits-grid,
  .roles,
  .search-panel {
    grid-template-columns: 1fr;
  }

  .hero-visual {
    order: -1;
  }

  .orbit {
    width: min(100%, 260px);
  }
}
</style>
