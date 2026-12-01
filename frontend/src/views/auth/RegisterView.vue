<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import PasswordInput from '@/components/PasswordInput.vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/auth'
import { getRememberPreference } from '@/utils/tokenStorage'
import { getApiErrorMessage } from '@/utils/errors'

type Role = 'candidate' | 'recruiter'

const auth = useAuthStore()
const toast = useToast()
const router = useRouter()
const route = useRoute()

const form = reactive({
  role: 'candidate' as Role,
  name: '',
  email: '',
  companyName: '',
  password: '',
  confirmPassword: '',
  rememberMe: getRememberPreference(),
})

const subtitle = computed(() =>
  form.role === 'recruiter'
    ? 'Post jobs, manage applicants, and grow your hiring pipeline.'
    : 'Build your profile, upload resumes, and track applications.',
)

function syncRoleFromRoute() {
  const q = String(route.query.type || '')
  if (q === 'recruiter' || q === 'candidate') form.role = q
}

watch(
  () => route.query.type,
  () => syncRoleFromRoute(),
  { immediate: true },
)

watch(
  () => form.role,
  (role) => {
    if (String(route.query.type || '') !== role) {
      void router.replace({ query: { ...route.query, type: role } })
    }
  },
)

async function submit() {
  if (form.password !== form.confirmPassword) {
    toast.error('Passwords do not match')
    return
  }
  if (form.password.length < 8) {
    toast.error('Password must be at least 8 characters')
    return
  }

  try {
    if (form.role === 'recruiter') {
      await auth.registerRecruiter({
        name: form.name,
        email: form.email,
        password: form.password,
        companyName: form.companyName,
        rememberMe: form.rememberMe,
      })
      toast.success('Recruiter account created')
      await router.push({ name: 'recruiter-dashboard' })
      return
    }

    await auth.registerCandidate({
      name: form.name,
      email: form.email,
      password: form.password,
      rememberMe: form.rememberMe,
    })
    toast.success('Account created')
    await router.push({ name: 'candidate-dashboard' })
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}
</script>

<template>
  <div class="container page auth-page">
    <div class="card auth-card">
      <header class="page-header">
        <h1>Create account</h1>
        <p>{{ subtitle }}</p>
      </header>

      <div class="role-toggle" role="group" aria-label="Account type">
        <button
          type="button"
          class="role-btn"
          :class="{ 'role-btn--active': form.role === 'candidate' }"
          @click="form.role = 'candidate'"
        >
          Candidate
        </button>
        <button
          type="button"
          class="role-btn"
          :class="{ 'role-btn--active': form.role === 'recruiter' }"
          @click="form.role = 'recruiter'"
        >
          Recruiter
        </button>
      </div>

      <form class="form-grid" @submit.prevent="submit">
        <label>
          {{ form.role === 'recruiter' ? 'Your name' : 'Full name' }}
          <input v-model="form.name" required autocomplete="name" />
        </label>
        <label>
          {{ form.role === 'recruiter' ? 'Work email' : 'Email' }}
          <input v-model="form.email" type="email" required autocomplete="email" />
        </label>
        <label v-if="form.role === 'recruiter'">
          Company name
          <input v-model="form.companyName" required autocomplete="organization" />
        </label>
        <PasswordInput
          v-model="form.password"
          label="Password"
          autocomplete="new-password"
          required
          :minlength="8"
        />
        <PasswordInput
          v-model="form.confirmPassword"
          label="Confirm password"
          autocomplete="new-password"
          required
          :minlength="8"
        />
        <label class="check">
          <input v-model="form.rememberMe" type="checkbox" />
          Remember me
        </label>
        <button type="submit" class="btn btn-primary" :disabled="auth.loading">
          {{
            auth.loading
              ? 'Creating…'
              : form.role === 'recruiter'
                ? 'Create recruiter account'
                : 'Create candidate account'
          }}
        </button>
      </form>

      <p class="switch">Already registered? <RouterLink to="/login">Sign in</RouterLink></p>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  display: flex;
  justify-content: center;
}

.auth-card {
  width: min(440px, 100%);
}

.role-toggle {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.4rem;
  margin-bottom: 1rem;
}

.role-btn {
  border: 1px solid var(--color-border);
  background: #fff;
  color: var(--color-heading);
  border-radius: var(--radius-md, 0.5rem);
  padding: 0.55rem 0.75rem;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.role-btn--active {
  border-color: var(--color-teal);
  background: color-mix(in srgb, var(--color-teal) 14%, #fff);
  color: var(--color-teal-dark, var(--color-teal));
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
  margin-top: 1rem;
  color: var(--color-muted);
  font-size: 0.9rem;
}
</style>
