const NEW_YORK = 'America/New_York'
const UTC = 'UTC'

/** Sheets serials for 1982-03-18 through 2119-01-16. Smaller numbers are not timestamps. */
const SHEETS_SERIAL_MIN = 30000
const SHEETS_SERIAL_MAX = 80000
/** Unix seconds for 2001-09-09 through 2286-11-20. */
const EPOCH_SECONDS_MIN = 1e9
const EPOCH_SECONDS_MAX = 1e11
/** Unix millis from 1973 onward. */
const EPOCH_MILLIS_MIN = 1e11

export type NaiveTimestampZone = 'utc' | typeof NEW_YORK

export interface ParseTimestampOptions {
  /**
   * Zone for timezone-less `yyyy-MM-dd HH:mm` stamps.
   * Pipeline cards historically received America/New_York wall times.
   * Planner saves historically received spreadsheet-zone (UTC) wall times.
   */
  naiveSpace?: NaiveTimestampZone
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function partNumber(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): number {
  return Number(parts.find((part) => part.type === type)?.value)
}

function zoneOffsetMs(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  let hour = partNumber(parts, 'hour')
  if (hour === 24) hour = 0
  const asUtc = Date.UTC(
    partNumber(parts, 'year'),
    partNumber(parts, 'month') - 1,
    partNumber(parts, 'day'),
    hour,
    partNumber(parts, 'minute'),
    partNumber(parts, 'second'),
  )
  return asUtc - date.getTime()
}

/** Interpret a wall-clock stamp in `timeZone` as a real instant. */
export function wallTimeToDate(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string,
): Date | null {
  if (![year, month, day, hour, minute, second].every((part) => Number.isFinite(part))) return null
  const guess = Date.UTC(year, month - 1, day, hour, minute, second)
  const first = new Date(guess - zoneOffsetMs(new Date(guess), timeZone))
  const adjusted = new Date(guess - zoneOffsetMs(first, timeZone))
  return Number.isNaN(adjusted.getTime()) ? null : adjusted
}

/**
 * Google Sheets serials are wall-clock days since 1899-12-30.
 * This workbook is Etc/GMT, so the serial is a UTC instant.
 */
export function sheetsSerialToDate(serial: number): Date | null {
  if (!Number.isFinite(serial) || serial < SHEETS_SERIAL_MIN || serial >= SHEETS_SERIAL_MAX) return null
  const millis = Math.round((serial - 25569) * 86400000)
  const date = new Date(millis)
  return Number.isNaN(date.getTime()) ? null : date
}

function numericTimestamp(value: number): Date | null {
  if (!Number.isFinite(value)) return null
  if (value >= EPOCH_MILLIS_MIN) {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? null : date
  }
  if (value >= EPOCH_SECONDS_MIN && value < EPOCH_SECONDS_MAX) {
    const date = new Date(value * 1000)
    return Number.isNaN(date.getTime()) ? null : date
  }
  return sheetsSerialToDate(value)
}

export function isNumericTimestampText(value: string): boolean {
  return /^[+-]?\d+(?:\.\d+)?$/.test(value.trim())
}

function parseIsoLike(raw: string): Date | null {
  const zoned = new Date(raw)
  if (!Number.isNaN(zoned.getTime()) && /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw)) return zoned

  const iso = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(raw)
  if (iso) {
    return wallTimeToDate(
      Number(iso[1]),
      Number(iso[2]),
      Number(iso[3]),
      Number(iso[4]),
      Number(iso[5]),
      Number(iso[6] ?? '0'),
      UTC,
    )
  }
  return null
}

function parseSpaceStamp(raw: string, naiveSpace: NaiveTimestampZone): Date | null {
  const stamp = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(raw)
  if (!stamp) return null
  const zone = stamp[4] ? naiveSpace : UTC
  return wallTimeToDate(
    Number(stamp[1]),
    Number(stamp[2]),
    Number(stamp[3]),
    Number(stamp[4] ?? '0'),
    Number(stamp[5] ?? '0'),
    Number(stamp[6] ?? '0'),
    zone === 'utc' ? UTC : NEW_YORK,
  )
}

/** Parse Sheets serials, ISO strings, epoch millis, Date objects, and legacy wall-clock stamps. */
export function parseTimestamp(value: unknown, options: ParseTimestampOptions = {}): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  if (typeof value === 'number') return numericTimestamp(value)
  if (typeof value !== 'string') return null
  const raw = value.trim()
  if (!raw) return null
  if (isNumericTimestampText(raw)) return numericTimestamp(Number(raw))
  return parseIsoLike(raw) ?? parseSpaceStamp(raw, options.naiveSpace ?? NEW_YORK)
}

function newYorkParts(date: Date): {
  month: string
  day: string
  year: string
  hour: string
  minute: string
  dayPeriod: string
} {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: NEW_YORK,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date)
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ''
  return {
    month: read('month'),
    day: read('day'),
    year: read('year'),
    hour: read('hour'),
    minute: pad2(Number(read('minute') || '0')),
    dayPeriod: read('dayPeriod').toUpperCase(),
  }
}

/**
 * Pipeline card stamp, e.g. “Dec 30, 1:06 AM”.
 * Never returns a raw number. Unreadable numeric values become ''.
 */
export function formatUpdatedStamp(raw: string | number | null | undefined): string {
  if (raw == null || raw === '') return ''
  const date = parseTimestamp(raw, { naiveSpace: NEW_YORK })
  if (!date) {
    const text = String(raw).trim()
    return isNumericTimestampText(text) ? '' : text
  }
  const parts = newYorkParts(date)
  return `${parts.month} ${Number(parts.day)}, ${parts.hour}:${parts.minute} ${parts.dayPeriod}`
}

function formatSaved(value: string | number | undefined, withYear: boolean): string {
  if (value === undefined || value === null || value === '') return ''
  const date = parseTimestamp(value, { naiveSpace: 'utc' })
  if (!date) {
    const text = String(value).trim()
    return isNumericTimestampText(text) ? '' : text
  }
  const parts = newYorkParts(date)
  const clock = `${parts.hour}:${parts.minute} ${parts.dayPeriod}`
  return withYear
    ? `${parts.month} ${Number(parts.day)}, ${parts.year}, ${clock}`
    : `${parts.month} ${Number(parts.day)}, ${clock}`
}

export function formatSavedAt(value: string | number | undefined): string {
  return formatSaved(value, true)
}

export function formatSavedAtShort(value: string | number | undefined): string {
  return formatSaved(value, false)
}
