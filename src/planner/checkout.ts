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

export const FIRST_PAYMENT_BOOKED_TITLE = "You're booked!"
export const FIRST_PAYMENT_BOOKED_DETAIL =
  "Thank you, your payment went through and your date is officially reserved. I'll follow up soon with more details and a link to your planner."
export const FIRST_PAYMENT_PENDING_TITLE = 'Payment underway'
export const FIRST_PAYMENT_PENDING_DETAIL =
  'Thank you. Your retainer bank transfer is underway. ACH payments take a few business days to settle. I\'ll follow up soon with more details and a link to your planner once the payment clears.'

export function firstPaymentConfirmationCopy(pending: boolean): { title: string; detail: string } {
  if (pending) {
    return { title: FIRST_PAYMENT_PENDING_TITLE, detail: FIRST_PAYMENT_PENDING_DETAIL }
  }
  return { title: FIRST_PAYMENT_BOOKED_TITLE, detail: FIRST_PAYMENT_BOOKED_DETAIL }
}

/** Hide the couple-facing planner link once the first payment is in or still settling. */
export function payPageShowsPlannerLink(options: {
  retainerPaid?: boolean
  retainerPending?: boolean
  paymentReturnKind?: string | null
}): boolean {
  if (options.retainerPaid === true || options.retainerPending === true) return false
  if (options.paymentReturnKind === 'retainer') return false
  return true
}

export function paymentSuccessCopy(kind: string, method: string): string {
  if (kind !== 'balance') {
    return firstPaymentConfirmationCopy(method === 'ach').detail
  }
  if (method === 'ach') {
    return 'Thank you. Your balance bank transfer is underway. ACH payments take a few business days to settle, and this planner will update automatically once the payment clears.'
  }
  return 'Thank you. Your balance payment was received. This planner will update shortly.'
}

export function payPageSuccessCopy(kind: string, method: string): string {
  if (kind !== 'balance') {
    return firstPaymentConfirmationCopy(method === 'ach').detail
  }
  if (method === 'ach') {
    return 'Thank you. Your balance bank transfer is underway. ACH payments take a few business days to settle, and this page will update once the payment clears.'
  }
  return 'Thank you. Your balance payment was received.'
}

export function payPageUnderwayCopy(kind: string): { title: string; detail: string } {
  if (kind !== 'balance') return firstPaymentConfirmationCopy(true)
  return {
    title: 'Paid / Confirmed',
    detail: 'Your balance bank transfer is underway.',
  }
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

export function paymentIsPending(paid: boolean | undefined, pending: boolean | undefined): boolean {
  return pending === true && paid !== true
}

export function paymentStatusLabel(paid: boolean | undefined, pending: boolean | undefined): string {
  if (paid) return 'Yes'
  if (paymentIsPending(paid, pending)) return 'Underway'
  return 'No'
}

export function paymentUnderwayCopy(kind: CheckoutKind | string): string {
  const what = kind === 'balance' ? 'Balance' : 'Retainer'
  return `${what} bank transfer underway`
}

/** Couple-facing Basics status. ACH retainer underway counts as booked while it settles. */
export function plannerBasicsStatus(
  bookingStatus: string,
  payment?: { retainerPaid?: boolean; retainerPending?: boolean } | null,
): string {
  if (bookingStatus === 'Booked' || bookingStatus === 'Completed') return bookingStatus
  if (payment?.retainerPaid === true) return 'Booked'
  if (paymentIsPending(payment?.retainerPaid, payment?.retainerPending)) {
    return 'Booked (pending processing)'
  }
  return bookingStatus
}

export function plannerBasicsStatusTone(status: string): string {
  if (status === 'Booked' || status === 'Booked (pending processing)') return 'booked'
  if (status === 'Not booked') return 'pending'
  if (status === 'Completed') return 'done'
  return ''
}

export function checkoutDue(options: {
  signed: boolean
  retainer: string
  retainerPaid: boolean
  retainerPending?: boolean
  balance: string
  balancePaid: boolean
  balancePending?: boolean
}): { kind: CheckoutKind; amount: number } | null {
  const retainer = paymentDollars(options.retainer)
  const balance = paymentDollars(options.balance)
  if (options.signed && retainer > 0 && !options.retainerPaid && !paymentIsPending(options.retainerPaid, options.retainerPending)) {
    return { kind: 'retainer', amount: retainer }
  }
  if (
    options.retainerPaid &&
    balance > 0 &&
    !options.balancePaid &&
    !paymentIsPending(options.balancePaid, options.balancePending)
  ) {
    return { kind: 'balance', amount: balance }
  }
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
    retainerPending?: boolean
    balance: string
    balancePaid: boolean
    balancePending?: boolean
  },
  requested?: string | null,
): { kind: CheckoutKind; amount: number } | null {
  const smart = checkoutDue(options)
  if (requested === 'retainer' || requested === 'balance') {
    const retainer = paymentDollars(options.retainer)
    const balance = paymentDollars(options.balance)
    if (
      requested === 'retainer' &&
      options.signed &&
      retainer > 0 &&
      !options.retainerPaid &&
      !paymentIsPending(options.retainerPaid, options.retainerPending)
    ) {
      return { kind: 'retainer', amount: retainer }
    }
    if (
      requested === 'balance' &&
      options.retainerPaid &&
      balance > 0 &&
      !options.balancePaid &&
      !paymentIsPending(options.balancePaid, options.balancePending)
    ) {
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

export function paymentAfterCheckout(
  payment: {
    total: string
    retainer: string
    balance: string
    retainerPaid: boolean
    balancePaid: boolean
    retainerPending?: boolean
    balancePending?: boolean
    balanceDueDate?: string
  },
  kind: CheckoutKind,
  method: CheckoutMethod | string,
): typeof payment {
  if (method === 'ach') {
    if (kind === 'balance') return { ...payment, balancePending: true }
    return { ...payment, retainerPending: true }
  }
  if (kind === 'balance') return { ...payment, balancePaid: true, balancePending: false }
  return { ...payment, retainerPaid: true, retainerPending: false }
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
    return firstPaymentConfirmationCopy(false)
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
