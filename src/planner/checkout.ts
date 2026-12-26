export type CheckoutKind = 'retainer' | 'balance'
export type CheckoutMethod = 'ach' | 'card'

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
