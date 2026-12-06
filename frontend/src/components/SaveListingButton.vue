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
    <svg
      class="icon"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      :fill="active ? 'currentColor' : 'none'"
      aria-hidden="true"
    >
      <path
        d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linejoin="round"
      />
    </svg>
    <span v-if="!compact">{{ busy ? 'Saving…' : active ? 'Saved' : 'Save' }}</span>
  </button>
</template>

<style scoped>
.save-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  min-height: 2rem;
  padding: 0.375rem 0.75rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-secondary);
  font: inherit;
  font-weight: 500;
  font-size: var(--text-sm);
  cursor: pointer;
  transition:
    background-color 150ms var(--ease-out),
    border-color 150ms var(--ease-out),
    color 150ms var(--ease-out),
    transform 120ms var(--ease-out);
}

.save-btn:hover:not(:disabled) {
  border-color: var(--color-teal);
  color: var(--color-teal-dark);
  background: var(--color-surface-raised);
}

.save-btn:focus-visible {
  outline: 2px solid var(--color-teal);
  outline-offset: 2px;
}

.save-btn:active:not(:disabled) {
  transform: scale(0.98);
}

.save-btn.active {
  border-color: rgb(13 148 136 / 35%);
  background: rgb(13 148 136 / 10%);
  color: var(--color-teal-dark);
}

.save-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.save-btn.compact {
  padding: 0.375rem 0.5rem;
}

.icon {
  flex-shrink: 0;
}
</style>
