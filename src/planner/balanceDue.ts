/**
 * Remaining-balance due dates. Same rule as contractDefaultBalanceDue_ in Code.gs
 * and AHMBalanceDue in public/brochure/balance-due.js:
 * weddings (and unspecified type) -> 1 month prior;
 * parties, corporate events, and other non-wedding types -> 14 days prior.
 * If that normal date is today or already past, use 2 weeks before the event.
 * If 2 weeks before is also today or past, the balance is due upon signing.
 */

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function validBalanceIso(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const [year, month, day] = iso.split('-').map(Number)
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month)
}

export function balanceIsoDate(value: string): string {
  const text = value.trim()
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text)
  if (iso) return `${iso[1]}-${pad2(Number(iso[2]))}-${pad2(Number(iso[3]))}`
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text)
  if (us) return `${us[3]}-${pad2(Number(us[1]))}-${pad2(Number(us[2]))}`
  return ''
}

function addMonths(iso: string, months: number): string {
  const [yearText, monthText, dayText] = iso.split('-')
  let year = Number(yearText)
  let monthIndex = Number(monthText) - 1 + months
  const day = Number(dayText)
  year += Math.floor(monthIndex / 12)
  monthIndex = ((monthIndex % 12) + 12) % 12
  const clamped = Math.min(day, daysInMonth(year, monthIndex + 1))
  return `${year}-${pad2(monthIndex + 1)}-${pad2(clamped)}`
}

function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + days))
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`
}

/** Today's calendar date in America/New_York. */
export function todayInNewYork(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function defaultBalanceDue(eventIso: string, eventType: string, today?: string): string {
  const event = balanceIsoDate(eventIso)
  if (!validBalanceIso(event)) return ''
  const type = eventType.trim() || 'Wedding'
  const day = today && validBalanceIso(today) ? today : todayInNewYork()
  const wedding = /^wedding/i.test(type)
  const normal = wedding ? addMonths(event, -1) : addDays(event, -14)
  if (normal > day) return normal
  const twoWeeks = addDays(event, -14)
  if (twoWeeks > day) return twoWeeks
  return 'Upon signing'
}

/** Prefer a stored contract/sheet date. Otherwise use the contract default. */
export function resolvedBalanceDue(
  stored: string | undefined,
  eventIso: string,
  eventType: string,
  today?: string,
): string {
  const text = (stored ?? '').trim()
  if (/^upon signing$/i.test(text)) return 'Upon signing'
  const iso = balanceIsoDate(text)
  if (iso && validBalanceIso(iso)) return iso
  return defaultBalanceDue(eventIso, eventType, today)
}

const NY_DATE = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

/** Format a due date for couples and Pipeline. Calendar days stay in America/New_York. */
export function formatBalanceDueDate(value: string): string {
  const text = value.trim()
  if (!text) return ''
  if (/^upon signing$/i.test(text)) return 'Upon signing'
  const iso = balanceIsoDate(text)
  if (!iso || !validBalanceIso(iso)) return text
  const [year, month, day] = iso.split('-').map(Number)
  // Noon UTC keeps the calendar day in America/New_York.
  return NY_DATE.format(new Date(Date.UTC(year, month - 1, day, 12)))
}
