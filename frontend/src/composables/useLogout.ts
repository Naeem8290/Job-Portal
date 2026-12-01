import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

/** Clear session and send the user to the public home page. */
export function useLogout() {
  const auth = useAuthStore()
  const router = useRouter()

  async function logoutToHome() {
    await auth.logout()
    await router.replace({ name: 'home' })
  }

  return { logoutToHome }
}
