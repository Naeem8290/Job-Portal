<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import * as pricingApi from '@/api/pricing'
import type { CompanyTrial } from '@/api/pricing'
import PricingPlanCard from '@/components/PricingPlanCard.vue'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useToast } from 'vue-toastification'
import type { BillingPlan } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'

type PlanRow = BillingPlan & { trialEligible: boolean; trialIneligibleReason?: string }

const toast = useToast()
const loading = ref(false)
const error = ref<string | null>(null)
const busyPlanId = ref<string | null>(null)

const subscription = ref<{
  status: string
  billingSource: string
  planId?: number | string
  planNameSnapshot?: string
  currentPeriodEnd?: string
  plan?: BillingPlan
} | null>(null)
const activeTrial = ref<CompanyTrial | null>(null)
const plans = ref<PlanRow[]>([])
const expirationBehavior = ref('')
const settings = ref<{ trialsEnabled: boolean; durationDays: number } | null>(null)

const gridClass = computed(() => {
  const n = plans.value.length
  if (n === 1) return 'grid-1'
  if (n === 2) return 'grid-2'
  if (n === 3) return 'grid-3'
  return 'grid-auto'
})

function trialNote(plan: PlanRow) {
  if (activeTrial.value && String(activeTrial.value.planId) === String(plan.id)) {
    return 'This is your active trial plan'
  }
  if (activeTrial.value) {
    return activeTrial.value.plan?.name
      ? `Currently on ${activeTrial.value.plan.name} trial`
      : 'Another trial is already active'
  }
  return plan.trialIneligibleReason || null
}

function canStartTrial(plan: PlanRow) {
  return plan.trialEligible && !activeTrial.value
}

function ctaLabel(plan: PlanRow) {
  if (canStartTrial(plan) && settings.value) {
    return `Start ${settings.value.durationDays}-day free trial`
  }
  if (activeTrial.value && String(activeTrial.value.planId) === String(plan.id)) {
    return 'Current trial'
  }
  if ((plan.pricing?.payablePaise ?? plan.pricePaise) <= 0) {
    return 'Current free access'
  }
  return 'Not available'
}

async function load() {
  loading.value = true
  error.value = null
  try {
    const [billing, trialPlans] = await Promise.all([
      pricingApi.fetchRecruiterBilling(),
      pricingApi.fetchRecruiterTrialPlans(),
    ])
    subscription.value = billing.subscription
    activeTrial.value = billing.activeTrial
    expirationBehavior.value = billing.expirationBehavior
    settings.value = billing.trialSettings
    plans.value = trialPlans
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

async function startTrial(plan: BillingPlan) {
  if (
    !window.confirm(
      `Start a free trial of “${plan.name}”? You will not be charged automatically when it ends.`,
    )
  ) {
    return
  }
  busyPlanId.value = String(plan.id)
  try {
    await pricingApi.startRecruiterTrial(plan.id)
    toast.success('Trial started')
    await load()
  } catch (err) {
    toast.error(getApiErrorMessage(err))
  } finally {
    busyPlanId.value = null
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Billing & trials</h1>
      <p>Compare plan features and start an eligible trial. Trial length is set by admins.</p>
    </header>

    <LoadingState v-if="loading" />
    <div v-else-if="error" class="error-banner">
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load()">Retry</button>
    </div>

    <template v-else>
      <section v-if="activeTrial" class="card status">
        <h2>Active trial</h2>
        <p class="plan-name">{{ activeTrial.plan?.name || subscription?.planNameSnapshot }}</p>
        <ul class="facts">
          <li>Started {{ activeTrial.startsAt.slice(0, 10) }}</li>
          <li>Ends {{ activeTrial.endsAt.slice(0, 10) }}</li>
          <li>{{ activeTrial.remainingDays }} day(s) remaining</li>
          <li>Duration {{ activeTrial.durationDays }} days (admin-configured)</li>
        </ul>
        <p class="note">{{ expirationBehavior }}</p>
      </section>

      <section v-else class="card status">
        <h2>Current access</h2>
        <p>
          Status: <strong>{{ subscription?.status || 'free' }}</strong>
          <template v-if="subscription?.planNameSnapshot">
            · {{ subscription.planNameSnapshot }}
          </template>
        </p>
        <p v-if="settings" class="note">
          Trials {{ settings.trialsEnabled ? 'enabled' : 'disabled' }}
          · default {{ settings.durationDays }} days
        </p>
      </section>

      <section class="section">
        <h2>Plans & what you get</h2>
        <p class="note">
          Features and limits come from your admin-configured plans. Starting a trial does not charge
          your company.
        </p>
        <EmptyState
          v-if="!plans.length"
          title="No plans available"
          description="Ask an admin to publish pricing plans."
        />
        <div v-else class="plan-grid" :class="gridClass">
          <PricingPlanCard
            v-for="plan in plans"
            :key="plan.id"
            :plan="plan"
            :trial-days="settings?.durationDays"
            :trial-eligible="canStartTrial(plan)"
            :trial-note="trialNote(plan)"
            :current-trial-plan-id="activeTrial?.planId"
          >
            <template #cta>
              <button
                v-if="canStartTrial(plan)"
                type="button"
                class="btn btn-primary"
                :disabled="busyPlanId === String(plan.id)"
                @click="startTrial(plan)"
              >
                {{
                  busyPlanId === String(plan.id)
                    ? 'Starting…'
                    : `Start ${settings?.durationDays || ''}-day free trial`
                }}
              </button>
              <button v-else type="button" class="btn btn-ghost" disabled>
                {{ ctaLabel(plan) }}
              </button>
            </template>
          </PricingPlanCard>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.status h2,
.section h2 {
  margin: 0 0 0.5rem;
  font-size: var(--text-xl);
}

.plan-name {
  margin: 0 0 0.75rem;
  font-size: var(--text-lg);
  font-weight: 600;
  color: #0f766e;
}

.facts {
  margin: 0 0 0.75rem;
  padding-left: 1.1rem;
  color: #243b53;
}

.note {
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.section {
  margin-top: 1.5rem;
}

.section > .note {
  margin-bottom: 1rem;
}

.plan-grid {
  display: grid;
  gap: 1.1rem;
  align-items: stretch;
}

.grid-1 { grid-template-columns: minmax(0, 28rem); }
.grid-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.grid-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.grid-auto { grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); }

@media (max-width: 1024px) {
  .grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 700px) {
  .grid-2,
  .grid-3,
  .grid-auto { grid-template-columns: 1fr; }
}
</style>
