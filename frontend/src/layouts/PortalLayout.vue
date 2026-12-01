<script setup lang="ts">
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppNavbar from '@/components/AppNavbar.vue'

type NavVariant = 'public' | 'candidate' | 'recruiter' | 'admin' | 'hiring_feed_editor'

const props = defineProps<{
  variant?: NavVariant
}>()

const route = useRoute()
const navVariant = computed<NavVariant>(
  () => props.variant ?? (route.meta.layoutVariant as NavVariant | undefined) ?? 'public',
)
</script>

<template>
  <div class="layout-shell">
    <AppNavbar :variant="navVariant" />
    <main class="layout-main">
      <RouterView />
    </main>
  </div>
</template>

