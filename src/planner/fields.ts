import {
  LIVE_DJ_EXTRA,
  djOnlyCeremony,
  djOnlyCocktail,
  djOnlyReception,
  liveDjCeremony,
  liveDjCocktail,
  liveDjReception,
  LIVE_ONLY_EXTRA,
  liveOnlyCeremony,
  liveOnlyCocktail,
  liveOnlyReception,
} from './liveDj'
import { parseChecks, serializeChecks } from './checks'
import { plannerDisplayNames } from './coupleNames'
import { parseCocktailSongs } from './cocktailSongs'
import {
  EXTRA_PARENT_DANCES,
  HAVING_PARENT_DANCES,
  PARENT_DANCES_NOTES,
  PARENT_DANCE_FATHER,
  PARENT_DANCE_MOTHER,
  PARENT_DANCE_NO,
  PARENT_DANCE_OTHER,
  PARENT_DANCE_YES,
  extraParentDanceProgress,
} from './parentDances'
import { PHOTO_BOOTH_FIELDS, photoBoothProgress } from './photoBooth'
import { eventPlannerSections } from './eventPlanner'
import type { GigType } from './gigType'
import type { SuggestionListId } from './suggestions'

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'style'
  | 'dance'
  | 'yesno'
  | 'date'
  | 'choice-other'
  | 'floorplan'
  | 'rating'
  | 'cocktail-songs'
  | 'checks'
  | 'songlist'
  | 'intro-songs'
  | 'fold'
  | 'check'

export interface PlannerField {
  key: string
  label: string
  kind: FieldKind
  placeholder?: string
  help?: string
  options?: readonly string[]
  /** single replaces the field; list replaces only the current line or comma entry. */
  song?: 'single' | 'list'
  heading?: string
  note?: string
  callout?: string
  image?: 'chauvet'
  stack?: boolean
  maxSongs?: number
  maxMustPlays?: number
  /** Check-all questions. Defaults to showing Other. */
  allowOther?: boolean
  /** Song lists that open a full-screen picker instead of an inline editor. */
  picker?: boolean
  hideLabel?: boolean
  /** Slim label used when a declined section is collapsed. */
  foldLabel?: string
  /** One playlist, or several. Each playlist is a collapsible list on the song page. */
  suggestions?: SuggestionListId | readonly SuggestionListId[]
  screenTitle?: string
  /** Textarea height. Defaults to the usual size for that question. */
  rows?: number
}

export interface PlannerSection {
  id: string
  title: string
  blurb: string
  fields: PlannerField[]
}

export const POWER_OPTIONS = [
  'Yes, there is power available.',
  'No, the musician/DJ will need a battery powered option.',
  'Please check with the venue.',
] as const

/** DJ-only wording. The musician/DJ sentence is still treated as this same answer. */
export const DJ_POWER_OPTIONS = [
  'Yes, there is power available.',
  'No, the DJ will need a battery powered option.',
  'Please check with the venue.',
] as const

export const MUSICIAN_POWER_OPTION = POWER_OPTIONS[1]
export const DJ_POWER_OPTION = DJ_POWER_OPTIONS[1]

/** Live-only wording. The musician/DJ sentence is still treated as this same answer. */
export const LIVE_POWER_OPTIONS = [
  'Yes, there is power available.',
  'No, the musician will need a battery powered option.',
  'Please check with the venue.',
] as const

export const LIVE_POWER_OPTION = LIVE_POWER_OPTIONS[1]

export const COCKTAIL_LOCATION_OPTIONS = [
  'Same area as the ceremony',
  'Same area as the reception',
] as const

export const CELL_RECEPTION_OPTIONS = ['Yes', 'No', 'Not sure'] as const

export const plannerSections: PlannerSection[] = [
  {
    id: 'basics',
    title: 'Basics',
    blurb: '',
    // TODO: Stripe pay button for the balance. Not built.
    fields: [],
  },
  {
    id: 'wedding-details',
    title: 'Details',
    blurb: '',
    fields: [
      {
        key: 'Planner (name/contact)',
        label: 'Planner (name/contact)',
        kind: 'text',
        placeholder: 'Name, phone, or email',
      },
      { key: 'Venue manager', label: 'Venue manager', kind: 'text' },
      { key: 'Photographer', label: 'Photographer', kind: 'text' },
      {
        key: 'How late is the photographer scheduled?',
        label: 'How late is the photographer scheduled?',
        kind: 'text',
      },
      { key: 'Videographer', label: 'Videographer', kind: 'text' },
      {
        key: 'How late is the videographer scheduled?',
        label: 'How late is the videographer scheduled?',
        kind: 'text',
      },
      { key: 'Caterer info', label: 'Caterer', kind: 'text' },
      {
        key: 'Have a wedding website',
        label: 'Do you have a wedding website?',
        kind: 'yesno',
      },
      { key: 'Wedding website', label: 'Wedding website', kind: 'text', placeholder: 'https://' },
      {
        key: 'Wedding website password protected',
        label: 'Is the website password protected?',
        kind: 'yesno',
      },
      {
        key: 'Wedding website password',
        label: 'Please provide the password',
        kind: 'text',
      },
      {
        key: 'Social media permission',
        label:
          'Can we share tasteful photos or videos from your wedding on our social media accounts for promotional purposes?',
        kind: 'yesno',
      },
      { key: 'IG handle', label: 'IG handle', kind: 'text', placeholder: '@' },
      {
        key: 'High school graduation year(s)',
        label: 'What year(s) did you graduate high school?',
        kind: 'text',
      },
      { key: 'Wedding colors', label: 'Wedding colors?', kind: 'text' },
      {
        key: 'Dress code',
        label: 'Anything we should know about dress code?',
        kind: 'text',
      },
      {
        key: 'Crowd party rating',
        label: "Rate your crowd on a scale of 1–10 (1 doesn't like to party / 10 loves to party)",
        kind: 'text',
      },
      {
        key: 'Basic notes',
        label: 'Notes',
        kind: 'textarea',
        placeholder: "Anything else you'd like us to know",
      },
    ],
  },
  {
    id: 'venue-questions',
    title: 'Venue related questions',
    blurb: '',
    fields: [
      { key: 'Venue contact info', label: 'Venue Contact info (Phone + Email)', kind: 'text' },
      {
        key: 'Floor plan PDF',
        label:
          'Please provide the floor plan for the reception area as well as the venue layout, if available.',
        kind: 'floorplan',
      },
      {
        key: 'Internet access',
        label: 'Is there a WiFi network available for use at the venue?',
        kind: 'yesno',
      },
      {
        key: 'WiFi network and password',
        label: 'WiFi network name and password (if known)',
        kind: 'text',
      },
      {
        key: 'Cell reception',
        label: 'Is there reliable cell reception?',
        kind: 'yesno',
        options: CELL_RECEPTION_OPTIONS,
      },
      {
        key: 'Ceremony location',
        label: 'Location of ceremony - Where will the wedding ceremony be taking place?',
        kind: 'text',
      },
      {
        key: 'Ceremony power',
        label: 'Is there power available where the ceremony is being held?',
        kind: 'choice-other',
        options: POWER_OPTIONS,
      },
      {
        key: 'Ceremony rain plan',
        label: 'If you are having your ceremony outside, what is your rain plan?',
        kind: 'text',
      },
      {
        key: 'Cocktail hour location',
        label: 'Where will cocktail hour be taking place?',
        kind: 'choice-other',
        options: COCKTAIL_LOCATION_OPTIONS,
      },
      {
        key: 'Cocktail hour power',
        label: 'Is there power available where cocktail hour is being held?',
        kind: 'choice-other',
        options: POWER_OPTIONS,
      },
      {
        key: 'Cocktail hour rain plan',
        label: 'If you are having your cocktail hour outside, what is your rain plan?',
        kind: 'text',
      },
      {
        key: 'Dinner location',
        label:
          'Is dinner happening in the same room where the dancing will take place? If not, please describe where dinner will be.',
        kind: 'text',
      },
    ],
  },
  {
    id: 'timeline',
    title: 'Timeline',
    blurb:
      "Please provide your timeline in as much detail as possible. You may upload a PDF or put it in the notes section. You can start by drafting an estimated timeline of events in the notes below, which can be finalized closer to the wedding. We're also happy to provide suggestions for the order of events tailored to your specific needs and preferences.",
    fields: [{ key: 'Timeline', label: 'Timeline', kind: 'textarea' }],
  },
  {
    id: 'photo-booth',
    title: 'Photo Booth',
    blurb: '',
    fields: [],
  },
  {
    id: 'ceremony',
    title: 'Ceremony',
    blurb: 'Songs and how you want them played.',
    fields: [
      { key: 'Pre-ceremony music', label: 'Pre-ceremony music', kind: 'textarea', song: 'list' },
      { key: 'Wedding party processional song', label: 'Wedding party processional song', kind: 'text', song: 'single' },
      {
        key: 'Wedding party processional style (instrumental/vocals)',
        label: 'Wedding party processional style',
        kind: 'style',
      },
      { key: 'Bridal processional song', label: 'Bridal processional song', kind: 'text', song: 'single' },
      { key: 'Bridal processional style', label: 'Bridal processional style', kind: 'style' },
      { key: 'Additional processional song', label: 'Additional processional song', kind: 'text', song: 'single' },
      { key: 'Additional processional style', label: 'Additional processional style', kind: 'style' },
      {
        key: 'Additional processional notes',
        label: 'Notes',
        kind: 'textarea',
        rows: 2,
        placeholder: 'Anything else for this processional',
      },
      { key: 'Recessional song', label: 'Recessional song', kind: 'text', song: 'single' },
      { key: 'Recessional style', label: 'Recessional style', kind: 'style' },
      {
        key: 'Recessional cue',
        label: 'Cue to start the recessional music',
        kind: 'text',
        help: "What's the last thing the officiant will say before we start the recessional? Usually the first kiss, or the pronouncement right after it.",
      },
    ],
  },
  {
    id: 'cocktail-hour',
    title: 'Cocktail Hour',
    blurb:
      'Cocktail hour usually begins immediately after the ceremony. Add a note if your timing is different from that. Add your favorite songs below. You can also paste a Spotify or Apple Music playlist link in the notes.',
    fields: [
      {
        key: 'Cocktail hour timing notes',
        label: 'Timing notes (if different from usual)',
        kind: 'textarea',
      },
      {
        key: 'Cocktail hour music type',
        label: 'What type of music would you like at your cocktail hour?',
        kind: 'text',
      },
      {
        key: 'Cocktail hour vibe',
        label:
          "If you don't have specific song requests, what type of vibe/genres would you like to hear? Feel free to give any type of general guidance you would like. Musician's/DJ's choice is also an option!",
        kind: 'textarea',
        rows: 3,
      },
      { key: 'Cocktail hour songs', label: 'Songs', kind: 'cocktail-songs', maxSongs: 30, maxMustPlays: 10 },
    ],
  },
  {
    id: 'reception',
    title: 'Reception',
    blurb: 'The flow of the party, and anything Anders should keep in mind.',
    fields: [
      { key: 'Introductions', label: 'Introductions', kind: 'textarea' },
      { key: 'Toasts/speeches', label: 'Toasts/speeches', kind: 'textarea' },
      { key: 'Things to remember', label: 'Things to remember', kind: 'textarea' },
      { key: 'Songs to learn', label: 'Songs to learn', kind: 'textarea', song: 'list' },
    ],
  },
  {
    id: 'dances',
    title: 'Dances',
    blurb: 'Song, who plays it, and whether you want the full track or a shortened version.',
    fields: [
      { key: "Couple's first dance song", label: "Couple's first dance song", kind: 'text', song: 'single' },
      {
        key: 'First dance format (live/DJ, full/shortened)',
        label: 'First dance format',
        kind: 'dance',
      },
      { key: 'Father/daughter dance song', label: 'Father-daughter dance song', kind: 'text', song: 'single' },
      { key: 'Father/daughter format', label: 'Father-daughter format', kind: 'dance' },
      { key: 'Mother/son dance song', label: 'Mother-son dance song', kind: 'text', song: 'single' },
      { key: 'Mother/son format', label: 'Mother-son format', kind: 'dance' },
    ],
  },
  {
    id: 'dj',
    title: 'DJ',
    blurb: 'Requests for the dancing portion of the night.',
    fields: [
      { key: 'DJ music requests', label: 'DJ music requests', kind: 'textarea', song: 'list' },
      { key: 'Last song of the night with guests', label: 'Last song of the night with guests', kind: 'text', song: 'single' },
      { key: 'Private last dance', label: 'Private last dance', kind: 'text', song: 'single' },
    ],
  },
  {
    id: 'do-not-play',
    title: 'Do-not-play',
    blurb: 'Songs or artists you do not want to hear.',
    fields: [{ key: 'Do-not-play list', label: 'Do-not-play list', kind: 'textarea', song: 'list' }],
  },
  {
    id: 'notes',
    title: 'Additional Notes',
    blurb: '',
    fields: [{ key: 'Notes', label: 'Anything else Anders should know?', kind: 'textarea' }],
  },
]

export const REMOVED_SECTIONS_FIELD = 'Removed sections'
export const COLLAPSED_SECTIONS_FIELD = 'Collapsed sections'
export const PHOTOGRAPHER_LATE_FIELD = 'How late is the photographer scheduled?'
export const VIDEOGRAPHER_LATE_FIELD = 'How late is the videographer scheduled?'

export const MANAGED_SECTION_IDS = new Set([
  'wedding-details',
  'venue-questions',
  'timeline',
  'ceremony',
  'cocktail-hour',
  'reception',
])

export const plannerFieldKeys: string[] = [
  ...plannerSections.flatMap((section) => section.fields.map((field) => field.key)),
  ...LIVE_DJ_EXTRA.map((field) => field.key),
  ...LIVE_ONLY_EXTRA.map((field) => field.key),
  ...PHOTO_BOOTH_FIELDS.map((field) => field.key),
  'Learn live requests',
  'Event music notes',
  'Event songs',
  REMOVED_SECTIONS_FIELD,
  COLLAPSED_SECTIONS_FIELD,
]

/** Shown on the Basics card. Couples cannot edit these, and saves omit them. */
export interface PlannerBasics {
  names: string
  eventType: string
  date: string
  venue: string
  venueAddress: string
  startTime: string
  length: string
  guestCount: string
  booked: string
}

export const EMPTY_BASICS: PlannerBasics = {
  names: '',
  eventType: '',
  date: '',
  venue: '',
  venueAddress: '',
  startTime: '',
  length: '',
  guestCount: '',
  booked: '',
}

export const BOOKED_FIELD = 'Who did you book?'

export const TIMELINE_HEADER = 'Sample timeline - edit as much as you\'d like & DELETE this top line after you begin editing'

export const TIMELINE_PREFILL = `X:XX - Guest arrival
X:XX - Ceremony
X:XX - Cocktail hour
X:XX - Reception room opens, introductions, first dance
X:XX - First course, welcome toast
X:XX - Entrees, speeches
X:XX - Parent dances, group photo
X:XX - Open dance floor
X:XX - Cake cutting, dessert stations open
X:XX - End`

/** Drop the retired instruction line, and the blank line under it, without editing the rest. */
export function stripOldTimelineHeader(value: string): string {
  if (!value.startsWith(TIMELINE_HEADER)) return value
  let rest = value.slice(TIMELINE_HEADER.length)
  rest = rest.replace(/^(?:\r\n|\n)/, '')
  rest = rest.replace(/^(?:\r\n|\n)/, '')
  return rest
}

export const LOCKED_BASICS_KEYS = new Set([
  'Names',
  'Event type',
  'Event date',
  'Venue',
  'Venue address',
  'Start time',
  'Length of service',
  'Guest count',
  BOOKED_FIELD,
])

function fieldText(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

function preferField(fieldValue: string, fallback: string | undefined): string {
  return fieldValue.trim() ? fieldValue : (fallback ?? '')
}

/**
 * Use the load response's `basics` object when the backend sends one.
 * Older responses omit it, so those values come from the saved fields,
 * then from couple.names / couple.date / couple.venue.
 */
export function resolveBasics(
  basics: PlannerBasics | null,
  fields: Record<string, unknown>,
  couple: { names?: string; date?: string; venue?: string },
  gigType?: string,
): PlannerBasics {
  const resolved = basics ?? {
    names: preferField(fieldText(fields.Names), couple.names),
    eventType: fieldText(fields['Event type']),
    date: preferField(fieldText(fields['Event date']), couple.date),
    venue: preferField(fieldText(fields.Venue), couple.venue),
    venueAddress: fieldText(fields['Venue address']),
    startTime: fieldText(fields['Start time']),
    length: fieldText(fields['Length of service']),
    guestCount: fieldText(fields['Guest count']),
    booked: fieldText(fields[BOOKED_FIELD]),
  }
  const booked = resolved.booked.trim() || fieldText(fields[BOOKED_FIELD])
  return { ...resolved, booked, names: plannerDisplayNames(gigType ?? resolved.eventType, resolved.names) }
}

export interface BookedServices {
  live: boolean
  dj: boolean
  photobooth: boolean
  venueQuestions: boolean
  /** Known venue uses the shorter photo booth questionnaire. */
  knownVenue: boolean
}

/**
 * Used when the backend omits `services` (older responses).
 * Venue questions stay off until the backend sets `venueQuestions: true`.
 */
export const ALL_SERVICES: BookedServices = {
  live: true,
  dj: true,
  photobooth: true,
  venueQuestions: false,
  knownVenue: true,
}

const LIVE_FIELDS = new Set(['Songs to learn'])

/** Ceremony songs and styles. Shown for live music and for DJ-only couples. */
const CEREMONY_FIELDS = new Set([
  'Pre-ceremony music',
  'Wedding party processional song',
  'Wedding party processional style (instrumental/vocals)',
  'Bridal processional song',
  'Bridal processional style',
  'Additional processional song',
  'Additional processional style',
  'Additional processional notes',
  'Recessional song',
  'Recessional style',
  'Recessional cue',
])

const DJ_FIELDS = new Set([
  'DJ music requests',
  'Last song of the night with guests',
  'Private last dance',
  'Do-not-play list',
])

const LIVE_AND_DJ_FIELDS = new Set([
  'First dance format (live/DJ, full/shortened)',
  'Father/daughter format',
  'Mother/son format',
  'Last song format',
  'Private last dance format',
])

const VENUE_QUESTION_FIELDS = new Set([
  'Venue contact info',
  'Floor plan PDF',
  'Internet access',
  'WiFi network and password',
  'Cell reception',
  'Ceremony location',
  'Ceremony power',
  'Ceremony rain plan',
  'Cocktail hour location',
  'Cocktail hour power',
  'Cocktail hour rain plan',
  'Dinner location',
])

const COCKTAIL_FIELDS = new Set([
  'Cocktail hour timing notes',
  'Cocktail hour music type',
  'Cocktail hour vibe',
  'Cocktail hour songs',
])

const LIVE_DJ_ONLY = new Set(LIVE_DJ_EXTRA.map((field) => field.key))
const LIVE_ONLY_FIELDS = new Set(LIVE_ONLY_EXTRA.map((field) => field.key))

const YES_GATED: Record<string, string> = {
  'First dance start cue': 'First dance choreographed',
  'First dance stop cue': 'First dance choreographed',
  'Father of the bride start cue': 'Father of the bride dance choreographed',
  'Father of the bride stop cue': 'Father of the bride dance choreographed',
  'Mother of the groom start cue': 'Mother of the groom dance choreographed',
  'Mother of the groom stop cue': 'Mother of the groom dance choreographed',
}

function answerIsYes(fields: Record<string, string>, key: string): boolean {
  return (fields[key] ?? '').trim().toLowerCase() === 'yes'
}

/** Last-dance follow-ups appear only after an explicit Yes. Blank and No both hide them. */
export function privateLastDanceWanted(fields: Record<string, string>): boolean {
  return answerIsYes(fields, 'Private last dance wanted')
}

const PRIVATE_LAST_DANCE_FOLLOW_UPS = new Set([
  'Private last dance',
  'Private last dance format',
  'Private last dance notes',
])

/** Last-song length is stored, but couples are no longer asked Full or Shortened. */
export const LAST_SONG_FORMAT_KEYS = new Set(['Last song format', 'Private last dance format'])

export function hidesLastSongLength(key: string, services: BookedServices): boolean {
  if (!LAST_SONG_FORMAT_KEYS.has(key)) return false
  return usesDjOnlyTemplate(services) || usesLiveOnlyTemplate(services)
}

function answerIsNo(fields: Record<string, string>, key: string): boolean {
  return (fields[key] ?? '').trim().toLowerCase() === 'no'
}

/** Hidden only after an explicit No. A blank answer keeps the questions visible. */
const HIDE_WHEN_NO: Record<string, string> = {
  "Couple's first dance song": 'Having a first dance',
  'First dance format (live/DJ, full/shortened)': 'Having a first dance',
  'First dance choreographed': 'Having a first dance',
  'First dance start cue': 'Having a first dance',
  'First dance stop cue': 'Having a first dance',
  'First dance fade out': 'Having a first dance',
  'Father of the bride name': 'Having a father-daughter dance',
  'Father/daughter dance song': 'Having a father-daughter dance',
  'Father/daughter format': 'Having a father-daughter dance',
  'Father of the bride dance choreographed': 'Having a father-daughter dance',
  'Father of the bride start cue': 'Having a father-daughter dance',
  'Father of the bride stop cue': 'Having a father-daughter dance',
  'Father of the bride fade out': 'Having a father-daughter dance',
  'Mother of the groom name': 'Having a mother-son dance',
  'Mother/son dance song': 'Having a mother-son dance',
  'Mother/son format': 'Having a mother-son dance',
  'Mother of the groom dance choreographed': 'Having a mother-son dance',
  'Mother of the groom start cue': 'Having a mother-son dance',
  'Mother of the groom stop cue': 'Having a mother-son dance',
  'Mother of the groom fade out': 'Having a mother-son dance',
  'Who is being introduced': 'Introductions happening',
  'Couple introduction name': 'Introductions happening',
  'Introduction songs': 'Introductions happening',
  Introductions: 'Introductions happening',
}

const HIDE_WHEN_REMOVED: Record<string, string> = {
  'Having a first dance': 'First dance section',
  "Couple's first dance song": 'First dance section',
  'First dance format (live/DJ, full/shortened)': 'First dance section',
  'First dance choreographed': 'First dance section',
  'First dance start cue': 'First dance section',
  'First dance stop cue': 'First dance section',
  'First dance fade out': 'First dance section',
  'Having a father-daughter dance': 'Father-daughter section',
  'Father of the bride name': 'Father-daughter section',
  'Father/daughter dance song': 'Father-daughter section',
  'Father/daughter format': 'Father-daughter section',
  'Father of the bride dance choreographed': 'Father-daughter section',
  'Father of the bride start cue': 'Father-daughter section',
  'Father of the bride stop cue': 'Father-daughter section',
  'Father of the bride fade out': 'Father-daughter section',
  'Having a mother-son dance': 'Mother-son section',
  'Mother of the groom name': 'Mother-son section',
  'Mother/son dance song': 'Mother-son section',
  'Mother/son format': 'Mother-son section',
  'Mother of the groom dance choreographed': 'Mother-son section',
  'Mother of the groom start cue': 'Mother-son section',
  'Mother of the groom stop cue': 'Mother-son section',
  'Mother of the groom fade out': 'Mother-son section',
  'Private last dance wanted': 'Private last dance section',
  'Private last dance': 'Private last dance section',
  'Private last dance format': 'Private last dance section',
  'Private last dance notes': 'Private last dance section',
  'Introductions happening': 'Introductions section',
  'Who is being introduced': 'Introductions section',
  'Couple introduction name': 'Introductions section',
  'Introduction songs': 'Introductions section',
  Introductions: 'Introductions section',
}

export const COCKTAIL_MUSIC_LIVE = 'Live music'
export const COCKTAIL_MUSIC_DJ = "DJ'ed music"
export const COCKTAIL_MUSIC_MIX = "A mixture of Live & DJ'ed music"
export const COCKTAIL_MUSIC_OPTIONS = [COCKTAIL_MUSIC_LIVE, COCKTAIL_MUSIC_DJ, COCKTAIL_MUSIC_MIX] as const

/** Choices to show. A single option means the question stays hidden and that value is stored. */
export function cocktailMusicChoices(services: BookedServices): readonly string[] {
  if (services.live && services.dj) return COCKTAIL_MUSIC_OPTIONS
  if (services.live) return [COCKTAIL_MUSIC_LIVE]
  if (services.dj) return [COCKTAIL_MUSIC_DJ]
  return []
}

export function fieldVisible(key: string, services: BookedServices): boolean {
  if ((key === 'Songs to learn' || key === 'Things to remember') && services.live && services.dj) return false
  if (key === 'Cocktail hour timing notes' && services.live && services.dj) return false
  if (LIVE_ONLY_FIELDS.has(key)) return services.live && !services.dj
  if (LIVE_DJ_ONLY.has(key)) return services.live && services.dj
  if (LIVE_FIELDS.has(key)) return services.live
  if (DJ_FIELDS.has(key)) return services.dj
  if (PHOTO_BOOTH_FIELDS.some((field) => field.key === key && field.newVenue)) {
    return services.photobooth && !services.knownVenue
  }
  if (key.startsWith('Photo Booth')) return services.photobooth
  if (LIVE_AND_DJ_FIELDS.has(key)) return services.live || services.dj
  if (VENUE_QUESTION_FIELDS.has(key)) return services.venueQuestions
  if (CEREMONY_FIELDS.has(key)) return services.live || services.dj
  if (COCKTAIL_FIELDS.has(key)) return services.live || services.dj
  return true
}

export const WIFI_DETAILS_FIELD = 'WiFi network and password'
export const WEBSITE_PASSWORD_FIELD = 'Wedding website password'
export const WEBSITE_PASSWORD_PROTECTED = 'Wedding website password protected'

export function wifiDetailsVisible(fields: Record<string, string>): boolean {
  return (fields['Internet access'] ?? '').trim().toLowerCase() === 'yes'
}

export const HAVE_WEDDING_WEBSITE = 'Have a wedding website'
export const WEDDING_WEBSITE_FIELD = 'Wedding website'

export function weddingWebsiteVisible(fields: Record<string, string>): boolean {
  return (fields[HAVE_WEDDING_WEBSITE] ?? '').trim().toLowerCase() === 'yes'
}

export function websitePasswordVisible(fields: Record<string, string>): boolean {
  return (
    weddingWebsiteVisible(fields) &&
    (fields[WEBSITE_PASSWORD_PROTECTED] ?? '').trim().toLowerCase() === 'yes'
  )
}

/** Yes, or an older plan that already saved a website URL and never answered the question. */
export function coupleHasWeddingWebsite(fields: Record<string, string>): boolean {
  const answer = (fields[HAVE_WEDDING_WEBSITE] ?? '').trim().toLowerCase()
  if (answer === 'yes') return true
  if (answer === 'no') return false
  return (fields[WEDDING_WEBSITE_FIELD] ?? '').trim() !== ''
}

/** Shown beside the website. A saved password from before this question means Yes. */
export function displayedWebsitePasswordProtected(fields: Record<string, string>): string {
  if (!coupleHasWeddingWebsite(fields)) return ''
  const explicit = (fields[WEBSITE_PASSWORD_PROTECTED] ?? '').trim()
  if (explicit) return explicit
  if ((fields[WEBSITE_PASSWORD_FIELD] ?? '').trim()) return 'Yes'
  return ''
}

/** The password itself, only when they said the site is protected. */
export function displayedWebsitePassword(fields: Record<string, string>): string {
  if (displayedWebsitePasswordProtected(fields).toLowerCase() !== 'yes') return ''
  return (fields[WEBSITE_PASSWORD_FIELD] ?? '').trim()
}

/** DJ booked, live music not booked. Uses the cloned live+DJ template. */
export function usesDjOnlyTemplate(services: { live: boolean; dj: boolean }): boolean {
  return services.dj && !services.live
}

/** Live music booked, DJ not booked. Uses the cloned live+DJ template. */
export function usesLiveOnlyTemplate(services: { live: boolean; dj: boolean }): boolean {
  return services.live && !services.dj
}

const LIVE_ONLY_HIDDEN = new Set([
  'High school graduation year(s)',
  'Crowd party rating',
  'Internet access',
  'WiFi network and password',
  'Cell reception',
  'Cocktail hour music type',
  'Dinner music type',
  'Introductions section',
  'Introductions happening',
  'Who is being introduced',
  'Couple introduction name',
  'Introduction songs',
  'Introductions',
  'Clean music edits',
  'Open dancing Anders chooses',
  'Open dancing songs',
  'DJ music requests',
  'Slow songs preference',
  'Slow dance songs',
  'Dance floor lighting',
  'Last song of the night with guests',
  'Last song of the night notes',
  'Private last dance section',
  'Private last dance notes',
  'Introduction no music',
  'Private last dance wanted',
  'Private last dance',
  'Do not play songs',
  'Do-not-play list',
  'Songs to learn',
  'Things to remember',
])

const DJ_ONLY_HIDDEN = new Set([
  'Pre-ceremony performance',
  'Wedding party processional style (instrumental/vocals)',
  'Bridal processional style',
  'Additional processional style',
  'Recessional style',
  'Cocktail hour music type',
  'Dinner music type',
  'Songs to learn',
])

/** Hidden follow-ups stay out of the section so they are not shown or counted. */
const ADDITIONAL_PROCESSIONAL = new Set([
  'Additional processional song',
  'Additional processional style',
  'Additional processional notes',
])

const NEUTRAL_HIDDEN = new Set([
  'Having a father-daughter dance',
  'Having a mother-son dance',
  'Father of the bride name',
  'Mother of the groom name',
])

/** Follow-ups that used to wait on the parent-dance yes/no. N/A on the format question hides them. */
const HIDE_WHEN_PARENT_NA: Record<string, string> = {
  'Father/daughter dance song': 'Father/daughter format',
  'Father of the bride dance choreographed': 'Father/daughter format',
  'Father of the bride start cue': 'Father/daughter format',
  'Father of the bride stop cue': 'Father/daughter format',
  'Father of the bride fade out': 'Father/daughter format',
  'Mother/son dance song': 'Mother/son format',
  'Mother of the groom dance choreographed': 'Mother/son format',
  'Mother of the groom start cue': 'Mother/son format',
  'Mother of the groom stop cue': 'Mother/son format',
  'Mother of the groom fade out': 'Mother/son format',
}

function answerIsNa(fields: Record<string, string>, key: string): boolean {
  return (fields[key] ?? '').trim().toLowerCase() === 'n/a'
}

const PARENT_DANCES_NOTES_KEY = PARENT_DANCES_NOTES

const FATHER_DANCE_KEYS = new Set([
  'Having a father-daughter dance',
  'Father-daughter section',
  'Father of the bride name',
  'Father/daughter dance song',
  'Father/daughter format',
  'Father of the bride dance choreographed',
  'Father of the bride start cue',
  'Father of the bride stop cue',
  'Father of the bride fade out',
])

const MOTHER_DANCE_KEYS = new Set([
  'Having a mother-son dance',
  'Mother-son section',
  'Mother of the groom name',
  'Mother/son dance song',
  'Mother/son format',
  'Mother of the groom dance choreographed',
  'Mother of the groom start cue',
  'Mother of the groom stop cue',
  'Mother of the groom fade out',
])

function danceHasSaved(fields: Record<string, string>, keys: ReadonlySet<string>): boolean {
  for (const key of keys) {
    if (key.endsWith('section')) continue
    if (key === 'Having a father-daughter dance' || key === 'Having a mother-son dance') continue
    if ((fields[key] ?? '').trim()) return true
  }
  return false
}

/** A side counts when its details are filled, or the old yes/no was Yes. A lone No does not. */
function parentSideActive(fields: Record<string, string>, yesKey: string, keys: ReadonlySet<string>): boolean {
  if (danceHasSaved(fields, keys)) return true
  return (fields[yesKey] ?? '').trim().toLowerCase() === 'yes'
}

function parentDanceHidden(key: string, fields: Record<string, string>, genderNeutral: boolean): boolean {
  const father = FATHER_DANCE_KEYS.has(key)
  const mother = MOTHER_DANCE_KEYS.has(key)
  if (!father && !mother) return false
  const mode = (fields[HAVING_PARENT_DANCES] ?? '').trim()
  if (!mode) return !(father ? danceHasSaved(fields, FATHER_DANCE_KEYS) : danceHasSaved(fields, MOTHER_DANCE_KEYS))
  if (mode === PARENT_DANCE_NO || mode === PARENT_DANCE_OTHER) return true
  if (genderNeutral && mode === PARENT_DANCE_YES) {
    return father ? !danceHasSaved(fields, FATHER_DANCE_KEYS) : !danceHasSaved(fields, MOTHER_DANCE_KEYS)
  }
  if (father) return mode !== PARENT_DANCE_YES && mode !== PARENT_DANCE_FATHER
  return mode !== PARENT_DANCE_YES && mode !== PARENT_DANCE_MOTHER
}

export const SECTION_RENAMES = 'Section renames'
export const INTRODUCTION_NO_MUSIC = 'Introduction no music'

export const PROCESSIONALS = [
  {
    anchor: 'Wedding party processional song',
    title: 'Wedding Party Processional',
    keys: [
      'Wedding party processional song',
      'Wedding party processional style (instrumental/vocals)',
      'Wedding party processional notes',
    ],
  },
  {
    anchor: 'Bridal processional song',
    title: 'Bridal Processional',
    neutralTitle: "Couple's Processional",
    keys: ['Bridal processional song', 'Bridal processional style', 'Bridal processional notes'],
  },
  {
    anchor: 'Additional processional song',
    title: 'Additional Processional',
    keys: ['Additional processional song', 'Additional processional style', 'Additional processional notes'],
  },
] as const

export function processionalId(anchor: string): string {
  return `ceremony:${anchor}`
}

export function processionalForKey(key: string) {
  return PROCESSIONALS.find((item) => (item.keys as readonly string[]).includes(key))
}

export function parseSectionRenames(raw: string | undefined): Record<string, string> {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) return {}
  try {
    const data = JSON.parse(trimmed) as unknown
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
    const renames: Record<string, string> = {}
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'string' && value.trim()) renames[key] = value.trim()
    }
    return renames
  } catch {
    return {}
  }
}

export function processionalTitle(anchor: string, fields: Record<string, string>, genderNeutral = false): string {
  const item = PROCESSIONALS.find((entry) => entry.anchor === anchor)
  const fallback = item ? (genderNeutral && 'neutralTitle' in item && item.neutralTitle ? item.neutralTitle : item.title) : anchor
  const custom = parseSectionRenames(fields[SECTION_RENAMES])[processionalId(anchor)]
  return custom || fallback
}

function processionalHidden(key: string, fields: Record<string, string>): boolean {
  const item = processionalForKey(key)
  if (!item) return false
  return parseRemovedSections(fields[REMOVED_SECTIONS_FIELD]).has(processionalId(item.anchor))
}

export function fieldAnswerVisible(
  key: string,
  services: BookedServices,
  fields: Record<string, string>,
  genderNeutral = false,
): boolean {
  if (usesDjOnlyTemplate(services) && DJ_ONLY_HIDDEN.has(key)) return false
  if (usesLiveOnlyTemplate(services) && LIVE_ONLY_HIDDEN.has(key)) return false
  if (ADDITIONAL_PROCESSIONAL.has(key) && !genderNeutral) return false
  if (genderNeutral && NEUTRAL_HIDDEN.has(key)) return false
  const parentGate = HIDE_WHEN_PARENT_NA[key]
  if (genderNeutral && parentGate && answerIsNa(fields, parentGate)) return false
  const asked = usesDjOnlyTemplate(services) && LIVE_DJ_ONLY.has(key)
    ? { ...services, live: true }
    : usesLiveOnlyTemplate(services) && LIVE_DJ_ONLY.has(key)
      ? { ...services, dj: true }
      : services
  if (!fieldVisible(key, asked)) return false
  if (hidesLastSongLength(key, services)) return false
  if (key === WIFI_DETAILS_FIELD) return wifiDetailsVisible(fields)
  if (key === WEDDING_WEBSITE_FIELD || key === WEBSITE_PASSWORD_PROTECTED) return weddingWebsiteVisible(fields)
  if (key === WEBSITE_PASSWORD_FIELD) return websitePasswordVisible(fields)
  if (processionalHidden(key, fields)) return false
  if (parentDanceHidden(key, fields, genderNeutral)) return false
  if (key === PARENT_DANCES_NOTES_KEY && (fields[HAVING_PARENT_DANCES] ?? '').trim() !== PARENT_DANCE_OTHER) return false
  if (key === EXTRA_PARENT_DANCES && (fields[HAVING_PARENT_DANCES] ?? '').trim() !== PARENT_DANCE_YES) return false
  if (key === VIDEOGRAPHER_LATE_FIELD) return (fields.Videographer ?? '').trim() !== ''
  if (key === PHOTOGRAPHER_LATE_FIELD) return (fields.Photographer ?? '').trim() !== ''
  const gate = YES_GATED[key]
  if (gate && !answerIsYes(fields, gate)) return false
  if (
    PRIVATE_LAST_DANCE_FOLLOW_UPS.has(key) &&
    (services.live && services.dj || usesDjOnlyTemplate(services)) &&
    !privateLastDanceWanted(fields)
  ) {
    return false
  }
  const declined = HIDE_WHEN_NO[key]
  const retiredParentQuestion = declined === 'Having a father-daughter dance' || declined === 'Having a mother-son dance'
  if (declined && !retiredParentQuestion && answerIsNo(fields, declined)) return false
  const removed = HIDE_WHEN_REMOVED[key]
  if (removed && (fields[removed] ?? '').trim().toLowerCase() === 'removed') return false
  return true
}

/** A collapsed section still saves its No answer. The hidden details are left stored. */
const FOLDED_ANSWER: Record<string, string> = {
  'Having a first dance': 'First dance section',
  'Having a father-daughter dance': 'Father-daughter section',
  'Having a mother-son dance': 'Mother-son section',
  'Private last dance wanted': 'Private last dance section',
  'Introductions happening': 'Introductions section',
}

/** Six completion steps: 0, 1–29, 30–59, 60–89, 90–99, 100. */
export type ProgressTone = 'zero' | 'early' | 'mid' | 'late' | 'near' | 'done'

export interface ProgressCount {
  answered: number
  total: number
  percent: number
  /** Additional Notes is shown, but it is not a completion score. */
  omit?: boolean
}

/** Notes, fade timestamps, optional free text, and "Anders chooses" checks do not count. */
export function fieldCountsTowardProgress(field: PlannerField): boolean {
  if (field.kind === 'fold' || field.kind === 'floorplan' || field.kind === 'check') return false
  if (NON_PROGRESS_KEYS.has(field.key)) return false
  if (field.key === 'Toasts/speeches' || field.key === 'Other announcement notes') return true
  const label = field.label.trim().toLowerCase().replace(/\s+/g, ' ')
  if (label === 'notes' || label === 'additional notes') return false
  if (label.includes('specific timestamp')) return false
  if (field.kind === 'textarea' && field.song !== 'list' && field.key !== 'Timeline') return false
  return true
}

function percentOf(answered: number, total: number): number {
  if (total === 0) return 100
  return Math.round((answered / total) * 100)
}

/** Slow dances stay optional. Cocktail, dinner, and open dancing are scored as a question plus a song or a note. */
const OPTIONAL_SONG_KEYS = new Set(['Slow dance songs'])

const OPEN_DANCE_QUESTION = 'Clean music edits'
const OPEN_DANCE_NOTES = 'DJ music requests'
const OPEN_DANCE_SONGS = 'Open dancing songs'

const NON_PROGRESS_KEYS = new Set([
  'Officiant microphone notes',
  'Other ceremony speakers notes',
  'Last song of the night notes',
  'Private last dance notes',
  PARENT_DANCES_NOTES,
  SECTION_RENAMES,
  INTRODUCTION_NO_MUSIC,
  EXTRA_PARENT_DANCES,
  'Having a father-daughter dance',
  'Having a mother-son dance',
])

const COCKTAIL_STYLE = 'Cocktail hour music type'
const COCKTAIL_NOTES = 'Cocktail hour vibe'
const COCKTAIL_SONGS = 'Cocktail hour songs'
const DINNER_STYLE = 'Dinner music type'
const DINNER_NOTES = 'Dinner music notes'
const DINNER_SONGS = 'Dinner songs'

const SCORED_ACTIVITY_KEYS = new Set([
  COCKTAIL_STYLE,
  COCKTAIL_NOTES,
  COCKTAIL_SONGS,
  DINNER_STYLE,
  DINNER_NOTES,
  DINNER_SONGS,
  OPEN_DANCE_QUESTION,
  OPEN_DANCE_NOTES,
  OPEN_DANCE_SONGS,
  HAVE_WEDDING_WEBSITE,
  WEDDING_WEBSITE_FIELD,
  'Introduction songs',
])

/** A song on the list, or any text in the notes box, counts as doing something. */
function didSongOrNote(answers: Record<string, string>, notesKey: string, songsKey: string): boolean {
  if ((answers[notesKey] ?? '').trim() !== '') return true
  return parseCocktailSongs(answers[songsKey] ?? '', 500).length > 0
}

/**
 * Live + DJ: style is one half, and a song or a note is the other half.
 * Live-only and DJ-only have no style question, so a song or a note is the whole score.
 */
function scoreSongSection(
  keys: ReadonlySet<string>,
  answers: Record<string, string>,
  styleKey: string,
  notesKey: string,
  songsKey: string,
): { answered: number; total: number } | null {
  const hasStyle = keys.has(styleKey)
  const hasActivity = keys.has(notesKey) || keys.has(songsKey)
  if (!hasStyle && !hasActivity) return null
  if (!hasStyle) {
    return { answered: didSongOrNote(answers, notesKey, songsKey) ? 1 : 0, total: 1 }
  }
  let answered = 0
  if ((answers[styleKey] ?? '').trim() !== '') answered += 1
  if (didSongOrNote(answers, notesKey, songsKey)) answered += 1
  return { answered, total: 2 }
}

function scoreWebsite(keys: ReadonlySet<string>, answers: Record<string, string>): { answered: number; total: number } | null {
  if (!keys.has(HAVE_WEDDING_WEBSITE)) return null
  const answer = (answers[HAVE_WEDDING_WEBSITE] ?? '').trim().toLowerCase()
  if (answer === 'no') return { answered: 1, total: 1 }
  if (answer === 'yes') {
    const url = (answers[WEDDING_WEBSITE_FIELD] ?? '').trim() !== ''
    return { answered: url ? 2 : 1, total: 2 }
  }
  return { answered: 0, total: 1 }
}

function introProgressSongs(raw: string): Array<{ who: string }> | null {
  const trimmed = raw.trim()
  if (!trimmed || trimmed === '[]') return []
  try {
    const data = JSON.parse(trimmed) as unknown
    if (!Array.isArray(data)) return null
    const songs: Array<{ who: string }> = []
    for (const item of data) {
      if (!item || typeof item !== 'object') continue
      const title = String((item as { title?: string }).title ?? '').trim()
      if (!title) continue
      songs.push({ who: String((item as { who?: string }).who ?? '').trim() })
    }
    return songs
  } catch {
    return null
  }
}

/**
 * No intro music finishes the song part. Each chosen song counts, and so does
 * "Who will be walking out to this song?" on that song.
 */
function scoreIntroSongs(keys: ReadonlySet<string>, answers: Record<string, string>): { answered: number; total: number } | null {
  if (!keys.has('Introduction songs')) return null
  if ((answers[INTRODUCTION_NO_MUSIC] ?? '').trim().toLowerCase() === 'yes') return { answered: 1, total: 1 }
  const songs = introProgressSongs(answers['Introduction songs'] ?? '')
  if (songs === null) return { answered: 1, total: 2 }
  if (songs.length === 0) return { answered: 0, total: 1 }
  let answered = 0
  let total = 0
  for (const song of songs) {
    total += 2
    answered += 1
    if (song.who) answered += 1
  }
  return { answered, total }
}

const DO_NOT_PLAY_SONGS = 'Do not play songs'
const DO_NOT_PLAY_NOTES = 'Do-not-play list'

function isSongListJson(raw: string): boolean {
  const trimmed = raw.trim()
  if (!trimmed.startsWith('[')) return false
  try {
    return Array.isArray(JSON.parse(trimmed))
  } catch {
    return false
  }
}

/** Do Not Play is complete when a song is listed or the notes box has text. */
export function doNotPlayAnswered(answers: Record<string, string>): boolean {
  if ((answers[DO_NOT_PLAY_NOTES] ?? '').trim() !== '') return true
  return parseCocktailSongs(answers[DO_NOT_PLAY_SONGS] ?? '', 500).length > 0
}

export function tallyPlannerFields(list: readonly PlannerField[], answers: Record<string, string>): ProgressCount {
  let total = 0
  let answered = 0
  let doNotPlay = false
  const keys = new Set(list.map((field) => field.key))
  for (const score of [
    scoreSongSection(keys, answers, COCKTAIL_STYLE, COCKTAIL_NOTES, COCKTAIL_SONGS),
    scoreSongSection(keys, answers, DINNER_STYLE, DINNER_NOTES, DINNER_SONGS),
    scoreSongSection(keys, answers, OPEN_DANCE_QUESTION, OPEN_DANCE_NOTES, OPEN_DANCE_SONGS),
    scoreWebsite(keys, answers),
    scoreIntroSongs(keys, answers),
  ]) {
    if (!score) continue
    answered += score.answered
    total += score.total
  }
  for (const field of list) {
    if (field.key === DO_NOT_PLAY_SONGS || field.key === DO_NOT_PLAY_NOTES) {
      doNotPlay = true
      continue
    }
    if (OPTIONAL_SONG_KEYS.has(field.key) || SCORED_ACTIVITY_KEYS.has(field.key)) continue
    if (field.key === EXTRA_PARENT_DANCES) {
      const extra = extraParentDanceProgress(answers[field.key] ?? '')
      answered += extra.answered
      total += extra.total
      continue
    }
    if (!fieldCountsTowardProgress(field)) continue
    total += 1
    if ((answers[field.key] ?? '').trim() !== '') answered += 1
  }
  if (doNotPlay) {
    total += 1
    if (doNotPlayAnswered(answers)) answered += 1
  }
  return { answered, total, percent: percentOf(answered, total) }
}

export function sectionProgress(
  section: PlannerSection,
  answers: Record<string, string>,
  knownVenue = false,
): ProgressCount {
  if (section.id === 'notes' || section.id === 'basics') return { answered: 0, total: 0, percent: 0, omit: true }
  if (section.id === 'photo-booth') return photoBoothProgress(answers, knownVenue)
  if (section.id === 'timeline') {
    const notes = (answers.Timeline ?? '').trim()
    const edited = notes !== '' && notes !== TIMELINE_PREFILL
    const pdf = (answers['Timeline PDF'] ?? '').trim() !== ''
    const done = edited || pdf
    return { answered: done ? 1 : 0, total: 1, percent: done ? 100 : 0 }
  }
  return tallyPlannerFields(section.fields, answers)
}

export function songListStat(
  list: readonly PlannerField[],
  answers: Record<string, string>,
): { count: number; limit: number } | null {
  const songs = list.filter(
    (field) => (field.kind === 'songlist' || field.kind === 'cocktail-songs') && typeof field.maxSongs === 'number',
  )
  const limit = songs.length === 1 ? songs[0].maxSongs : undefined
  if (!limit) return null
  return {
    count: parseCocktailSongs(answers[songs[0].key] ?? '', limit).length,
    limit,
  }
}

/** Slow dances and do-not-play stay a percent. Other song lists show the count beside it. */
export function hidesSongCount(title: string): boolean {
  return title === 'Slow Dance Songs' || title === 'Do Not Play'
}

/** A saved song-picker list, shown as one plain line per song. Other text stays as written. */
export function songListAsPlainText(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed.startsWith('[')) return raw
  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch {
    return raw
  }
  if (!Array.isArray(parsed)) return raw
  const songs = parseCocktailSongs(trimmed, 500)
  if (songs.length === 0) return ''
  return songs.map((song) => (song.artist ? `${song.title} – ${song.artist}` : song.title)).join('\n')
}

/**
 * Do Not Play keeps its song list. Text from the old songs box and from
 * "Other music or styles to avoid" is combined into the one notes box.
 */
/** Keep older plans readable: a saved website URL means Yes, and filled parent dances pick the matching answer. */
export function applyLegacyPlannerAnswers(fields: Record<string, string>): Record<string, string> {
  let next = fields
  if (!(next[HAVE_WEDDING_WEBSITE] ?? '').trim() && (next[WEDDING_WEBSITE_FIELD] ?? '').trim()) {
    next = { ...next, [HAVE_WEDDING_WEBSITE]: 'Yes' }
  }
  const haveWebsite = (next[HAVE_WEDDING_WEBSITE] ?? '').trim().toLowerCase()
  if (
    haveWebsite !== 'no' &&
    !(next[WEBSITE_PASSWORD_PROTECTED] ?? '').trim() &&
    (next[WEBSITE_PASSWORD_FIELD] ?? '').trim()
  ) {
    next = { ...next, [WEBSITE_PASSWORD_PROTECTED]: 'Yes' }
  }
  if (!(next[HAVING_PARENT_DANCES] ?? '').trim()) {
    const father = parentSideActive(next, 'Having a father-daughter dance', FATHER_DANCE_KEYS)
    const mother = parentSideActive(next, 'Having a mother-son dance', MOTHER_DANCE_KEYS)
    const fatherNo = (next['Having a father-daughter dance'] ?? '').trim().toLowerCase() === 'no'
    const motherNo = (next['Having a mother-son dance'] ?? '').trim().toLowerCase() === 'no'
    const mode =
      father && mother
        ? PARENT_DANCE_YES
        : mother
          ? PARENT_DANCE_MOTHER
          : father
            ? PARENT_DANCE_FATHER
            : fatherNo && motherNo
              ? PARENT_DANCE_NO
              : ''
    if (mode) next = { ...next, [HAVING_PARENT_DANCES]: mode }
  }
  return next
}

export function applyDoNotPlayFields(fields: Record<string, string>): Record<string, string> {
  const songsRaw = fields[DO_NOT_PLAY_SONGS] ?? ''
  const notesRaw = fields[DO_NOT_PLAY_NOTES] ?? ''
  const songsAreList = isSongListJson(songsRaw)
  const looseSongText = songsAreList ? '' : songsRaw.trim()
  const notesText = songListAsPlainText(notesRaw).trim()
  const parts: string[] = []
  if (looseSongText) parts.push(looseSongText)
  if (notesText && notesText !== looseSongText && !looseSongText.includes(notesText)) parts.push(notesText)
  const notes = parts.join('\n')
  const songs = songsAreList ? songsRaw : ''
  if (songs === songsRaw && notes === notesRaw) return fields
  return { ...fields, [DO_NOT_PLAY_SONGS]: songs, [DO_NOT_PLAY_NOTES]: notes }
}

export function toneForPercent(percent: number): ProgressTone {
  if (percent >= 100) return 'done'
  if (percent >= 90) return 'near'
  if (percent >= 60) return 'late'
  if (percent >= 30) return 'mid'
  if (percent >= 1) return 'early'
  return 'zero'
}

export function progressTone(count: Pick<ProgressCount, 'answered' | 'total' | 'percent'>): ProgressTone {
  const percent = typeof count.percent === 'number' ? count.percent : percentOf(count.answered, count.total)
  return toneForPercent(percent)
}

/** Share of visible required questions that have an answer. Declined or removed sections are already hidden. */
export function answeredProgress(
  sections: PlannerSection[],
  fields: Record<string, string>,
  knownVenue = false,
  countCouplePhoto = false,
): number {
  return plannerProgressCount(sections, fields, knownVenue, countCouplePhoto).percent
}

export function plannerProgressCount(
  sections: PlannerSection[],
  fields: Record<string, string>,
  knownVenue = false,
  countCouplePhoto = false,
): ProgressCount {
  let answered = 0
  let total = 0
  for (const section of sections) {
    const tally = sectionProgress(section, fields, knownVenue)
    answered += tally.answered
    total += tally.total
  }
  if (countCouplePhoto) {
    total += 1
    if ((fields[COUPLE_PHOTO_FIELD] ?? '').trim()) answered += 1
  }
  return { answered, total, percent: percentOf(answered, total) }
}

export function subsectionId(sectionId: string, fieldKey: string): string {
  return `${sectionId}:${fieldKey}`
}

export function parseRemovedSections(raw: string | undefined): Set<string> {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) return new Set()
  try {
    const data = JSON.parse(trimmed) as unknown
    if (!Array.isArray(data)) return new Set()
    return new Set(data.filter((item): item is string => typeof item === 'string' && item.trim() !== ''))
  } catch {
    return new Set()
  }
}

export function serializeRemovedSections(ids: ReadonlySet<string>): string {
  const list = [...ids]
  return list.length ? JSON.stringify(list) : ''
}

/** Drop sections and reception subsections the couple marked not applicable. */
export function applyRemovedSections(sections: PlannerSection[], fields: Record<string, string>): PlannerSection[] {
  const removed = parseRemovedSections(fields[REMOVED_SECTIONS_FIELD])
  if (removed.size === 0) return sections
  return sections.flatMap((section) => {
    if (removed.has(section.id)) return []
    if (section.id === 'ceremony') {
      return [{ ...section, fields: section.fields.filter((field) => !processionalHidden(field.key, fields)) }]
    }
    if (section.id !== 'reception') return [section]
    let current = ''
    const kept = section.fields.filter((field) => {
      if (field.heading) current = subsectionId(section.id, field.key)
      return current === '' || !removed.has(current)
    })
    return [{ ...section, fields: kept }]
  })
}

export function removedSectionEntries(
  sections: PlannerSection[],
  fields: Record<string, string>,
): Array<{ id: string; label: string }> {
  const removed = parseRemovedSections(fields[REMOVED_SECTIONS_FIELD])
  const labels = new Map<string, string>()
  for (const section of sections) {
    labels.set(section.id, section.title)
    if (section.id !== 'reception' && section.id !== 'ceremony') continue
    for (const field of section.fields) {
      if (field.heading) labels.set(subsectionId(section.id, field.key), field.heading)
    }
  }
  for (const item of PROCESSIONALS) {
    labels.set(processionalId(item.anchor), processionalTitle(item.anchor, fields))
  }
  return [...removed].flatMap((id) => {
    const label = labels.get(id)
    return label ? [{ id, label }] : []
  })
}

export const PARENT_DANCE_LIVE_DJ = [
  'Full song performed live',
  "Full song DJ'ed",
  'Shortened version performed live',
  "Shortened version DJ'ed",
  'N/A',
] as const

export const PARENT_DANCE_DJ_ONLY = ["Full song DJ'ed", 'Shortened version DJ\'ed', 'N/A'] as const

export const PARENT_DANCE_LIVE_ONLY = [
  'Full song performed live',
  'Shortened version performed live',
  'N/A',
] as const

export function parentDanceFormatOptions(services: BookedServices): readonly string[] {
  if (services.live && services.dj) return PARENT_DANCE_LIVE_DJ
  if (services.dj && !services.live) return PARENT_DANCE_DJ_ONLY
  return PARENT_DANCE_LIVE_ONLY
}

/** Display copy used only when the couple's gender-neutral flag is on. Field keys stay the same. */
const NEUTRAL_FIELD: Record<string, Partial<PlannerField>> = {
  'Bridal processional song': {
    heading: "Couple's Processional",
    label: "Couple's processional song",
  },
  'Bridal processional style': { label: "Couple's processional style" },
  'Additional processional song': {
    heading: 'Additional Processional (optional)',
    label: 'Additional processional song',
  },
  'Additional processional style': { label: 'Additional processional style' },
  'Father-daughter section': { label: 'Parent Dance #1', foldLabel: 'Parent Dance #1' },
  'Mother-son section': { label: 'Parent Dance #2', foldLabel: 'Parent Dance #2' },
  'Father/daughter dance song': {
    label:
      'Song choice for Parent Dance #1 (please also provide names and relationship of the people dancing)',
  },
  'Mother/son dance song': {
    label:
      'Song choice for Parent Dance #2 (please also provide names and relationship of the people dancing)',
  },
  'Father/daughter format': {
    label: 'Parent Dance #1 - How would you like this dance to be performed?',
    kind: 'yesno',
  },
  'Mother/son format': {
    label: 'Parent Dance #2 - How would you like this dance to be performed?',
    kind: 'yesno',
  },
  'Father of the bride dance choreographed': { label: 'Is Parent Dance #1 choreographed?' },
  'Mother of the groom dance choreographed': { label: 'Is Parent Dance #2 choreographed?' },
  'Couple introduction name': {
    label:
      'How would you like to be named as a couple during introductions? (e.g. first names only, a more formal title, etc.)',
  },
}

/** Display-only wording. The gender-neutral setting itself is never shown. */
export function neutralizeField(field: PlannerField, services: BookedServices): PlannerField {
  const override = NEUTRAL_FIELD[field.key]
  if (field.key === 'Having parent dances') {
    return { ...field, options: ['Yes', 'No'] }
  }
  if (!override) return field
  const next = { ...field, ...override }
  if (field.key === 'Father/daughter dance song' || field.key === 'Mother/son dance song') {
    next.suggestions = 'sheet-parents'
  }
  if (field.key === 'Father/daughter format' || field.key === 'Mother/son format') {
    next.options = [...parentDanceFormatOptions(services)]
    next.stack = true
  }
  return next
}

export function fieldIncludedInSave(
  key: string,
  services: BookedServices,
  fields: Record<string, string>,
  genderNeutral = false,
): boolean {
  if (
    key === REMOVED_SECTIONS_FIELD ||
    key === COLLAPSED_SECTIONS_FIELD ||
    key === PHOTOGRAPHER_LATE_FIELD ||
    key === SECTION_RENAMES ||
    key === INTRODUCTION_NO_MUSIC ||
    key === EXTRA_PARENT_DANCES
  ) {
    return true
  }
  if (fieldAnswerVisible(key, services, fields, genderNeutral)) return true
  const fold = FOLDED_ANSWER[key]
  return Boolean(fold && (fields[fold] ?? '').trim().toLowerCase() === 'removed')
}

function findPlannerField(key: string): PlannerField {
  for (const section of plannerSections) {
    const found = section.fields.find((field) => field.key === key)
    if (found) return found
  }
  const extra = LIVE_DJ_EXTRA.find((field) => field.key === key)
  if (extra) return extra
  throw new Error(`Unknown planner field: ${key}`)
}

const LIVE_DJ_SKIP = new Set(['dances', 'dj', 'do-not-play'])

/** Sections with every field hidden are dropped, so their headings are not shown. */
function sectionWithVisibleFields(
  section: PlannerSection,
  services: BookedServices,
  answers: Record<string, string>,
  genderNeutral = false,
): PlannerSection[] {
  if (section.id === 'photo-booth') return services.photobooth ? [{ ...section, fields: [] }] : []
  if (section.id === 'basics') return [{ ...section, fields: [] }]
  const fields = section.fields.filter((field) => fieldAnswerVisible(field.key, services, answers, genderNeutral))
  if (fields.length === 0) return []
  return [{ ...section, fields }]
}

export function visibleSections(
  services: BookedServices,
  answers: Record<string, string> = {},
  genderNeutral = false,
  gigType: GigType = 'Wedding',
): PlannerSection[] {
  if (gigType !== 'Wedding') return eventPlannerSections(services.photobooth)
  if (services.live && services.dj) {
    return plannerSections.flatMap((section) => {
      if (LIVE_DJ_SKIP.has(section.id)) return []
      if (section.id === 'ceremony') return sectionWithVisibleFields(liveDjCeremony(findPlannerField), services, answers, genderNeutral)
      if (section.id === 'cocktail-hour') return sectionWithVisibleFields(liveDjCocktail(findPlannerField), services, answers, genderNeutral)
      if (section.id === 'reception') return sectionWithVisibleFields(liveDjReception(findPlannerField), services, answers, genderNeutral)
      return sectionWithVisibleFields(section, services, answers, genderNeutral)
    })
  }
  if (usesDjOnlyTemplate(services)) {
    return plannerSections.flatMap((section) => {
      if (LIVE_DJ_SKIP.has(section.id)) return []
      const built =
        section.id === 'ceremony'
          ? djOnlyCeremony(findPlannerField)
          : section.id === 'cocktail-hour'
            ? djOnlyCocktail(findPlannerField)
            : section.id === 'reception'
              ? djOnlyReception(findPlannerField)
              : section
      const withDjPower = {
        ...built,
        fields: built.fields.map((field) => (field.options === POWER_OPTIONS ? { ...field, options: DJ_POWER_OPTIONS } : field)),
      }
      return sectionWithVisibleFields(withDjPower, services, answers, genderNeutral)
    })
  }
  if (usesLiveOnlyTemplate(services)) {
    return plannerSections.flatMap((section) => {
      if (LIVE_DJ_SKIP.has(section.id)) return []
      const built =
        section.id === 'ceremony'
          ? liveOnlyCeremony(findPlannerField)
          : section.id === 'cocktail-hour'
            ? liveOnlyCocktail(findPlannerField)
            : section.id === 'reception'
              ? liveOnlyReception(findPlannerField)
              : section
      const withLivePower = {
        ...built,
        fields: built.fields.map((field) => (field.options === POWER_OPTIONS ? { ...field, options: LIVE_POWER_OPTIONS } : field)),
      }
      return sectionWithVisibleFields(withLivePower, services, answers, genderNeutral)
    })
  }
  return plannerSections.flatMap((section) => sectionWithVisibleFields(section, services, answers, genderNeutral))
}

/** Not a form field. Uploaded separately and never included in a normal save. */
export const COUPLE_PHOTO_FIELD = 'Couple photo'

/** Not a form answer. Uploaded separately and never included in a normal save. */
export const FLOOR_PLAN_FIELD = 'Floor plan PDF'

const DANCE_FORMAT_KEYS = [
  'First dance format (live/DJ, full/shortened)',
  'Father/daughter format',
  'Mother/son format',
] as const

/** Keep only Full or Shortened once the live/DJ choice is gone. */
function danceLengthAnswer(value: string): string {
  const text = value.trim().toLowerCase()
  if (!text) return ''
  if (text === 'n/a' || text.includes('performed') || text.includes("dj'ed") || text.includes('dj’ed')) return value.trim()
  if (/\bshort/.test(text)) return 'Shortened'
  if (/\bfull\b/.test(text)) return 'Full'
  return ''
}

export function applyDanceLengthAnswers(
  fields: Record<string, string>,
  services: BookedServices,
): Record<string, string> {
  if (!usesDjOnlyTemplate(services) && !usesLiveOnlyTemplate(services)) return fields
  let copy: Record<string, string> | null = null
  for (const key of DANCE_FORMAT_KEYS) {
    const current = fields[key] ?? ''
    if (!current.trim()) continue
    const next = danceLengthAnswer(current)
    if (next === current) continue
    if (!copy) copy = { ...fields }
    copy[key] = next
  }
  return copy ?? fields
}

const PRE_CEREMONY_PERFORMANCE = 'Pre-ceremony performance'
const REMOVED_PRE_CEREMONY = 'dj playing music'
const LIVE_ONLY_PRE_CEREMONY = ['Instrumental live music', 'Live music with vocals', 'Up to Anders']

/** Drop a saved DJ pre-ceremony choice once that option is no longer offered. */
export function applyLiveOnlyPreCeremony(
  fields: Record<string, string>,
  services: BookedServices,
): Record<string, string> {
  if (!usesLiveOnlyTemplate(services)) return fields
  const raw = fields[PRE_CEREMONY_PERFORMANCE] ?? ''
  if (!raw.toLowerCase().includes(REMOVED_PRE_CEREMONY)) return fields
  const parsed = parseChecks(raw, LIVE_ONLY_PRE_CEREMONY)
  const other = parsed.other
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '' && item.toLowerCase() !== REMOVED_PRE_CEREMONY)
    .join(', ')
  const next = serializeChecks(parsed.selected, other)
  if (next === raw) return fields
  return { ...fields, [PRE_CEREMONY_PERFORMANCE]: next }
}

/** Hidden answers are omitted so a save does not wipe them with empty strings. */
export function fieldsForSave(
  fields: Record<string, string>,
  services: BookedServices,
  genderNeutral = false,
  gigType: GigType = 'Wedding',
): Record<string, string> {
  const normalized = applyDanceLengthAnswers(
    applyLiveOnlyPreCeremony(applyDjCeremonyStyleLabels(fields, services), services),
    services,
  )
  return Object.fromEntries(
    Object.entries(normalized).filter(([key]) => {
      if (key === 'Event music notes' || key === 'Event songs') return gigType !== 'Wedding'
      if (key === 'Learn live requests') return gigType === 'Wedding'
      return (
        key !== COUPLE_PHOTO_FIELD &&
        key !== FLOOR_PLAN_FIELD &&
        !LOCKED_BASICS_KEYS.has(key) &&
        fieldIncludedInSave(key, services, normalized, genderNeutral)
      )
    }),
  )
}

/**
 * Dev preview. `?preview=live,dj` overrides booked services only when the
 * query param is present. Tokens are `live`, `dj`, `photobooth`, and `venue`.
 */
export function servicesFromPreview(search: string): BookedServices | null {
  const params = new URLSearchParams(search)
  if (!params.has('preview')) return null
  const parts = new Set(
    (params.get('preview') ?? '')
      .split(',')
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean),
  )
  return {
    live: parts.has('live'),
    dj: parts.has('dj'),
    photobooth: parts.has('photobooth'),
    venueQuestions: parts.has('venue'),
    knownVenue: !parts.has('venue'),
  }
}

export const STYLE_OPTIONS = ['Instrumental', 'Vocals'] as const

/** Ceremony style choices when the couple booked both live music and a DJ. */
export const CEREMONY_STYLE_WITH_DJ = ['Live - instrumental', 'Live - vocals', 'DJ'] as const

/** DJ-only couples already know the music is DJ'd, so the prefix is left off. */
export const CEREMONY_STYLE_DJ_ONLY = ['Instrumental', 'Vocals'] as const

const CEREMONY_STYLE_KEYS = new Set([
  'Wedding party processional style (instrumental/vocals)',
  'Bridal processional style',
  'Additional processional style',
  'Recessional style',
])

export function isCeremonyStyleKey(key: string): boolean {
  return CEREMONY_STYLE_KEYS.has(key)
}

const DJ_CEREMONY_STYLE_ALIASES: Record<string, string> = {
  'dj - instrumental': 'Instrumental',
  'dj - vocals': 'Vocals',
}

const LIVE_DJ_CEREMONY_ALIASES: Record<string, string> = {
  'dj - instrumental': 'DJ',
  'dj - vocals': 'DJ',
}

/** Live-only couples no longer choose a DJ. The combined DJ answer has no vocal split, so it stays instrumental. */
const LIVE_ONLY_CEREMONY_ALIASES: Record<string, string> = {
  'live - instrumental': 'Instrumental',
  'live - vocals': 'Vocals',
  'dj - instrumental': 'Instrumental',
  'dj - vocals': 'Vocals',
  dj: 'Instrumental',
}

/** Ceremony style fields store the choice and, after a comma, Full or Shortened. */
export function ceremonyPerformance(value: string): { style: string; length: string } {
  const parts = value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
  const length =
    DANCE_LENGTH.find((option) =>
      parts.some((part) => part.toLowerCase() === option.toLowerCase() || (option === 'Shortened' && part.toLowerCase() === 'short')),
    ) ?? ''
  const style = parts
    .filter((part) => {
      const lower = part.toLowerCase()
      return lower !== 'full' && lower !== 'shortened' && lower !== 'short'
    })
    .join(', ')
  return { style, length }
}

export function joinCeremonyPerformance(style: string, length: string): string {
  return [style.trim(), length.trim()].filter(Boolean).join(', ')
}

/** Older saves used separate DJ instrumental and vocal labels. Those map onto the choice shown now. */
export function ceremonyStyleValue(key: string, value: string, services: BookedServices): string {
  if (!CEREMONY_STYLE_KEYS.has(key)) return value
  const style = ceremonyPerformance(value).style
  const saved = style.trim().toLowerCase()
  if (services.live && services.dj) return LIVE_DJ_CEREMONY_ALIASES[saved] ?? style
  if (!services.live && services.dj) return DJ_CEREMONY_STYLE_ALIASES[saved] ?? style
  if (usesLiveOnlyTemplate(services)) return LIVE_ONLY_CEREMONY_ALIASES[saved] ?? style
  return style
}

/** Rewrite older ceremony answers so the form matches the labels it shows. */
export function applyDjCeremonyStyleLabels(
  fields: Record<string, string>,
  services: BookedServices,
): Record<string, string> {
  let copy: Record<string, string> | null = null
  for (const key of CEREMONY_STYLE_KEYS) {
    const current = fields[key] ?? ''
    const perf = ceremonyPerformance(current)
    const mapped = joinCeremonyPerformance(ceremonyStyleValue(key, perf.style, services), perf.length)
    if (mapped === current) continue
    if (!copy) copy = { ...fields }
    copy[key] = mapped
  }
  return copy ?? fields
}

export function ceremonyStyleOptions(key: string, services: BookedServices): readonly string[] {
  if (!CEREMONY_STYLE_KEYS.has(key)) return STYLE_OPTIONS
  if (services.live && services.dj) return CEREMONY_STYLE_WITH_DJ
  if (!services.live && services.dj) return CEREMONY_STYLE_DJ_ONLY
  return STYLE_OPTIONS
}

export const YES_NO_OPTIONS = ['Yes', 'No'] as const
export const DANCE_PERFORMANCE = ['Live', 'DJ'] as const
export const DANCE_LENGTH = ['Full', 'Shortened'] as const
