/** Integer paise arithmetic for pricing. Never use floating money for totals. */

export type DiscountType = 'percentage' | 'fixed'

export type PriceBreakdown = {
  currency: string
  listPricePaise: number
  planDiscountPaise: number
  couponDiscountPaise: number
  totalDiscountPaise: number
  payablePaise: number
  listPrice: number
  payablePrice: number
  planDiscountLabel?: string
  couponCode?: string
}

export function majorToPaise(major: number) {
  if (!Number.isFinite(major) || major < 0) {
    throw Object.assign(new Error('Invalid amount'), { status: 422 })
  }
  return Math.round(major * 100)
}

export function paiseToMajor(paise: number) {
  return paise / 100
}

export function clampNonNegative(paise: number) {
  return Math.max(0, Math.floor(paise))
}

/**
 * Apply a single discount to a paise amount.
 * percentage: discount_value is basis points? No — whole percent (50 = 50%).
 * fixed: discount_value is paise.
 */
export function applyDiscountPaise(params: {
  amountPaise: number
  discountType: DiscountType
  discountValue: number
  minDiscountPaise?: number | null
  maxDiscountPaise?: number | null
}) {
  const base = clampNonNegative(params.amountPaise)
  let off = 0
  if (params.discountType === 'percentage') {
    if (params.discountValue < 0 || params.discountValue > 100) {
      throw Object.assign(new Error('Percentage discount must be 0–100'), { status: 422 })
    }
    off = Math.floor((base * params.discountValue) / 100)
  } else {
    off = clampNonNegative(params.discountValue)
  }
  if (params.minDiscountPaise != null) off = Math.max(off, params.minDiscountPaise)
  if (params.maxDiscountPaise != null) off = Math.min(off, params.maxDiscountPaise)
  off = Math.min(off, base)
  return { discountPaise: off, payablePaise: base - off }
}

/**
 * Policy: plan discount first, then coupon on the remaining amount. No stacking multiple coupons.
 */
export function calculatePayable(params: {
  currency: string
  listPricePaise: number
  planDiscount?: {
    label: string
    discountType: DiscountType
    discountValue: number
    minDiscountPaise?: number | null
    maxDiscountPaise?: number | null
  } | null
  coupon?: {
    code: string
    discountType: DiscountType
    discountValue: number
    minDiscountPaise?: number | null
    maxDiscountPaise?: number | null
  } | null
}): PriceBreakdown {
  const list = clampNonNegative(params.listPricePaise)
  let payable = list
  let planDiscountPaise = 0
  let couponDiscountPaise = 0

  if (params.planDiscount) {
    const r = applyDiscountPaise({
      amountPaise: payable,
      discountType: params.planDiscount.discountType,
      discountValue: params.planDiscount.discountValue,
      minDiscountPaise: params.planDiscount.minDiscountPaise,
      maxDiscountPaise: params.planDiscount.maxDiscountPaise,
    })
    planDiscountPaise = r.discountPaise
    payable = r.payablePaise
  }

  if (params.coupon) {
    const r = applyDiscountPaise({
      amountPaise: payable,
      discountType: params.coupon.discountType,
      discountValue: params.coupon.discountValue,
      minDiscountPaise: params.coupon.minDiscountPaise,
      maxDiscountPaise: params.coupon.maxDiscountPaise,
    })
    couponDiscountPaise = r.discountPaise
    payable = r.payablePaise
  }

  return {
    currency: params.currency,
    listPricePaise: list,
    planDiscountPaise,
    couponDiscountPaise,
    totalDiscountPaise: planDiscountPaise + couponDiscountPaise,
    payablePaise: payable,
    listPrice: paiseToMajor(list),
    payablePrice: paiseToMajor(payable),
    planDiscountLabel: params.planDiscount?.label,
    couponCode: params.coupon?.code,
  }
}
