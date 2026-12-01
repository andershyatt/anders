/** Artist sort key: case-insensitive, and a leading "The " does not count. */
export function playlistArtistKey(artist: string): string {
  return artist.trim().replace(/^the\s+/i, '')
}

/** Your playlist order: artist, then song title. Not the order songs were picked. */
export function comparePlaylistSongs(
  a: { artist: string; title: string },
  b: { artist: string; title: string },
): number {
  const byArtist = playlistArtistKey(a.artist).localeCompare(playlistArtistKey(b.artist), 'en', {
    sensitivity: 'base',
  })
  if (byArtist !== 0) return byArtist
  return a.title.trim().localeCompare(b.title.trim(), 'en', { sensitivity: 'base' })
}
