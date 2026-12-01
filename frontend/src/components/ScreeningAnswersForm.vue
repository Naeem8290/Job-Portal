<script setup lang="ts">
import { reactive, watch } from 'vue'
import type { ScreeningQuestion } from '@/types'

const props = defineProps<{
  questions: ScreeningQuestion[]
}>()

const answers = reactive<Record<string, unknown>>({})

function reset() {
  for (const key of Object.keys(answers)) delete answers[key]
  for (const q of props.questions) {
    const id = String(q.id)
    if (q.questionType === 'multiple_choice') answers[id] = [] as string[]
    else answers[id] = ''
  }
}

watch(
  () => props.questions.map((q) => q.id).join(','),
  () => reset(),
  { immediate: true },
)

function toggleMulti(id: string, option: string, checked: boolean) {
  const current = Array.isArray(answers[id]) ? [...(answers[id] as string[])] : []
  answers[id] = checked ? [...new Set([...current, option])] : current.filter((o) => o !== option)
}

function validate(): string | null {
  for (const q of props.questions) {
    if (!q.isRequired) continue
    const value = answers[String(q.id)]
    if (q.questionType === 'multiple_choice') {
      if (!Array.isArray(value) || !value.length) return `Please answer: ${q.questionText}`
    } else if (value == null || String(value).trim() === '') {
      return `Please answer: ${q.questionText}`
    }
  }
  return null
}

function toPayload() {
  return props.questions
    .filter((q) => q.id != null)
    .map((q) => ({
      questionId: q.id!,
      value: answers[String(q.id)],
    }))
}

defineExpose({ validate, toPayload })
</script>

<template>
  <div v-if="questions.length" class="answers">
    <h3>Screening questions</h3>
    <div v-for="q in questions" :key="String(q.id)" class="q">
      <p class="q__text">
        {{ q.questionText }}
        <span v-if="q.isRequired" class="req">*</span>
      </p>

      <input
        v-if="q.questionType === 'short_text'"
        v-model="answers[String(q.id)]"
        type="text"
        maxlength="2000"
        :required="q.isRequired"
      />

      <select
        v-else-if="q.questionType === 'yes_no'"
        v-model="answers[String(q.id)]"
        :required="q.isRequired"
      >
        <option value="">Select…</option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </select>

      <select
        v-else-if="q.questionType === 'single_choice'"
        v-model="answers[String(q.id)]"
        :required="q.isRequired"
      >
        <option value="">Select…</option>
        <option v-for="opt in q.options || []" :key="opt" :value="opt">{{ opt }}</option>
      </select>

      <div v-else-if="q.questionType === 'multiple_choice'" class="checks">
        <label v-for="opt in q.options || []" :key="opt" class="check">
          <input
            type="checkbox"
            :checked="Array.isArray(answers[String(q.id)]) && (answers[String(q.id)] as string[]).includes(opt)"
            @change="
              toggleMulti(String(q.id), opt, ($event.target as HTMLInputElement).checked)
            "
          />
          {{ opt }}
        </label>
      </div>
    </div>
  </div>
</template>

<style scoped>
.answers {
  display: grid;
  gap: 0.75rem;
  width: 100%;
  text-align: left;
}

h3 {
  margin: 0;
  font-size: 0.95rem;
}

.q {
  display: grid;
  gap: 0.35rem;
}

.q__text {
  margin: 0;
  font-size: 0.88rem;
  font-weight: 600;
}

.req {
  color: #b91c1c;
}

.checks {
  display: grid;
  gap: 0.3rem;
}

.check {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.4rem;
  font-weight: 500;
  font-size: 0.88rem;
}

.check input {
  width: auto;
  margin: 0;
}
</style>
