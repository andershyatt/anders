import { plannerFixture } from '../planner/fixtures.ts'
import type { PlannerLoadSuccess } from '../planner/api.ts'

export function payFixture(kind: 'wedding' | 'party' | 'corporate'): PlannerLoadSuccess {
  const data = plannerFixture(kind)
  if (typeof window === 'undefined') return data
  const params = new URLSearchParams(window.location.search)
  if (params.get('due') === 'retainer' && data.payment) {
    data.payment.retainerPaid = false
    data.payment.balancePaid = false
    data.payment.retainerPending = false
    data.bookingStatus = 'Not booked'
  }
  if (params.get('paid') === 'full' && data.payment) {
    data.payment.retainerPaid = true
    data.payment.balancePaid = true
    data.payment.retainerPending = false
    data.payment.balancePending = false
    data.bookingStatus = 'Booked'
  }
  if (params.get('pending') === 'retainer' && data.payment) {
    data.payment.retainerPaid = false
    data.payment.retainerPending = true
    data.bookingStatus = 'Not booked'
  }
  if (params.get('pending') === 'balance' && data.payment) {
    data.payment.retainerPaid = true
    data.payment.balancePaid = false
    data.payment.balancePending = true
    data.bookingStatus = 'Booked'
  }
  return data
}
