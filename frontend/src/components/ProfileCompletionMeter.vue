<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import LoadingState from '@/components/LoadingState.vue'
import type { ProfileCompletion } from '@/types'

const props = defineProps<{
  completion: ProfileCompletion | null
  loading?: boolean
  error?: string | null
}>()

const emit = defineEmits<{ retry: [] }>()

const incomplete = computed(() => props.completion?.sections.filter((s) => !s.complete) ?? [])
const complete = computed(() => props.completion?.sections.filter((s) => s.complete) ?? [])
const percent = computed(() => props.completion?.percent ?? 0)
</script>

<template>
  <section class="meter card" aria-labelledby="profile-completion-heading">
    <div class="meter__head">
      <div>
        <h2 id="profile-completion-heading">Profile readiness</h2>
        <p class="sub">Complete sections to surface stronger role matches</p>
      </div>
      <p v-if="!loading && completion" class="percent" aria-live="polite">{{ percent }}%</p>
    </div>

    <LoadingState v-if="loading" label="Loading completion…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="emit('retry')">Retry</button>
    </div>
    <template v-else-if="completion">
      <div
        class="bar"
        role="progressbar"
        :aria-valuenow="percent"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-label="`Profile ${percent} percent complete`"
      >
        <div class="bar__fill" :style="{ width: `${percent}%` }" />
      </div>
      <p class="counts">
        {{ completion.completedCount }} of {{ completion.totalCount }} sections complete
      </p>

      <ul v-if="incomplete.length" class="gaps">
        <li v-for="section in incomplete" :key="section.key">
          <div>
            <strong>{{ section.label }}</strong>
            <span>{{ section.hint }}</span>
          </div>
          <RouterLink :to="section.actionPath" class="btn btn-ghost">Fix</RouterLink>
        </li>
      </ul>
      <p v-else class="done">All tracked sections are complete.</p>

      <details v-if="complete.length" class="done-list">
        <summary>Completed sections</summary>
        <ul>
          <li v-for="section in complete" :key="section.key">{{ section.label }}</li>
        </ul>
      </details>
    </template>
  </section>
</template>

<style scoped>
.meter {
  margin-bottom: 1.5rem;
}

.meter__head {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
}

h2 {
  margin: 0 0 0.25rem;
  font-size: 1.125rem;
  font-weight: 500;
}

.sub {
  margin: 0;
  color: var(--color-secondary);
  font-size: var(--text-sm);
}

.percent {
  margin: 0;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-2xl);
  font-weight: 500;
  letter-spacing: var(--tracking-tight);
  color: var(--color-teal-dark);
  line-height: 1;
}

.bar {
  margin-top: 1rem;
  height: 0.5rem;
  border-radius: var(--radius-sm);
  background: var(--color-surface-raised);
  overflow: hidden;
}

.bar__fill {
  height: 100%;
  background: var(--color-teal);
  border-radius: inherit;
  transition: width 300ms var(--ease-out);
}

.counts {
  margin: 0.5rem 0 0;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xs);
  color: var(--color-muted);
}

.gaps {
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;
  display: grid;
  gap: 0.5rem;
}

.gaps li {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  align-items: center;
  padding: 0.75rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
}

.gaps strong {
  display: block;
  color: var(--color-heading);
  font-size: var(--text-sm);
  font-weight: 500;
}

.gaps span {
  display: block;
  color: var(--color-secondary);
  font-size: var(--text-xs);
  margin-top: 0.25rem;
}

.done {
  margin: 0.75rem 0 0;
  color: var(--color-positive);
  font-weight: 500;
  font-size: var(--text-sm);
}

.done-list {
  margin-top: 0.75rem;
  font-size: var(--text-xs);
  color: var(--color-muted);
}

.done-list summary {
  cursor: pointer;
}

.done-list ul {
  margin: 0.5rem 0 0;
  padding-left: 1rem;
}

.error-banner {
  display: grid;
  gap: 0.5rem;
  justify-items: start;
  margin-top: 0.75rem;
}

@media (max-width: 560px) {
  .gaps li {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
