import { privateLastDanceWanted } from '../planner/fields'
import { defaultLockDays, gigTypeLabel, gigTypeOf, resolvedLockDays, type GigType } from '../planner/gigType'
import { ceremonyMomentRows, songTitleArtist, specialDanceRows, type SongMomentRow } from '../planner/songLine'
import { barePayName, canonicalPayMap, payForName } from './payKey'
import { pipelineDisplayNames } from './coupleNames'
import { EMPTY_ATTENDANT, type PipelineCouple } from './types'

export const PSK_LEAD_SOURCE = 'PSK (Pat & Sean Kelly)'

export const BOOKING_TASKS = [
  'Contract signed & linked to card',
  'Retainer received',
  'Added to calendar',
  'Added to gig log',
  'Lead tracking sheet updated',
  'Team confirmed',
  'Reminders created',
  'Post email booking & planner sent',
  'Archive reminder email',
  'Move contract file',
  'Booking processed',
] as const

export type BookingTask = (typeof BOOKING_TASKS)[number]

/** Older cards stored checks under previous labels. Dropped tasks are ignored. */
const TASK_ALIASES: Record<string, BookingTask> = {
  'Date added to the calendar': 'Added to calendar',
  'Contract signed': 'Contract signed & linked to card',
  'Planner sent': 'Post email booking & planner sent',
}

const BOOKING_TASK_SET = new Set<string>(BOOKING_TASKS)

export function normalizeBookingTasks(raw: Record<string, boolean> | undefined): Record<string, boolean> {
  const next: Record<string, boolean> = {}
  for (const [name, on] of Object.entries(raw ?? {})) {
    const mapped = TASK_ALIASES[name] ?? name
    if (!BOOKING_TASK_SET.has(mapped)) continue
    next[mapped] = next[mapped] === true || on === true
  }
  return next
}

/** Apply one task tick onto the latest checklist, including older stored labels. */
export function toggleBookingTask(
  tasks: Record<string, boolean> | undefined,
  task: string,
  on: boolean,
): Record<string, boolean> {
  return { ...normalizeBookingTasks(tasks), [task]: on }
}

export function moneyNumber(value: string): number {
  const parsed = Number(String(value).replace(/[$,]/g, '').trim())
  return Number.isFinite(parsed) ? parsed : 0
}

export function moneyLabel(value: string): string {
  if (!value.trim()) return '—'
  return moneyNumber(value).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

/** Whole dollars for booking-detail inputs: 1500 and $1,500.00 both become $1,500. Blank stays blank. */
export function wholeDollars(value: string): string {
  if (!value.trim()) return ''
  const dollars = Math.round(moneyNumber(value))
  return dollars.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  })
}

/** Balance follows total minus retainer unless the field is cleared. */
export function balanceFromFees(total: string, retainer: string): string {
  if (!total.trim() && !retainer.trim()) return ''
  return (moneyNumber(total) - moneyNumber(retainer)).toFixed(2)
}

const ROLE_WORDS = new Set([
  'dj',
  'emcee',
  'mc',
  'vocals',
  'vocalist',
  'guitar',
  'guitarist',
  'band',
  'live',
  'acoustic',
  'sax',
  'saxophone',
  'keys',
  'piano',
  'bass',
  'drums',
  'drummer',
  'violin',
  'fiddle',
  'singer',
  'singing',
  'and',
  'with',
  'the',
  'a',
  'an',
  'plus',
  'or',
  '&',
])

function isRolePhrase(value: string): boolean {
  const words = value
    .toLowerCase()
    .replace(/[^a-z&]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  return words.length > 0 && words.every((word) => ROLE_WORDS.has(word))
}

/** Drop "(DJ and emcee)" and leftover fragments such as "emcee)". Keep the person's name. */
function personName(raw: string): string {
  let text = raw.trim()
  if (!text) return ''
  text = text.replace(/\s*\(([^)]*)\)/g, (_match, inner: string) => (isRolePhrase(inner) ? '' : ' '))
  text = text.replace(/\s+/g, ' ').trim()
  const bare = text.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!bare || isRolePhrase(bare)) return ''
  return text
}

/** Commas inside parentheses stay with that person, so "(DJ, emcee)" is not a second name. */
function splitPeople(line: string): string[] {
  const parts: string[] = []
  let current = ''
  let depth = 0
  for (const char of line) {
    if (char === '(') depth += 1
    else if (char === ')' && depth > 0) depth -= 1
    if (char === ',' && depth === 0) {
      if (current.trim()) parts.push(current.trim())
      current = ''
      continue
    }
    current += char
  }
  if (current.trim()) parts.push(current.trim())
  return parts
}

export function performerNames(team: string): string[] {
  const lines = team
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  const chunks = lines.length === 1 ? splitPeople(lines[0]) : lines
  const names: string[] = []
  for (const chunk of chunks) {
    const name = personName(chunk)
    if (name) names.push(name)
  }
  return names
}

/** http(s) address for a contract link. Other text stays plain. */
export function contractUrl(value: string): string {
  const text = value.trim()
  if (!text || /\s/.test(text)) return ''
  if (/^https?:\/\//i.test(text)) return text
  if (/^[a-z0-9.-]+\.[a-z]{2,}([/?#].*)?$/i.test(text)) return `https://${text}`
  return ''
}

export function taskCounts(tasks: Record<string, boolean>): { done: number; total: number } {
  const normalized = normalizeBookingTasks(tasks)
  const done = BOOKING_TASKS.filter((task) => normalized[task]).length
  return { done, total: BOOKING_TASKS.length }
}

export function pskFee(total: string, pays: string[]): string {
  if (!total.trim()) return ''
  const base = moneyNumber(total) - pays.reduce((sum, pay) => sum + moneyNumber(pay), 0)
  return (Math.round(base * 0.05 * 100) / 100).toFixed(2)
}

export function lockDaysFor(couple: Pick<PipelineCouple, 'gigType' | 'lockDays'>): number {
  return resolvedLockDays(couple.gigType, couple.lockDays)
}

export function isAnders(name: string): boolean {
  const text = name.trim().toLowerCase()
  return text === 'anders' || text.startsWith('anders ')
}

/** Ben and Angella keep "Added to sheets". Everyone else is "Informed". */
export function isBenOrAngella(name: string): boolean {
  const first = name.trim().toLowerCase().split(/\s+/)[0] ?? ''
  return first === 'ben' || first === 'angella'
}

export function bookingTaskLabel(task: string): string {
  if (task === 'Post email booking & planner sent') return 'Booking email and planner sent'
  return task
}

/** Party and corporate collapsed cards use a first initial for the last name. A single word is left as-is. */
export function shortClientName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length < 2) return name.trim()
  const last = parts[parts.length - 1].replace(/\./g, '')
  const initial = last[0]
  if (!initial) return name.trim()
  return `${parts.slice(0, -1).join(' ')} ${initial.toUpperCase()}.`
}

export function cardHeading(
  couple: Pick<PipelineCouple, 'gigType' | 'names' | 'date'>,
  dateLabel: string,
  collapsed = false,
): string {
  const stored = couple.names.trim() || (couple.gigType === 'Wedding' ? 'Untitled couple' : 'Untitled client')
  const raw = couple.gigType === 'Wedding' ? pipelineDisplayNames(couple.gigType, stored) || stored : stored
  const name = collapsed && couple.gigType !== 'Wedding' ? shortClientName(raw) : raw
  if (couple.gigType === 'Wedding') return [name, dateLabel].filter(Boolean).join(' - ')
  const type = collapsed && couple.gigType === 'Corporate' ? 'Corporate' : gigTypeLabel(couple.gigType)
  return [name, dateLabel, type].filter(Boolean).join(' - ')
}

export function paysForTeam(team: string, saved: PipelineCouple['teamPay']): PipelineCouple['teamPay'] {
  const next: PipelineCouple['teamPay'] = {}
  for (const name of performerNames(team)) {
    const bare = barePayName(name)
    if (!bare || next[bare]) continue
    next[bare] = payForName(saved, name)
  }
  return next
}

/** Team lines such as "Photo booth attendant" or "Photo booth attendant:" are a role, not a person. */
export function isBoothAttendantRole(name: string): boolean {
  const text = barePayName(name).replace(/:+$/, '').trim().toLowerCase()
  if (!text) return false
  if (/photo\s*booth/.test(text)) return true
  return text === 'attendant' || /\battendant$/.test(text)
}

function isAttendant(performer: string, attendantName: string): boolean {
  if (isBoothAttendantRole(performer)) return true
  const person = performer.trim().toLowerCase()
  const booth = attendantName.trim().toLowerCase()
  if (!person || !booth) return false
  return person === booth || person.split(/\s+/)[0] === booth
}

/**
 * Booking pay rows for musicians and other named team members.
 * The photo booth attendant has a separate name/pay/Paid row, so role lines and the named attendant stay off this list.
 */
export function teamPayPeople(
  team: string,
  saved: PipelineCouple['teamPay'],
  attendantName = '',
): Array<[string, PipelineCouple['teamPay'][string]]> {
  return Object.entries(paysForTeam(team, saved)).filter(([name]) => {
    if (isAnders(name) || isBoothAttendantRole(name)) return false
    if (attendantName && isAttendant(name, attendantName)) return false
    return true
  })
}

/** Keep attendant pay and Paid from the Photo booth attendant column, and fill blanks from an older Team pay role key. */
export function attendantPayFor(
  attendant: PipelineCouple['attendant'] | undefined,
  teamPay: PipelineCouple['teamPay'] | undefined,
): PipelineCouple['attendant'] {
  const current = { ...EMPTY_ATTENDANT, ...(attendant ?? {}) }
  let pay = current.pay
  let paid = current.paid === true
  for (const [name, row] of Object.entries(teamPay ?? {})) {
    const matchesRole = isBoothAttendantRole(name)
    const matchesName = Boolean(current.name.trim()) && isAttendant(name, current.name)
    if (!matchesRole && !matchesName) continue
    if (!pay.trim() && String(row?.pay ?? '').trim()) pay = String(row.pay)
    if (!paid && row?.paid === true) paid = true
  }
  return { name: current.name, pay, paid }
}

/**
 * Team pay key that held the attendant Informed flag before the duplicate pay row was removed.
 * Prefer the role line on Your team, then a saved role key, then a named attendant who is also on the team.
 */
export function attendantTeamPayKey(
  team: string,
  saved: PipelineCouple['teamPay'] | undefined,
  attendantName = '',
): string {
  for (const name of performerNames(team)) {
    if (isBoothAttendantRole(name)) return barePayName(name)
  }
  for (const stored of Object.keys(saved ?? {})) {
    if (isBoothAttendantRole(stored)) return barePayName(stored)
  }
  if (attendantName.trim()) {
    for (const name of performerNames(team)) {
      if (isAttendant(name, attendantName)) return barePayName(name)
    }
  }
  return 'Photo booth attendant'
}

/** Informed lived on Team pay `added` for the attendant role, not on the Photo booth attendant column. */
export function attendantInformedFor(
  team: string,
  saved: PipelineCouple['teamPay'] | undefined,
  attendantName = '',
): boolean {
  return payForName(saved, attendantTeamPayKey(team, saved, attendantName)).added
}

export function teamPayWithAttendantInformed(
  team: string,
  saved: PipelineCouple['teamPay'] | undefined,
  attendantName: string,
  added: boolean,
): PipelineCouple['teamPay'] {
  const current = paysForTeam(team, saved ?? {})
  const key = attendantTeamPayKey(team, saved, attendantName)
  const row = current[key] ?? payForName(saved, key)
  return { ...current, [key]: { ...row, added } }
}

const PHOTO_BOOTH_ROWS: Array<{ label: string; keys: string[] }> = [
  { label: 'Backdrop', keys: ['Photo Booth: Backdrop', 'Photo Booth backdrop'] },
  { label: 'Template', keys: ['Photo Booth: Template', 'Photo Booth template'] },
  { label: 'Logo / text', keys: ['Photo Booth: Personalization', 'Photo Booth logo/text'] },
  { label: 'Props', keys: ['Photo Booth: Props', 'Photo Booth props'] },
]

export function photoBoothRows(fields: Record<string, string>): Array<{ label: string; value: string }> {
  return PHOTO_BOOTH_ROWS.flatMap((row) => {
    const value = row.keys.map((key) => displayValue(fields[key] ?? '')).find((item) => item.trim())
    return value ? [{ label: row.label, value }] : []
  })
}

const SKIP_OTHER = new Set([
  'Couple photo',
  'Names',
  'Event type',
  'Event date',
  'Venue',
  'Venue address',
  'Start time',
  'Length of service',
  'Guest count',
  'Who did you book?',
  'Notes',
  'Basic notes',
  'Songs to learn',
  'Timeline',
  'Timeline PDF',
  'Floor plan PDF',
  'Removed sections',
  'Collapsed sections',
  'Section renames',
  'Learn live requests',
  'Event music notes',
  'Event songs',
  "Couple's first dance song",
  'First dance format (live/DJ, full/shortened)',
  'Father/daughter dance song',
  'Father/daughter format',
  'Mother/son dance song',
  'Mother/son format',
  'Extra parent dances',
  'Last song of the night with guests',
  'Last song format',
  'Private last dance',
  'Private last dance format',
  'Wedding party processional song',
  'Wedding party processional style (instrumental/vocals)',
  'Bridal processional song',
  'Bridal processional style',
  'Additional processional song',
  'Additional processional style',
  'Recessional song',
  'Recessional style',
  'Photo Booth: Backdrop',
  'Photo Booth: Template',
  'Photo Booth: Personalization',
  'Photo Booth: Props',
  'Photo Booth backdrop',
  'Photo Booth template',
  'Photo Booth logo/text',
  'Photo Booth props',
  'Photo Booth start/end',
])

export function otherDetailRows(fields: Record<string, string>, gigType: GigType): Array<{ label: string; value: string }> {
  const rows: Array<{ label: string; value: string }> = []
  if (gigType !== 'Wedding') {
    const notes = (fields['Event music notes'] ?? '').trim()
    if (notes) rows.push({ label: 'Music notes', value: notes })
    const songs = displayValue(fields['Event songs'] ?? '')
    if (songs) rows.push({ label: 'Songs', value: songs })
  }
  for (const [key, raw] of Object.entries(fields)) {
    if (SKIP_OTHER.has(key) || key.startsWith('Photo Booth:')) continue
    if (key === 'Last song format' || key === 'Private last dance format') continue
    if (
      (key === 'Private last dance notes' || key === 'Private last dance') &&
      !privateLastDanceWanted(fields)
    ) {
      continue
    }
    const value = displayValue(raw)
    if (!value) continue
    rows.push({ label: key, value })
  }
  return rows
}

export function ceremonyRows(couple: PipelineCouple): SongMomentRow[] {
  return ceremonyMomentRows(couple.fields ?? {}, couple.services, couple.genderNeutral)
}

export function danceRows(couple: PipelineCouple): SongMomentRow[] {
  return specialDanceRows(couple.fields ?? {}, couple.services)
}

function displayValue(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed || trimmed === '[]' || trimmed === '{}') return ''
  if (trimmed.startsWith('[')) {
    try {
      const data = JSON.parse(trimmed) as unknown
      if (Array.isArray(data)) {
        const lines = data.flatMap((item) => {
          if (typeof item === 'string') return item.trim() ? [item.trim()] : []
          if (!item || typeof item !== 'object') return []
          const title = String((item as { title?: string }).title ?? '').trim()
          const artist = String((item as { artist?: string }).artist ?? '').trim()
          if (title) return [songTitleArtist(artist ? `${title} – ${artist}` : title)]
          return []
        })
        return lines.join(', ')
      }
    } catch {
      return trimmed
    }
  }
  return trimmed
}

export function timelineNote(fields: Record<string, string> | undefined): string {
  const pdf = (fields?.['Timeline PDF'] ?? '').trim()
  return pdf ? 'A timeline PDF was added.' : ''
}

function filledText(value: string | undefined): boolean {
  return Boolean(value?.trim())
}

/** Basic info inputs, not the lock or the service toggles. Party and corporate include More info. Wedding cards also count the two full-name fields. */
export function basicInfoSummary(couple: PipelineCouple): string {
  const values = [
    couple.names,
    ...(couple.gigType === 'Wedding' ? [couple.clientFullName ?? '', couple.partnerFullName || couple.partnerName || ''] : [couple.moreInfo]),
    couple.date,
    couple.guestCount,
    couple.venue,
    couple.venueAddress,
    couple.startTime,
    couple.length,
    couple.leadSource,
  ]
  const filled = values.filter((value) => filledText(value)).length
  return `${filled} of ${values.length} filled`
}

/** Total is paid when both retainer and balance are checked. */
export function bookingPaySummary(couple: Pick<PipelineCouple, 'retainerPaid' | 'balancePaid'>): string {
  if (couple.retainerPaid && couple.balancePaid) return 'Paid in full'
  if (couple.retainerPaid) return 'Retainer paid'
  if (couple.balancePaid) return 'Balance paid'
  return 'Unpaid'
}

/** Collapsed team line: first names only. A performer who is the booth attendant is listed as "attendant". */
export function teamSummary(team: string, attendantName = ''): string {
  const names = performerNames(team)
  if (names.length === 0) return 'None'
  return names
    .map((name) => (isAttendant(name, attendantName) ? 'attendant' : name.split(/\s+/)[0]))
    .join(', ')
}

export function writtenSummary(value: string | undefined): string {
  return filledText(value) ? 'Written' : 'Empty'
}

export function learnSongSummary(value: string | undefined): string {
  const count = (value ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean).length
  if (count === 0) return 'None'
  return count === 1 ? '1 song' : `${count} songs`
}

export function timelineSummary(fields: Record<string, string> | undefined): string {
  if ((fields?.['Timeline PDF'] ?? '').trim()) return 'PDF added'
  if ((fields?.Timeline ?? '').trim()) return 'Added'
  return 'Empty'
}

export function photoBoothSummary(couple: PipelineCouple): string {
  const fields = couple.fields ?? {}
  const values = [
    couple.boothStart,
    couple.boothEnd,
    ...PHOTO_BOOTH_ROWS.map((row) => row.keys.map((key) => displayValue(fields[key] ?? '')).find((item) => item.trim()) ?? ''),
  ]
  const filled = values.filter((value) => filledText(value)).length
  return `${filled} of ${values.length} filled`
}

function momentSummary(rows: SongMomentRow[], withSongs: boolean): string {
  if (rows.length === 0) return 'None'
  const filled = rows.filter((row) => row.song.trim()).length
  return withSongs ? `${filled} of ${rows.length} songs` : `${filled} of ${rows.length}`
}

export function ceremonySummary(couple: PipelineCouple): string {
  return momentSummary(ceremonyRows(couple), true)
}

export function danceSummary(couple: PipelineCouple): string {
  return momentSummary(danceRows(couple), false)
}

/** How many leftover planner answers are actually filled. No denominator. */
export function otherDetailSummary(couple: PipelineCouple): string {
  const fields = couple.fields ?? {}
  let filled = 0
  if (displayValue(fields.Notes ?? '')) filled += 1
  for (const [key, raw] of Object.entries(fields)) {
    if (SKIP_OTHER.has(key) || key.startsWith('Photo Booth:')) continue
    if (key === 'Last song format' || key === 'Private last dance format') continue
    if (
      (key === 'Private last dance notes' || key === 'Private last dance') &&
      !privateLastDanceWanted(fields)
    ) {
      continue
    }
    if (displayValue(raw)) filled += 1
  }
  return filled === 0 ? 'Empty' : `${filled} filled`
}

export function ensureCouple(couple: PipelineCouple): PipelineCouple {
  return {
    ...couple,
    gigType: couple.gigType ?? gigTypeOf(couple.eventType),
    moreInfo: couple.moreInfo ?? '',
    leadSource: couple.leadSource ?? '',
    referredBy: couple.referredBy ?? '',
    brochureOpened: couple.brochureOpened ?? '',
    tip: couple.tip ?? '',
    lockDays: couple.lockDays ?? '',
    contractLink: couple.contractLink ?? '',
    dateBooked: couple.dateBooked ?? '',
    clientEmail: couple.clientEmail ?? '',
    clientPhone: couple.clientPhone ?? '',
    totalFee: couple.totalFee ?? '',
    totalPaid: couple.totalPaid === true,
    retainer: couple.retainer ?? '',
    retainerPaid: couple.retainerPaid === true,
    balance: couple.balance ?? '',
    balancePaid: couple.balancePaid === true,
    balanceDueDate: couple.balanceDueDate ?? '',
    teamPay: canonicalPayMap(couple.teamPay),
    boothStart: couple.boothStart ?? '',
    boothEnd: couple.boothEnd ?? '',
    attendant: attendantPayFor(couple.attendant, couple.teamPay),
    pskPaid: couple.pskPaid === true,
    bookingTasks: normalizeBookingTasks(couple.bookingTasks),
    photoKey: couple.photoKey,
    partnerName: couple.partnerName ?? '',
    clientFullName: couple.clientFullName ?? '',
    partnerFullName: couple.partnerFullName ?? '',
    stageDate: couple.stageDate ?? '',
    archiveReason: couple.archiveReason ?? '',
  }
}

export { defaultLockDays, gigTypeLabel, songTitleArtist }
