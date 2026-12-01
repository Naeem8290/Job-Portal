<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    name?: string
    gender?: 'male' | 'female' | 'other' | string | null
    avatarUrl?: string | null
    size?: 'sm' | 'md' | 'lg'
  }>(),
  { size: 'md' },
)

function resolveUrl(url?: string | null) {
  if (!url) return null
  if (/^https?:\/\//i.test(url)) return url
  const api = import.meta.env.VITE_API_URL || 'http://localhost:3335/api/v1'
  const origin = String(api).replace(/\/api\/v1\/?$/, '')
  return `${origin}${url.startsWith('/') ? url : `/${url}`}`
}

const src = computed(() => resolveUrl(props.avatarUrl))

const initials = computed(() => {
  const parts = (props.name || '?').trim().split(/\s+/).filter(Boolean)
  const first = parts[0]
  const second = parts[1]
  if (!first) return '?'
  if (!second) return first.slice(0, 2).toUpperCase()
  return `${first[0] ?? ''}${second[0] ?? ''}`.toUpperCase()
})

const tone = computed(() => (props.gender === 'female' ? 'female' : 'male'))
</script>

<template>
  <span class="user-avatar" :class="[`user-avatar--${size}`, `user-avatar--${tone}`]" :title="name">
    <img v-if="src" :src="src" :alt="name || 'Profile photo'" class="user-avatar__img" />
    <svg
      v-else-if="tone === 'female'"
      class="user-avatar__icon"
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="32" fill="currentColor" opacity="0.12" />
      <circle cx="32" cy="24" r="10" fill="currentColor" />
      <path
        d="M16 52c2.5-10 10-15 16-15s13.5 5 16 15"
        fill="currentColor"
      />
      <path
        d="M22 18c2-6 8-9 12-8 5 1 9 5 10 10"
        fill="none"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
      />
    </svg>
    <svg v-else class="user-avatar__icon" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill="currentColor" opacity="0.12" />
      <circle cx="32" cy="24" r="10" fill="currentColor" />
      <path d="M16 52c2.5-10 10-15 16-15s13.5 5 16 15" fill="currentColor" />
    </svg>
    <span v-if="!src" class="sr-only">{{ initials }}</span>
  </span>
</template>

<style scoped>
.user-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  overflow: hidden;
  flex-shrink: 0;
  background: #fff;
}

.user-avatar--sm {
  width: 1.75rem;
  height: 1.75rem;
}

.user-avatar--md {
  width: 2.4rem;
  height: 2.4rem;
}

.user-avatar--lg {
  width: 4.5rem;
  height: 4.5rem;
}

.user-avatar--male {
  color: #0f766e;
}

.user-avatar--female {
  color: #be185d;
}

.user-avatar__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-avatar__icon {
  width: 100%;
  height: 100%;
  display: block;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}
</style>
