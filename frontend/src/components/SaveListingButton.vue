<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useSavedListingsStore } from '@/stores/savedListings'
import { useToast } from 'vue-toastification'
import { getApiErrorMessage } from '@/utils/errors'

const props = withDefaults(
  defineProps<{
    listingId: number | string
    compact?: boolean
  }>(),
  { compact: false },
)

const auth = useAuthStore()
const saved = useSavedListingsStore()
const toast = useToast()
const router = useRouter()
const route = useRoute()

const active = computed(() => saved.isSaved(props.listingId))
const busy = computed(() => saved.isPending(props.listingId))

async function onClick() {
  if (!auth.isAuthenticated) {
    await router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  if (!auth.isCandidate) {
    toast.error('Only candidates can save listings')
    return
  }
  try {
    const nowSaved = await saved.toggle(props.listingId)
    toast.success(nowSaved ? 'Saved' : 'Removed from saved')
  } catch (err) {
    toast.error(getApiErrorMessage(err, 'Could not update saved listing'))
  }
}
</script>

<template>
  <button
    type="button"
    class="save-btn"
    :class="{ active, compact }"
    :disabled="busy"
    :aria-pressed="active"
    :aria-label="active ? 'Unsave listing' : 'Save listing'"
    @click.stop.prevent="onClick"
  >
    <span class="icon" aria-hidden="true">{{ active ? '★' : '☆' }}</span>
    <span v-if="!compact">{{ busy ? 'Saving…' : active ? 'Saved' : 'Save' }}</span>
  </button>
</template>

<style scoped>
.save-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.45rem 0.85rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
  background: #fff;
  color: var(--color-navy);
  font: inherit;
  font-weight: 600;
  font-size: 0.875rem;
  cursor: pointer;
}

.save-btn:hover:not(:disabled) {
  border-color: var(--color-teal);
  color: var(--color-teal-dark);
}

.save-btn.active {
  border-color: var(--color-teal);
  background: color-mix(in srgb, var(--color-teal) 12%, #fff);
  color: var(--color-teal-dark);
}

.save-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.save-btn.compact {
  padding: 0.35rem 0.55rem;
}

.icon {
  font-size: 1rem;
  line-height: 1;
}
</style>
