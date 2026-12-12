import { songTitleArtist } from './songLine'

export const LEARN_LIVE_FIELD = 'Learn live requests'
export const LEARN_LIVE_LIMIT = 3
export const LEARN_LIVE_PREFIX = 'Learn live: '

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
      const key = String((item as { key?: string }).key ?? '').trim()
      const song = String((item as { song?: string }).song ?? '').trim()
      if (!key || !song) continue
      requests.push({ key, song })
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

/** Drop generated lines, then append the current requests so the card and the notes stay one list. */
export function syncLearnLiveNotes(notes: string, requests: readonly LearnLiveRequest[]): string {
  const kept = notes
    .split(/\r?\n/)
    .filter((line) => !line.trim().toLowerCase().startsWith(LEARN_LIVE_PREFIX.toLowerCase()))
  const lines = requests.map((request) => learnLiveLine(request.song)).filter(Boolean)
  return [...kept.map((line) => line.replace(/\s+$/g, '')), ...lines].join('\n').replace(/^\n+|\n+$/g, '')
}

export function learnLiveFor(requests: readonly LearnLiveRequest[], key: string): LearnLiveRequest | undefined {
  return requests.find((request) => request.key === key)
}
