export type CheckoutKind = 'retainer' | 'balance'
export type CheckoutMethod = 'ach' | 'card'
/** Page buttons. Apple Pay uses the same card Checkout Session as Card. */
export type CheckoutButton = CheckoutMethod | 'apple_pay'
export type CheckoutReturn = 'planner' | 'pay'

export function paymentDollars(value: string | number | null | undefined): number {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : 0
  const text = String(value ?? '')
    .replace(/[$,\s]/g, '')
    .trim()
  if (!text) return 0
  const amount = Number(text)
  return Number.isFinite(amount) && amount > 0 ? amount : 0
}

/** Card is the full amount. ACH is 1% off, rounded to the nearest cent. */
export function checkoutCents(amountDollars: number, method: CheckoutMethod): number {
  if (!Number.isFinite(amountDollars) || amountDollars <= 0) return 0
  if (method === 'ach') return Math.round(amountDollars * 0.99 * 100)
  return Math.round(amountDollars * 100)
}

export function checkoutDollars(amountDollars: number, method: CheckoutMethod): number {
  return checkoutCents(amountDollars, method) / 100
}

export function formatCheckoutMoney(amountDollars: number): string {
  return amountDollars.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

export function achSavingsDollars(amountDollars: number): number {
  const full = checkoutCents(amountDollars, 'card')
  const ach = checkoutCents(amountDollars, 'ach')
  return Math.max(0, full - ach) / 100
}

export function paymentSuccessCopy(kind: string, method: string): string {
  const what = kind === 'balance' ? 'balance' : 'retainer'
  if (method === 'ach') {
    return `Thank you. Your ${what} bank transfer is underway. ACH payments take a few business days to settle, and this planner will update automatically once the payment clears.`
  }
  return `Thank you. Your ${what} payment was received. This planner will update shortly.`
}

export function payPageSuccessCopy(kind: string, method: string): string {
  const what = kind === 'balance' ? 'balance' : 'retainer'
  if (method === 'ach') {
    return `Thank you. Your ${what} bank transfer is underway. ACH payments take a few business days to settle, and this page will update once the payment clears.`
  }
  return `Thank you. Your ${what} payment was received.`
}

/** Apple Pay is a card wallet, so it opens the same card Checkout Session. */
export function checkoutMethodForButton(button: CheckoutButton): CheckoutMethod {
  return button === 'ach' ? 'ach' : 'card'
}

export function allowedPaymentMethodType(method: CheckoutMethod): 'us_bank_account' | 'card' {
  return method === 'ach' ? 'us_bank_account' : 'card'
}

export function checkoutReturnOf(value: string | null | undefined): CheckoutReturn {
  return value === 'pay' ? 'pay' : 'planner'
}

export function checkoutDue(options: {
  signed: boolean
  retainer: string
  retainerPaid: boolean
  balance: string
  balancePaid: boolean
}): { kind: CheckoutKind; amount: number } | null {
  const retainer = paymentDollars(options.retainer)
  const balance = paymentDollars(options.balance)
  if (options.signed && retainer > 0 && !options.retainerPaid) return { kind: 'retainer', amount: retainer }
  if (options.retainerPaid && balance > 0 && !options.balancePaid) return { kind: 'balance', amount: balance }
  return null
}

/**
 * Payment-page due amount. Defaults to the smart retainer-then-balance order.
 * A requested kind is used only when that payment is actually due.
 */
export function payPageDue(
  options: {
    signed: boolean
    retainer: string
    retainerPaid: boolean
    balance: string
    balancePaid: boolean
  },
  requested?: string | null,
): { kind: CheckoutKind; amount: number } | null {
  const smart = checkoutDue(options)
  if (requested === 'retainer' || requested === 'balance') {
    const retainer = paymentDollars(options.retainer)
    const balance = paymentDollars(options.balance)
    if (requested === 'retainer' && options.signed && retainer > 0 && !options.retainerPaid) {
      return { kind: 'retainer', amount: retainer }
    }
    if (requested === 'balance' && options.retainerPaid && balance > 0 && !options.balancePaid) {
      return { kind: 'balance', amount: balance }
    }
  }
  return smart
}

export function paymentsComplete(options: {
  retainer: string
  retainerPaid: boolean
  balance: string
  balancePaid: boolean
}): boolean {
  const retainer = paymentDollars(options.retainer)
  const balance = paymentDollars(options.balance)
  if (retainer > 0 && !options.retainerPaid) return false
  if (balance > 0 && !options.balancePaid) return false
  return options.retainerPaid || options.balancePaid || (retainer <= 0 && balance <= 0)
}

export function payPagePaidCopy(options: {
  retainerPaid: boolean
  balance: string
  balancePaid: boolean
}): { title: string; detail: string } {
  const balance = paymentDollars(options.balance)
  if (options.retainerPaid && (options.balancePaid || balance <= 0)) {
    return {
      title: 'Paid / Confirmed',
      detail: 'Your booking payments are complete. Thank you.',
    }
  }
  if (options.retainerPaid) {
    return {
      title: 'Paid / Confirmed',
      detail: 'Your retainer is in. Your date is booked.',
    }
  }
  return {
    title: 'Paid / Confirmed',
    detail: 'This payment is already marked paid.',
  }
}

export function payCheckoutOptions(amountDollars: number): {
  ach: { method: 'ach'; dollars: number; cents: number; savings: number; discountLabel: string }
  card: { method: 'card'; dollars: number; cents: number }
  buttons: CheckoutButton[]
} {
  return {
    ach: {
      method: 'ach',
      dollars: checkoutDollars(amountDollars, 'ach'),
      cents: checkoutCents(amountDollars, 'ach'),
      savings: achSavingsDollars(amountDollars),
      discountLabel: '1% discount',
    },
    card: {
      method: 'card',
      dollars: checkoutDollars(amountDollars, 'card'),
      cents: checkoutCents(amountDollars, 'card'),
    },
    buttons: ['ach', 'card', 'apple_pay'],
  }
}
