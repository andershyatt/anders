/** How far back the Live Song List "Recently added" filter looks. Blank means any time. */
export type AddedWindow = '' | 'month' | '6months' | 'year'

const NEW_YORK = 'America/New_York'

const WINDOW_MONTHS: Record<Exclude<AddedWindow, ''>, number> = {
  month: 1,
  '6months': 6,
  year: 12,
}

export function isAddedWindow(value: string): value is AddedWindow {
  return value === '' || value === 'month' || value === '6months' || value === 'year'
}

/**
 * Sheet column `dateadded` (a date cell, exported as M/d/yyyy). Also accepts YYYY-MM-DD.
 * Empty or unreadable values stay unset so those songs are not treated as recently added.
 */
export function parseAddedDate(raw: string): string | undefined {
  const value = raw.trim()
  if (!value) return undefined

  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (iso) {
    const year = Number(iso[1])
    const month = Number(iso[2])
    const day = Number(iso[3])
    return isRealDate(year, month, day) ? formatIso(year, month, day) : undefined
  }

  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value)
  if (us) {
    const month = Number(us[1])
    const day = Number(us[2])
    const year = Number(us[3])
    return isRealDate(year, month, day) ? formatIso(year, month, day) : undefined
  }

  return undefined
}

/** First calendar day, in America/New_York, that still counts for this window. */
export function addedCutoff(window: Exclude<AddedWindow, ''>, now = new Date()): string {
  const today = newYorkCalendarDate(now)
  return shiftMonths(today.year, today.month, today.day, WINDOW_MONTHS[window])
}

/** Any time keeps every song. A recent window drops songs with no added date. */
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

function isRealDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1) return false
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

function formatIso(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}
