import type { Pace, Song } from '../types/song'
import { parseAddedDate } from './recentSongs'

const SHEET_ID = '1vCEMBf_JghO5LQ4zZr5Z1yUsxJGwxqMq-KeEDOPdyT8'

/** Direct CSV. The export URL redirects; gviz returns the sheet with CORS for GitHub Pages. */
const SHEET_CSV_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv`
const GVIZ_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq`

/**
 * Rows to read past the last bulk row, so a song the typed export has not
 * caught up with yet can still arrive in the same page load.
 */
const RAW_ROW_PAD = 25

/** Sheet genre columns, in order. HipHop is labeled Hip Hop so it matches the old filter name. */
const GENRE_COLS: [header: string, label: string][] = [
  ['Folk', 'Folk'],
  ['Pop', 'Pop'],
  ['Country', 'Country'],
  ['Rock', 'Rock'],
  ['Indie', 'Indie'],
  ['Alternative', 'Alternative'],
  ['Reggae', 'Reggae'],
  ['Soul', 'Soul'],
  ['Funk', 'Funk'],
  ['Punk', 'Punk'],
  ['R&B', 'R&B'],
  ['Blues', 'Blues'],
  ['Jazz', 'Jazz'],
  ['HipHop', 'Hip Hop'],
  ['Classical', 'Classical'],
]

/** Flag columns that still feed the tag filter, using the names the old list used. */
const TAG_COLS: [header: string, label: string][] = [
  ['Angella', 'Duo - Angella'],
  ['Ben', 'Duo - Ben'],
  ['Trio', 'Trio'],
  ['Favorites', 'Favorites'],
  ['singalong', 'Sing-Along'],
  ['lovesong', 'Love Song'],
  ['instrumental', 'Instrumental'],
  ['processional', 'Processional Ideas'],
  ['recessional', 'Recessional Ideas'],
  ['firstdance', 'First Dance'],
  ['father', 'Father/Daughter'],
  ['mother', 'Mother/Son'],
]

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else if (ch !== '\r') {
      cell += ch
    }
  }
  if (cell.length || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim()))
}

function yes(value: string): boolean {
  return value.trim().toLowerCase() === 'yes'
}

function decadeLabel(raw: string, year?: number): string | undefined {
  const value = raw.trim()
  if (/^\d{4}s$/.test(value)) return value
  if (/^\d{4}$/.test(value)) return `${value}s`
  if (year) return `${Math.floor(year / 10) * 10}s`
  return undefined
}

function paceFrom(get: (name: string) => string): Pace | undefined {
  if (yes(get('upbeat'))) return 'Upbeat'
  if (yes(get('medium'))) return 'Medium'
  if (yes(get('slow'))) return 'Slow'
  return undefined
}

function headerIndexOf(headers: string[]): Map<string, number> {
  return new Map(headers.map((header, index) => [header.trim().toLowerCase(), index]))
}

function columnLetter(index: number): string {
  let n = index + 1
  let letters = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    letters = String.fromCharCode(65 + rem) + letters
    n = Math.floor((n - 1) / 26)
  }
  return letters
}

function songFromColumns(
  cols: string[],
  headerIndex: Map<string, number>,
  fallbackId: string,
): Song | undefined {
  const get = (name: string) => {
    const index = headerIndex.get(name.toLowerCase())
    if (index == null) return ''
    return (cols[index] ?? '').trim()
  }
  const title = get('songtitle')
  const artist = get('Artist')
  if (!title || !artist) return undefined

  const yearNum = Number(get('releaseyear'))
  const year = yearNum >= 1900 && yearNum <= 2100 ? yearNum : undefined
  const genres = GENRE_COLS.filter(([header]) => yes(get(header))).map(([, label]) => label)
  const tags = TAG_COLS.filter(([header]) => yes(get(header))).map(([, label]) => label)
  const pace = paceFrom(get)
  const decade = decadeLabel(get('decade'), year)
  const sheetId = get('id')
  const added = parseAddedDate(get('dateadded'))

  const song: Song = {
    id: sheetId || fallbackId,
    title,
    artist,
  }
  if (added) song.added = added
  if (genres.length) {
    song.genres = genres
    song.genre = genres[0]
  }
  if (year) song.year = year
  if (decade) song.decade = decade
  if (pace) song.pace = pace
  if (tags.length) song.tags = tags
  return song
}

export function songsFromSheetCsv(text: string): Song[] {
  const rows = parseCsv(text)
  if (!rows.length) return []
  const headerIndex = headerIndexOf(rows[0])
  const songs: Song[] = []
  for (let i = 1; i < rows.length; i++) {
    const song = songFromColumns(rows[i], headerIndex, `sheet-row-${i}`)
    if (song) songs.push(song)
  }
  return songs
}

function pairKey(song: { title: string; artist: string }): string {
  return `${song.title.trim().toLowerCase()}|${song.artist.trim().toLowerCase()}`
}

/**
 * Copy freshly read added-dates onto songs the typed export left blank.
 * A fresh row with no matching song is a row the bulk export did not include yet.
 */
function applyFreshAddedSongs(songs: Song[], fresh: Song[], allowAppend: boolean): Song[] {
  const pools = new Map<string, Song[]>()
  for (const song of songs) {
    const pool = pools.get(pairKey(song))
    if (pool) pool.push(song)
    else pools.set(pairKey(song), [song])
  }
  const extra: Song[] = []
  for (const row of fresh) {
    if (!row.title || !row.artist) continue
    const pool = pools.get(pairKey(row))
    const matchIndex = pool?.findIndex((song) => !song.added) ?? -1
    if (pool && matchIndex >= 0) {
      if (row.added) pool[matchIndex].added = row.added
      pool.splice(matchIndex, 1)
      continue
    }
    if (pool?.length) continue
    if (allowAppend) extra.push(row)
  }
  return extra
}

type GvizCell = { v?: unknown; f?: unknown } | null

type GvizTable = {
  cols: { type?: string }[]
  rows: { c: GvizCell[] }[]
}

function gvizUrl(params: Record<string, string>): string {
  const url = new URL(GVIZ_URL)
  url.searchParams.set('tqx', 'out:json')
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  return url.toString()
}

function parseGviz(text: string): GvizTable {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('Song sheet date response was unreadable')
  const data = JSON.parse(text.slice(start, end + 1)) as { status?: string; table?: GvizTable }
  if (data.status !== 'ok' || !data.table) throw new Error('Song sheet date response failed')
  return data.table
}

function cellText(cell: GvizCell): string {
  if (!cell) return ''
  if (typeof cell.f === 'string' && cell.f.trim()) return cell.f.trim()
  if (typeof cell.v === 'string') return cell.v.trim()
  if (typeof cell.v === 'number' && Number.isFinite(cell.v)) return String(cell.v)
  return ''
}

async function fetchGviz(params: Record<string, string>): Promise<GvizTable> {
  const response = await fetch(gvizUrl(params))
  if (!response.ok) throw new Error(`Song sheet responded ${response.status}`)
  return parseGviz(await response.text())
}

function songsFromGviz(table: GvizTable, headerIndex: Map<string, number>, width: number): Song[] {
  const songs: Song[] = []
  table.rows.forEach((row, index) => {
    const cols = Array.from({ length: width }, (_, cell) => cellText(row.c?.[cell] ?? null))
    const song = songFromColumns(cols, headerIndex, `sheet-fresh-${index + 1}`)
    if (song) songs.push(song)
  })
  return songs
}

/**
 * The full-sheet CSV types `dateadded` as a date, so a text value such as
 * "12/1/2026" comes back blank and the recent filter hides the song.
 * Read the rows after the last real date with headers forced off. That range
 * has no date serials, so Google returns the text.
 */
async function withFreshAddedDates(bulkRows: string[][], songs: Song[]): Promise<Song[]> {
  if (!bulkRows.length) return songs
  const headers = bulkRows[0].map((header) => header.trim())
  const headerIndex = headerIndexOf(headers)
  const dateIndex = headerIndex.get('dateadded')
  if (dateIndex == null || headers.length === 0) return songs

  let lastParsedSheetRow = 1
  for (let i = 1; i < bulkRows.length; i++) {
    if (parseAddedDate((bulkRows[i][dateIndex] ?? '').trim())) lastParsedSheetRow = i + 1
  }
  const lastSheetRow = bulkRows.length
  const start = lastParsedSheetRow + 1
  const end = lastSheetRow + RAW_ROW_PAD
  if (start > end) return songs

  const table = await fetchGviz({
    range: `A${start}:${columnLetter(headers.length - 1)}${end}`,
    headers: '0',
  })
  const fresh = songsFromGviz(table, headerIndex, headers.length)
  const extra = applyFreshAddedSongs(songs, fresh, true)
  const merged = extra.length ? [...songs, ...extra] : songs
  // A real date serial in the same range makes Google type the column as a date
  // and blank the text values again. Read those cells on their own.
  if (table.cols[dateIndex]?.type !== 'date') return merged
  const recovered = await recoverTextDates(bulkRows, headerIndex, dateIndex, start, lastSheetRow)
  applyFreshAddedSongs(merged, recovered, false)
  return merged
}

async function recoverTextDates(
  bulkRows: string[][],
  headerIndex: Map<string, number>,
  dateIndex: number,
  start: number,
  lastSheetRow: number,
): Promise<Song[]> {
  const column = columnLetter(dateIndex)
  const targets: { title: string; artist: string; sheetRow: number }[] = []
  for (let sheetRow = start; sheetRow <= lastSheetRow; sheetRow++) {
    const cols = bulkRows[sheetRow - 1]
    if (!cols) continue
    const titleIndex = headerIndex.get('songtitle')
    const artistIndex = headerIndex.get('artist')
    const title = titleIndex == null ? '' : (cols[titleIndex] ?? '').trim()
    const artist = artistIndex == null ? '' : (cols[artistIndex] ?? '').trim()
    if (!title || !artist) continue
    targets.push({ title, artist, sheetRow })
  }
  const recovered: Song[] = []
  for (let i = 0; i < targets.length; i += 8) {
    const group = targets.slice(i, i + 8)
    const rows = await Promise.all(
      group.map(async (target) => {
        const table = await fetchGviz({ range: `${column}${target.sheetRow}`, headers: '0' })
        const added = parseAddedDate(cellText(table.rows[0]?.c?.[0] ?? null))
        if (!added) return undefined
        const song: Song = { id: `sheet-date-${target.sheetRow}`, title: target.title, artist: target.artist, added }
        return song
      }),
    )
    for (const song of rows) if (song) recovered.push(song)
  }
  return recovered
}

export async function fetchSheetSongs(): Promise<Song[]> {
  const response = await fetch(SHEET_CSV_URL)
  if (!response.ok) throw new Error(`Song sheet responded ${response.status}`)
  const text = await response.text()
  const songs = songsFromSheetCsv(text)
  if (!songs.length) throw new Error('Song sheet was empty')
  try {
    return await withFreshAddedDates(parseCsv(text), songs)
  } catch {
    return songs
  }
}
