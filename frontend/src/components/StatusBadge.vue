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
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: capitalize;
  letter-spacing: 0.02em;
}

.badge--success {
  background: #d1fae5;
  color: #065f46;
}

.badge--warning {
  background: #fef3c7;
  color: #92400e;
}

.badge--danger {
  background: #fee2e2;
  color: #991b1b;
}

.badge--neutral {
  background: #e2e8f0;
  color: #334155;
}
</style>
