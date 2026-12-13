import { lockoutDate, todayInNewYork } from './format'
import { songTitleArtist } from './songLine'

export const LEARN_LIVE_FIELD = 'Learn live requests'
export const LEARN_LIVE_LIMIT = 3
export const LEARN_LIVE_PREFIX = 'Learn live: '
export const LEARN_LIVE_PROMPT = 'Not on our song list. Request that Anders learn it?'
export const LEARN_LIVE_LIMIT_NOTE =
  "You've reached the limit of 3 requests. Choose a song from our list, or switch this moment to recorded."
export const LEARN_LIVE_NOTICE_NOTE =
  "New songs need at least 30 days' notice. Choose one from our list, or switch this moment to recorded."

export const LEARN_LIVE_SONG_KEYS = [
  'Wedding party processional song',
  'Bridal processional song',
  'Additional processional song',
  'Recessional song',
  "Couple's first dance song",
  'Father/daughter dance song',
  'Mother/son dance song',
] as const

export interface LearnLiveRequest {
  key: string
  song: string
  title?: string
  artist?: string
  trackViewUrl?: string
}

function httpUrl(value: unknown): string {
  const text = typeof value === 'string' ? value.trim() : ''
  return /^https:\/\//i.test(text) ? text : ''
}

export function parseLearnLive(raw: string | undefined): LearnLiveRequest[] {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) return []
  try {
    const data = JSON.parse(trimmed) as unknown
    if (!Array.isArray(data)) return []
    const requests: LearnLiveRequest[] = []
    for (const item of data) {
      if (!item || typeof item !== 'object') continue
      const record = item as { key?: string; song?: string; title?: string; artist?: string; trackViewUrl?: string }
      const key = String(record.key ?? '').trim()
      const title = String(record.title ?? '').trim()
      const artist = String(record.artist ?? '').trim()
      const song = String(record.song ?? '').trim() || (title ? `${title}${artist ? ` - ${artist}` : ''}` : '')
      if (!key || !song) continue
      const trackViewUrl = httpUrl(record.trackViewUrl)
      requests.push({
        key,
        song,
        ...(title ? { title } : {}),
        ...(artist ? { artist } : {}),
        ...(trackViewUrl ? { trackViewUrl } : {}),
      })
      if (requests.length === LEARN_LIVE_LIMIT) break
    }
    return requests
  } catch {
    return []
  }
}

export function serializeLearnLive(requests: readonly LearnLiveRequest[]): string {
  return requests.length ? JSON.stringify(requests.slice(0, LEARN_LIVE_LIMIT)) : ''
}

export function learnLiveLine(song: string): string {
  const shown = songTitleArtist(song)
  return shown ? `${LEARN_LIVE_PREFIX}${shown}` : ''
}

export function learnLiveRequestLine(request: LearnLiveRequest): string {
  const title = request.title?.trim() ?? ''
  const artist = request.artist?.trim() ?? ''
  if (title) return `${LEARN_LIVE_PREFIX}${title}${artist ? ` - ${artist}` : ''}`
  return learnLiveLine(request.song)
}

/** Fewer than 30 days before the event. An unknown date does not block a request. */
export function learnRequestsClosed(eventDate: string, now = new Date()): boolean {
  const cutoff = lockoutDate(eventDate, 30)
  if (!cutoff) return false
  return todayInNewYork(now) > cutoff
}

export function requestForMoment(requests: readonly LearnLiveRequest[], momentKey: string, song: string): LearnLiveRequest | undefined {
  const shown = songTitleArtist(song).trim().toLowerCase()
  if (!shown) return undefined
  return requests.find((request) => {
    const owns = request.key === momentKey || request.key.startsWith(`${momentKey}::`)
    return owns && songTitleArtist(request.song).trim().toLowerCase() === shown
  })
}

export function requestForTrack(
  requests: readonly LearnLiveRequest[],
  momentKey: string,
  title: string,
  artist: string,
): LearnLiveRequest | undefined {
  const shown = `${title.trim()} - ${artist.trim()}`.replace(/ - $/, '').trim().toLowerCase()
  return requests.find((request) => {
    if (!request.key.startsWith(`${momentKey}::`) && request.key !== momentKey) return false
    return songTitleArtist(request.song).trim().toLowerCase() === shown
  })
}

/** Drop generated lines, then append the current requests so the card and the notes stay one list. */
export function syncLearnLiveNotes(notes: string, requests: readonly LearnLiveRequest[]): string {
  const kept = notes
    .split(/\r?\n/)
    .filter((line) => !line.trim().toLowerCase().startsWith(LEARN_LIVE_PREFIX.toLowerCase()))
  const lines = requests.map((request) => learnLiveRequestLine(request)).filter(Boolean)
  return [...kept.map((line) => line.replace(/\s+$/g, '')), ...lines].join('\n').replace(/^\n+|\n+$/g, '')
}

export function learnLiveFor(requests: readonly LearnLiveRequest[], key: string): LearnLiveRequest | undefined {
  return requests.find((request) => request.key === key)
}
