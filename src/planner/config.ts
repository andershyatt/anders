/**
 * Google Apps Script web app that stores planner answers.
 * This is a public deployment URL, not a secret.
 */
export const PLANNER_API_URL =
  'https://script.google.com/macros/s/AKfycbweDhJdOC9RAn3TFy2G9ez4W0vyaMWF4MyNoyyE3KZvxLd0M8mZD-58X9ez9PqEf45GDQ/exec'

/** Apex site. Planner links always use this, not whatever host opened the pipeline. */
export const SITE_ORIGIN = 'https://andershyattmusic.com'

/** Short planner path: 060127MikeSarahPlanner. Matching ignores case. */
export const SHORT_PLANNER_LINK = /^\d{6}[A-Za-z]+Planner\d*$/i

export function shortPlannerUrl(slug: string): string {
  return `${SITE_ORIGIN}/${slug}`
}

/** Couple planner URL: https://andershyattmusic.com/planner/?c=TOKEN */
export function plannerLink(token: string, fromPipeline = false): string {
  const url = new URL('/planner/', SITE_ORIGIN)
  url.searchParams.set('c', token)
  if (fromPipeline) url.searchParams.set('from', 'pipeline')
  return url.toString()
}

/** Couple portal URL: https://andershyattmusic.com/portal/?c=TOKEN */
export function portalLink(token: string): string {
  const url = new URL('/portal/', SITE_ORIGIN)
  url.searchParams.set('c', token)
  return url.toString()
}

/** Planner URL that returns to this couple's portal. */
export function plannerFromPortal(token: string, hash = ''): string {
  const url = new URL('/planner/', SITE_ORIGIN)
  url.searchParams.set('c', token)
  url.searchParams.set('from', 'portal')
  if (hash) url.hash = hash.replace(/^#/, '')
  return url.toString()
}
