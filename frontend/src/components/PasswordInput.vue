<script setup lang="ts">
import { ref } from 'vue'

defineProps<{
  modelValue: string
  label?: string
  autocomplete?: string
  required?: boolean
  minlength?: number
  placeholder?: string
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const visible = ref(false)
</script>

<template>
  <label class="password-field">
    {{ label || 'Password' }}
    <div class="password-field__control">
      <input
        :value="modelValue"
        :type="visible ? 'text' : 'password'"
        :autocomplete="autocomplete || 'current-password'"
        :required="required"
        :minlength="minlength"
        :placeholder="placeholder"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />
      <button
        type="button"
        class="toggle"
        :aria-label="visible ? 'Hide password' : 'Show password'"
        :aria-pressed="visible"
        @click="visible = !visible"
      >
        <!-- Eye open: password is visible; click to hide -->
        <svg
          v-if="visible"
          class="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <!-- Eye closed: password is hidden; click to show -->
        <svg
          v-else
          class="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M4 14c2.2-2.8 5-4.2 8-4.2s5.8 1.4 8 4.2" />
          <path d="M8.2 13.2v2.2" />
          <path d="M10.4 12.5v2.6" />
          <path d="M12 12.2v2.8" />
          <path d="M13.6 12.5v2.6" />
          <path d="M15.8 13.2v2.2" />
        </svg>
      </button>
    </div>
  </label>
</template>

<style scoped>
.password-field {
  display: grid;
  gap: 0.35rem;
}

.password-field__control {
  position: relative;
  display: grid;
}

.password-field__control input {
  padding-right: 2.75rem;
}

.toggle {
  position: absolute;
  right: 0.25rem;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: transparent;
  color: var(--color-heading);
  cursor: pointer;
  padding: 0.4rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md, 0.5rem);
}

.toggle:hover {
  color: var(--color-teal);
}

.icon {
  width: 1.25rem;
  height: 1.25rem;
  display: block;
}
</style>
