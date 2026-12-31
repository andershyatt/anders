import type { PlannerLoadSuccess } from './api'
import { plannerBookingStatusBooked } from './api'

/**
 * Couple `?c=` first paint may use localStorage, the pipeline-cache load, or a
 * plannersBatch prefetch. Paint only when the payload can show Booked without
 * guessing: Booking status Booked/Completed, or Retainer paid Yes.
 * A payload missing those fields stays on the loading state.
 */
export function plannerLoadCanPaint(
  result: Pick<PlannerLoadSuccess, 'contract' | 'payment' | 'bookingStatus'> | null | undefined,
): boolean {
  if (!result?.contract || !result.payment) return false
  return plannerBookingStatusBooked(result.bookingStatus) || result.payment.retainerPaid === true
}

/** Status the couple `?c=` page may show from a first-paint payload. */
export function plannerFirstPaintBookingStatus(
  result: Pick<PlannerLoadSuccess, 'bookingStatus' | 'payment'> | null | undefined,
): string {
  if (!result) return ''
  if (plannerBookingStatusBooked(result.bookingStatus)) return result.bookingStatus
  if (result.payment?.retainerPaid === true) return 'Booked'
  return ''
}
