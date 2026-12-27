import type { PlannerPayment } from './api.ts'
import { paymentAfterCheckout, type CheckoutKind, type CheckoutMethod } from './checkout.ts'
import { mergePlannerPayment, readSyncedPlannerPayment, updatePlannerCachePayment } from './loadCache.ts'

export function rememberCheckoutPayment(
  token: string,
  payment: PlannerPayment | null,
  kind: CheckoutKind,
  method: CheckoutMethod | string,
): PlannerPayment | null {
  if (!token || !payment) return payment
  const next = paymentAfterCheckout(payment, kind, method)
  updatePlannerCachePayment(token, next)
  return next
}

export function rememberConfirmedPayment(token: string, payment: PlannerPayment | null) {
  if (!token || !payment) return
  updatePlannerCachePayment(token, payment)
}

export function plannerPaymentWithSync(token: string, payment: PlannerPayment | null): PlannerPayment | null {
  return mergePlannerPayment(payment, readSyncedPlannerPayment(token))
}
