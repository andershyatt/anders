import { searchSongs } from './songSearch'

export interface ArtworkTrack {
  title: string
  artist: string
  artwork?: string
  id?: string
}

/** Keep remote artwork URLs that the song list can render. */
export function importedArtworkUrl(value: unknown): string {
  if (typeof value !== 'string') return ''
  const url = value.trim()
  return url.startsWith('https://') ? url : ''
}

export function artworkFromSongMatches(
  title: string,
  artist: string,
  matches: Array<{ title: string; artist: string; artwork: string }>,
): string {
  const wantTitle = title.trim().toLowerCase()
  const wantArtist = artist.trim().toLowerCase()
  const exact = matches.find(
    (song) =>
      song.title.trim().toLowerCase() === wantTitle &&
      (!wantArtist || song.artist.trim().toLowerCase() === wantArtist),
  )
  if (exact?.artwork) return importedArtworkUrl(exact.artwork)
  const titleOnly = matches.find((song) => song.title.trim().toLowerCase() === wantTitle)
  if (titleOnly?.artwork) return importedArtworkUrl(titleOnly.artwork)
  return importedArtworkUrl(matches[0]?.artwork)
}

export async function artworkFromSpotifyTrackId(id: string, signal?: AbortSignal): Promise<string> {
  if (!/^[A-Za-z0-9]+$/.test(id)) return ''
  const response = await fetch(
    `https://open.spotify.com/oembed?url=${encodeURIComponent(`https://open.spotify.com/track/${id}`)}`,
    { signal },
  )
  if (!response.ok) return ''
  const data = (await response.json()) as { thumbnail_url?: unknown }
  return importedArtworkUrl(data.thumbnail_url)
}

async function artworkFromCatalogSearch(title: string, artist: string, signal: AbortSignal): Promise<string> {
  const query = artist.trim() ? `${title.trim()} ${artist.trim()}` : title.trim()
  if (query.length < 2) return ''
  const matches = await searchSongs(query, signal)
  return artworkFromSongMatches(title, artist, matches)
}

/**
 * Fill album art the playlist importer left blank.
 * Spotify track ids use oEmbed; older imports without ids fall back to the same catalog search as adding a song by hand.
 */
export async function fillMissingImportedArtwork<T extends ArtworkTrack>(
  tracks: T[],
  signal?: AbortSignal,
): Promise<Array<T & { artwork: string }>> {
  const controller = signal ? null : new AbortController()
  const abort = signal ?? controller!.signal
  return Promise.all(
    tracks.map(async (track) => {
      const existing = importedArtworkUrl(track.artwork)
      if (existing) return { ...track, artwork: existing }
      if (track.id) {
        try {
          const artwork = await artworkFromSpotifyTrackId(track.id, abort)
          if (artwork) return { ...track, artwork }
        } catch {
          // Catalog search can still find art when oEmbed is unavailable.
        }
      }
      try {
        return { ...track, artwork: await artworkFromCatalogSearch(track.title, track.artist, abort) }
      } catch {
        return { ...track, artwork: '' }
      }
    }),
  )
}
