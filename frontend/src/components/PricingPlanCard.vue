<script setup lang="ts">
import { computed } from 'vue'
import type { BillingPlan, BillingPlanFeature } from '@/types'
import { formatCurrency } from '@/utils/listingFormat'

const props = withDefaults(
  defineProps<{
    plan: BillingPlan
    trialDays?: number | null
    trialEligible?: boolean
    trialNote?: string | null
    currentTrialPlanId?: string | number | null
  }>(),
  {
    trialDays: null,
    trialEligible: false,
    trialNote: null,
    currentTrialPlanId: null,
  },
)

const isPaid = computed(() => (props.plan.pricing?.payablePaise ?? props.plan.pricePaise) > 0)

const tone = computed(() => {
  if (props.plan.isRecommended) return 'recommended'
  if (props.plan.isFeatured) return 'premium'
  if (!isPaid.value) return 'free'
  return 'default'
})

const badge = computed(() => {
  if (props.currentTrialPlanId != null && String(props.currentTrialPlanId) === String(props.plan.id)) {
    return 'Your trial'
  }
  if (props.plan.isRecommended) return 'Most Popular'
  if (props.plan.isFeatured) return 'Featured'
  return null
})

const features = computed(() =>
  (props.plan.features || []).filter((f) => f.isEnabled && f.feature),
)

function formatMoney(amount: number, currency = 'INR') {
  return formatCurrency(amount, currency)
}

function intervalSuffix(plan: BillingPlan) {
  if (plan.billingInterval === 'yearly') return '/year'
  if (plan.billingInterval === 'custom') {
    const n = plan.customIntervalCount || 1
    const unit = plan.customIntervalUnit || 'month'
    return n === 1 ? `/${unit}` : `/ ${n} ${unit}s`
  }
  return '/month'
}

function featureLine(row: BillingPlanFeature) {
  const f = row.feature
  if (!f) return ''
  if (f.valueType === 'boolean') return f.name
  if (row.isUnlimited) return `${f.name}: Unlimited`
  const unit = f.valueType === 'period_limit' && f.periodUnit ? ` / ${f.periodUnit}` : ''
  return `${f.name}: ${row.limitValue ?? 0}${unit}`
}

function discountTag(plan: BillingPlan) {
  if (!plan.pricing?.hasDiscount) return null
  if (plan.pricing.discountLabel) return plan.pricing.discountLabel
  const d = plan.activeDiscount
  if (!d) return 'Sale'
  if (d.discountType === 'percentage') return `${d.discountValue}% off`
  return `${formatMoney(d.discountMajor ?? d.discountValue / 100, plan.currency)} off`
}
</script>

<template>
  <article class="plan-card" :class="`tone-${tone}`">
    <div class="plan-card__head">
      <div class="titles">
        <div class="title-row">
          <h2>{{ plan.name }}</h2>
          <span v-if="badge" class="badge">{{ badge }}</span>
        </div>
        <p v-if="plan.description" class="desc">{{ plan.description }}</p>
      </div>
    </div>

    <div class="price-block">
      <template v-if="!isPaid">
        <div class="price-row">
          <strong>Free</strong>
        </div>
        <p class="trial-line">No credit card required</p>
      </template>
      <template v-else-if="plan.pricing?.hasDiscount">
        <span class="was">{{ formatMoney(plan.pricing.listPrice, plan.currency) }}</span>
        <div class="price-row">
          <strong>{{ formatMoney(plan.pricing.payablePrice, plan.currency) }}</strong>
          <span class="per">{{ intervalSuffix(plan) }}</span>
        </div>
        <span v-if="discountTag(plan)" class="sale">{{ discountTag(plan) }}</span>
      </template>
      <template v-else>
        <div class="price-row">
          <strong>{{ formatMoney(plan.price, plan.currency) }}</strong>
          <span class="per">{{ intervalSuffix(plan) }}</span>
        </div>
      </template>
      <p v-if="isPaid && trialEligible && trialDays" class="trial-line">
        Includes a {{ trialDays }}-day free trial
      </p>
      <p v-else-if="isPaid && trialNote" class="trial-line muted">{{ trialNote }}</p>
    </div>

    <div class="cta-slot">
      <slot name="cta" :plan="plan" />
    </div>

    <ul class="feats" aria-label="Included features">
      <li v-for="row in features" :key="row.id">
        <span class="check" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path
              d="M5 12.5l4.5 4.5L19 7"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </span>
        <span>{{ featureLine(row) }}</span>
      </li>
      <li v-if="!features.length" class="empty-feats">Feature details coming soon.</li>
    </ul>
  </article>
</template>

<style scoped>
.plan-card {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  height: 100%;
  padding: 1.25rem 1.2rem 1.2rem;
  border-radius: 1.1rem;
  border: 1px solid #d9e2ec;
  background: #fff;
  box-shadow: 0 8px 24px rgb(16 42 67 / 5%);
  transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
}

.plan-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 14px 32px rgb(16 42 67 / 9%);
}

.tone-free { border-color: #d9e2ec; }
.tone-recommended {
  border-color: #0d9488;
  background: linear-gradient(180deg, #f0fdfa 0%, #ffffff 38%);
  box-shadow: 0 14px 34px rgb(13 148 136 / 12%);
}
.tone-premium {
  border-color: #c4b5fd;
  background: linear-gradient(180deg, #f5f3ff 0%, #ffffff 38%);
}

.title-row {
  display: flex;
  justify-content: space-between;
  gap: 0.6rem;
  align-items: flex-start;
}

h2 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  letter-spacing: var(--tracking-tight);
  color: #102a43;
}

.desc {
  margin: 0.4rem 0 0;
  color: #627d98;
  font-size: var(--text-sm);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.badge {
  flex-shrink: 0;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  background: #0d9488;
  color: #fff;
  font-size: 0.7rem;
  font-weight: 700;
  white-space: nowrap;
}

.tone-premium .badge { background: #6d28d9; }

.price-block {
  padding: 0.85rem 0;
  border-top: 1px solid #eef2f6;
  border-bottom: 1px solid #eef2f6;
}

.was {
  display: block;
  text-decoration: line-through;
  color: #829ab1;
  font-size: var(--text-sm);
  margin-bottom: 0.1rem;
}

.price-row {
  display: flex;
  align-items: baseline;
  gap: 0.35rem;
  flex-wrap: wrap;
}

.price-row strong {
  font-size: clamp(1.75rem, 3vw, 2.2rem);
  font-weight: 700;
  letter-spacing: var(--tracking-tight);
  color: #102a43;
  line-height: 1.1;
}

.per,
.trial-line,
.empty-feats {
  font-size: var(--text-sm);
  color: #627d98;
}

.sale {
  display: inline-block;
  margin-top: 0.35rem;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  background: #ccfbf1;
  color: #0f766e;
  font-weight: 700;
  font-size: 0.75rem;
}

.trial-line { margin: 0.4rem 0 0; }
.trial-line.muted { color: #829ab1; }

.cta-slot :deep(.btn),
.cta-slot :deep(a.btn) {
  width: 100%;
  justify-content: center;
  min-height: 2.6rem;
}

.feats {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
  max-height: 14.5rem;
  overflow-y: auto;
  font-size: var(--text-sm);
  color: #243b53;
  scrollbar-width: thin;
}

.feats li {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
}

.check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.2rem;
  height: 1.2rem;
  border-radius: 999px;
  background: #d1fae5;
  color: #0f766e;
  flex-shrink: 0;
  margin-top: 0.05rem;
}

@media (prefers-reduced-motion: reduce) {
  .plan-card { transition: none; }
  .plan-card:hover { transform: none; }
}
</style>
