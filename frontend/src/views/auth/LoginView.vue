<script setup lang="ts">
import { reactive } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import PasswordInput from '@/components/PasswordInput.vue'
import { useAuthStore } from '@/stores/auth'
import { getRememberPreference } from '@/utils/tokenStorage'
import { getApiErrorMessage } from '@/utils/errors'

const auth = useAuthStore()
const toast = useToast()
const router = useRouter()
const route = useRoute()

const form = reactive({
  email: '',
  password: '',
  rememberMe: getRememberPreference(),
})

async function submit() {
  try {
    await auth.login(form)
    toast.success('Welcome back')
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : null
    if (redirect) {
      await router.push(redirect)
      return
    }
    if (auth.isCandidate) await router.push({ name: 'candidate-dashboard' })
    else if (auth.isRecruiter) await router.push({ name: 'recruiter-dashboard' })
    else if (auth.isAdmin) await router.push({ name: 'admin-dashboard' })
    else if (auth.isHiringFeedEditor || auth.can('hiring_feed.manage'))
      await router.push({ name: 'hiring-feed-manage' })
    else await router.push({ name: 'home' })
  } catch (err) {
    toast.error(getApiErrorMessage(err, 'Invalid credentials'))
  }
}
</script>

<template>
  <div class="container page auth-page">
    <div class="card auth-card">
      <header class="page-header">
        <h1>Sign in</h1>
        <p>Access your candidate, recruiter, or admin workspace.</p>
      </header>

      <form class="form-grid" @submit.prevent="submit">
        <label>
          Email
          <input v-model="form.email" type="email" required autocomplete="email" />
        </label>
        <PasswordInput
          v-model="form.password"
          label="Password"
          autocomplete="current-password"
          required
        />
        <label class="check">
          <input v-model="form.rememberMe" type="checkbox" />
          Remember me
        </label>
        <button type="submit" class="btn btn-primary" :disabled="auth.loading">
          {{ auth.loading ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>

      <p class="switch">
        New here?
        <RouterLink to="/register">Create an account</RouterLink>
      </p>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  display: flex;
  justify-content: center;
}

.auth-card {
  width: min(420px, 100%);
}

.form-grid {
  display: grid;
  gap: 0.85rem;
}

.check {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
}

.check input {
  width: auto;
  margin: 0;
}

.switch {
  margin: 1rem 0 0;
  color: var(--color-muted);
  font-size: 0.9rem;
}
</style>
