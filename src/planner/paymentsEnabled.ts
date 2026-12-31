/** Test couples keep planner pay buttons while Stripe is still off for real couples. */
export function isPlannerTestCouple(token: string | null | undefined): boolean {
  return String(token ?? '')
    .trim()
    .startsWith('test-')
}

/**
 * Real couples see planner Stripe /pay/ buttons only when the load payload says so.
 * Missing or false stays hidden, including cached and prefetched first paint.
 */
export function plannerOnlinePayVisible(
  token: string | null | undefined,
  plannerPaymentsEnabled: boolean | undefined,
): boolean {
  if (isPlannerTestCouple(token)) return true
  return plannerPaymentsEnabled === true
}
