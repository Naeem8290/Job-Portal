<script setup lang="ts">
import { reactive, ref } from 'vue'
import ProfileAvatarEditor from '@/components/ProfileAvatarEditor.vue'
import { useAuthStore } from '@/stores/auth'
import * as authApi from '@/api/auth'
import { useToast } from 'vue-toastification'
import { getApiErrorMessage } from '@/utils/errors'

const auth = useAuthStore()
const toast = useToast()
const saving = ref(false)
const form = reactive({
  name: auth.user?.name || '',
})

async function save() {
  saving.value = true
  try {
    const user = await authApi.updateMe({ name: form.name.trim() })
    auth.user = user
    toast.success('Profile updated')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Your profile</h1>
      <p>Upload a photo and set your gender for the default avatar.</p>
    </header>

    <form class="card form-grid" @submit.prevent="save">
      <ProfileAvatarEditor :name="form.name" />
      <label>
        Display name
        <input v-model="form.name" required maxlength="120" />
      </label>
      <label>
        Email
        <input :value="auth.user?.email" type="email" disabled />
      </label>
      <button type="submit" class="btn btn-primary" :disabled="saving">
        {{ saving ? 'Saving…' : 'Save' }}
      </button>
    </form>
  </div>
</template>
