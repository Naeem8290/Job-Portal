<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { fetchInternshipBySlug, fetchJobBySlug } from '@/api/listings'
import * as candidateApi from '@/api/candidate'
import LoadingState from '@/components/LoadingState.vue'
import ScreeningAnswersForm from '@/components/ScreeningAnswersForm.vue'
import { useToast } from 'vue-toastification'
import type { Listing } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const props = defineProps<{ type: string; slug: string }>()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const listingType = computed(() => {
  const t = props.type || String(route.params.type)
  return t === 'internship' ? 'internship' : 'job'
})
const slug = computed(() => props.slug || String(route.params.slug))

const listing = ref<Listing | null>(null)
const loading = ref(false)
const submitting = ref(false)
const error = ref<string | null>(null)
const answersForm = ref<{
  validate: () => string | null
  toPayload: () => Array<{ questionId: number | string; value: unknown }>
} | null>(null)

const questions = computed(() => listing.value?.screeningQuestions || [])
const backTo = computed(() =>
  listingType.value === 'internship' ? `/internships/${slug.value}` : `/jobs/${slug.value}`,
)

async function load() {
  loading.value = true
  error.value = null
  try {
    listing.value =
      listingType.value === 'internship'
        ? await fetchInternshipBySlug(slug.value)
        : await fetchJobBySlug(slug.value)

    if (!questions.value.length) {
      await router.replace(backTo.value)
    }
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Listing not found')
    listing.value = null
  } finally {
    loading.value = false
  }
}

async function submit() {
  if (!listing.value) return
  const qError = answersForm.value?.validate()
  if (qError) {
    toast.error(qError)
    return
  }

  submitting.value = true
  try {
    await candidateApi.applyToListing(listing.value.id, {
      screeningAnswers: answersForm.value?.toPayload(),
    })
    toast.success('Application submitted')
    await router.replace({ path: backTo.value, query: { applied: '1' } })
  } catch (err) {
    toast.error(getApiErrorMessage(err, 'Could not apply'))
  } finally {
    submitting.value = false
  }
}

watch([listingType, slug], () => void load())
onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <LoadingState v-if="loading" label="Loading application…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <RouterLink :to="backTo" class="btn btn-primary">Back to listing</RouterLink>
    </div>
    <form v-else-if="listing" class="card apply-card" @submit.prevent="submit">
      <header class="page-header">
        <p class="muted">
          <RouterLink :to="backTo">← Back</RouterLink>
        </p>
        <h1>Apply · {{ listing.title }}</h1>
        <p v-if="listing.company?.name" class="muted">{{ listing.company.name }}</p>
      </header>

      <ScreeningAnswersForm ref="answersForm" :questions="questions" />

      <div class="actions">
        <button type="submit" class="btn btn-primary" :disabled="submitting || listing.status !== 'published'">
          {{ submitting ? 'Submitting…' : 'Submit application' }}
        </button>
        <RouterLink :to="backTo" class="btn btn-ghost">Cancel</RouterLink>
      </div>
    </form>
  </div>
</template>

<style scoped>
.apply-card {
  display: grid;
  gap: 1rem;
  max-width: 40rem;
}

.page-header {
  margin-bottom: 0;
}

.page-header h1 {
  margin: 0.35rem 0 0.2rem;
  font-size: 1.35rem;
}

.muted {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}

.muted a {
  color: var(--color-teal);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.error-banner {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
</style>
