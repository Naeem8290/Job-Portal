<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import AppNavbar from '@/components/AppNavbar.vue'

const year = new Date().getFullYear()
</script>

<template>
  <div class="layout-shell">
    <AppNavbar variant="public" />
    <main class="layout-main">
      <RouterView />
    </main>
    <footer class="site-footer">
      <div class="container footer-grid">
        <div>
          <p class="brand">IT Job Portal</p>
          <p class="blurb">
            Jobs, internships, and hiring updates for India’s tech talent — in one place.
          </p>
        </div>
        <nav aria-label="Footer">
          <RouterLink to="/jobs">Jobs</RouterLink>
          <RouterLink to="/internships">Internships</RouterLink>
          <RouterLink to="/hiring-feed">Hiring Feed</RouterLink>
          <RouterLink to="/pricing">Pricing</RouterLink>
          <RouterLink to="/register">Sign up</RouterLink>
        </nav>
      </div>
      <div class="container copyright">© {{ year }} IT Job Portal</div>
    </footer>
  </div>
</template>

<style scoped>
.site-footer {
  margin-top: auto;
  border-top: 1px solid var(--color-border);
  background: #fff;
  padding: 1.75rem 0 1.25rem;
}

.footer-grid {
  display: flex;
  justify-content: space-between;
  gap: 1.5rem;
  flex-wrap: wrap;
  align-items: start;
}

.brand {
  margin: 0 0 0.35rem;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: var(--text-lg);
  letter-spacing: var(--tracking-tight);
  color: #102a43;
}

.blurb {
  margin: 0;
  max-width: 28rem;
  color: var(--color-muted);
  font-size: var(--text-md);
}

nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem 1.25rem;
}

nav a {
  color: #243b53;
  text-decoration: none;
  font-weight: 600;
  font-size: 0.9rem;
}

nav a:hover {
  color: var(--color-teal-dark);
}

.copyright {
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-border);
  color: var(--color-muted);
  font-size: 0.82rem;
}
</style>
