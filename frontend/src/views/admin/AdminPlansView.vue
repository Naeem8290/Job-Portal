<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import * as pricingApi from '@/api/pricing'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useToast } from 'vue-toastification'
import type {
  BillingFeature,
  BillingPlan,
  BillingPlanFeature,
  BillingPlanPayload,
  CustomIntervalUnit,
} from '@/types'
import { getApiErrorMessage } from '@/utils/errors'
import { formatCurrency } from '@/utils/listingFormat'

const toast = useToast()
const plans = ref<BillingPlan[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const includeArchived = ref(false)
const saving = ref(false)
const editingId = ref<string | null>(null)
const showForm = ref(false)
const featurePlan = ref<BillingPlan | null>(null)
const catalogue = ref<BillingFeature[]>([])
const planFeatures = ref<BillingPlanFeature[]>([])
const featureBusy = ref(false)
const assign = reactive({
  featureId: '' as string,
  isUnlimited: false,
  limitValue: 0,
  isEnabled: true,
})

const emptyForm = (): BillingPlanPayload => ({
  name: '',
  code: '',
  description: '',
  isActive: true,
  displayOrder: 0,
  billingInterval: 'monthly',
  customIntervalCount: 1,
  customIntervalUnit: 'month',
  currency: 'INR',
  price: 0,
  isPublic: true,
  isFeatured: false,
  isRecommended: false,
  effectiveFrom: null,
  effectiveUntil: null,
})

const form = reactive<BillingPlanPayload>(emptyForm())

const formTitle = computed(() => (editingId.value ? 'Edit plan' : 'New plan'))

function formatMoney(plan: BillingPlan) {
  return formatCurrency(plan.price, plan.currency || 'INR')
}

function intervalLabel(plan: BillingPlan) {
  if (plan.billingInterval === 'custom') {
    return `Every ${plan.customIntervalCount || 1} ${plan.customIntervalUnit || 'month'}(s)`
  }
  return plan.billingInterval === 'yearly' ? 'Yearly' : 'Monthly'
}

async function load() {
  loading.value = true
  error.value = null
  try {
    plans.value = await pricingApi.fetchAdminPlans({ includeArchived: includeArchived.value })
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  Object.assign(form, emptyForm())
  showForm.value = true
}

function asBool(value: unknown) {
  return value === true || value === 1 || value === '1'
}

function openEdit(plan: BillingPlan) {
  editingId.value = String(plan.id)
  Object.assign(form, {
    name: plan.name,
    code: plan.code,
    description: plan.description || '',
    isActive: asBool(plan.isActive),
    displayOrder: plan.displayOrder,
    billingInterval: plan.billingInterval,
    customIntervalCount: plan.customIntervalCount || 1,
    customIntervalUnit: (plan.customIntervalUnit || 'month') as CustomIntervalUnit,
    currency: plan.currency,
    price: plan.price,
    isPublic: asBool(plan.isPublic),
    isFeatured: asBool(plan.isFeatured),
    isRecommended: asBool(plan.isRecommended),
    effectiveFrom: plan.effectiveFrom ? plan.effectiveFrom.slice(0, 10) : null,
    effectiveUntil: plan.effectiveUntil ? plan.effectiveUntil.slice(0, 10) : null,
  })
  showForm.value = true
}

function closeForm() {
  showForm.value = false
  editingId.value = null
}

async function save() {
  saving.value = true
  try {
    const payload: BillingPlanPayload = {
      ...form,
      name: form.name.trim(),
      code: form.code?.trim() || undefined,
      description: form.description?.trim() || null,
      price: Number(form.price),
      displayOrder: Number(form.displayOrder) || 0,
      customIntervalCount:
        form.billingInterval === 'custom' ? Number(form.customIntervalCount) || 1 : null,
      customIntervalUnit:
        form.billingInterval === 'custom' ? form.customIntervalUnit : null,
      effectiveFrom: form.effectiveFrom || null,
      effectiveUntil: form.effectiveUntil || null,
    }
    if (editingId.value) {
      await pricingApi.updateAdminPlan(editingId.value, payload)
      toast.success('Plan updated')
    } else {
      await pricingApi.createAdminPlan(payload)
      toast.success('Plan created')
    }
    closeForm()
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    saving.value = false
  }
}

async function archive(plan: BillingPlan) {
  if (!window.confirm(`Archive “${plan.name}”? It will leave the public pricing page.`)) return
  try {
    await pricingApi.archiveAdminPlan(plan.id)
    toast.success('Plan archived')
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}

async function restore(plan: BillingPlan) {
  try {
    await pricingApi.restoreAdminPlan(plan.id)
    toast.success('Plan restored')
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}

async function openFeatures(plan: BillingPlan) {
  featurePlan.value = plan
  featureBusy.value = true
  try {
    const [feats, assigned] = await Promise.all([
      pricingApi.fetchAdminFeatures({ includeInactive: false }),
      pricingApi.fetchPlanFeatures(plan.id),
    ])
    catalogue.value = feats
    planFeatures.value = assigned
    assign.featureId = feats[0] ? String(feats[0].id) : ''
  } catch (err) {
    toast.error(getApiErrorMessage(err))
    featurePlan.value = null
  } finally {
    featureBusy.value = false
  }
}

function featureLabel(row: BillingPlanFeature) {
  const f = row.feature
  if (!f) return `Feature #${row.featureId}`
  if (f.valueType === 'boolean') return f.name
  if (row.isUnlimited) return `${f.name}: Unlimited`
  return `${f.name}: ${row.limitValue ?? 0}`
}

async function savePlanFeature() {
  if (!featurePlan.value || !assign.featureId) return
  featureBusy.value = true
  try {
    const selected = catalogue.value.find((f) => String(f.id) === assign.featureId)
    await pricingApi.upsertPlanFeature(featurePlan.value.id, {
      featureId: assign.featureId,
      isEnabled: assign.isEnabled,
      isUnlimited: selected?.valueType === 'boolean' ? true : assign.isUnlimited,
      limitValue:
        selected?.valueType === 'boolean' || assign.isUnlimited
          ? null
          : Number(assign.limitValue),
    })
    planFeatures.value = await pricingApi.fetchPlanFeatures(featurePlan.value.id)
    toast.success('Feature assigned')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    featureBusy.value = false
  }
}

async function dropPlanFeature(featureId: number | string) {
  if (!featurePlan.value) return
  featureBusy.value = true
  try {
    await pricingApi.removePlanFeature(featurePlan.value.id, featureId)
    planFeatures.value = await pricingApi.fetchPlanFeatures(featurePlan.value.id)
    toast.success('Feature removed')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    featureBusy.value = false
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page tab-panel">
    <header class="page-header row">
      <div>
        <h2>Plans</h2>
        <p>Create and manage subscription plans. Public pricing reads from this list.</p>
      </div>
      <div class="actions">
        <label class="check">
          <input
            v-model="includeArchived"
            type="checkbox"
            @change="load()"
          />
          Show archived
        </label>
        <button type="button" class="btn btn-primary" @click="openCreate">New plan</button>
      </div>
    </header>

    <LoadingState v-if="loading" label="Loading plans…" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <EmptyState
      v-else-if="!plans.length"
      title="No plans yet"
      description="Create your first plan to show on the public pricing page."
    >
      <template #action>
        <button type="button" class="btn btn-primary" @click="openCreate">Create plan</button>
      </template>
    </EmptyState>

    <div v-else class="stack">
      <article v-for="plan in plans" :key="plan.id" class="card plan" :class="{ archived: !!plan.archivedAt }">
        <div class="plan__main">
          <div>
            <h2>{{ plan.name }}</h2>
            <p class="meta">
              <code>{{ plan.code }}</code>
              · {{ formatMoney(plan) }} / {{ intervalLabel(plan) }}
              · order {{ plan.displayOrder }}
            </p>
            <p v-if="plan.description" class="desc">{{ plan.description }}</p>
          </div>
          <div class="badges">
            <span v-if="plan.isRecommended" class="pill">Recommended</span>
            <span v-if="plan.isFeatured" class="pill">Featured</span>
            <span class="pill" :class="plan.isPublic ? 'ok' : 'muted'">{{ plan.isPublic ? 'Public' : 'Private' }}</span>
            <span class="pill" :class="plan.isActive && !plan.archivedAt ? 'ok' : 'muted'">
              {{ plan.archivedAt ? 'Archived' : plan.isActive ? 'Active' : 'Inactive' }}
            </span>
          </div>
        </div>
        <div class="plan__actions">
          <button
            v-if="!plan.archivedAt"
            type="button"
            class="btn btn-ghost"
            @click="openFeatures(plan)"
          >
            Features
          </button>
          <button
            v-if="!plan.archivedAt"
            type="button"
            class="btn btn-ghost"
            @click="openEdit(plan)"
          >
            Edit
          </button>
          <button
            v-if="!plan.archivedAt"
            type="button"
            class="btn btn-ghost"
            @click="archive(plan)"
          >
            Archive
          </button>
          <button
            v-else
            type="button"
            class="btn btn-secondary"
            @click="restore(plan)"
          >
            Restore
          </button>
        </div>
      </article>
    </div>

    <div
      v-if="featurePlan"
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-label="Plan features"
    >
      <div class="modal__panel card">
        <header class="modal__head">
          <h2>Features · {{ featurePlan.name }}</h2>
          <button type="button" class="btn btn-ghost" @click="featurePlan = null">Close</button>
        </header>
        <p class="hint">
          Catalogue-only features can be assigned for display, but entitlements are enforced only when
          marked Implemented.
        </p>
        <ul v-if="planFeatures.length" class="feat-list">
          <li v-for="row in planFeatures" :key="row.id">
            <span>{{ featureLabel(row) }}</span>
            <button type="button" class="btn btn-ghost" :disabled="featureBusy" @click="dropPlanFeature(row.featureId)">
              Remove
            </button>
          </li>
        </ul>
        <p v-else class="hint">No features assigned yet.</p>
        <div class="form-grid two">
          <label>
            Feature
            <select v-model="assign.featureId">
              <option v-for="f in catalogue" :key="f.id" :value="String(f.id)">
                {{ f.name }} ({{ f.valueType }}){{ f.isImplemented ? '' : ' · catalogue only' }}
              </option>
            </select>
          </label>
          <label class="check mid">
            <input v-model="assign.isEnabled" type="checkbox" /> Enabled
          </label>
          <label class="check mid">
            <input v-model="assign.isUnlimited" type="checkbox" /> Unlimited
          </label>
          <label v-if="!assign.isUnlimited">
            Limit
            <input v-model.number="assign.limitValue" type="number" min="0" />
          </label>
        </div>
        <footer class="modal__foot">
          <button type="button" class="btn btn-primary" :disabled="featureBusy || !assign.featureId" @click="savePlanFeature">
            Save assignment
          </button>
        </footer>
      </div>
    </div>

    <div v-if="showForm" class="modal" role="dialog" aria-modal="true" :aria-label="formTitle">
      <form class="modal__panel card" @submit.prevent="save">
        <header class="modal__head">
          <h2>{{ formTitle }}</h2>
          <button type="button" class="btn btn-ghost" @click="closeForm">Close</button>
        </header>

        <div class="form-grid two">
          <label>
            Name
            <input v-model="form.name" required maxlength="120" />
          </label>
          <label>
            Code
            <input v-model="form.code" maxlength="80" placeholder="auto from name" />
          </label>
          <label class="full">
            Description
            <textarea v-model="form.description" rows="3" />
          </label>
          <label>
            Price ({{ form.currency || 'INR' }})
            <input v-model.number="form.price" type="number" min="0" step="0.01" required />
          </label>
          <label>
            Currency
            <input v-model="form.currency" maxlength="3" required />
          </label>
          <label>
            Billing interval
            <select v-model="form.billingInterval">
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="custom">Custom</option>
            </select>
          </label>
          <label>
            Display order
            <input v-model.number="form.displayOrder" type="number" step="1" />
          </label>
          <template v-if="form.billingInterval === 'custom'">
            <label>
              Interval count
              <input v-model.number="form.customIntervalCount" type="number" min="1" required />
            </label>
            <label>
              Interval unit
              <select v-model="form.customIntervalUnit">
                <option value="day">Day</option>
                <option value="week">Week</option>
                <option value="month">Month</option>
                <option value="year">Year</option>
              </select>
            </label>
          </template>
          <label>
            Effective from
            <input v-model="form.effectiveFrom" type="date" />
          </label>
          <label>
            Effective until
            <input v-model="form.effectiveUntil" type="date" />
          </label>
        </div>

        <div class="checks">
          <label class="check"><input v-model="form.isActive" type="checkbox" /> Active</label>
          <label class="check"><input v-model="form.isPublic" type="checkbox" /> Public</label>
          <label class="check"><input v-model="form.isFeatured" type="checkbox" /> Featured</label>
          <label class="check"><input v-model="form.isRecommended" type="checkbox" /> Recommended</label>
        </div>

        <footer class="modal__foot">
          <button type="button" class="btn btn-ghost" @click="closeForm">Cancel</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">
            {{ saving ? 'Saving…' : 'Save plan' }}
          </button>
        </footer>
      </form>
    </div>
  </div>
</template>

<style scoped>
.row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  align-items: end;
}

.actions {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.plan {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  align-items: start;
}

.plan.archived {
  opacity: 0.72;
}

.plan__main {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  justify-content: space-between;
  flex: 1;
}

.plan h2 {
  margin: 0 0 0.25rem;
  font-size: var(--text-lg);
}

.meta,
.desc {
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.desc {
  margin-top: 0.35rem;
}

.badges,
.plan__actions,
.checks {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  align-items: center;
}

.pill {
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  background: #eef2f6;
  font-size: 0.75rem;
  font-weight: 600;
}

.pill.ok {
  background: #d1fae5;
  color: #065f46;
}

.pill.muted {
  background: #f1f5f9;
  color: #64748b;
}

.modal {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: rgb(16 42 67 / 45%);
}

.modal__panel {
  width: min(720px, 100%);
  max-height: calc(100vh - 2rem);
  overflow: auto;
}

.modal__head,
.modal__foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
}

.modal__head h2 {
  margin: 0;
  font-size: var(--text-xl);
}

.modal__foot {
  justify-content: flex-end;
  margin-top: 1rem;
}

.form-grid.two {
  grid-template-columns: 1fr 1fr;
  margin-top: 1rem;
}

.form-grid .full {
  grid-column: 1 / -1;
}

.check {
  display: inline-flex !important;
  flex-direction: row !important;
  align-items: center;
  gap: 0.4rem;
  font-weight: 500;
}

.check input[type='checkbox'] {
  width: 1rem;
  height: 1rem;
  margin: 0;
  accent-color: #0d9488;
  flex-shrink: 0;
}

.checks {
  margin-top: 1rem;
}

.hint {
  margin: 0.5rem 0 1rem;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.feat-list {
  list-style: none;
  margin: 0 0 1rem;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.feat-list li {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  align-items: center;
  padding: 0.45rem 0.65rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.check.mid {
  align-self: end;
  padding-bottom: 0.55rem;
}

@media (max-width: 700px) {
  .form-grid.two {
    grid-template-columns: 1fr;
  }
}
</style>
