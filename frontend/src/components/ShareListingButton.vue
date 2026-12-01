<script setup lang="ts">
import { ref } from 'vue'
import { useToast } from 'vue-toastification'

const props = defineProps<{
  title: string
  url?: string
}>()

const toast = useToast()
const busy = ref(false)

function shareUrl() {
  return props.url || (typeof window !== 'undefined' ? window.location.href : '')
}

async function copyLink(url: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(url)
    return
  }
  const input = document.createElement('input')
  input.value = url
  document.body.appendChild(input)
  input.select()
  const ok = document.execCommand('copy')
  document.body.removeChild(input)
  if (!ok) throw new Error('Copy failed')
}

async function onShare() {
  if (busy.value) return
  busy.value = true
  const url = shareUrl()
  const title = props.title || 'IT Job Portal listing'
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title, text: title, url })
      toast.success('Shared')
      return
    }
    await copyLink(url)
    toast.success('Link copied')
  } catch (err) {
    const name = err instanceof DOMException ? err.name : ''
    if (name === 'AbortError') return
    try {
      await copyLink(url)
      toast.success('Link copied')
    } catch {
      toast.error('Unable to share or copy link')
    }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <button type="button" class="btn btn-ghost" :disabled="busy" aria-label="Share listing" @click="onShare">
    {{ busy ? 'Sharing…' : 'Share' }}
  </button>
</template>
