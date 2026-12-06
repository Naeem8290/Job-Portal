<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ status?: string }>()

const tone = computed(() => {
  const s = (props.status ?? '').toLowerCase()
  if (['published', 'active', 'approved', 'verified', 'hired', 'accepted'].some((k) => s.includes(k))) return 'success'
  if (['pending', 'draft', 'review', 'scheduled', 'paused'].some((k) => s.includes(k))) return 'warning'
  if (['closed', 'rejected', 'suspended', 'withdrawn', 'expired', 'archived'].some((k) => s.includes(k))) return 'danger'
  return 'neutral'
})
</script>

<template>
  <span class="badge" :class="`badge--${tone}`">{{ status ?? 'unknown' }}</span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  padding: 0.125rem 0.5rem;
  border-radius: var(--radius-sm);
  font-size: var(--text-xs);
  font-weight: 500;
  line-height: 1.35;
  text-transform: capitalize;
  border: 1px solid transparent;
}

.badge--success {
  background: rgb(22 163 74 / 10%);
  color: #15803d;
  border-color: rgb(22 163 74 / 20%);
}

.badge--warning {
  background: rgb(217 119 6 / 10%);
  color: #b45309;
  border-color: rgb(217 119 6 / 20%);
}

.badge--danger {
  background: rgb(220 38 38 / 10%);
  color: #b91c1c;
  border-color: rgb(220 38 38 / 20%);
}

.badge--neutral {
  background: var(--color-surface-raised);
  color: var(--color-secondary);
  border-color: var(--color-border);
}
</style>
