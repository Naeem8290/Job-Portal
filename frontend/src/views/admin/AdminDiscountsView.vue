<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import * as pricingApi from '@/api/pricing'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useToast } from 'vue-toastification'
import type { BillingPlan, BillingPlanDiscount } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const toast = useToast()
const discounts = ref<BillingPlanDiscount[]>([])
const plans = ref<BillingPlan[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const saving = ref(false)
const showForm = ref(false)
const editingId = ref<string | null>(null)

const form = reactive({
  planId: '' as string,
  label: '',
  discountType: 'percentage' as 'percentage' | 'fixed',
  discountMajor: 10,
  isEnabled: true,
  startsAt: '' as string,
  endsAt: '' as string,
})

function planName(id: number | string) {
  return plans.value.find((p) => String(p.id) === String(id))?.name || `Plan #${id}`
}

async function load() {
  loading.value = true
  error.value = null
  try {
    const [d, p] = await Promise.all([
      pricingApi.fetchAdminDiscounts(),
      pricingApi.fetchAdminPlans({ includeArchived: false }),
    ])
    discounts.value = d
    plans.value = p
    if (!form.planId && p[0]) form.planId = String(p[0].id)
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  Object.assign(form, {
    planId: plans.value[0] ? String(plans.value[0].id) : '',
    label: '',
    discountType: 'percentage',
    discountMajor: 10,
    isEnabled: true,
    startsAt: '',
    endsAt: '',
  })
  showForm.value = true
}

function openEdit(row: BillingPlanDiscount) {
  editingId.value = String(row.id)
  Object.assign(form, {
    planId: String(row.planId),
    label: row.label,
    discountType: row.discountType,
    discountMajor: row.discountMajor ?? row.discountValue,
    isEnabled: row.isEnabled,
    startsAt: row.startsAt ? row.startsAt.slice(0, 10) : '',
    endsAt: row.endsAt ? row.endsAt.slice(0, 10) : '',
  })
  showForm.value = true
}

async function save() {
  saving.value = true
  try {
    const payload = {
      planId: form.planId,
      label: form.label.trim(),
      discountType: form.discountType,
      discountMajor: Number(form.discountMajor),
      isEnabled: form.isEnabled,
      startsAt: form.startsAt || null,
      endsAt: form.endsAt || null,
    }
    if (editingId.value) {
      const { planId, ...rest } = payload
      void planId
      await pricingApi.updateAdminDiscount(editingId.value, rest)
      toast.success('Discount updated')
    } else {
      await pricingApi.createAdminDiscount(payload)
      toast.success('Discount created')
    }
    showForm.value = false
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    saving.value = false
  }
}

async function remove(row: BillingPlanDiscount) {
  if (!window.confirm(`Delete discount “${row.label}”?`)) return
  try {
    await pricingApi.deleteAdminDiscount(row.id)
    toast.success('Discount deleted')
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page tab-panel">
    <header class="page-header row">
      <div>
        <h2>Discounts</h2>
        <p>Percentage or fixed discounts with optional date windows. Public pricing uses active discounts only.</p>
      </div>
      <button type="button" class="btn btn-primary" @click="openCreate">New discount</button>
    </header>

    <LoadingState v-if="loading" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>
    <EmptyState v-else-if="!discounts.length" title="No discounts" description="Create a plan discount to show sale pricing." />

    <div v-else class="stack">
      <article v-for="row in discounts" :key="row.id" class="card row-item">
        <div>
          <h2>{{ row.label }}</h2>
          <p class="meta">
            {{ planName(row.planId) }} ·
            {{ row.discountType === 'percentage' ? `${row.discountValue}%` : `₹${(row.discountMajor ?? row.discountValue / 100).toFixed(0)} off` }}
          </p>
        </div>
        <div class="badges">
          <span class="pill" :class="row.isActiveNow ? 'ok' : 'muted'">
            {{ row.isActiveNow ? 'Active now' : 'Inactive' }}
          </span>
          <button type="button" class="btn btn-ghost" @click="openEdit(row)">Edit</button>
          <button type="button" class="btn btn-ghost" @click="remove(row)">Delete</button>
        </div>
      </article>
    </div>

    <div v-if="showForm" class="modal" role="dialog" aria-modal="true">
      <form class="modal__panel card" @submit.prevent="save">
        <header class="modal__head">
          <h2>{{ editingId ? 'Edit discount' : 'New discount' }}</h2>
          <button type="button" class="btn btn-ghost" @click="showForm = false">Close</button>
        </header>
        <div class="form-grid two">
          <label>
            Plan
            <select v-model="form.planId" :disabled="!!editingId" required>
              <option v-for="p in plans" :key="p.id" :value="String(p.id)">{{ p.name }}</option>
            </select>
          </label>
          <label>Label <input v-model="form.label" required placeholder="Launch offer" /></label>
          <label>
            Type
            <select v-model="form.discountType">
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed amount</option>
            </select>
          </label>
          <label>
            {{ form.discountType === 'percentage' ? 'Percent' : 'Amount (INR)' }}
            <input v-model.number="form.discountMajor" type="number" min="0" step="0.01" required />
          </label>
          <label>Starts <input v-model="form.startsAt" type="date" /></label>
          <label>Ends <input v-model="form.endsAt" type="date" /></label>
        </div>
        <label class="check"><input v-model="form.isEnabled" type="checkbox" /> Enabled</label>
        <footer class="modal__foot">
          <button type="button" class="btn btn-ghost" @click="showForm = false">Cancel</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Saving…' : 'Save' }}</button>
        </footer>
      </form>
    </div>
  </div>
</template>

<style scoped>
.row, .row-item, .badges, .modal__head, .modal__foot {
  display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center;
}
.row, .row-item, .modal__head { justify-content: space-between; align-items: start; }
.modal__foot { justify-content: flex-end; margin-top: 1rem; }
.row-item h2 { margin: 0 0 0.2rem; font-size: var(--text-lg); }
.meta { margin: 0; color: var(--color-muted); font-size: var(--text-sm); }
.pill { padding: 0.15rem 0.55rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; background: #eef2f6; }
.pill.ok { background: #d1fae5; color: #065f46; }
.pill.muted { background: #f1f5f9; color: #64748b; }
.modal {
  position: fixed; inset: 0; z-index: 200; display: grid; place-items: center;
  padding: 1rem; background: rgb(16 42 67 / 45%);
}
.modal__panel { width: min(680px, 100%); max-height: calc(100vh - 2rem); overflow: auto; }
.modal__head h2 { margin: 0; font-size: var(--text-xl); }
.form-grid.two { grid-template-columns: 1fr 1fr; margin: 1rem 0; }
.check { display: inline-flex; flex-direction: row; align-items: center; gap: 0.4rem; font-weight: 500; }
@media (max-width: 700px) { .form-grid.two { grid-template-columns: 1fr; } }
</style>
