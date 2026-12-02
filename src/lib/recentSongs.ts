/** How far back the Live Song List "Recently added" filter looks. Blank means any time. */
export type AddedWindow = '' | 'month' | '6months' | 'year'

const NEW_YORK = 'America/New_York'

const WINDOW_MONTHS: Record<Exclude<AddedWindow, ''>, number> = {
  month: 1,
  '6months': 6,
  year: 12,
}

const MONTH_INDEX: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
}

export function isAddedWindow(value: string): value is AddedWindow {
  return value === '' || value === 'month' || value === '6months' || value === 'year'
}

/**
 * Sheet column `dateadded`. Real date cells arrive as M/d/yyyy. Text dates, gviz
 * `Date(y,m,d)` values (month is 0-based), and Sheets serial numbers are accepted too.
 * Empty or unreadable values stay unset so those songs are not treated as recently added.
 * The result is a calendar day, YYYY-MM-DD, with no time component.
 */
export function parseAddedDate(raw: string): string | undefined {
  const value = raw
    .replace(/\u00a0/g, ' ')
    .trim()
    .replace(/^'+|'+$/g, '')
    .trim()
  if (!value) return undefined

  const gviz = /^Date\(\s*(\d{4})\s*,\s*(\d{1,2})\s*,\s*(\d{1,2})/i.exec(value)
  if (gviz) return realIso(Number(gviz[1]), Number(gviz[2]) + 1, Number(gviz[3]))

  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/.exec(value)
  if (iso) return realIso(Number(iso[1]), Number(iso[2]), Number(iso[3]))

  const us = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]m)?)?$/i.exec(value)
  if (us) return realIso(expandYear(Number(us[3])), Number(us[1]), Number(us[2]))

  const monthFirst = /^([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{2,4})$/.exec(value)
  if (monthFirst) {
    const month = monthNumber(monthFirst[1])
    if (month) return realIso(expandYear(Number(monthFirst[3])), month, Number(monthFirst[2]))
  }

  const dayFirst = /^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\.?,?\s+(\d{2,4})$/.exec(value)
  if (dayFirst) {
    const month = monthNumber(dayFirst[2])
    if (month) return realIso(expandYear(Number(dayFirst[3])), month, Number(dayFirst[1]))
  }

  if (/^\d+(?:\.\d+)?$/.test(value)) return sheetsSerialIso(Number(value))

  return undefined
}

/** First calendar day, in America/New_York, that still counts for this window. */
export function addedCutoff(window: Exclude<AddedWindow, ''>, now = new Date()): string {
  const today = newYorkCalendarDate(now)
  return shiftMonths(today.year, today.month, today.day, WINDOW_MONTHS[window])
}

/**
 * Any time keeps every song. A recent window drops songs with no added date.
 * Both sides are America/New_York calendar days (YYYY-MM-DD), so the cutoff day
 * counts and a time of day cannot move a song to the previous day.
 */
export function matchesAddedWindow(added: string | undefined, window: AddedWindow, now = new Date()): boolean {
  if (!window) return true
  if (!added) return false
  return added >= addedCutoff(window, now)
}

function newYorkCalendarDate(now: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: NEW_YORK,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value)
  return { year: value('year'), month: value('month'), day: value('day') }
}

function shiftMonths(year: number, month: number, day: number, delta: number): string {
  const index = year * 12 + (month - 1) - delta
  const nextYear = Math.floor(index / 12)
  const nextMonth = index - nextYear * 12
  const lastDay = new Date(Date.UTC(nextYear, nextMonth + 1, 0)).getUTCDate()
  return formatIso(nextYear, nextMonth + 1, Math.min(day, lastDay))
}

function monthNumber(name: string): number | undefined {
  return MONTH_INDEX[name.slice(0, 3).toLowerCase()]
}

function expandYear(year: number): number {
  if (year >= 100) return year
  return year >= 70 ? 1900 + year : 2000 + year
}

/** Google Sheets serial 0 is 1899-12-30. The time fraction is ignored; the day is the calendar day. */
function sheetsSerialIso(serial: number): string | undefined {
  if (!Number.isFinite(serial)) return undefined
  const utc = Date.UTC(1899, 11, 30) + Math.floor(serial) * 86400000
  const date = new Date(utc)
  return realIso(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
}

function realIso(year: number, month: number, day: number): string | undefined {
  return isRealDate(year, month, day) ? formatIso(year, month, day) : undefined
}

function isRealDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1) return false
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

function formatIso(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}
