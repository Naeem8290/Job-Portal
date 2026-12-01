<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import StatusBadge from '@/components/StatusBadge.vue'
import SaveListingButton from '@/components/SaveListingButton.vue'
import ShareListingButton from '@/components/ShareListingButton.vue'
import MatchScorePanel from '@/components/MatchScorePanel.vue'
import ReportButton from '@/components/ReportButton.vue'
import RelatedListingsSection from '@/components/RelatedListingsSection.vue'
import { useAuthStore } from '@/stores/auth'
import type { Listing } from '@/types'
import { safeExternalUrl } from '@/utils/url'
import {
  companyInitials,
  formatCompensation,
  formatDurationMonths,
  formatPostedDate,
  formatWorkMode,
} from '@/utils/listingFormat'
import { renderSafeMarkdown } from '@/utils/markdown'

const props = defineProps<{
  listing: Listing
  applying?: boolean
  applySuccess?: boolean
}>()

const emit = defineEmits<{ apply: [] }>()

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const hasScreeningQuestions = computed(() => (props.listing.screeningQuestions || []).length > 0)

function submitApply() {
  if (hasScreeningQuestions.value) {
    void router.push({
      name: 'candidate-apply',
      params: {
        type: props.listing.type === 'internship' ? 'internship' : 'job',
        slug: props.listing.slug,
      },
    })
    return
  }
  emit('apply')
}

const compensation = computed(() => formatCompensation(props.listing))
const workMode = computed(() => formatWorkMode(props.listing.workMode))
const posted = computed(() => formatPostedDate(props.listing.publishedAt || props.listing.createdAt))
const deadline = computed(() => formatPostedDate(props.listing.expiresAt || props.listing.applyDeadline))
const duration = computed(() => formatDurationMonths(props.listing.durationMonths))
const initials = computed(() => companyInitials(props.listing.company?.name))
const isInternship = computed(() => props.listing.type === 'internship')
const compensationLabel = computed(() => (isInternship.value ? 'Stipend' : 'Salary'))
const shareUrl = computed(() => {
  const path = `/${isInternship.value ? 'internships' : 'jobs'}/${props.listing.slug}`
  if (typeof window === 'undefined') return path
  return `${window.location.origin}${path}`
})
</script>

<template>
  <div class="detail">
    <header class="hero card">
      <div class="badges">
        <StatusBadge v-if="listing.status" :status="listing.status" />
        <span v-if="isInternship" class="pill">Internship</span>
      </div>

      <div class="hero__row">
        <div class="identity">
          <div class="logo" aria-hidden="true">
            <img
              v-if="listing.company?.logoUrl"
              :src="listing.company.logoUrl"
              alt=""
              class="logo__img"
            />
            <span v-else>{{ initials }}</span>
          </div>
          <div class="titles">
            <h1>{{ listing.title }}</h1>
            <p class="company-line">
              <RouterLink
                v-if="listing.company?.slug"
                :to="`/companies/${listing.company.slug}`"
                class="company-link"
              >
                {{ listing.company.name }}
              </RouterLink>
              <span v-else-if="listing.company?.name">{{ listing.company.name }}</span>
              <StatusBadge
                v-if="listing.company?.verificationStatus === 'verified'"
                status="verified"
              />
            </p>
          </div>
        </div>

        <div class="actions">
          <ShareListingButton :title="listing.title" :url="shareUrl" />
          <ReportButton
            target-type="listing"
            :target-id="listing.id"
            :target-label="listing.title"
          />
          <SaveListingButton :listing-id="listing.id" />
          <button
            v-if="auth.isCandidate && applySuccess"
            type="button"
            class="btn btn-secondary"
            disabled
          >
            Applied
          </button>
          <button
            v-else-if="auth.isCandidate"
            type="button"
            class="btn btn-primary"
            :disabled="applying || listing.status !== 'published'"
            @click="submitApply"
          >
            {{ applying ? 'Applying…' : hasScreeningQuestions ? 'Continue to apply' : 'Apply now' }}
          </button>
          <RouterLink
            v-else-if="!auth.isAuthenticated"
            :to="{ name: 'login', query: { redirect: route.fullPath } }"
            class="btn btn-primary"
          >
            Login to apply
          </RouterLink>
        </div>
      </div>

      <ul class="facts" aria-label="Key details">
        <li v-if="listing.location"><span>Location</span><strong>{{ listing.location }}</strong></li>
        <li v-if="workMode"><span>Work mode</span><strong>{{ workMode }}</strong></li>
        <li v-if="listing.experienceLevel"><span>Experience</span><strong>{{ listing.experienceLevel }}</strong></li>
        <li v-if="compensation"><span>{{ compensationLabel }}</span><strong>{{ compensation }}</strong></li>
        <li v-if="duration"><span>Duration</span><strong>{{ duration }}</strong></li>
        <li v-if="posted"><span>Posted</span><strong>{{ posted }}</strong></li>
        <li v-if="deadline"><span>Apply by</span><strong>{{ deadline }}</strong></li>
      </ul>
    </header>

    <div v-if="applySuccess" class="success-banner">You applied successfully.</div>

    <div class="layout">
      <div class="main">
        <section v-if="listing.description" class="card section">
          <h2>About the role</h2>
          <div class="prose" v-html="renderSafeMarkdown(listing.description)" />
        </section>

        <section v-if="listing.responsibilities" class="card section">
          <h2>Responsibilities</h2>
          <div class="prose" v-html="renderSafeMarkdown(listing.responsibilities)" />
        </section>

        <section v-if="listing.requirements" class="card section">
          <h2>Requirements</h2>
          <div class="prose" v-html="renderSafeMarkdown(listing.requirements)" />
        </section>

        <section v-if="listing.skills?.length" class="card section">
          <h2>Skills</h2>
          <ul class="skill-list">
            <li v-for="skill in listing.skills" :key="skill.id">
              {{ skill.name }}
              <span v-if="skill.preference === 'preferred'" class="skill-pref">preferred</span>
              <span v-else-if="skill.preference === 'required'" class="skill-pref">required</span>
            </li>
          </ul>
        </section>
      </div>

      <aside class="side">
        <MatchScorePanel :listing-id="listing.id" />
        <section v-if="listing.company" class="card section">
          <h2>About the company</h2>
          <p v-if="listing.company.description" class="prose">{{ listing.company.description }}</p>
          <p v-else class="muted">No company description available.</p>
          <dl class="meta-dl">
            <div v-if="listing.company.industry">
              <dt>Industry</dt>
              <dd>{{ listing.company.industry }}</dd>
            </div>
            <div v-if="listing.company.size">
              <dt>Size</dt>
              <dd>{{ listing.company.size }}</dd>
            </div>
            <div v-if="listing.company.location">
              <dt>HQ</dt>
              <dd>{{ listing.company.location }}</dd>
            </div>
            <div v-if="safeExternalUrl(listing.company.website)">
              <dt>Website</dt>
              <dd>
                <a :href="safeExternalUrl(listing.company.website)" target="_blank" rel="noopener noreferrer">
                  {{ listing.company.website }}
                </a>
              </dd>
            </div>
          </dl>
        </section>
      </aside>
    </div>

    <RelatedListingsSection :listing="listing" />
  </div>
</template>

<style scoped>
.detail {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.hero {
  padding: 1.15rem 1.25rem;
}

.badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-bottom: 0.75rem;
}

.pill {
  display: inline-flex;
  align-items: center;
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  background: color-mix(in srgb, var(--color-teal) 16%, #fff);
  color: var(--color-teal-dark);
}

.hero__row {
  display: flex;
  justify-content: space-between;
  gap: 1rem 1.25rem;
  align-items: center;
  flex-wrap: wrap;
}

.identity {
  display: flex;
  gap: 0.85rem;
  min-width: 0;
  flex: 1 1 260px;
  align-items: center;
}

.logo {
  width: 3rem;
  height: 3rem;
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--color-teal) 12%, #fff);
  color: var(--color-teal-dark);
  display: grid;
  place-items: center;
  font-weight: 700;
  border: 1px solid var(--color-border);
  overflow: hidden;
  flex-shrink: 0;
}

.logo__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.titles {
  min-width: 0;
}

h1 {
  margin: 0 0 0.2rem;
  font-size: clamp(1.35rem, 2.4vw, 1.75rem);
  line-height: 1.2;
}

.company-line {
  margin: 0;
  color: var(--color-muted);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
}

.company-link {
  color: var(--color-teal-dark);
  font-weight: 600;
  text-decoration: none;
}

.company-link:hover,
.company-link:focus-visible {
  text-decoration: underline;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
  align-items: center;
  flex-shrink: 0;
}

.facts {
  list-style: none;
  margin: 1rem 0 0;
  padding: 0.85rem 0 0;
  border-top: 1px solid var(--color-border);
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 0.75rem;
}

.facts span {
  display: block;
  font-size: 0.75rem;
  color: var(--color-muted);
  margin-bottom: 0.15rem;
}

.facts strong {
  font-size: 0.92rem;
  color: var(--color-heading);
  font-weight: 600;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(240px, 300px);
  gap: 1rem;
  align-items: start;
}

.main,
.side {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.section {
  padding: 1.1rem 1.2rem;
}

.section h2 {
  margin: 0 0 0.55rem;
  font-size: 1.05rem;
}

.prose {
  margin: 0;
  line-height: 1.65;
  color: var(--color-text);
}

.prose :deep(p) {
  margin: 0 0 0.75rem;
}

.prose :deep(ul) {
  margin: 0 0 0.75rem;
  padding-left: 1.2rem;
}

.skill-pref {
  margin-left: 0.3rem;
  font-size: 0.7rem;
  color: var(--color-muted);
  text-transform: uppercase;
}

.muted {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}

.skill-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.skill-list li {
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  background: var(--color-bg-accent);
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--color-navy);
}

.meta-dl {
  margin: 0.85rem 0 0;
  display: grid;
  gap: 0.55rem;
}

.meta-dl div {
  display: grid;
  gap: 0.1rem;
}

.meta-dl dt {
  font-size: 0.75rem;
  color: var(--color-muted);
}

.meta-dl dd {
  margin: 0;
  font-size: 0.9rem;
  color: var(--color-heading);
}

.meta-dl a {
  color: var(--color-teal-dark);
  word-break: break-all;
}

@media (max-width: 860px) {
  .layout {
    grid-template-columns: 1fr;
  }

  .hero__row {
    align-items: stretch;
  }

  .actions {
    width: 100%;
  }

  .actions .btn,
  .actions :deep(.save-btn) {
    flex: 1 1 auto;
  }
}
</style>
