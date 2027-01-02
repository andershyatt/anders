import { parseDanceFormat } from './format'
import { ceremonyPerformance, privateLastDanceWanted } from './fields'
import { parseExtraParentDances } from './parentDances'

/** Stored songs are "Title – Artist". Show them as "Song title - Artist". */
export function songTitleArtist(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  const en = trimmed.split(/\s+–\s+/)
  if (en.length >= 2) return `${en[0].trim()} - ${en.slice(1).join(' - ').trim()}`
  return trimmed
}

export function performanceWords(
  raw: string,
  services: { live: boolean; dj: boolean },
): { delivery: string; length: string } {
  const dance = parseDanceFormat(raw)
  const ceremony = ceremonyPerformance(raw)
  const performance = (dance.performance || ceremony.style || raw).trim().toLowerCase()
  let delivery = ''
  if (performance.startsWith('live') || performance.includes('performed live')) delivery = 'live'
  else if (performance.startsWith('dj') || performance.includes("dj'") || performance.includes('dj’') || performance === 'recorded') delivery = 'recorded'
  else if (performance === 'instrumental' || performance === 'vocals') delivery = services.dj && !services.live ? 'recorded' : 'live'
  else if (services.live && !services.dj && raw.trim()) delivery = 'live'
  else if (services.dj && !services.live && raw.trim()) delivery = 'recorded'
  const length = (dance.length || ceremony.length || '').toLowerCase()
  return { delivery, length }
}

export interface SongMomentRow {
  moment: string
  song: string
  delivery: string
  length: string
}

export function songMomentRow(moment: string, song: string, style: string, services: { live: boolean; dj: boolean }): SongMomentRow {
  const bits = performanceWords(style, services)
  return { moment, song: songTitleArtist(song), delivery: bits.delivery, length: bits.length }
}

const CEREMONY_MOMENTS: Array<{ moment: string; neutral?: string; song: string; style: string }> = [
  {
    moment: 'Wedding party processional',
    song: 'Wedding party processional song',
    style: 'Wedding party processional style (instrumental/vocals)',
  },
  {
    moment: 'Bridal processional',
    neutral: "Couple's processional",
    song: 'Bridal processional song',
    style: 'Bridal processional style',
  },
  {
    moment: 'Additional processional',
    song: 'Additional processional song',
    style: 'Additional processional style',
  },
  { moment: 'Recessional', song: 'Recessional song', style: 'Recessional style' },
]

export function ceremonyMomentRows(
  fields: Record<string, string>,
  services: { live: boolean; dj: boolean },
  genderNeutral = false,
): SongMomentRow[] {
  return CEREMONY_MOMENTS.flatMap((item) => {
    const song = fields[item.song] ?? ''
    const style = fields[item.style] ?? ''
    if (!song.trim() && !style.trim()) return []
    return [songMomentRow(genderNeutral && item.neutral ? item.neutral : item.moment, song, style, services)]
  })
}

export function specialDanceRows(
  fields: Record<string, string>,
  services: { live: boolean; dj: boolean },
): SongMomentRow[] {
  const rows: SongMomentRow[] = []
  const push = (moment: string, songKey: string, styleKey: string) => {
    const song = fields[songKey] ?? ''
    const style = fields[styleKey] ?? ''
    if (!song.trim() && !style.trim()) return
    rows.push(songMomentRow(moment, song, style, services))
  }
  push('First dance', "Couple's first dance song", 'First dance format (live/DJ, full/shortened)')
  push('Father-daughter dance', 'Father/daughter dance song', 'Father/daughter format')
  push('Mother-son dance', 'Mother/son dance song', 'Mother/son format')
  for (const dance of parseExtraParentDances(fields['Extra parent dances'] ?? '')) {
    if (!dance.song.trim() && !dance.format.trim()) continue
    rows.push(songMomentRow(dance.title.trim() || 'Parent dance', dance.song, dance.format, services))
  }
  push('Last song of the night', 'Last song of the night with guests', 'Last song format')
  if (privateLastDanceWanted(fields)) {
    push('Private last dance', 'Private last dance', 'Private last dance format')
  }
  return rows.map((row) =>
    row.moment === 'Last song of the night' || row.moment === 'Private last dance' ? { ...row, length: '' } : row,
  )
}

/** Songs to show when a reception subsection is collapsed. */
export function collapsedSubsectionSongs(headingKey: string, fields: Record<string, string>): string[] {
  const one = (key: string) => {
    const song = songTitleArtist(fields[key] ?? '')
    return song ? [song] : []
  }
  if (headingKey === 'Having a first dance') return one("Couple's first dance song")
  if (headingKey === 'Having parent dances' || headingKey === 'Father-daughter section' || headingKey === 'Mother-son section') {
    return [
      ...one('Father/daughter dance song'),
      ...one('Mother/son dance song'),
      ...parseExtraParentDances(fields['Extra parent dances'] ?? '').flatMap((dance) => {
        const song = songTitleArtist(dance.song)
        return song ? [song] : []
      }),
    ]
  }
  if (headingKey === 'Last song of the night with guests') return one('Last song of the night with guests')
  if (headingKey === 'Private last dance wanted' || headingKey === 'Private last dance section') {
    return privateLastDanceWanted(fields) ? one('Private last dance') : []
  }
  return []
}

export function collapsedCeremonySongs(fields: Record<string, string>): string[] {
  return CEREMONY_MOMENTS.flatMap((item) => {
    const song = songTitleArtist(fields[item.song] ?? '')
    return song ? [song] : []
  })
}
