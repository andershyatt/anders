import { contractIsSigned, type PlannerContract } from '../planner/contract.ts'
import {
  payPageDue,
  paymentIsPending,
  paymentsComplete,
  paymentDollars,
  type CheckoutKind,
} from '../planner/checkout.ts'
import type { PlannerPayment } from '../planner/api.ts'
import { formatCoupleDate } from '../planner/format.ts'

export type PayPageMode = 'due' | 'paid' | 'pending' | 'unsigned' | 'unavailable'

export interface PayPageState {
  mode: PayPageMode
  due: { kind: CheckoutKind; amount: number } | null
  pendingKind: CheckoutKind | null
  paidInFull: boolean
}

export function resolvePayPageState(options: {
  signed: boolean
  payment: PlannerPayment | null
  requestedKind?: string | null
}): PayPageState {
  const payment = options.payment
  if (!payment) return { mode: 'unavailable', due: null, pendingKind: null, paidInFull: false }

  const due = payPageDue(
    {
      signed: options.signed,
      retainer: payment.retainer,
      retainerPaid: payment.retainerPaid,
      retainerPending: payment.retainerPending,
      balance: payment.balance,
      balancePaid: payment.balancePaid,
      balancePending: payment.balancePending,
    },
    options.requestedKind,
  )
  if (due) return { mode: 'due', due, pendingKind: null, paidInFull: false }

  if (paymentIsPending(payment.retainerPaid, payment.retainerPending)) {
    return { mode: 'pending', due: null, pendingKind: 'retainer', paidInFull: false }
  }
  if (payment.retainerPaid && paymentIsPending(payment.balancePaid, payment.balancePending)) {
    return { mode: 'pending', due: null, pendingKind: 'balance', paidInFull: false }
  }

  const paidInFull = paymentsComplete({
    retainer: payment.retainer,
    retainerPaid: payment.retainerPaid,
    balance: payment.balance,
    balancePaid: payment.balancePaid,
  })
  if (paidInFull) return { mode: 'paid', due: null, pendingKind: null, paidInFull: true }

  if (!options.signed && paymentDollars(payment.retainer) > 0 && !payment.retainerPaid) {
    return { mode: 'unsigned', due: null, pendingKind: null, paidInFull: false }
  }

  if (payment.retainerPaid) return { mode: 'paid', due: null, pendingKind: null, paidInFull: false }
  return { mode: 'unavailable', due: null, pendingKind: null, paidInFull: false }
}

export function payPageSigned(contract: PlannerContract | null | undefined): boolean {
  return contractIsSigned(contract)
}

/** Planner-style event date for the payment page header. Blank dates stay hidden. */
export function payPageEventDate(value: string | null | undefined): string {
  const date = String(value ?? '').trim()
  if (!date) return ''
  return formatCoupleDate(date)
}
