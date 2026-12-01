<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import StatusBadge from '@/components/StatusBadge.vue'
import SaveListingButton from '@/components/SaveListingButton.vue'
import MatchScoreBadge from '@/components/MatchScoreBadge.vue'
import type { Listing } from '@/types'
import {
  companyInitials,
  formatCompensation,
  formatDurationMonths,
  formatPostedDate,
  formatWorkMode,
} from '@/utils/listingFormat'
import { isRecentlyViewed } from '@/utils/recentlyViewed'

const props = defineProps<{
  listing: Listing
  basePath?: 'jobs' | 'internships'
  showSave?: boolean
}>()

const linkBase = computed(
  () => props.basePath ?? (props.listing.type === 'internship' ? 'internships' : 'jobs'),
)
const detailTo = computed(() => `/${linkBase.value}/${props.listing.slug}`)
const compensation = computed(() => formatCompensation(props.listing))
const workMode = computed(() => formatWorkMode(props.listing.workMode))
const posted = computed(() => formatPostedDate(props.listing.publishedAt || props.listing.createdAt))
const deadline = computed(() => formatPostedDate(props.listing.expiresAt || props.listing.applyDeadline))
const duration = computed(() => formatDurationMonths(props.listing.durationMonths))
const initials = computed(() => companyInitials(props.listing.company?.name))
const recentlyViewed = computed(() =>
  isRecentlyViewed(
    props.listing.id,
    props.listing.type === 'internship' ? 'internship' : props.listing.type === 'job' ? 'job' : undefined,
  ),
)
</script>

<template>
  <article class="listing-card">
    <div class="listing-card__head">
      <div class="identity">
        <div class="logo" aria-hidden="true">
          <img
            v-if="listing.company?.logoUrl"
            :src="listing.company.logoUrl"
            :alt="''"
            class="logo__img"
          />
          <span v-else>{{ initials }}</span>
        </div>
        <div class="titles">
          <h3>
            <RouterLink :to="detailTo">{{ listing.title }}</RouterLink>
          </h3>
          <p v-if="listing.company?.name" class="company">
            {{ listing.company.name }}
            <span
              v-if="listing.company.verificationStatus === 'verified'"
              class="verified-flag"
              title="Verified company"
            >Verified</span>
          </p>
        </div>
      </div>
      <div class="listing-card__actions">
        <MatchScoreBadge :listing-id="listing.id" />
        <span v-if="recentlyViewed" class="recent-flag">Recently viewed</span>
        <SaveListingButton v-if="showSave !== false" :listing-id="listing.id" compact />
        <StatusBadge v-if="listing.status && listing.status !== 'published'" :status="listing.status" />
      </div>
    </div>

    <ul class="chips" aria-label="Listing highlights">
      <li v-if="listing.location">{{ listing.location }}</li>
      <li v-if="workMode">{{ workMode }}</li>
      <li v-if="listing.experienceLevel">{{ listing.experienceLevel }}</li>
      <li v-if="compensation">{{ compensation }}</li>
      <li v-if="duration">{{ duration }}</li>
      <li v-if="listing.type === 'internship'" class="chip-type">Internship</li>
    </ul>

    <p v-if="listing.description" class="desc">{{ listing.description }}</p>

    <div class="listing-card__foot">
      <p class="dates">
        <span v-if="posted">Posted {{ posted }}</span>
        <span v-if="deadline">Apply by {{ deadline }}</span>
      </p>
      <RouterLink :to="detailTo" class="btn btn-primary details-btn">View details</RouterLink>
    </div>
  </article>
</template>

<style scoped>
.listing-card {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  padding: 1.15rem 1.25rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.listing-card:hover,
.listing-card:focus-within {
  border-color: color-mix(in srgb, var(--color-teal) 45%, var(--color-border));
  box-shadow: var(--shadow-md);
}

.listing-card__head {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
}

.identity {
  display: flex;
  gap: 0.75rem;
  min-width: 0;
}

.logo {
  width: 2.75rem;
  height: 2.75rem;
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--color-teal) 12%, #fff);
  color: var(--color-teal-dark);
  display: grid;
  place-items: center;
  font-weight: 700;
  font-size: 0.85rem;
  flex-shrink: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
}

.logo__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.titles {
  min-width: 0;
}

h3 {
  margin: 0 0 0.2rem;
  font-size: var(--text-lg);
  font-weight: 600;
  letter-spacing: var(--tracking-tight);
  line-height: var(--leading-snug);
}

h3 a {
  color: var(--color-heading);
  text-decoration: none;
}

h3 a:hover,
h3 a:focus-visible {
  color: var(--color-teal);
  outline: none;
}

.company {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.9rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.verified-flag {
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
  background: #d1fae5;
  color: #065f46;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

.listing-card__actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
}

.recent-flag {
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-navy) 8%, #fff);
  color: var(--color-navy);
  border: 1px solid color-mix(in srgb, var(--color-navy) 18%, var(--color-border));
  font-size: 0.72rem;
  font-weight: 650;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.chips {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.chips li {
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  background: var(--color-bg-accent);
  color: var(--color-navy);
  font-size: 0.78rem;
  font-weight: 600;
}

.chip-type {
  background: color-mix(in srgb, var(--color-teal) 16%, #fff) !important;
  color: var(--color-teal-dark) !important;
}

.desc {
  margin: 0;
  color: var(--color-text);
  font-size: 0.92rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.listing-card__foot {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  align-items: center;
  flex-wrap: wrap;
  margin-top: auto;
  padding-top: 0.25rem;
  border-top: 1px solid color-mix(in srgb, var(--color-border) 70%, transparent);
}

.dates {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.85rem;
  font-size: 0.8rem;
  color: var(--color-muted);
}

.details-btn {
  text-decoration: none;
}

@media (max-width: 560px) {
  .listing-card__foot {
    flex-direction: column;
    align-items: stretch;
  }

  .details-btn {
    width: 100%;
  }
}
</style>
