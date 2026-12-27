import { contractIsSigned, type PlannerContract } from '../planner/contract.ts'
import {
  payPageDue,
  paymentsComplete,
  paymentDollars,
  type CheckoutKind,
} from '../planner/checkout.ts'
import type { PlannerPayment } from '../planner/api.ts'
import { formatCoupleDate } from '../planner/format.ts'

export type PayPageMode = 'due' | 'paid' | 'unsigned' | 'unavailable'

export interface PayPageState {
  mode: PayPageMode
  due: { kind: CheckoutKind; amount: number } | null
  paidInFull: boolean
}

export function resolvePayPageState(options: {
  signed: boolean
  payment: PlannerPayment | null
  requestedKind?: string | null
}): PayPageState {
  const payment = options.payment
  if (!payment) return { mode: 'unavailable', due: null, paidInFull: false }

  const due = payPageDue(
    {
      signed: options.signed,
      retainer: payment.retainer,
      retainerPaid: payment.retainerPaid,
      balance: payment.balance,
      balancePaid: payment.balancePaid,
    },
    options.requestedKind,
  )
  if (due) return { mode: 'due', due, paidInFull: false }

  const paidInFull = paymentsComplete({
    retainer: payment.retainer,
    retainerPaid: payment.retainerPaid,
    balance: payment.balance,
    balancePaid: payment.balancePaid,
  })
  if (paidInFull) return { mode: 'paid', due: null, paidInFull: true }

  if (!options.signed && paymentDollars(payment.retainer) > 0 && !payment.retainerPaid) {
    return { mode: 'unsigned', due: null, paidInFull: false }
  }

  if (payment.retainerPaid) return { mode: 'paid', due: null, paidInFull: false }
  return { mode: 'unavailable', due: null, paidInFull: false }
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
