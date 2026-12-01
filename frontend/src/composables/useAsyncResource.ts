import { onMounted, ref } from 'vue'
import { getApiErrorMessage } from '@/utils/errors'

export function useAsyncResource<T>(loader: () => Promise<T>, options?: { immediate?: boolean }) {
  const data = ref<T | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const success = ref(false)

  async function load() {
    loading.value = true
    error.value = null
    success.value = false
    try {
      data.value = await loader()
      success.value = true
    } catch (err) {
      error.value = getApiErrorMessage(err)
      data.value = null
    } finally {
      loading.value = false
    }
  }

  if (options?.immediate !== false) {
    onMounted(() => {
      void load()
    })
  }

  return { data, loading, error, success, load, reload: load }
}
