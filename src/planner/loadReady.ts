import type { PlannerLoadSuccess } from './api'

/** Cache or prefetch payloads without contract and payment would paint Pending and hide amounts. */
export function plannerLoadCanPaint(result: Pick<PlannerLoadSuccess, 'contract' | 'payment'> | null | undefined): boolean {
  return Boolean(result?.contract && result.payment)
}
