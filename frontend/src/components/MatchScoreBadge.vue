<script setup lang="ts">
import { computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { useMatchScoresStore } from '@/stores/matchScores'

const props = defineProps<{ listingId: number | string }>()

const auth = useAuthStore()
const matchScores = useMatchScoresStore()
const { byId } = storeToRefs(matchScores)

const match = computed(() => byId.value[String(props.listingId)])

watch(
  () => [auth.isCandidate, props.listingId] as const,
  ([isCandidate, id]) => {
    if (isCandidate) matchScores.ensure([id])
  },
  { immediate: true },
)
</script>

<template>
  <span
    v-if="auth.isCandidate && match && match.score != null"
    class="match-badge"
    :title="`${match.score}% profile match`"
  >
    {{ match.score }}% match
  </span>
</template>

<style scoped>
.match-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.125rem 0.5rem;
  border-radius: var(--radius-sm);
  background: rgb(13 148 136 / 10%);
  color: var(--color-teal-dark);
  border: 1px solid rgb(13 148 136 / 22%);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xs);
  font-weight: 500;
  line-height: 1.35;
  white-space: nowrap;
}
</style>
