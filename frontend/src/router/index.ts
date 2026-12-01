import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import portalRoute from '@/router/portalRoute'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: () => ({ top: 0 }),
  routes: portalRoute,
})

function roleHome(role?: string) {
  if (role === 'candidate') return { name: 'candidate-dashboard' }
  if (role === 'recruiter') return { name: 'recruiter-dashboard' }
  if (role === 'admin') return { name: 'admin-dashboard' }
  if (role === 'hiring_feed_editor') return { name: 'hiring-feed-manage' }
  return { name: 'home' }
}

router.beforeEach(async (to: RouteLocationNormalized) => {
  const auth = useAuthStore()
  if (auth.token && !auth.user) {
    await auth.fetchMe()
  }

  const requiredRole = to.matched.find((r) => r.meta.role)?.meta.role as string | undefined
  const requiredPermission = to.matched.find((r) => r.meta.permission)?.meta.permission as
    | string
    | undefined
  const isGuestRoute = to.matched.some((r) => r.meta.guest)

  if (requiredRole) {
    if (!auth.isAuthenticated) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    if (auth.user?.role !== requiredRole) {
      return roleHome(auth.user?.role)
    }
  }

  if (requiredPermission) {
    if (!auth.isAuthenticated) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    if (!auth.can(requiredPermission as 'hiring_feed.manage')) {
      return roleHome(auth.user?.role)
    }
  }

  const requiresAuth = to.matched.some((r) => r.meta.auth)
  if (requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (isGuestRoute && auth.isAuthenticated) {
    return roleHome(auth.user?.role)
  }

  if (to.meta.title) {
    document.title = `${to.meta.title} · IT Job Portal`
  } else {
    document.title = 'IT Job Portal'
  }

  return true
})

export default router
