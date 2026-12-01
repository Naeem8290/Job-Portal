import './assets/main.css'
import 'vue-toastification/dist/index.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import Toast, { POSITION, type PluginOptions } from 'vue-toastification'

import App from './App.vue'
import router from './router'
import { useAuthStore } from '@/stores/auth'
import { useMatchScoresStore } from '@/stores/matchScores'
import { useSavedListingsStore } from '@/stores/savedListings'
import { setUnauthorizedHandler } from '@/api/client'
import { getStoredToken } from '@/utils/tokenStorage'

const app = createApp(App)
const pinia = createPinia()

const toastOptions: PluginOptions = {
  position: POSITION.TOP_CENTER,
  timeout: 3500,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: false,
  showCloseButtonOnHover: false,
  hideProgressBar: true,
  closeButton: 'button',
  icon: true,
  maxToasts: 4,
  newestOnTop: true,
  // Bounce leave scales width/height and collapses the pill — use fade only
  transition: 'Vue-Toastification__fade',
  toastClassName: 'app-toast',
  bodyClassName: 'app-toast__body',
}

app.use(pinia)
app.use(router)
app.use(Toast, toastOptions)

const auth = useAuthStore(pinia)
const saved = useSavedListingsStore(pinia)
const matchScores = useMatchScoresStore(pinia)

setUnauthorizedHandler(() => {
  auth.clearSession()
  saved.clear()
  matchScores.clear()
  if (router.currentRoute.value.name !== 'login') {
    void router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
  }
})

async function bootstrapAuth() {
  if (!getStoredToken()) return
  await auth.fetchMe()
  if (auth.isCandidate) await saved.hydrate()
}

void bootstrapAuth()

app.mount('#app')
