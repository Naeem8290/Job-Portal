<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import * as pricingApi from '@/api/pricing'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useToast } from 'vue-toastification'
import type { BillingFeature, FeatureValueType } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const toast = useToast()
const features = ref<BillingFeature[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const includeInactive = ref(true)
const saving = ref(false)
const editingId = ref<string | null>(null)
const showForm = ref(false)

const form = reactive({
  name: '',
  key: '',
  description: '',
  valueType: 'boolean' as FeatureValueType,
  periodUnit: 'month',
  isActive: true,
  displayOrder: 0,
  isImplemented: false,
})

async function load() {
  loading.value = true
  error.value = null
  try {
    features.value = await pricingApi.fetchAdminFeatures({ includeInactive: includeInactive.value })
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  Object.assign(form, {
    name: '',
    key: '',
    description: '',
    valueType: 'boolean',
    periodUnit: 'month',
    isActive: true,
    displayOrder: 0,
    isImplemented: false,
  })
  showForm.value = true
}

function asBool(value: unknown) {
  return value === true || value === 1 || value === '1'
}

function openEdit(feature: BillingFeature) {
  editingId.value = String(feature.id)
  Object.assign(form, {
    name: feature.name,
    key: feature.key,
    description: feature.description || '',
    valueType: feature.valueType,
    periodUnit: feature.periodUnit || 'month',
    isActive: asBool(feature.isActive),
    displayOrder: feature.displayOrder,
    isImplemented: asBool(feature.isImplemented),
  })
  showForm.value = true
}

async function save() {
  saving.value = true
  try {
    const payload = {
      name: form.name.trim(),
      key: form.key.trim() || undefined,
      description: form.description.trim() || null,
      valueType: form.valueType,
      periodUnit: form.valueType === 'period_limit' ? form.periodUnit : null,
      isActive: form.isActive,
      displayOrder: Number(form.displayOrder) || 0,
      isImplemented: form.isImplemented,
    }
    if (editingId.value) await pricingApi.updateAdminFeature(editingId.value, payload)
    else await pricingApi.createAdminFeature(payload)
    toast.success(editingId.value ? 'Feature updated' : 'Feature created')
    showForm.value = false
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    saving.value = false
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page tab-panel">
    <header class="page-header row">
      <div>
        <h2>Features</h2>
        <p>
          Define entitlements for plans. Mark <strong>Implemented</strong> only when server code
          enforces the key.
        </p>
      </div>
      <div class="actions">
        <label class="check">
          <input v-model="includeInactive" type="checkbox" @change="load()" />
          Include inactive
        </label>
        <button type="button" class="btn btn-primary" @click="openCreate">New feature</button>
      </div>
    </header>

    <LoadingState v-if="loading" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <EmptyState
      v-else-if="!features.length"
      title="No features"
      description="Create catalogue entries, then assign them on each plan."
    />

    <div v-else class="stack">
      <article v-for="feature in features" :key="feature.id" class="card row-item">
        <div>
          <h2>{{ feature.name }}</h2>
          <p class="meta">
            <code>{{ feature.key }}</code> · {{ feature.valueType }}
            <template v-if="feature.periodUnit"> · /{{ feature.periodUnit }}</template>
          </p>
          <p v-if="feature.description" class="desc">{{ feature.description }}</p>
        </div>
        <div class="badges">
          <span class="pill" :class="feature.isImplemented ? 'ok' : 'warn'">
            {{ feature.isImplemented ? 'Implemented' : 'Catalogue only' }}
          </span>
          <span class="pill" :class="feature.isActive ? 'ok' : 'muted'">
            {{ feature.isActive ? 'Active' : 'Inactive' }}
          </span>
          <button type="button" class="btn btn-ghost" @click="openEdit(feature)">Edit</button>
        </div>
      </article>
    </div>

    <div v-if="showForm" class="modal" role="dialog" aria-modal="true">
      <form class="modal__panel card" @submit.prevent="save">
        <header class="modal__head">
          <h2>{{ editingId ? 'Edit feature' : 'New feature' }}</h2>
          <button type="button" class="btn btn-ghost" @click="showForm = false">Close</button>
        </header>
        <div class="form-grid two">
          <label>Name <input v-model="form.name" required /></label>
          <label>Key <input v-model="form.key" placeholder="auto from name" /></label>
          <label class="full">Description <textarea v-model="form.description" rows="2" /></label>
          <label>
            Value type
            <select v-model="form.valueType">
              <option value="boolean">Boolean</option>
              <option value="limit">Numeric limit</option>
              <option value="period_limit">Period limit</option>
            </select>
          </label>
          <label v-if="form.valueType === 'period_limit'">
            Period unit
            <select v-model="form.periodUnit">
              <option value="day">Day</option>
              <option value="week">Week</option>
              <option value="month">Month</option>
              <option value="year">Year</option>
            </select>
          </label>
          <label>Display order <input v-model.number="form.displayOrder" type="number" /></label>
        </div>
        <div class="checks">
          <label class="check"><input v-model="form.isActive" type="checkbox" /> Active</label>
          <label class="check">
            <input v-model="form.isImplemented" type="checkbox" />
            Implemented in app (enforceable)
          </label>
        </div>
        <footer class="modal__foot">
          <button type="button" class="btn btn-ghost" @click="showForm = false">Cancel</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">
            {{ saving ? 'Saving…' : 'Save' }}
          </button>
        </footer>
      </form>
    </div>
  </div>
</template>

<style scoped>
.row, .row-item, .actions, .badges, .checks, .modal__head, .modal__foot {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  align-items: center;
}
.row, .row-item, .modal__head { justify-content: space-between; align-items: start; }
.modal__foot { justify-content: flex-end; margin-top: 1rem; }
.row-item h2 { margin: 0 0 0.2rem; font-size: var(--text-lg); }
.meta, .desc { margin: 0; color: var(--color-muted); font-size: var(--text-sm); }
.desc { margin-top: 0.35rem; }
.pill { padding: 0.15rem 0.55rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; background: #eef2f6; }
.pill.ok { background: #d1fae5; color: #065f46; }
.pill.warn { background: #fef3c7; color: #92400e; }
.pill.muted { background: #f1f5f9; color: #64748b; }
.modal {
  position: fixed; inset: 0; z-index: 200; display: grid; place-items: center;
  padding: 1rem; background: rgb(16 42 67 / 45%);
}
.modal__panel { width: min(680px, 100%); max-height: calc(100vh - 2rem); overflow: auto; }
.modal__head h2 { margin: 0; font-size: var(--text-xl); }
.form-grid.two { grid-template-columns: 1fr 1fr; margin-top: 1rem; }
.form-grid .full { grid-column: 1 / -1; }
.check { display: inline-flex; flex-direction: row; align-items: center; gap: 0.4rem; font-weight: 500; }
.checks { margin-top: 1rem; }
@media (max-width: 700px) { .form-grid.two { grid-template-columns: 1fr; } }
</style>
