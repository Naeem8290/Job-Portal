<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import * as pricingApi from '@/api/pricing'
import type { CompanyTrial, TrialSettings } from '@/api/pricing'
import * as adminApi from '@/api/admin'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useToast } from 'vue-toastification'
import type { BillingPlan, Company } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

const toast = useToast()
const settings = ref<TrialSettings | null>(null)
const plans = ref<BillingPlan[]>([])
const companies = ref<Company[]>([])
const trials = ref<CompanyTrial[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const statusFilter = ref('')
const savingSettings = ref(false)
const granting = ref(false)

const form = reactive({
  trialsEnabled: false,
  durationDays: 30,
  planScope: 'all_paid' as 'all_paid' | 'selected',
  eligibilityPolicy: 'one_per_company' as 'one_per_company' | 'one_per_plan',
  eligiblePlanIds: [] as number[],
})

const grant = reactive({
  companyId: '',
  planId: '',
  reason: '',
  durationDays: '' as string,
})

async function load() {
  loading.value = true
  error.value = null
  try {
    const [s, p, t, c] = await Promise.all([
      pricingApi.fetchTrialSettings(),
      pricingApi.fetchAdminPlans({ includeArchived: false }),
      pricingApi.fetchAdminTrials({ status: statusFilter.value || undefined }),
      adminApi.listPendingCompanies({ status: 'all' }),
    ])
    settings.value = s
    Object.assign(form, {
      trialsEnabled: s.trialsEnabled,
      durationDays: s.durationDays,
      planScope: s.planScope,
      eligibilityPolicy: s.eligibilityPolicy,
      eligiblePlanIds: [...(s.eligiblePlanIds || [])],
    })
    plans.value = p.filter((x) => x.pricePaise > 0)
    trials.value = t.data ?? []
    companies.value = Array.isArray(c) ? c : c.data ?? []
    if (!grant.planId && plans.value[0]) grant.planId = String(plans.value[0].id)
    if (!grant.companyId && companies.value[0]) grant.companyId = String(companies.value[0].id)
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

function togglePlan(id: number | string) {
  const n = Number(id)
  const idx = form.eligiblePlanIds.indexOf(n)
  if (idx >= 0) form.eligiblePlanIds.splice(idx, 1)
  else form.eligiblePlanIds.push(n)
}

async function saveSettings() {
  savingSettings.value = true
  try {
    settings.value = await pricingApi.updateTrialSettings({
      trialsEnabled: form.trialsEnabled,
      durationDays: Number(form.durationDays),
      planScope: form.planScope,
      eligibilityPolicy: form.eligibilityPolicy,
      eligiblePlanIds: form.planScope === 'selected' ? form.eligiblePlanIds : [],
    })
    toast.success('Trial settings saved')
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    savingSettings.value = false
  }
}

async function grantTrial() {
  if (!grant.companyId || !grant.planId || !grant.reason.trim()) {
    toast.error('Company, plan, and reason are required')
    return
  }
  granting.value = true
  try {
    await pricingApi.grantAdminTrial({
      companyId: grant.companyId,
      planId: grant.planId,
      reason: grant.reason.trim(),
      ...(grant.durationDays ? { durationDays: Number(grant.durationDays) } : {}),
    })
    toast.success('Trial granted')
    grant.reason = ''
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    granting.value = false
  }
}

async function revoke(trial: CompanyTrial) {
  const reason = window.prompt('Revocation reason')
  if (!reason?.trim()) return
  try {
    await pricingApi.revokeAdminTrial(trial.id, reason.trim())
    toast.success('Trial revoked')
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page tab-panel">
    <header class="page-header">
      <h2>Trials</h2>
      <p>Configure paid-plan trials globally. Duration and eligibility are enforced on the server.</p>
    </header>

    <LoadingState v-if="loading && !settings" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>

    <section v-if="settings" class="card stack-form">
      <h2>Global configuration</h2>
      <div class="form-grid two">
        <label class="check">
          <input v-model="form.trialsEnabled" type="checkbox" />
          Enable trials
        </label>
        <label>
          Duration (days)
          <input v-model.number="form.durationDays" type="number" min="1" max="365" />
        </label>
        <label>
          Plan scope
          <select v-model="form.planScope">
            <option value="all_paid">All paid plans (incl. future)</option>
            <option value="selected">Selected plans only</option>
          </select>
        </label>
        <label>
          Eligibility
          <select v-model="form.eligibilityPolicy">
            <option value="one_per_company">One trial per company</option>
            <option value="one_per_plan">One trial per plan</option>
          </select>
        </label>
      </div>

      <div v-if="form.planScope === 'selected'" class="plan-picks">
        <p class="hint">Select plans that may be trialed:</p>
        <label v-for="p in plans" :key="p.id" class="check">
          <input
            type="checkbox"
            :checked="form.eligiblePlanIds.includes(Number(p.id))"
            @change="togglePlan(p.id)"
          />
          {{ p.name }} (₹{{ p.price }})
        </label>
      </div>

      <button type="button" class="btn btn-primary" :disabled="savingSettings" @click="saveSettings">
        {{ savingSettings ? 'Saving…' : 'Save settings' }}
      </button>
    </section>

    <section class="card stack-form">
      <h2>Grant trial</h2>
      <div class="form-grid two">
        <label>
          Company
          <select v-model="grant.companyId">
            <option v-for="c in companies" :key="c.id" :value="String(c.id)">{{ c.name }}</option>
          </select>
        </label>
        <label>
          Plan
          <select v-model="grant.planId">
            <option v-for="p in plans" :key="p.id" :value="String(p.id)">{{ p.name }}</option>
          </select>
        </label>
        <label>
          Duration override (optional)
          <input v-model="grant.durationDays" type="number" min="1" max="365" placeholder="Use settings default" />
        </label>
        <label class="full">
          Reason
          <input v-model="grant.reason" required placeholder="Support goodwill / sales enablement" />
        </label>
      </div>
      <button type="button" class="btn btn-secondary" :disabled="granting" @click="grantTrial">
        {{ granting ? 'Granting…' : 'Grant trial' }}
      </button>
    </section>

    <section class="section">
      <header class="row">
        <h2>Trial history</h2>
        <label>
          Status
          <select v-model="statusFilter" @change="load()">
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="revoked">Revoked</option>
            <option value="converted">Converted</option>
          </select>
        </label>
      </header>

      <EmptyState v-if="!trials.length" title="No trials" description="Granted or self-serve trials appear here." />
      <div v-else class="stack">
        <article v-for="t in trials" :key="t.id" class="card row-item">
          <div>
            <h3>{{ t.company?.name || `Company #${t.companyId}` }} · {{ t.plan?.name || `Plan #${t.planId}` }}</h3>
            <p class="meta">
              {{ t.status }} · {{ t.durationDays }}d ·
              {{ t.startsAt?.slice(0, 10) }} → {{ t.endsAt?.slice(0, 10) }}
              <template v-if="t.status === 'active'"> · {{ t.remainingDays }} days left</template>
            </p>
            <p v-if="t.reason" class="meta">{{ t.reason }}</p>
          </div>
          <button
            v-if="t.status === 'active'"
            type="button"
            class="btn btn-ghost"
            @click="revoke(t)"
          >
            Revoke
          </button>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.stack-form { display: flex; flex-direction: column; gap: 1rem; margin-bottom: 1.25rem; }
.stack-form h2, .section h2 { margin: 0; font-size: var(--text-xl); }
.form-grid.two { grid-template-columns: 1fr 1fr; }
.form-grid .full { grid-column: 1 / -1; }
.check { display: inline-flex; flex-direction: row; align-items: center; gap: 0.4rem; font-weight: 500; }
.plan-picks { display: flex; flex-direction: column; gap: 0.35rem; }
.hint, .meta { margin: 0; color: var(--color-muted); font-size: var(--text-sm); }
.row, .row-item { display: flex; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; align-items: center; }
.row-item h3 { margin: 0 0 0.25rem; font-size: var(--text-lg); }
.section { margin-top: 0.5rem; }
@media (max-width: 700px) { .form-grid.two { grid-template-columns: 1fr; } }
</style>
