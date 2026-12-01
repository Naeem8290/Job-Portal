<script setup lang="ts">
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { computed } from 'vue'

const route = useRoute()

const tabs = [
  { name: 'admin-pricing-plans', to: '/admin/pricing/plans', label: 'Plans' },
  { name: 'admin-pricing-features', to: '/admin/pricing/features', label: 'Features' },
  { name: 'admin-pricing-discounts', to: '/admin/pricing/discounts', label: 'Discounts' },
  { name: 'admin-pricing-trials', to: '/admin/pricing/trials', label: 'Trials' },
] as const

const activeName = computed(() => String(route.name || ''))
</script>

<template>
  <div class="pricing-admin">
    <header class="container page-header shell-head">
      <div>
        <h1>Pricing</h1>
        <p>Manage plans, features, discounts, and trials in one place.</p>
      </div>
    </header>

    <div class="container">
      <nav class="tabs" aria-label="Pricing sections">
        <RouterLink
          v-for="tab in tabs"
          :key="tab.to"
          :to="tab.to"
          class="tab"
          :class="{ active: activeName === tab.name }"
        >
          {{ tab.label }}
        </RouterLink>
      </nav>
    </div>

    <RouterView />
  </div>
</template>

<style scoped>
.shell-head {
  margin-bottom: 0.75rem;
  padding-bottom: 0;
}

.pricing-admin :deep(.tab-panel) {
  padding-top: 0;
}

.pricing-admin :deep(.tab-panel .page-header) {
  margin-bottom: 1rem;
}

.pricing-admin :deep(.tab-panel h2) {
  margin: 0 0 0.25rem;
  font-size: var(--text-xl);
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  padding: 0.3rem;
  margin-bottom: 1.25rem;
  border: 1px solid var(--color-border);
  border-radius: 0.85rem;
  background: #fff;
  width: fit-content;
  max-width: 100%;
}

.tab {
  padding: 0.5rem 0.95rem;
  border-radius: 0.65rem;
  text-decoration: none;
  color: #486581;
  font-size: var(--text-sm);
  font-weight: 600;
  border: 1px solid transparent;
}

.tab:hover {
  color: #102a43;
  background: #f8fafc;
}

.tab.active {
  color: #fff;
  background: #102a43;
}

.tab:focus-visible {
  outline: 2px solid #0d9488;
  outline-offset: 2px;
}
</style>
