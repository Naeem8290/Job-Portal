<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { fetchInternshipBySlug } from '@/api/listings'
import * as candidateApi from '@/api/candidate'
import LoadingState from '@/components/LoadingState.vue'
import ListingDetailPanel from '@/components/ListingDetailPanel.vue'
import { useToast } from 'vue-toastification'
import type { Listing } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'
import { trackRecentlyViewed } from '@/utils/recentlyViewed'

const props = defineProps<{ slug: string }>()
const toast = useToast()
const route = useRoute()
const listing = ref<Listing | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
const applying = ref(false)
const applySuccess = ref(false)
const slug = computed(() => props.slug || String(route.params.slug))

async function load() {
  loading.value = true
  error.value = null
  applySuccess.value = false
  try {
    listing.value = await fetchInternshipBySlug(slug.value)
    applySuccess.value = route.query.applied === '1'
    const id = Number(listing.value.id)
    if (Number.isFinite(id) && listing.value.slug) {
      trackRecentlyViewed({ id, type: 'internship', slug: listing.value.slug })
    }
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Internship not found')
    listing.value = null
  } finally {
    loading.value = false
  }
}

async function apply() {
  if (!listing.value) return
  applying.value = true
  try {
    await candidateApi.applyToListing(listing.value.id)
    applySuccess.value = true
    toast.success('Application submitted')
  } catch (err) {
    toast.error(getApiErrorMessage(err, 'Could not apply'))
  } finally {
    applying.value = false
  }
}

watch(slug, () => void load(), { immediate: true })
</script>

<template>
  <div class="container page">
    <LoadingState v-if="loading" label="Loading internship…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <ListingDetailPanel
      v-else-if="listing"
      :listing="listing"
      :applying="applying"
      :apply-success="applySuccess"
      @apply="apply"
    />
  </div>
</template>

<style scoped>
.error-banner {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
</style>
