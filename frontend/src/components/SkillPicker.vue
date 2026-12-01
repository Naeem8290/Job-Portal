<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Skill } from '@/types'

const props = withDefaults(
  defineProps<{
    modelValue: string[]
    catalog: Array<Pick<Skill, 'id' | 'name'>>
    selectedLabel?: string
    emptyText?: string
    hint?: string
    /** Skill ids that cannot be selected here (e.g. already used in another group). */
    excludeIds?: string[]
  }>(),
  {
    selectedLabel: 'Selected skills',
    emptyText: 'None selected yet — tap skills below.',
    hint: 'Click a skill to add or remove it. Selected skills appear below.',
    excludeIds: () => [],
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
}>()

const skillSearch = ref('')

const excludeSet = computed(() => new Set(props.excludeIds.map(String)))

const selectedSkills = computed(() =>
  props.catalog.filter((s) => props.modelValue.includes(String(s.id))),
)

const filteredCatalog = computed(() => {
  const q = skillSearch.value.trim().toLowerCase()
  return props.catalog.filter((s) => {
    if (excludeSet.value.has(String(s.id)) && !props.modelValue.includes(String(s.id))) {
      return false
    }
    if (!q) return true
    return s.name.toLowerCase().includes(q)
  })
})

function isSelected(id: number | string) {
  return props.modelValue.includes(String(id))
}

function toggle(id: number | string) {
  const key = String(id)
  if (excludeSet.value.has(key) && !isSelected(key)) return
  if (isSelected(key)) {
    emit(
      'update:modelValue',
      props.modelValue.filter((s) => s !== key),
    )
  } else {
    emit('update:modelValue', [...props.modelValue, key])
  }
}

function remove(id: number | string) {
  emit(
    'update:modelValue',
    props.modelValue.filter((s) => s !== String(id)),
  )
}
</script>

<template>
  <div class="picker">
    <p v-if="hint" class="hint">{{ hint }}</p>

    <div class="selected-box">
      <div class="selected-box__head">
        <strong>{{ selectedLabel }}</strong>
        <span class="muted">{{ selectedSkills.length }} selected</span>
      </div>
      <p v-if="!selectedSkills.length" class="muted">{{ emptyText }}</p>
      <ul v-else class="chip-list">
        <li v-for="skill in selectedSkills" :key="skill.id">
          <button type="button" class="chip chip--on" @click="remove(skill.id)">
            {{ skill.name }}
            <span aria-hidden="true">×</span>
          </button>
        </li>
      </ul>
    </div>

    <label class="search">
      Search skills
      <input v-model="skillSearch" type="search" placeholder="e.g. React, Node.js" />
    </label>

    <div class="catalog">
      <button
        v-for="skill in filteredCatalog"
        :key="skill.id"
        type="button"
        class="chip"
        :class="{ 'chip--on': isSelected(skill.id) }"
        @click="toggle(skill.id)"
      >
        {{ skill.name }}
      </button>
      <p v-if="!filteredCatalog.length" class="muted">No skills match your search.</p>
    </div>
  </div>
</template>

<style scoped>
.picker {
  display: grid;
  gap: 0.75rem;
}

.hint,
.muted {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.88rem;
}

.selected-box {
  display: grid;
  gap: 0.65rem;
  padding: 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md, 0.5rem);
  background: color-mix(in srgb, var(--color-teal) 6%, #fff);
}

.selected-box__head {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  align-items: center;
}

.chip-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.catalog {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.chip {
  border: 1px solid var(--color-border);
  background: #fff;
  color: var(--color-heading);
  border-radius: 999px;
  padding: 0.4rem 0.8rem;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.chip--on {
  border-color: var(--color-teal);
  background: color-mix(in srgb, var(--color-teal) 18%, #fff);
  color: var(--color-teal-dark, var(--color-teal));
}

.search {
  display: grid;
  gap: 0.35rem;
}
</style>
