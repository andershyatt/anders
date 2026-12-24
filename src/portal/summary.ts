import { parseCocktailSongs } from '../planner/cocktailSongs'
import { songTitleArtist } from '../planner/songLine'

export interface SongHighlight {
  label: string
  value: string
}

export interface SongListCount {
  label: string
  count: number
}

const SONG_MOMENTS: Array<{ key: string; label: string }> = [
  { key: 'Wedding party processional song', label: 'Wedding party processional' },
  { key: 'Bridal processional song', label: 'Processional' },
  { key: 'Recessional song', label: 'Recessional' },
  { key: "Couple's first dance song", label: 'First dance' },
  { key: 'Father/daughter dance song', label: 'Parent dance' },
  { key: 'Mother/son dance song', label: 'Parent dance' },
  { key: 'Private last dance', label: 'Last dance' },
  { key: 'Last song of the night with guests', label: 'Last song' },
]

const SONG_LISTS: Array<{ key: string; label: string }> = [
  { key: 'Cocktail hour songs', label: 'Cocktail hour' },
  { key: 'Dinner songs', label: 'Dinner' },
  { key: 'Open dancing songs', label: 'Open dancing' },
  { key: 'Event songs', label: 'Event songs' },
  { key: 'Reception music songs', label: 'Reception' },
]

function fieldText(fields: Record<string, unknown>, key: string): string {
  const value = fields[key]
  return typeof value === 'string' ? value.trim() : ''
}

export function timelineLines(timeline: string): string[] {
  return timeline
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

export function songHighlights(fields: Record<string, unknown>): SongHighlight[] {
  const rows: SongHighlight[] = []
  for (const moment of SONG_MOMENTS) {
    const song = songTitleArtist(fieldText(fields, moment.key))
    if (song) rows.push({ label: moment.label, value: song })
  }
  return rows
}

export function songListCounts(fields: Record<string, unknown>): SongListCount[] {
  const rows: SongListCount[] = []
  for (const list of SONG_LISTS) {
    const count = parseCocktailSongs(fieldText(fields, list.key), 200).length
    if (count > 0) rows.push({ label: list.label, count })
  }
  return rows
}

export function moneyLabel(value: string): string {
  const raw = value.trim()
  if (!raw) return ''
  const parsed = Number(raw.replace(/[$,]/g, ''))
  if (!Number.isFinite(parsed)) return raw
  return parsed.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

/** http(s) contract address only. Other text stays hidden. */
export function safeContractUrl(value: string): string {
  const text = value.trim()
  if (!text || /\s/.test(text)) return ''
  if (/^https?:\/\//i.test(text)) return text
  if (/^[a-z0-9.-]+\.[a-z]{2,}([/?#].*)?$/i.test(text)) return `https://${text}`
  return ''
}

export type ContractStatus = 'signed' | 'ready' | 'pending'

export function contractStatusOf(signed: boolean, link: string): ContractStatus {
  if (signed) return 'signed'
  if (safeContractUrl(link)) return 'ready'
  return 'pending'
}

export function contractStatusCopy(status: ContractStatus): string {
  if (status === 'signed') return 'Your contract is signed.'
  if (status === 'ready') return 'Your contract is ready for you to review.'
  return 'We will add your contract here when it is ready.'
}

export function paymentStatusCopy(paid: boolean, dueLabel: string): string {
  return paid ? 'Paid' : dueLabel
}
