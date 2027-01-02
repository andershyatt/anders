/**
 * Google Apps Script web app that stores planner answers.
 * This is a public deployment URL, not a secret.
 */
export const PLANNER_API_URL =
  'https://script.google.com/macros/s/AKfycbweDhJdOC9RAn3TFy2G9ez4W0vyaMWF4MyNoyyE3KZvxLd0M8mZD-58X9ez9PqEf45GDQ/exec'

/** Apps Script URL used by Pipeline and the client planner. Same deployment as PLANNER_API_URL. */
export const SCRIPT_URL = PLANNER_API_URL

/** Grok Build Postgres cache. Pipeline and /planner/ read here first, then fall back to SCRIPT_URL. */
export const CACHE_API_URL = 'https://pipeline-cache.apps.grok.bot/api/script'

/** Apex site. Planner links always use this, not whatever host opened the pipeline. */
export const SITE_ORIGIN = 'https://andershyattmusic.com'

/** Short planner path: 060127MikeSarahPlanner. Matching ignores case. Kept so existing short links still resolve. */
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

/** Couple payment URL: https://andershyattmusic.com/pay/?c=TOKEN */
export function payLink(token: string, kind?: 'retainer' | 'balance'): string {
  const url = new URL('/pay/', SITE_ORIGIN)
  url.searchParams.set('c', token)
  if (kind) url.searchParams.set('kind', kind)
  return url.toString()
}

/** Same-origin payment path for planner buttons and local preview. */
export function payPageHref(options: {
  token?: string
  fixture?: string
  due?: 'retainer' | 'balance'
  kind?: 'retainer' | 'balance'
}): string {
  const params = new URLSearchParams()
  if (options.fixture) params.set('fixture', options.fixture)
  else if (options.token) params.set('c', options.token)
  if (options.due) params.set('due', options.due)
  if (options.kind) params.set('kind', options.kind)
  const query = params.toString()
  return query ? `/pay/?${query}` : '/pay/'
}

/** Personal brochure URL: https://andershyattmusic.com/brochure/?c=TOKEN */
export function brochureLink(token: string): string {
  const url = new URL('/brochure/', SITE_ORIGIN)
  url.searchParams.set('c', token)
  return url.toString()
}
