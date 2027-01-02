export const CARD_PARAM = 'card'
export const VIEW_PARAM = 'view'
export const REMINDERS_VIEW = 'reminders'

const FIXTURE_CARD_TOKENS: Record<string, string> = {
  wedding: 'wedding-preview',
  'wedding-open': 'wedding-preview',
  party: 'party-preview',
}

/** Resolve ?card= to a couple token. Fixture aliases stay valid for preview URLs. */
export function cardTokenFromParam(value: string | null | undefined): string {
  const raw = (value ?? '').trim()
  if (!raw) return ''
  return FIXTURE_CARD_TOKENS[raw] ?? raw
}

export function readCardToken(search: string): string {
  return cardTokenFromParam(new URLSearchParams(search).get(CARD_PARAM))
}

export function urlWithCard(href: string, token: string): string {
  const url = new URL(href, 'https://pipeline.local')
  if (token) url.searchParams.set(CARD_PARAM, token)
  else url.searchParams.delete(CARD_PARAM)
  return `${url.pathname}${url.search}${url.hash}`
}

export function readRemindersView(search: string): boolean {
  return new URLSearchParams(search).get(VIEW_PARAM) === REMINDERS_VIEW
}

export function urlWithRemindersView(href: string, open: boolean): string {
  const url = new URL(href, 'https://pipeline.local')
  if (open) url.searchParams.set(VIEW_PARAM, REMINDERS_VIEW)
  else url.searchParams.delete(VIEW_PARAM)
  return `${url.pathname}${url.search}${url.hash}`
}

export function urlWithList(href: string): string {
  return urlWithRemindersView(urlWithCard(href, ''), false)
}

export function fixtureNotebookOpen(cardParam: string): boolean {
  return cardParam.trim() === 'wedding-open'
}
