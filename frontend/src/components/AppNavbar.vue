<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { useLogout } from '@/composables/useLogout'
import UserAvatar from '@/components/UserAvatar.vue'

type NavVariant = 'public' | 'candidate' | 'recruiter' | 'admin' | 'hiring_feed_editor'

type NavLink = {
  to: string
  label: string
  exact?: boolean
}

const props = defineProps<{
  variant: NavVariant
}>()

const auth = useAuthStore()
const { isAuthenticated, user } = storeToRefs(auth)
const { logoutToHome } = useLogout()
const route = useRoute()

const menuOpen = ref(false)
const mobileOpen = ref(false)
const menuRoot = ref<HTMLElement | null>(null)

/** Public layout hosts Jobs/Internships — keep role nav when logged in. */
const mode = computed<NavVariant>(() => {
  if (props.variant !== 'public') return props.variant
  if (!isAuthenticated.value) return 'public'
  const role = user.value?.role
  if (
    role === 'candidate' ||
    role === 'recruiter' ||
    role === 'admin' ||
    role === 'hiring_feed_editor'
  ) {
    return role
  }
  return 'public'
})

const canManageHiringFeed = computed(() => auth.can('hiring_feed.manage'))

const brandTo = computed(() => {
  if (mode.value === 'candidate') return '/candidate'
  if (mode.value === 'recruiter') return '/recruiter'
  if (mode.value === 'admin') return '/admin'
  if (mode.value === 'hiring_feed_editor') return '/manage/hiring-feed'
  return '/'
})

const brandLabel = computed(() =>
  props.variant === 'admin' ? 'IT Job Portal · Admin' : 'IT Job Portal',
)

const discoverLinks: NavLink[] = [
  { to: '/jobs', label: 'Jobs' },
  { to: '/internships', label: 'Internships' },
  { to: '/hiring-feed', label: 'Hiring Feed' },
]

const primaryLinks = computed<NavLink[]>(() => {
  if (mode.value === 'candidate') {
    return [
      ...discoverLinks,
      { to: '/candidate/applications', label: 'Applications' },
    ]
  }
  if (mode.value === 'hiring_feed_editor') {
    return [
      ...discoverLinks,
      { to: '/manage/hiring-feed', label: 'My posts', exact: true },
    ]
  }
  if (mode.value === 'recruiter') {
    if (props.variant === 'public') {
      return [
        ...discoverLinks,
        { to: '/recruiter/listings', label: 'My jobs' },
        { to: '/recruiter/candidates', label: 'Candidates' },
      ]
    }
    return [
      { to: '/recruiter/listings', label: 'My jobs' },
      { to: '/recruiter/candidates', label: 'Candidates' },
      { to: '/recruiter/billing', label: 'Billing' },
      ...(canManageHiringFeed.value
        ? [{ to: '/manage/hiring-feed', label: 'Hiring Feed posts' }]
        : []),
    ]
  }
  if (mode.value === 'admin') {
    if (props.variant === 'public') {
      return discoverLinks
    }
    return [
      { to: '/admin', label: 'Overview', exact: true },
      { to: '/admin/companies', label: 'Companies' },
      { to: '/admin/pricing', label: 'Pricing' },
      { to: '/admin/hiring-posts', label: 'Hiring posts' },
      { to: '/admin/reports', label: 'Reports' },
      { to: '/admin/users', label: 'Users' },
      { to: '/admin/audit', label: 'Audit' },
    ]
  }
  return discoverLinks
})

const accountLinks = computed<NavLink[]>(() => {
  if (mode.value === 'candidate') {
    return [
      { to: '/candidate', label: 'Dashboard', exact: true },
      { to: '/candidate/saved', label: 'Saved jobs' },
      { to: '/hiring-feed/saved', label: 'Saved Hiring Feed' },
      { to: '/candidate/profile', label: 'Profile' },
      { to: '/candidate/portfolio', label: 'Portfolio' },
      { to: '/candidate/resumes', label: 'Resumes' },
      { to: '/recently-viewed', label: 'Recently viewed' },
    ]
  }
  if (mode.value === 'recruiter') {
    const links: NavLink[] = [
      { to: '/recruiter', label: 'Dashboard', exact: true },
      { to: '/recruiter/company', label: 'Company' },
      { to: '/recruiter/team', label: 'Team' },
      { to: '/account/profile', label: 'Profile' },
    ]
    if (canManageHiringFeed.value) {
      links.push({ to: '/manage/hiring-feed', label: 'Hiring Feed posts' })
    }
    return links
  }
  if (mode.value === 'hiring_feed_editor') {
    return [
      { to: '/manage/hiring-feed', label: 'Dashboard', exact: true },
      { to: '/hiring-feed/saved', label: 'Saved posts' },
      { to: '/account/profile', label: 'Profile' },
    ]
  }
  if (mode.value === 'admin') {
    const links: NavLink[] = [{ to: '/account/profile', label: 'Profile' }]
    if (props.variant === 'public') {
      links.unshift({ to: '/admin', label: 'Admin dashboard', exact: true })
    }
    return links
  }
  return [{ to: '/account/profile', label: 'Profile' }]
})

const isGuest = computed(() => !isAuthenticated.value && props.variant === 'public')

const showAccount = computed(() => !isGuest.value)

const displayName = computed(() => user.value?.name || user.value?.email || 'Account')

function closeMenus() {
  menuOpen.value = false
  mobileOpen.value = false
}

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function toggleMobile() {
  mobileOpen.value = !mobileOpen.value
  if (!mobileOpen.value) menuOpen.value = false
}

async function onLogout() {
  closeMenus()
  await logoutToHome()
}

function onDocClick(event: MouseEvent) {
  if (!menuOpen.value) return
  const target = event.target as Node
  if (menuRoot.value && !menuRoot.value.contains(target)) {
    menuOpen.value = false
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') closeMenus()
}

watch(
  () => route.fullPath,
  () => closeMenus(),
)

onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <header class="layout-nav">
    <div class="layout-nav__inner app-navbar">
      <RouterLink :to="brandTo" class="brand" @click="closeMenus">{{ brandLabel }}</RouterLink>

      <nav class="nav-primary" aria-label="Primary">
        <RouterLink
          v-for="link in primaryLinks"
          :key="link.to + link.label"
          :to="link.to"
          :class="{ 'nav-root': link.exact }"
        >
          {{ link.label }}
        </RouterLink>
      </nav>

      <div class="nav-actions">
        <RouterLink
          v-if="variant === 'public'"
          to="/jobs"
          class="nav-search"
          aria-label="Search jobs"
          title="Search jobs"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.5" />
            <path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          </svg>
        </RouterLink>

        <template v-if="isGuest">
          <RouterLink to="/login" class="nav-text-link">Log in</RouterLink>
          <RouterLink to="/register" class="btn btn-primary nav-cta">Sign up</RouterLink>
        </template>

        <template v-else>
          <div v-if="showAccount" ref="menuRoot" class="account-menu">
            <button
              type="button"
              class="account-trigger"
              :aria-expanded="menuOpen"
              aria-haspopup="menu"
              @click.stop="toggleMenu"
            >
              <UserAvatar
                :name="displayName"
                :gender="user?.gender"
                :avatar-url="user?.avatarUrl"
                size="sm"
              />
              <span class="account-name">{{ displayName }}</span>
              <svg class="account-caret" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <div v-if="menuOpen" class="account-dropdown" role="menu">
              <RouterLink
                v-for="link in accountLinks"
                :key="link.to + link.label"
                :to="link.to"
                :class="{ 'nav-root': link.exact }"
                role="menuitem"
                @click="closeMenus"
              >
                {{ link.label }}
              </RouterLink>
              <button type="button" class="account-logout" role="menuitem" @click="onLogout">
                Log out
              </button>
            </div>
          </div>
        </template>

        <button
          type="button"
          class="nav-burger"
          :aria-expanded="mobileOpen"
          aria-label="Toggle menu"
          @click="toggleMobile"
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </div>

    <div v-if="mobileOpen" class="nav-mobile" id="nav-mobile-panel">
      <nav class="nav-mobile__section" aria-label="Primary mobile">
        <RouterLink
          v-for="link in primaryLinks"
          :key="'m-' + link.to + link.label"
          :to="link.to"
          :class="{ 'nav-root': link.exact }"
          @click="closeMenus"
        >
          {{ link.label }}
        </RouterLink>
      </nav>

      <div class="nav-mobile__section">
        <template v-if="isGuest">
          <RouterLink to="/login" @click="closeMenus">Log in</RouterLink>
          <RouterLink to="/register" class="btn btn-primary" @click="closeMenus">Sign up</RouterLink>
        </template>
        <template v-else>
          <RouterLink
            v-for="link in accountLinks"
            :key="'ma-' + link.to + link.label"
            :to="link.to"
            :class="{ 'nav-root': link.exact }"
            @click="closeMenus"
          >
            {{ link.label }}
          </RouterLink>
          <button type="button" class="btn btn-ghost" @click="onLogout">Log out</button>
        </template>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-navbar {
  gap: 1.25rem;
}

.nav-primary {
  display: none;
  align-items: center;
  gap: 0.35rem 1.15rem;
  flex: 1;
}

.nav-search {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: var(--radius-md);
  color: var(--color-secondary);
  text-decoration: none;
  border: 1px solid transparent;
  transition:
    background-color 150ms var(--ease-out),
    border-color 150ms var(--ease-out),
    color 150ms var(--ease-out);
}

.nav-search:hover,
.nav-search:focus-visible {
  color: var(--color-teal-dark);
  border-color: var(--color-border-strong);
  background: var(--color-surface-raised);
  outline: none;
}

.nav-primary a,
.nav-text-link {
  text-decoration: none;
  color: var(--color-heading);
  font-family: var(--font-sans);
  font-weight: 500;
  font-size: var(--text-sm);
  letter-spacing: var(--tracking-normal);
}

.nav-primary a.router-link-active,
.nav-mobile a.router-link-active {
  color: var(--color-teal-dark);
  font-weight: 600;
}

.nav-primary a.nav-root.router-link-active:not(.router-link-exact-active),
.nav-mobile a.nav-root.router-link-active:not(.router-link-exact-active) {
  color: var(--color-heading);
  font-weight: 500;
}

.nav-primary a.router-link-exact-active,
.nav-mobile a.router-link-exact-active {
  color: var(--color-teal-dark);
  font-weight: 600;
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-left: auto;
}

.nav-cta {
  display: none;
  padding: 0.45rem 0.9rem;
  font-size: 0.875rem;
}

.nav-text-link {
  display: none;
}

.account-menu {
  position: relative;
  display: none;
}

.account-trigger {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 0.5rem 0.25rem 0.25rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-heading);
  cursor: pointer;
  font: inherit;
  font-weight: 500;
  font-size: 0.875rem;
  transition:
    background-color 150ms var(--ease-out),
    border-color 150ms var(--ease-out);
}

.account-trigger:hover {
  background: var(--color-surface-raised);
}

.account-trigger:focus-visible {
  outline: 2px solid var(--color-teal);
  outline-offset: 2px;
}

.account-name {
  max-width: 8rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-caret {
  color: var(--color-muted);
  flex-shrink: 0;
}

.account-dropdown {
  position: absolute;
  top: calc(100% + 0.4rem);
  right: 0;
  min-width: 12.5rem;
  padding: 0.4rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  z-index: 120;
}

.account-dropdown a,
.account-logout {
  display: block;
  width: 100%;
  text-align: left;
  padding: 0.55rem 0.7rem;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-heading);
  font: inherit;
  font-size: 0.9rem;
  font-weight: 500;
  text-decoration: none;
  cursor: pointer;
}

.account-dropdown a:hover,
.account-logout:hover {
  background: var(--color-bg-accent);
}

.account-logout {
  margin-top: 0.25rem;
  border-top: 1px solid var(--color-border);
  border-radius: 0 0 var(--radius-sm) var(--radius-sm);
  color: var(--color-negative);
}

.nav-burger {
  display: inline-flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0.55rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  cursor: pointer;
}

.nav-burger span {
  display: block;
  height: 2px;
  width: 100%;
  background: var(--color-heading);
  border-radius: 1px;
}

.nav-mobile {
  border-top: 1px solid color-mix(in srgb, var(--color-border) 70%, transparent);
  background: rgb(255 255 255 / 98%);
  padding: 0.75rem 1rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.nav-mobile__section {
  width: var(--container);
  margin-inline: auto;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.nav-mobile__section a {
  text-decoration: none;
  color: var(--color-heading);
  font-weight: 500;
  font-size: 0.95rem;
  padding: 0.55rem 0.15rem;
}

.nav-mobile__section .btn {
  width: 100%;
  margin-top: 0.25rem;
}

@media (min-width: 768px) {
  .nav-primary {
    display: flex;
  }

  .nav-text-link,
  .nav-cta,
  .account-menu {
    display: inline-flex;
  }

  .nav-burger,
  .nav-mobile {
    display: none;
  }
}
</style>
