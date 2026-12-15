import { stageOf, type PipelineCouple } from './types'
import { postAdmin } from './api'
import { parsePlannerLoad } from '../planner/api'
import { readPlannerCache, writePlannerCache } from '../planner/loadCache'

/** Quietly refresh booked planners into the planner page's per-token cache. */
export function prefetchBookedPlanners(key: string, couples: PipelineCouple[]) {
  const planners = couples
    .filter((couple) => stageOf(couple.bookingStatus) === 'Booked' && couple.token)
    .slice(0, 80)
    .map((couple) => ({
      token: couple.token,
      lastUpdated: String(readPlannerCache(couple.token)?.lastUpdated ?? ''),
    }))
  if (!planners.length || !key || key === 'fixture') return
  void postAdmin({ action: 'plannersBatch', key, planners })
    .then((data) => {
      const list = Array.isArray(data.planners) ? data.planners : []
      for (const item of list) {
        const parsed = parsePlannerLoad(item)
        if (!parsed || !parsed.ok) continue
        const token = item && typeof item === 'object' && 'token' in item && typeof item.token === 'string' ? item.token : ''
        if (!token) continue
        const previous = readPlannerCache(token)
        writePlannerCache(token, parsed.photo ? parsed : { ...parsed, photo: previous?.photo ?? null })
      }
    })
    .catch(() => {
      /* An old Apps Script, or a failed request, leaves the pipeline alone. */
    })
}
