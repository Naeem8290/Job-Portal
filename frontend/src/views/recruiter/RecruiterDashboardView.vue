<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Recruiter overview</h1>
      <p>Manage company profile, listings, and applicants.</p>
    </header>
    <div class="grid">
      <RouterLink to="/recruiter/company" class="card tile">Company profile</RouterLink>
      <RouterLink to="/recruiter/listings" class="card tile">Job listings</RouterLink>
      <RouterLink to="/recruiter/candidates" class="card tile">Discover candidates</RouterLink>
      <RouterLink to="/recruiter/team" class="card tile">Team members</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
.tile { text-decoration: none; color: var(--color-heading); font-weight: 600; }
</style>
