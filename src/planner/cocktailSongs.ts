export interface CocktailSong {
  title: string
  artist: string
  artwork: string
  mustPlay: boolean
  note: string
}

export const MAX_COCKTAIL_SONGS = 30
export const MAX_COCKTAIL_MUST_PLAYS = 10

export function parseCocktailSongs(raw: string, maxSongs = MAX_COCKTAIL_SONGS): CocktailSong[] {
  if (!raw.trim()) return []
  try {
    const data = JSON.parse(raw) as unknown
    if (!Array.isArray(data)) return []
    const songs: CocktailSong[] = []
    const cap = maxSongs > 0 ? maxSongs : MAX_COCKTAIL_SONGS
    for (const item of data) {
      if (!item || typeof item !== 'object') continue
      const record = item as Record<string, unknown>
      const title = typeof record.title === 'string' ? record.title.trim() : ''
      if (!title) continue
      songs.push({
        title,
        artist: typeof record.artist === 'string' ? record.artist.trim() : '',
        artwork: typeof record.artwork === 'string' ? record.artwork : '',
        mustPlay: record.mustPlay === true,
        note: typeof record.note === 'string' ? record.note : '',
      })
      if (songs.length === cap) break
    }
    return songs
  } catch {
    return []
  }
}

export function serializeCocktailSongs(songs: CocktailSong[]): string {
  if (songs.length === 0) return ''
  return JSON.stringify(
    songs.map((song) => ({
      title: song.title,
      artist: song.artist,
      artwork: song.artwork,
      mustPlay: song.mustPlay,
      note: song.note,
    })),
  )
}

export interface ImportSkip {
  title: string
  artist: string
  reason: string
}

export interface ImportedPlaylistTrack {
  title: string
  artist: string
  artwork?: string
}

export interface PlannedImportSong {
  title: string
  artist: string
  artwork: string
}

function importedArtwork(value: string | undefined): string {
  const url = (value ?? '').trim()
  return url.startsWith('https://') ? url : ''
}

/** Reasons the importer already uses: Apple drops a repeated title, live matching leaves ambiguous songs out, and the list stops at its maximum. */
export function planPlaylistImport(
  tracks: ImportedPlaylistTrack[],
  existing: Array<{ title: string; artist: string }>,
  maxSongs: number,
  match: (title: string, artist: string) => { title: string; artist: string } | null,
  spotify: boolean,
): { added: PlannedImportSong[]; skipped: ImportSkip[] } {
  const added: PlannedImportSong[] = []
  const skipped: ImportSkip[] = []
  const seen = new Set<string>()
  const have = new Set(existing.map((song) => songKey(song)))
  for (const track of tracks) {
    const title = track.title.trim()
    const artist = track.artist.trim()
    if (!title) continue
    const label = { title, artist }
    const matched = match(title, artist)
    if (!matched) {
      skipped.push({ ...label, reason: "couldn't be matched" })
      continue
    }
    const key = songKey(matched)
    if (seen.has(key)) {
      skipped.push({
        ...label,
        reason: spotify ? 'duplicate in the Spotify playlist' : 'duplicate in the playlist',
      })
      continue
    }
    seen.add(key)
    if (have.has(key)) {
      skipped.push({ ...label, reason: 'already in your list' })
      continue
    }
    if (existing.length + added.length >= maxSongs) {
      skipped.push({ ...label, reason: 'list maximum reached' })
      continue
    }
    added.push({ title: matched.title, artist: matched.artist, artwork: importedArtwork(track.artwork) })
    have.add(key)
  }
  return { added, skipped }
}

/** Copy the current rows so a playlist import can be undone exactly. */
export function snapshotSongRows<T>(rows: readonly T[]): T[] {
  return rows.map((row) => ({ ...row }))
}

/** Spotify playlist imports that actually added songs can be undone in one step. */
export function canUndoPlaylistImport(spotify: boolean, addedCount: number): boolean {
  return spotify && addedCount > 0
}

function songKey(song: { title: string; artist: string }): string {
  return `${song.title.trim().toLowerCase()}\n${song.artist.trim().toLowerCase()}`
}

export function typedCocktailSong(query: string): CocktailSong | null {
  const trimmed = query.trim()
  if (!trimmed) return null
  const parts = trimmed.split(' – ')
  const title = parts[0]?.trim() ?? ''
  if (!title) return null
  return {
    title,
    artist: parts.slice(1).join(' – ').trim(),
    artwork: '',
    mustPlay: false,
    note: '',
  }
}
