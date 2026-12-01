<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import * as pricingApi from '@/api/pricing'
import PricingPlanCard from '@/components/PricingPlanCard.vue'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import type { BillingPlan } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'
import { useAuthStore } from '@/stores/auth'
import { storeToRefs } from 'pinia'

type IntervalFilter = 'monthly' | 'yearly'

const auth = useAuthStore()
const { isAuthenticated, isRecruiter } = storeToRefs(auth)

const plans = ref<BillingPlan[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const interval = ref<IntervalFilter>('monthly')
const trialInfo = ref<{
  trialsEnabled: boolean
  durationDays: number
  planScope: 'all_paid' | 'selected'
  eligiblePlanIds: number[]
} | null>(null)
const recruiterEligibility = ref<
  Record<string, { trialEligible: boolean; trialIneligibleReason?: string }>
>({})

const hasMonthly = computed(() => plans.value.some((p) => p.billingInterval === 'monthly'))
const hasYearly = computed(() => plans.value.some((p) => p.billingInterval === 'yearly'))
const showIntervalToggle = computed(() => hasMonthly.value && hasYearly.value)

const visiblePlans = computed(() => {
  if (!showIntervalToggle.value) return plans.value
  // Always keep free plans visible; filter paid plans by interval.
  const filtered = plans.value.filter((p) => {
    const free = (p.pricing?.payablePaise ?? p.pricePaise) <= 0
    return free || p.billingInterval === interval.value
  })
  return filtered.length ? filtered : plans.value
})

const annualSavingsLabel = computed(() => {
  if (!showIntervalToggle.value) return null
  const monthly = plans.value.filter((p) => p.billingInterval === 'monthly')
  const yearly = plans.value.filter((p) => p.billingInterval === 'yearly')
  let best: number | null = null
  for (const y of yearly) {
    const m = monthly.find(
      (p) =>
        p.name.toLowerCase() === y.name.toLowerCase() ||
        stripIntervalCode(p.code) === stripIntervalCode(y.code),
    )
    if (!m) continue
    const mPayable = payablePaise(m)
    const yPayable = payablePaise(y)
    if (mPayable <= 0 || yPayable <= 0) continue
    const yearlyIfMonthly = mPayable * 12
    if (yPayable >= yearlyIfMonthly) continue
    const pct = Math.round(((yearlyIfMonthly - yPayable) / yearlyIfMonthly) * 100)
    if (pct > 0 && (best === null || pct > best)) best = pct
  }
  return best && best > 0 ? `Save up to ${best}% annually` : null
})

const gridClass = computed(() => {
  const n = visiblePlans.value.length
  if (n === 1) return 'grid-1'
  if (n === 2) return 'grid-2'
  if (n === 3) return 'grid-3'
  return 'grid-auto'
})

function stripIntervalCode(code: string) {
  return code.replace(/_(monthly|yearly|annual|year|month)$/i, '').toLowerCase()
}

function payablePaise(plan: BillingPlan) {
  return plan.pricing?.payablePaise ?? plan.pricePaise
}

function isPaid(plan: BillingPlan) {
  return payablePaise(plan) > 0
}

function isTrialEligiblePublic(plan: BillingPlan) {
  if (!trialInfo.value?.trialsEnabled || !isPaid(plan)) return false
  if (trialInfo.value.planScope === 'all_paid') return true
  return trialInfo.value.eligiblePlanIds.map(Number).includes(Number(plan.id))
}

function isTrialEligible(plan: BillingPlan) {
  const key = String(plan.id)
  if (isRecruiter.value && recruiterEligibility.value[key]) {
    return recruiterEligibility.value[key].trialEligible
  }
  return isTrialEligiblePublic(plan)
}

function trialNote(plan: BillingPlan) {
  const key = String(plan.id)
  return recruiterEligibility.value[key]?.trialIneligibleReason || null
}

function ctaLabel(plan: BillingPlan) {
  if (isTrialEligible(plan) && trialInfo.value) {
    return `Start ${trialInfo.value.durationDays}-day free trial`
  }
  if (!isPaid(plan)) return 'Get started free'
  return 'Get started'
}

function ctaTo(plan: BillingPlan) {
  if (isTrialEligible(plan) && isRecruiter.value) {
    return { name: 'recruiter-billing' as const, query: { plan: String(plan.id) } }
  }
  if (isRecruiter.value) return { name: 'recruiter-billing' as const }
  if (isAuthenticated.value) return { name: 'home' as const }
  return {
    path: '/register',
    query: {
      type: 'recruiter',
      ...(isTrialEligible(plan) ? { plan: String(plan.id), trial: '1' } : { plan: String(plan.id) }),
    },
  }
}

async function load() {
  loading.value = true
  error.value = null
  try {
    const [planList, trial] = await Promise.all([
      pricingApi.fetchPublicPlans(),
      pricingApi.fetchPublicTrialInfo().catch(() => null),
    ])
    plans.value = planList
    trialInfo.value = trial
    if (hasMonthly.value) interval.value = 'monthly'
    else if (hasYearly.value) interval.value = 'yearly'

    if (isRecruiter.value) {
      try {
        const list = await pricingApi.fetchRecruiterTrialPlans()
        const map: typeof recruiterEligibility.value = {}
        for (const p of list) {
          map[String(p.id)] = {
            trialEligible: p.trialEligible,
            trialIneligibleReason: p.trialIneligibleReason,
          }
        }
        recruiterEligibility.value = map
      } catch {
        recruiterEligibility.value = {}
      }
    }
  } catch (err) {
    error.value = getApiErrorMessage(err)
  } finally {
    loading.value = false
  }
}

onMounted(() => void load())
</script>

<template>
  <div class="pricing-page">
    <section class="hero">
      <div class="hero-inner">
        <p class="eyebrow">Plans for hiring teams</p>
        <h1>Find, attract, and hire the right IT talent.</h1>
        <p class="lead">
          Choose a plan that matches your hiring volume. Features, limits, and pricing are configured
          by administrators and stay in sync with your portal.
        </p>

        <div v-if="showIntervalToggle" class="interval-toggle" role="group" aria-label="Billing interval">
          <button
            type="button"
            :class="{ active: interval === 'monthly' }"
            :aria-pressed="interval === 'monthly'"
            @click="interval = 'monthly'"
          >
            Monthly
          </button>
          <button
            type="button"
            :class="{ active: interval === 'yearly' }"
            :aria-pressed="interval === 'yearly'"
            @click="interval = 'yearly'"
          >
            Yearly
          </button>
          <span v-if="annualSavingsLabel" class="save-pill">{{ annualSavingsLabel }}</span>
        </div>

        <p v-if="trialInfo?.trialsEnabled" class="trial-callout">
          Free trials available for eligible paid plans —
          <strong>{{ trialInfo.durationDays }} days</strong>
          (configured by your administrator). No automatic charge when a trial ends.
        </p>
        <p v-else class="trial-callout muted">
          Trial availability is controlled by administrators and may change over time.
        </p>
      </div>
    </section>

    <section class="container plans-section">
      <LoadingState v-if="loading" label="Loading plans…" />
      <div v-else-if="error" class="error-banner">
        <p>{{ error }}</p>
        <button type="button" class="btn btn-primary" @click="load()">Retry</button>
      </div>
      <EmptyState
        v-else-if="!visiblePlans.length"
        title="No public plans"
        description="Check back soon, or contact support if you expected a plan here."
      />

      <div v-else class="plan-grid" :class="gridClass">
        <PricingPlanCard
          v-for="plan in visiblePlans"
          :key="plan.id"
          :plan="plan"
          :trial-days="trialInfo?.durationDays"
          :trial-eligible="isTrialEligible(plan)"
          :trial-note="!isTrialEligible(plan) ? trialNote(plan) : null"
        >
          <template #cta>
            <RouterLink :to="ctaTo(plan)" class="btn btn-primary">
              {{ ctaLabel(plan) }}
            </RouterLink>
          </template>
        </PricingPlanCard>
      </div>
    </section>

    <section class="benefits" aria-label="Why teams choose us">
      <div class="container benefits-grid">
        <article>
          <span class="dot" aria-hidden="true" />
          <h3>Verified employers</h3>
          <p>Company verification is reviewed by admins — never inferred from payment alone.</p>
        </article>
        <article>
          <span class="dot" aria-hidden="true" />
          <h3>Quality IT candidates</h3>
          <p>Reach developers, designers, and IT professionals looking for their next role.</p>
        </article>
        <article>
          <span class="dot" aria-hidden="true" />
          <h3>Hiring tools</h3>
          <p>Listings, applications, screening questions, and interviews in one workspace.</p>
        </article>
        <article>
          <span class="dot" aria-hidden="true" />
          <h3>Recruiter support</h3>
          <p>Plan features and support options depend on the plan your team selects.</p>
        </article>
      </div>
    </section>

    <section class="container faq">
      <h2>Pricing FAQ</h2>
      <div class="faq-grid">
        <details>
          <summary>How do billing intervals work?</summary>
          <p>
            Each plan is published with a billing interval (monthly, yearly, or custom) set by
            administrators. The price shown is the amount for that interval.
          </p>
        </details>
        <details>
          <summary>Who can start a free trial?</summary>
          <p>
            Trials are enabled and timed by administrators. Eligible companies can start one trial
            according to the current policy. Final eligibility is always checked on the server.
          </p>
        </details>
        <details>
          <summary>Will I be charged when a trial ends?</summary>
          <p>
            No. Access returns to Free when a trial expires unless your company starts a paid
            subscription. There is no automatic charge at trial expiry.
          </p>
        </details>
        <details>
          <summary>Can I change plans later?</summary>
          <p>
            Plan changes and paid checkout are handled through your company billing flow. Coupon
            codes, when available, are validated during checkout — not calculated on this page.
          </p>
        </details>
      </div>
    </section>
  </div>
</template>

<style scoped>
.pricing-page { color: #102a43; }

.hero {
  padding: clamp(1.75rem, 4vw, 2.75rem) 0 1.25rem;
  background:
    radial-gradient(700px 280px at 15% 0%, rgb(13 148 136 / 14%), transparent 60%),
    radial-gradient(560px 240px at 90% 10%, rgb(56 189 248 / 12%), transparent 55%),
    linear-gradient(180deg, #f3f8fc 0%, #ffffff 75%);
}

.hero-inner {
  width: min(40rem, calc(100% - 2rem));
  margin-inline: auto;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.eyebrow {
  margin: 0 0 0.75rem;
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #0d9488;
}

.hero h1 {
  margin: 0 0 0.65rem;
  max-width: none;
  width: 100%;
  font-size: clamp(1.85rem, 4vw, 2.75rem);
  font-weight: 700;
  letter-spacing: var(--tracking-tight);
  line-height: 1.2;
  text-align: center;
  color: #102a43;
}

.lead {
  margin: 0 0 1rem;
  max-width: 36rem;
  width: 100%;
  color: #486581;
  font-size: var(--text-md);
  line-height: var(--leading-normal);
  text-align: center;
}

.interval-toggle {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 0.3rem;
  margin-bottom: 1rem;
  border: 1px solid #d9e2ec;
  border-radius: 999px;
  background: #fff;
}

.interval-toggle button {
  border: 0;
  background: transparent;
  padding: 0.45rem 1rem;
  border-radius: 999px;
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: 600;
  color: #486581;
  cursor: pointer;
}

.interval-toggle button.active { background: #102a43; color: #fff; }
.interval-toggle button:focus-visible { outline: 2px solid #0d9488; outline-offset: 2px; }

.save-pill {
  margin-left: 0.25rem;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  background: #d1fae5;
  color: #065f46;
  font-size: 0.75rem;
  font-weight: 700;
}

.trial-callout {
  margin: 0 auto;
  max-width: 34rem;
  padding: 0.65rem 0.9rem;
  border-radius: 0.75rem;
  background: rgb(13 148 136 / 8%);
  color: #243b53;
  font-size: var(--text-sm);
}

.trial-callout.muted { color: #627d98; background: transparent; }

.plans-section { padding: 0.5rem 0 2.5rem; }

.plan-grid {
  display: grid;
  gap: 1.1rem;
  align-items: stretch;
  margin-top: 0.25rem;
}

.grid-1 { grid-template-columns: minmax(0, 28rem); justify-content: center; }
.grid-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.grid-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.grid-auto { grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); }

.benefits {
  border-block: 1px solid #e6eef5;
  background: #f8fafc;
  padding: 1.75rem 0;
}

.benefits-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
}

.benefits article h3 {
  margin: 0 0 0.3rem;
  font-size: var(--text-md);
  font-weight: 600;
}

.benefits article p {
  margin: 0;
  color: #627d98;
  font-size: var(--text-sm);
}

.dot {
  display: block;
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 999px;
  background: #0d9488;
  margin-bottom: 0.55rem;
}

.faq { padding: 2.5rem 0 3rem; }

.faq h2 {
  margin: 0 0 1rem;
  font-size: var(--text-2xl);
  text-align: center;
}

.faq-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  max-width: 52rem;
  margin-inline: auto;
}

details {
  border: 1px solid #d9e2ec;
  border-radius: 0.9rem;
  background: #fff;
  padding: 0.85rem 1rem;
}

summary {
  cursor: pointer;
  font-weight: 600;
  font-size: var(--text-sm);
  color: #102a43;
}

summary:focus-visible { outline: 2px solid #0d9488; outline-offset: 2px; }

details p {
  margin: 0.65rem 0 0;
  color: #627d98;
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

@media (max-width: 1024px) {
  .grid-3,
  .benefits-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 700px) {
  .grid-2,
  .grid-3,
  .grid-auto,
  .benefits-grid,
  .faq-grid { grid-template-columns: 1fr; }
}
</style>
