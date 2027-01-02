import { normalizePlannerTime } from './format'
import { gigTypeOf, type GigType } from './gigType'
import { plannerTeamLines } from './team'

/**
 * Per-person dietary notes for venue and planner questions.
 * Edit this list when a team member's needs change. Names are matched
 * against the couple's Team lines, including first names and full names.
 */
export const TEAM_DIETARY: ReadonlyArray<{
  name: string
  aliases: readonly string[]
  note: string
}> = [
  { name: 'Anders', aliases: ['Anders', 'Anders Hyatt'], note: 'none' },
  { name: 'Ben', aliases: ['Ben', 'Ben Solis'], note: 'none' },
  { name: 'Angella', aliases: ['Angella'], note: 'vegetarian, but also eats salmon' },
]

export const VENUE_FAQ_TITLE = 'Questions your venue or planner may ask'

/** The venue FAQ card is wedding-only. Party and corporate planners do not show it. */
export function plannerShowsVenueFaq(gig: GigType): boolean {
  return gig === 'Wedding'
}

export const VENUE_FAQ_INTRO =
  'If they ask about any of these subjects, you can share these answers.'

export const COI_ANSWER =
  'Yes. We can provide a certificate of insurance on request, with the venue listed as additionally insured.'

export const TABLE_ANSWER =
  'We bring our own table. If space allows and the venue can provide one, a 6-foot table with linen behind us is helpful for extra space and for storing bags and cases.'

export interface DietaryLine {
  name: string
  note: string
}

export interface VenueFaqAnswers {
  arrival: string
  coi: string
  table: string
  dietary: DietaryLine[]
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function lineHasName(line: string, alias: string): boolean {
  const pattern = new RegExp(`(?:^|[^A-Za-z])${escapeRegExp(alias)}(?:$|[^A-Za-z])`, 'i')
  return pattern.test(line)
}

function dietaryPersonForLine(line: string): (typeof TEAM_DIETARY)[number] | null {
  return TEAM_DIETARY.find((person) => person.aliases.some((alias) => lineHasName(line, alias))) ?? null
}

/** Team members with known dietary notes, in team order. Falls back to Anders when none match. */
export function dietaryLinesForTeam(team: string): DietaryLine[] {
  const seen = new Set<string>()
  const lines: DietaryLine[] = []
  for (const line of plannerTeamLines(team)) {
    const person = dietaryPersonForLine(line)
    if (!person || seen.has(person.name)) continue
    seen.add(person.name)
    lines.push({ name: person.name, note: person.note })
  }
  if (lines.length > 0) return lines
  const anders = TEAM_DIETARY[0]
  return [{ name: anders.name, note: anders.note }]
}

export function arrivalHoursBefore(gig: GigType): number {
  return gig === 'Wedding' ? 2 : 1
}

function eventNoun(gig: GigType): string {
  if (gig === 'Party') return 'party'
  if (gig === 'Corporate') return 'corporate event'
  return 'wedding'
}

function parseClock(value: string): { hour: number; minute: number } | null {
  const normalized = normalizePlannerTime(value)
  const match = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(normalized)
  if (!match) return null
  let hour = Number(match[1])
  const minute = Number(match[2])
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || minute > 59) return null
  const suffix = match[3]
  if (suffix === 'AM') hour = hour === 12 ? 0 : hour
  else hour = hour === 12 ? 12 : hour + 12
  if (hour > 23) return null
  return { hour, minute }
}

function clockLabel(hour: number, minute: number): string {
  const suffix = hour < 12 ? 'AM' : 'PM'
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`
}

export function arrivalTimeLabel(startTime: string, hoursBefore: number): { time: string; previousDay: boolean } | null {
  const start = parseClock(startTime)
  if (!start) return null
  let total = start.hour * 60 + start.minute - hoursBefore * 60
  const previousDay = total < 0
  if (previousDay) total += 24 * 60
  const hour = Math.floor(total / 60)
  const minute = total % 60
  return { time: clockLabel(hour, minute), previousDay }
}

export function arrivalAnswer(eventType: string, startTime: string): string {
  const gig = gigTypeOf(eventType)
  const hours = arrivalHoursBefore(gig)
  const hourWord = hours === 1 ? '1 hour' : `${hours} hours`
  const lead = `We arrive about ${hourWord} before the start of a ${eventNoun(gig)}.`
  const arrival = arrivalTimeLabel(startTime, hours)
  if (!arrival) return lead
  const startLabel = normalizePlannerTime(startTime)
  const when = arrival.previousDay ? `${arrival.time} the evening before` : arrival.time
  return `${lead} Your event starts at ${startLabel}, so we'll plan to arrive around ${when}.`
}

export function venueFaqAnswers(parts: { eventType: string; startTime: string; team: string }): VenueFaqAnswers {
  return {
    arrival: arrivalAnswer(parts.eventType, parts.startTime),
    coi: COI_ANSWER,
    table: TABLE_ANSWER,
    dietary: dietaryLinesForTeam(parts.team),
  }
}
