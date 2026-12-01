<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useMatchScoresStore } from '@/stores/matchScores'
import type { MatchScore } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const props = defineProps<{ listingId: number | string }>()

const auth = useAuthStore()
const matchScores = useMatchScoresStore()
const match = ref<MatchScore | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)

async function load() {
  if (!auth.isCandidate) {
    match.value = null
    return
  }
  loading.value = true
  error.value = null
  try {
    match.value = (await matchScores.fetchBreakdown(props.listingId)) ?? null
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Could not load match score')
    match.value = null
  } finally {
    loading.value = false
  }
}

onMounted(() => void load())
watch(() => props.listingId, () => void load())
</script>

<template>
  <section v-if="auth.isCandidate" class="card section match-panel">
    <h2>Your match</h2>
    <p v-if="loading" class="muted">Calculating match…</p>
    <p v-else-if="error" class="error-text">{{ error }}</p>
    <template v-else-if="match">
      <div v-if="match.insufficientProfile" class="empty">
        <p>
          Add skills, experience, or preferred locations to see a match score for this listing.
        </p>
        <RouterLink to="/candidate/profile" class="btn btn-primary">Complete profile</RouterLink>
      </div>
      <template v-else-if="match.score != null">
        <p class="score-line">
          <strong>{{ match.score }}%</strong>
          <span>estimated profile match</span>
        </p>
        <ul class="criteria">
          <li v-for="item in match.criteria.filter((c) => c.applicable)" :key="item.key">
            <div class="criteria__head">
              <span>{{ item.label }}</span>
              <span>{{ item.score }}/{{ item.maxScore }}</span>
            </div>
            <p v-if="item.detail" class="muted">{{ item.detail }}</p>
          </li>
        </ul>
        <div v-if="match.matchedSkills.length || match.missingSkills.length" class="skills">
          <p v-if="match.matchedSkills.length">
            <strong>Matched skills:</strong> {{ match.matchedSkills.join(', ') }}
          </p>
          <p v-if="match.missingSkills.length">
            <strong>Missing skills:</strong> {{ match.missingSkills.join(', ') }}
          </p>
        </div>
        <p class="explain">{{ match.explanation }}</p>
      </template>
      <p v-else class="muted">Not enough listing requirements to compute a reliable score.</p>
    </template>
  </section>
</template>

<style scoped>
.match-panel {
  display: grid;
  gap: 0.75rem;
}

.score-line {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  margin: 0;
}

.score-line strong {
  font-size: 1.6rem;
  color: var(--color-teal-dark, #0f766e);
}

.criteria {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.55rem;
}

.criteria__head {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  font-weight: 600;
  font-size: 0.9rem;
}

.skills p,
.explain,
.muted,
.error-text {
  margin: 0;
  font-size: 0.88rem;
}

.explain {
  color: var(--color-muted);
  line-height: 1.45;
}

.empty {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}

.error-text {
  color: #b91c1c;
}
</style>
