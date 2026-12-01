<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { fetchCompanyBySlug } from '@/api/companies'
import ListingCard from '@/components/ListingCard.vue'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ReportButton from '@/components/ReportButton.vue'
import type { Company, Listing } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'
import { companyInitials } from '@/utils/listingFormat'

const props = defineProps<{ slug: string }>()
const route = useRoute()
const company = ref<Company | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
const slug = computed(() => props.slug || String(route.params.slug))

const initials = computed(() => companyInitials(company.value?.name))
const websiteHref = computed(() => {
  const site = company.value?.website?.trim()
  if (!site) return ''
  if (/^https?:\/\//i.test(site)) return site
  return `https://${site}`
})
const jobs = computed(() => (company.value?.listings ?? []).filter((row) => row.type === 'job'))
const internships = computed(() =>
  (company.value?.listings ?? []).filter((row) => row.type === 'internship'),
)
const hasListings = computed(() => (company.value?.listings?.length ?? 0) > 0)

async function load() {
  loading.value = true
  error.value = null
  try {
    company.value = await fetchCompanyBySlug(slug.value)
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Company not found')
    company.value = null
  } finally {
    loading.value = false
  }
}

watch(slug, () => void load(), { immediate: true })
</script>

<template>
  <div class="container page">
    <LoadingState v-if="loading" label="Loading company…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <template v-else-if="company">
      <header class="hero card">
        <div class="hero__row">
          <div class="logo" aria-hidden="true">
            <img v-if="company.logoUrl" :src="company.logoUrl" alt="" class="logo__img" />
            <span v-else>{{ initials }}</span>
          </div>
          <div class="titles">
            <div class="title-line">
              <h1>{{ company.name }}</h1>
              <StatusBadge
                v-if="company.verificationStatus"
                :status="company.verificationStatus"
              />
            </div>
            <p class="meta">
              <span v-if="company.industry">{{ company.industry }}</span>
              <span v-if="company.industry && company.location"> · </span>
              <span v-if="company.location">{{ company.location }}</span>
              <span v-if="company.size">
                <span v-if="company.industry || company.location"> · </span>
                {{ company.size }}
              </span>
            </p>
          </div>
          <ReportButton
            target-type="company"
            :target-id="company.id"
            :target-label="company.name"
          />
        </div>
        <p v-if="company.description" class="description">{{ company.description }}</p>
        <p v-else class="muted">No company description yet.</p>
        <p v-if="websiteHref">
          <a :href="websiteHref" target="_blank" rel="noopener noreferrer">Visit website</a>
        </p>
      </header>

      <section class="section">
        <header class="section__header">
          <h2>Open roles</h2>
          <p>Active published jobs and internships from this company.</p>
        </header>

        <EmptyState
          v-if="!hasListings"
          title="No open listings"
          description="This company has no active published jobs or internships right now."
        />
        <template v-else>
          <div v-if="jobs.length" class="stack">
            <h3>Jobs</h3>
            <ListingCard v-for="listing in jobs" :key="listing.id" :listing="listing as Listing" />
          </div>
          <div v-if="internships.length" class="stack">
            <h3>Internships</h3>
            <ListingCard
              v-for="listing in internships"
              :key="listing.id"
              :listing="listing as Listing"
            />
          </div>
        </template>
      </section>
    </template>
  </div>
</template>

<style scoped>
.hero {
  display: grid;
  gap: 1rem;
  padding: 1.25rem;
}

.hero__row {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
}

.logo {
  width: 4rem;
  height: 4rem;
  border-radius: 0.75rem;
  background: var(--color-navy, #0b1f3a);
  color: #fff;
  display: grid;
  place-items: center;
  font-weight: 700;
  flex-shrink: 0;
  overflow: hidden;
}

.logo__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.titles {
  min-width: 0;
}

.title-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.title-line h1 {
  margin: 0;
  color: var(--color-navy, #0b1f3a);
}

.meta,
.muted {
  color: var(--color-muted, #5b6b7c);
  margin: 0.35rem 0 0;
}

.description {
  margin: 0;
  line-height: 1.55;
  white-space: pre-wrap;
}

.section {
  margin-top: 1.5rem;
  display: grid;
  gap: 1rem;
}

.section__header h2 {
  margin: 0;
  color: var(--color-navy, #0b1f3a);
}

.section__header p {
  margin: 0.35rem 0 0;
  color: var(--color-muted, #5b6b7c);
}

.stack {
  display: grid;
  gap: 0.75rem;
}

.stack h3 {
  margin: 0;
  color: var(--color-teal, #0f766e);
}

.error-banner {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}

@media (max-width: 640px) {
  .hero__row {
    flex-direction: column;
  }
}
</style>
