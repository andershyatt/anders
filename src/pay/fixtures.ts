import { plannerFixture } from '../planner/fixtures.ts'
import type { PlannerLoadSuccess } from '../planner/api.ts'

export function payFixture(kind: 'wedding' | 'party' | 'corporate'): PlannerLoadSuccess {
  const data = plannerFixture(kind)
  if (typeof window === 'undefined') return data
  const params = new URLSearchParams(window.location.search)
  if (params.get('paid') === 'full' && data.payment) {
    data.payment.retainerPaid = true
    data.payment.balancePaid = true
    data.bookingStatus = 'Booked'
  }
  return data
}
