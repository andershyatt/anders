import { plannerBookingStatusText, type PlannerLoadSuccess } from './api'

const PREFIX = 'anders-planner-cache:'

function slim(result: PlannerLoadSuccess): PlannerLoadSuccess {
  return { ...result, photo: null }
}

export function readPlannerCache(token: string): PlannerLoadSuccess | null {
  try {
    const raw = localStorage.getItem(PREFIX + token)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PlannerLoadSuccess
    if (!parsed || parsed.ok !== true || !parsed.fields) return null
    if (parsed.contract === undefined) parsed.contract = null
    if (parsed.payment === undefined) parsed.payment = null
    parsed.bookingStatus = plannerBookingStatusText(parsed.bookingStatus)
    parsed.plannerPaymentsEnabled = parsed.plannerPaymentsEnabled === true
    return parsed
  } catch {
    return null
  }
}

export function writePlannerCache(token: string, result: PlannerLoadSuccess) {
  const payload = JSON.stringify(slim(result))
  try {
    localStorage.setItem(PREFIX + token, payload)
  } catch {
    try {
      localStorage.setItem(PREFIX + token, JSON.stringify({ ...slim(result), photo: null }))
    } catch {
      /* The browser refused the cache. The next visit just waits for the network. */
    }
  }
}

export function updatePlannerCacheFields(
  token: string,
  fields: Record<string, string>,
  lastUpdated?: string | number,
) {
  const current = readPlannerCache(token)
  if (!current) return
  writePlannerCache(token, {
    ...current,
    fields: { ...current.fields, ...fields },
    lastUpdated: lastUpdated ?? current.lastUpdated,
  })
}

export function clearPlannerCache(token: string) {
  localStorage.removeItem(PREFIX + token)
}

const PAYMENT_SYNC_PREFIX = 'anders-planner-payment:'

export function updatePlannerCachePayment(token: string, payment: PlannerLoadSuccess['payment']) {
  if (!token || !payment) return
  const current = readPlannerCache(token)
  if (current) writePlannerCache(token, { ...current, payment })
  try {
    sessionStorage.setItem(PAYMENT_SYNC_PREFIX + token, JSON.stringify(payment))
  } catch {
    /* Private mode can refuse session storage. The next load still asks the server. */
  }
}

export function readSyncedPlannerPayment(token: string): PlannerLoadSuccess['payment'] {
  if (!token) return null
  try {
    const raw = sessionStorage.getItem(PAYMENT_SYNC_PREFIX + token)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PlannerLoadSuccess['payment']
    if (!parsed || typeof parsed !== 'object') return null
    return parsed
  } catch {
    return null
  }
}

export function mergePlannerPayment(
  loaded: PlannerLoadSuccess['payment'],
  synced: PlannerLoadSuccess['payment'],
): PlannerLoadSuccess['payment'] {
  if (!loaded) return synced
  if (!synced) return loaded
  if (loaded.pendingKnown) {
    const retainerPaid = loaded.retainerPaid || synced.retainerPaid
    const balancePaid = loaded.balancePaid || synced.balancePaid
    return {
      ...loaded,
      retainerPaid,
      balancePaid,
      retainerPending: retainerPaid ? false : loaded.retainerPending === true || synced.retainerPending === true,
      balancePending: balancePaid ? false : loaded.balancePending === true || synced.balancePending === true,
    }
  }
  return {
    ...loaded,
    retainerPaid: loaded.retainerPaid || synced.retainerPaid,
    balancePaid: loaded.balancePaid || synced.balancePaid,
    retainerPending: loaded.retainerPaid ? false : loaded.retainerPending === true || synced.retainerPending === true,
    balancePending: loaded.balancePaid ? false : loaded.balancePending === true || synced.balancePending === true,
  }
}
