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
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-teal) 14%, #fff);
  color: var(--color-teal-dark, #0f766e);
  border: 1px solid color-mix(in srgb, var(--color-teal) 28%, var(--color-border));
  font-size: 0.72rem;
  font-weight: 700;
  white-space: nowrap;
}
</style>
