<script setup lang="ts">
import { RouterLink } from 'vue-router'

const workspaceItems = [
  {
    to: '/recruiter/listings',
    title: 'Job listings',
    description: 'Create, publish, and manage open roles and internships',
    action: 'Manage listings',
  },
  {
    to: '/recruiter/candidates',
    title: 'Discover candidates',
    description: 'Search candidate profiles by skills, experience, and availability',
    action: 'Browse talent',
  },
  {
    to: '/recruiter/company',
    title: 'Company profile',
    description: 'Update company details, verification status, and branding',
    action: 'Edit profile',
  },
  {
    to: '/recruiter/team',
    title: 'Team members',
    description: 'Invite recruiters and manage workspace permissions',
    action: 'Manage team',
  },
]
</script>

<template>
  <div class="container page">
    <header class="page-header dash-head">
      <div>
        <h1>Recruiter overview</h1>
        <p>Manage company profile, open listings, and candidate pipeline</p>
      </div>
      <div class="dash-actions">
        <RouterLink to="/recruiter/candidates" class="btn btn-ghost">Discover candidates</RouterLink>
        <RouterLink to="/recruiter/listings" class="btn btn-primary">Job listings</RouterLink>
      </div>
    </header>

    <section class="workspace-grid" aria-label="Recruiter workspace">
      <RouterLink
        v-for="item in workspaceItems"
        :key="item.to"
        :to="item.to"
        class="card workspace-card"
      >
        <div class="workspace-card__body">
          <h2>{{ item.title }}</h2>
          <p>{{ item.description }}</p>
        </div>
        <span class="workspace-card__foot">
          <span>{{ item.action }}</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
      </RouterLink>
    </section>
  </div>
</template>

<style scoped>
.dash-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.dash-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.workspace-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
}

.workspace-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1rem;
  text-decoration: none;
  color: var(--color-heading);
  transition:
    border-color 150ms var(--ease-out),
    background-color 150ms var(--ease-out);
}

.workspace-card:hover {
  border-color: var(--color-border-strong);
  background: var(--color-surface);
}

.workspace-card:focus-visible {
  outline: 2px solid var(--color-teal);
  outline-offset: 2px;
}

.workspace-card__body h2 {
  margin: 0 0 0.25rem;
  font-size: var(--text-base);
  font-weight: 500;
}

.workspace-card__body p {
  margin: 0;
  color: var(--color-secondary);
  font-size: var(--text-sm);
}

.workspace-card__foot {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--color-teal-dark);
}
</style>
