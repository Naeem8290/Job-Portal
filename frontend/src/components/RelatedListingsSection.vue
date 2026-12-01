<script setup lang="ts">
import { ref, watch } from 'vue'
import ListingCard from '@/components/ListingCard.vue'
import { fetchRelatedInternships, fetchRelatedJobs } from '@/api/listings'
import type { Listing } from '@/types'

const props = defineProps<{
  listing: Listing
}>()

const items = ref<Listing[]>([])
const loading = ref(false)

async function load() {
  const slug = props.listing.slug
  if (!slug) {
    items.value = []
    return
  }
  loading.value = true
  try {
    items.value =
      props.listing.type === 'internship'
        ? await fetchRelatedInternships(slug, 6)
        : await fetchRelatedJobs(slug, 6)
  } catch {
    items.value = []
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.listing.id, props.listing.slug, props.listing.type] as const,
  () => void load(),
  { immediate: true },
)
</script>

<template>
  <section v-if="loading || items.length" class="related" aria-label="Related listings">
    <header class="related__head">
      <h2>Related Jobs & Internships</h2>
      <p>Similar roles based on skills, title, and location.</p>
    </header>
    <p v-if="loading" class="muted">Loading related listings…</p>
    <div v-else class="related__grid">
      <ListingCard v-for="item in items" :key="item.id" :listing="item" />
    </div>
  </section>
</template>

<style scoped>
.related {
  display: grid;
  gap: 0.85rem;
  margin-top: 0.25rem;
}

.related__head h2 {
  margin: 0;
  font-size: 1.15rem;
}

.related__head p,
.muted {
  margin: 0.25rem 0 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}

.related__grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
}
</style>
