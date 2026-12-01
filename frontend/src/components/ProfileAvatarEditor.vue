<script setup lang="ts">
import { ref } from 'vue'
import UserAvatar from '@/components/UserAvatar.vue'
import * as authApi from '@/api/auth'
import { useAuthStore } from '@/stores/auth'
import { useToast } from 'vue-toastification'
import { getApiErrorMessage } from '@/utils/errors'

defineProps<{
  name?: string
}>()

const auth = useAuthStore()
const toast = useToast()
const busy = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

async function onGenderChange(event: Event) {
  const gender = (event.target as HTMLSelectElement).value as 'male' | 'female' | 'other'
  busy.value = true
  try {
    const user = await authApi.updateMe({ gender })
    auth.user = user
    toast.success('Gender saved')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busy.value = false
  }
}

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  busy.value = true
  try {
    const user = await authApi.uploadAvatar(file)
    auth.user = user
    toast.success('Photo uploaded')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busy.value = false
    input.value = ''
  }
}

async function removePhoto() {
  busy.value = true
  try {
    const user = await authApi.removeAvatar()
    auth.user = user
    toast.success('Photo removed')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="avatar-editor">
    <UserAvatar
      :name="name || auth.user?.name"
      :gender="auth.user?.gender"
      :avatar-url="auth.user?.avatarUrl"
      size="lg"
    />
    <div class="controls">
      <label>
        Gender
        <select
          :value="auth.user?.gender || 'male'"
          :disabled="busy"
          @change="onGenderChange"
        >
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other / prefer not to say</option>
        </select>
      </label>
      <p class="hint">Used for your default avatar when no photo is uploaded.</p>
      <div class="row">
        <button type="button" class="btn btn-primary" :disabled="busy" @click="fileInput?.click()">
          Upload photo
        </button>
        <button
          v-if="auth.user?.avatarUrl"
          type="button"
          class="btn btn-ghost"
          :disabled="busy"
          @click="removePhoto"
        >
          Remove photo
        </button>
      </div>
      <input
        ref="fileInput"
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        class="hidden"
        @change="onFile"
      />
    </div>
  </div>
</template>

<style scoped>
.avatar-editor {
  display: flex;
  gap: 1.25rem;
  align-items: center;
  flex-wrap: wrap;
  grid-column: 1 / -1;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--color-border);
  margin-bottom: 0.5rem;
}

.controls {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 220px;
  flex: 1;
}

.hint {
  margin: 0;
  font-size: 0.85rem;
  color: var(--color-muted);
  font-weight: 400;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.hidden {
  display: none;
}
</style>
