import { useMemo, useState } from 'react'
import { useSongCatalog } from '../lib/songCatalog'
import { EMPTY_SONG_FILTERS, LINEUP_FILTERS, filterSongs, songFilterChoices, type SongFilters } from './filterSongs'

const LINEUP_BUTTON_LABELS: Record<string, string> = {
  'Duo - Ben': 'Ben',
  'Duo - Angella': 'Angella',
  Trio: 'Trio',
}

/** Lineup tags first, in button order, then every other tag the dropdown used to list. */
function tagButtonOrder(tags: readonly string[]): string[] {
  const lineupTags = new Set<string>(LINEUP_FILTERS)
  const lineup = LINEUP_FILTERS.filter((tag) => tags.includes(tag))
  const rest = tags.filter((tag) => !lineupTags.has(tag))
  return [...lineup, ...rest]
}

interface RepertoireBrowserProps {
  onAdd: (song: { title: string; artist: string }) => void
  onUseTyped?: (text: string) => void
  isAdded?: (song: { title: string; artist: string }) => boolean
}

/** Live repertoire browser. Filters match the Build Playlist page. */
export default function RepertoireBrowser({ onAdd, onUseTyped, isAdded }: RepertoireBrowserProps) {
  const { songs, status } = useSongCatalog()
  const choices = useMemo(() => songFilterChoices(songs), [songs])
  const [filters, setFilters] = useState<SongFilters>(EMPTY_SONG_FILTERS)
  const filtered = useMemo(() => filterSongs(songs, filters), [songs, filters])
  const set = (patch: Partial<SongFilters>) => setFilters((current) => ({ ...current, ...patch }))
  const typed = filters.query.trim()
  const useTyped = () => {
    if (!typed) return
    onUseTyped?.(typed)
    set({ query: '' })
  }

  return (
    <div className="planner-repertoire">
      <p className="planner-dance__label">Search Anders&apos;s live repertoire</p>
      <input
        type="search"
        value={filters.query}
        placeholder="Search by title or artist…"
        onChange={(event) => set({ query: event.target.value })}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          useTyped()
        }}
        onBlur={(event) => {
          const root = event.currentTarget.closest('.planner-repertoire')
          if (event.relatedTarget instanceof Node && root?.contains(event.relatedTarget)) return
          useTyped()
        }}
      />
      <div className="planner-repertoire__filters">
        <label>
          Genre
          <select value={filters.genre} onChange={(event) => set({ genre: event.target.value })}>
            <option value="">All</option>
            {choices.genres.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
        </label>
        <label>
          Decade
          <select value={filters.decade} onChange={(event) => set({ decade: event.target.value })}>
            <option value="">All</option>
            {choices.decades.map((decade) => (
              <option key={decade} value={decade}>
                {decade}
              </option>
            ))}
          </select>
        </label>
        <label>
          Pace
          <select value={filters.pace} onChange={(event) => set({ pace: event.target.value })}>
            <option value="">All</option>
            {choices.paces.map((pace) => (
              <option key={pace} value={pace}>
                {pace}
              </option>
            ))}
          </select>
        </label>
        <div className="planner-lineup">
          <span id="planner-lineup-label">Tag</span>
          <div role="group" aria-labelledby="planner-lineup-label">
            <button
              type="button"
              aria-pressed={filters.tag === ''}
              className={filters.tag === '' ? 'is-selected' : undefined}
              onClick={() => set({ tag: '' })}
            >
              All
            </button>
            {tagButtonOrder(choices.tags).map((tag) => (
              <button
                key={tag}
                type="button"
                aria-pressed={filters.tag === tag}
                className={filters.tag === tag ? 'is-selected' : undefined}
                onClick={() => set({ tag })}
              >
                {LINEUP_BUTTON_LABELS[tag] ?? tag}
              </button>
            ))}
          </div>
        </div>
        <label>
          Sort
          <select
            value={filters.sortBy}
            onChange={(event) => set({ sortBy: event.target.value as SongFilters['sortBy'] })}
          >
            <option value="artist">Artist</option>
            <option value="title">Title</option>
          </select>
        </label>
        <button type="button" onClick={() => setFilters(EMPTY_SONG_FILTERS)}>
          Clear filters
        </button>
      </div>
      <p className="planner-songlist__count">
        {status === 'loading' ? 'Loading songs…' : `Showing ${filtered.length} of ${songs.length} songs`}
      </p>
      <ul className="planner-suggest planner-repertoire__list">
        {typed && (
          <li>
            <span>Use "{typed}"</span>
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={useTyped}
            >
              Use
            </button>
          </li>
        )}
        {filtered.map((song) => (
          <li key={song.id}>
            <span>
              {song.title}
              {song.artist ? ` – ${song.artist}` : ''}
            </span>
            <button
              type="button"
              className={isAdded?.({ title: song.title, artist: song.artist }) ? 'is-added' : undefined}
              disabled={isAdded?.({ title: song.title, artist: song.artist })}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onAdd({ title: song.title, artist: song.artist })}
            >
              {isAdded?.({ title: song.title, artist: song.artist }) ? 'Added ✓' : 'Add'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
