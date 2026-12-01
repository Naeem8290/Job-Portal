<script setup lang="ts">
import { computed } from 'vue'
import type { ScreeningQuestion, ScreeningQuestionType } from '@/types'

type DraftQuestion = ScreeningQuestion & { key: string }

const props = defineProps<{
  modelValue: DraftQuestion[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: DraftQuestion[]]
}>()

const questions = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const types: { value: ScreeningQuestionType; label: string }[] = [
  { value: 'short_text', label: 'Short text' },
  { value: 'yes_no', label: 'Yes / No' },
  { value: 'single_choice', label: 'Single choice' },
  { value: 'multiple_choice', label: 'Multiple choice' },
]

function isChoice(type: ScreeningQuestionType) {
  return type === 'single_choice' || type === 'multiple_choice'
}

function update(index: number, patch: Partial<DraftQuestion>) {
  const next = questions.value.map((q, i) => (i === index ? { ...q, ...patch } : q))
  questions.value = next
}

function getQuestion(index: number): DraftQuestion | undefined {
  return questions.value[index]
}

function setType(index: number, type: ScreeningQuestionType) {
  const current = getQuestion(index)
  if (!current) return
  const patch: Partial<DraftQuestion> = { questionType: type }
  if (!isChoice(type)) patch.options = undefined
  else if (!current.options?.length) patch.options = ['Option 1', 'Option 2']
  update(index, patch)
}

function setOption(index: number, optIndex: number, value: string) {
  const current = getQuestion(index)
  if (!current) return
  const options = [...(current.options || [])]
  options[optIndex] = value
  update(index, { options })
}

function addOption(index: number) {
  const current = getQuestion(index)
  if (!current) return
  const options = [...(current.options || []), `Option ${(current.options?.length || 0) + 1}`]
  update(index, { options })
}

function removeOption(index: number, optIndex: number) {
  const current = getQuestion(index)
  if (!current) return
  const options = (current.options || []).filter((_, i) => i !== optIndex)
  update(index, { options })
}

function addQuestion() {
  questions.value = [
    ...questions.value,
    {
      key: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      questionText: '',
      questionType: 'short_text',
      isRequired: true,
      sortOrder: questions.value.length,
    },
  ]
}

function removeQuestion(index: number) {
  questions.value = questions.value.filter((_, i) => i !== index)
}

function move(index: number, delta: number) {
  const target = index + delta
  if (target < 0 || target >= questions.value.length) return
  const next = [...questions.value]
  const item = next[index]
  if (!item) return
  next.splice(index, 1)
  next.splice(target, 0, item)
  questions.value = next
}

function validate(): string | null {
  for (let i = 0; i < questions.value.length; i++) {
    const q = questions.value[i]
    if (!q) continue
    if (!q.questionText.trim()) return `Question ${i + 1}: text is required`
    if (isChoice(q.questionType)) {
      const opts = (q.options || []).map((o) => o.trim()).filter(Boolean)
      if (opts.length < 2) return `Question ${i + 1}: add at least 2 options`
    }
  }
  return null
}

defineExpose({ validate })
</script>

<template>
  <div class="editor">
    <div class="editor__head">
      <div>
        <h2>Screening questions</h2>
        <p class="hint">Optional. Candidates answer these when they apply.</p>
      </div>
      <button type="button" class="btn btn-secondary" @click="addQuestion">Add question</button>
    </div>

    <p v-if="!questions.length" class="hint empty">No screening questions for this listing.</p>

    <div v-for="(q, index) in questions" :key="q.key" class="q-card">
      <div class="q-card__top">
        <strong>Question {{ index + 1 }}</strong>
        <div class="q-card__moves">
          <button
            type="button"
            class="btn btn-ghost"
            :disabled="index === 0"
            @click="move(index, -1)"
          >
            Up
          </button>
          <button
            type="button"
            class="btn btn-ghost"
            :disabled="index === questions.length - 1"
            @click="move(index, 1)"
          >
            Down
          </button>
          <button type="button" class="btn btn-danger" @click="removeQuestion(index)">
            Remove
          </button>
        </div>
      </div>

      <label>
        Question text
        <input
          :value="q.questionText"
          required
          maxlength="500"
          @input="update(index, { questionText: ($event.target as HTMLInputElement).value })"
        />
      </label>

      <div class="q-card__row">
        <label>
          Type
          <select
            :value="q.questionType"
            @change="
              setType(index, ($event.target as HTMLSelectElement).value as ScreeningQuestionType)
            "
          >
            <option v-for="t in types" :key="t.value" :value="t.value">{{ t.label }}</option>
          </select>
        </label>
        <label class="check">
          <input
            type="checkbox"
            :checked="q.isRequired"
            @change="update(index, { isRequired: ($event.target as HTMLInputElement).checked })"
          />
          Required
        </label>
      </div>

      <div v-if="isChoice(q.questionType)" class="options">
        <p class="hint">Options</p>
        <div v-for="(opt, oi) in q.options || []" :key="`${q.key}-opt-${oi}`" class="option-row">
          <input
            :value="opt"
            @input="setOption(index, oi, ($event.target as HTMLInputElement).value)"
          />
          <button
            type="button"
            class="btn btn-ghost"
            :disabled="(q.options?.length || 0) <= 2"
            @click="removeOption(index, oi)"
          >
            ×
          </button>
        </div>
        <button
          type="button"
          class="btn btn-ghost"
          :disabled="(q.options?.length || 0) >= 20"
          @click="addOption(index)"
        >
          Add option
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.editor {
  display: grid;
  gap: 0.85rem;
}

.editor__head {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
  flex-wrap: wrap;
}

.editor__head h2 {
  margin: 0;
  font-size: 1rem;
}

.hint {
  margin: 0.25rem 0 0;
  font-size: 0.82rem;
  color: var(--color-muted);
}

.empty {
  margin: 0;
}

.q-card {
  display: grid;
  gap: 0.65rem;
  padding: 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md, 0.5rem);
  background: #fff;
}

.q-card__top {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  align-items: center;
  flex-wrap: wrap;
}

.q-card__moves {
  display: flex;
  gap: 0.35rem;
  flex-wrap: wrap;
}

.q-card__row {
  display: grid;
  gap: 0.75rem;
}

@media (min-width: 640px) {
  .q-card__row {
    grid-template-columns: 1fr auto;
    align-items: end;
  }
}

label {
  display: grid;
  gap: 0.35rem;
}

.check {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.45rem;
  font-weight: 600;
  padding-bottom: 0.35rem;
}

.check input {
  width: auto;
  margin: 0;
}

.options {
  display: grid;
  gap: 0.45rem;
}

.option-row {
  display: flex;
  gap: 0.35rem;
  align-items: center;
}

.option-row input {
  flex: 1;
}
</style>
