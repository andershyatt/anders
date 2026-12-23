import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  MAX_COCKTAIL_MUST_PLAYS,
  MAX_COCKTAIL_SONGS,
  canUndoPlaylistImport,
  parseCocktailSongs,
  planPlaylistImport,
  serializeCocktailSongs,
  snapshotSongRows,
  typedCocktailSong,
  type CocktailSong,
  type ImportSkip,
} from './cocktailSongs'
import { importPlaylist } from './api'
import { fillMissingImportedArtwork } from './importArtwork'
import RepertoireBrowser from './RepertoireBrowser'
import { useSongCatalog } from '../lib/songCatalog'
import { matchLiveRepertoireSong, repertoireMatch, songInRepertoire } from './repertoire'
import LearnLivePrompt from './LearnLiveOffer'
import { useLearnLive } from './learnLiveContext'
import { requestForTrack } from './learnLive'
import { searchSongs, type SongMatch } from './songSearch'
import SuggestionPlaylists from './SuggestionPlaylists'
import type { SuggestionPlaylist, SuggestedSong } from './suggestions'
import { useSuggestionTap } from './useSuggestionTap'

const MIN_QUERY = 2
const DEBOUNCE_MS = 300

interface CocktailRow extends CocktailSong {
  id: string
}

interface CocktailSongsProps {
  label: string
  value: string
  onChange: (value: string) => void
  maxSongs?: number
  maxMustPlays?: number
  /** Open the editor on its own screen, and keep a short list on the planner. */
  picker?: boolean
  pickerKey?: string
  screenTitle?: string
  playlists?: SuggestionPlaylist[]
  allowImport?: boolean
  token?: string
  /** live = repertoire only, dj = Apple Music tools, mix = a toggle between them. */
  pickerMode?: 'live' | 'dj' | 'mix'
  /** Live-only lists search the repertoire and do not offer the DJ catalog. */
  repertoireOnly?: boolean
  sectionNote?: string
  /** Per-song note button. Do Not Play keeps notes in a separate box. */
  allowNotes?: boolean
  /** Save when this full-screen picker closes back to the planner. */
  onLeaveScreen?: () => void
}

function songId(): string {
  return crypto.randomUUID()
}

function rowsFromValue(raw: string, maxSongs: number): CocktailRow[] {
  return parseCocktailSongs(raw, maxSongs).map((song) => ({ ...song, id: songId() }))
}

function sameSong(left: { title: string; artist: string }, right: { title: string; artist: string }): boolean {
  return left.title.toLowerCase() === right.title.toLowerCase() && left.artist.toLowerCase() === right.artist.toLowerCase()
}

export function LiveSearchSwitch({
  value,
  onChange,
}: {
  value: 'live' | 'dj'
  onChange: (next: 'live' | 'dj') => void
}) {
  return (
    <div className="planner-mix" role="group" aria-label="Song source">
      <button type="button" className={value === 'live' ? 'is-selected' : undefined} onClick={() => onChange('live')}>
        Live
      </button>
      <button type="button" className={value === 'dj' ? 'is-selected' : undefined} onClick={() => onChange('dj')}>
        DJ
      </button>
    </div>
  )
}

export default function CocktailSongs({
  label,
  value,
  onChange,
  maxSongs = MAX_COCKTAIL_SONGS,
  maxMustPlays = MAX_COCKTAIL_MUST_PLAYS,
  picker = false,
  pickerKey = '',
  screenTitle,
  playlists = [],
  allowImport = false,
  token = '',
  pickerMode = 'dj',
  repertoireOnly = false,
  sectionNote = '',
  allowNotes = true,
  onLeaveScreen,
}: CocktailSongsProps) {
  const listId = useId()
  const { songs, status: catalogStatus } = useSongCatalog()
  const [rows, setRows] = useState<CocktailRow[]>(() => rowsFromValue(value, maxSongs))
  const [source, setSource] = useState(value)
  if (value !== source) {
    setSource(value)
    setRows(rowsFromValue(value, maxSongs))
  }
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SongMatch[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [message, setMessage] = useState('')
  const [liveMiss, setLiveMiss] = useState('')
  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>({})
  const [screen, setScreen] = useState(false)
  const [importUrl, setImportUrl] = useState('')
  const [importMessage, setImportMessage] = useState('')
  const [importSummary, setImportSummary] = useState<{ added: number; total: number; skipped: ImportSkip[] } | null>(null)
  const [importUndo, setImportUndo] = useState<CocktailRow[] | null>(null)
  const [sortBy, setSortBy] = useState<'custom' | 'title' | 'artist'>('custom')
  const [heldLearn, setHeldLearn] = useState('')
  const [importing, setImporting] = useState(false)
  const [mixView, setMixView] = useState<'live' | 'dj'>('dj')
  const [showAll, setShowAll] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const pickResult = useRef<(index: number) => void>(() => {})
  const suggestionTap = useSuggestionTap((index) => pickResult.current(index))
  const retainFocus = useRef(false)
  const picking = useRef(false)
  const requestSeq = useRef(0)
  const backRef = useRef<HTMLButtonElement>(null)
  const full = rows.length >= maxSongs
  const mustPlays = rows.filter((song) => song.mustPlay).length
  const showMustPlay = maxMustPlays > 0
  const searchingLive = repertoireOnly || pickerMode === 'live' || (pickerMode === 'mix' && mixView === 'live')
  const learn = useLearnLive()

  const clearPlaylistImportNotice = () => {
    setImportUndo(null)
    setImportSummary(null)
    setImportMessage('')
  }

  useEffect(() => {
    if (!picker) return
    const onPop = () => {
      const open = window.history.state?.plannerSongPicker === pickerKey
      setScreen(open)
      if (!open) {
        setImportUndo(null)
        setImportSummary(null)
        setImportMessage('')
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [picker, pickerKey])

  const onLeaveScreenRef = useRef(onLeaveScreen)
  const screenWasOpen = useRef(false)
  const rowCountRef = useRef(rows.length)
  useEffect(() => {
    onLeaveScreenRef.current = onLeaveScreen
  }, [onLeaveScreen])
  useEffect(() => {
    if (screenWasOpen.current && !screen) onLeaveScreenRef.current?.()
    screenWasOpen.current = screen
  }, [screen])
  useEffect(() => {
    if (rows.length > rowCountRef.current) setShowAll(true)
    rowCountRef.current = rows.length
  }, [rows.length])

  useEffect(() => {
    if (!screen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    backRef.current?.focus()
    return () => {
      document.body.style.overflow = previous
    }
  }, [screen])

  const openScreen = () => {
    window.history.pushState({ ...(window.history.state ?? {}), plannerSongPicker: pickerKey }, '')
    setScreen(true)
  }

  const closeScreen = () => {
    clearPlaylistImportNotice()
    if (window.history.state?.plannerSongPicker === pickerKey) window.history.back()
    else setScreen(false)
  }

  useEffect(() => {
    if (!open || query.trim().length < MIN_QUERY) return
    if (searchingLive && catalogStatus === 'loading') return
    const controller = new AbortController()
    const seq = ++requestSeq.current
    const timer = window.setTimeout(() => {
      setLoading(true)
      const search = searchingLive
        ? Promise.resolve(repertoireMatch(query.trim()))
        : searchSongs(query.trim(), controller.signal)
      search
        .then((matches) => {
          if (seq !== requestSeq.current) return
          setResults(matches)
          setActiveIndex(0)
          setLoading(false)
          setOpen(true)
          if (matches.length === 0 && searchingLive) setLiveMiss(query.trim())
          else setLiveMiss('')
        })
        .catch((error: unknown) => {
          if (seq !== requestSeq.current || (error instanceof DOMException && error.name === 'AbortError')) return
          setResults([])
          setLoading(false)
          setOpen(false)
          setMessage('Song search is unavailable right now. You can still type the song name.')
        })
    }, DEBOUNCE_MS)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [open, query, searchingLive, songs, catalogStatus])

  useLayoutEffect(() => {
    if (!retainFocus.current) return
    const element = searchRef.current
    if (element && document.activeElement !== element) element.focus({ preventScroll: true })
  })

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        retainFocus.current = false
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  const commit = (next: CocktailRow[]) => {
    const serialized = serializeCocktailSongs(next)
    setSource(serialized)
    setRows(next)
    onChange(serialized)
  }

  const addSong = (song: CocktailSong) => {
    if (full) {
      setMessage(`You can add up to ${maxSongs} songs.`)
      return
    }
    if (rows.some((row) => sameSong(row, song))) {
      setMessage('That song is already on the list.')
      setQuery('')
      setOpen(false)
      setResults([])
      return
    }
    const row = { ...song, id: songId() }
    commit([...rows, row])
    if (song.note) setOpenNotes((current) => ({ ...current, [row.id]: true }))
    setQuery('')
    setResults([])
    setOpen(false)
    setMessage('')
  }

  const addTracks = (tracks: SuggestedSong[]) => {
    const plan = planPlaylistImport(tracks, rows, maxSongs, (title, artist) => ({ title, artist }), false)
    if (plan.added.length === 0) {
      setImportMessage(full ? `This list already has ${maxSongs} songs.` : 'Those songs are already on the list.')
      return
    }
    commit([
      ...rows,
      ...plan.added.map((song) => ({ ...song, id: songId(), artwork: song.artwork, mustPlay: false, note: '' })),
    ])
    setImportMessage(plan.added.length + rows.length >= maxSongs ? `Added songs up to the ${maxSongs} song limit.` : 'Added those songs.')
  }

  const loadPlaylist = async () => {
    const link = importUrl.trim()
    if (!link || !token) return
    setImporting(true)
    setImportMessage('')
    setImportSummary(null)
    setImportUndo(null)
    const result = await importPlaylist(token, link)
    if (!result.ok) {
      setImporting(false)
      setImportMessage(
        result.error === 'unsupported_link'
          ? 'Paste a Spotify or Apple Music playlist link.'
          : result.error === 'no_tracks'
            ? "We couldn't read the songs on that playlist. Try another link, or add songs by search."
            : playlists.length > 0
              ? "We couldn't load that playlist. You can still add songs from the suggestions or by search."
              : "We couldn't load that playlist. You can still add songs by search.",
      )
      return
    }
    const spotify = /spotify\.com/i.test(link)
    let tracks = result.tracks
    if (spotify) {
      try {
        tracks = await fillMissingImportedArtwork(result.tracks)
      } catch {
        tracks = result.tracks
      }
    }
    setImporting(false)
    const previous = snapshotSongRows(rows)
    const plan = planPlaylistImport(
      tracks,
      rows,
      maxSongs,
      repertoireOnly ? matchLiveRepertoireSong : (title, artist) => ({ title, artist }),
      spotify,
    )
    if (plan.added.length > 0) {
      commit([
        ...rows,
        ...plan.added.map((song) => ({ ...song, id: songId(), artwork: song.artwork, mustPlay: false, note: '' })),
      ])
    }
    setImportSummary({ added: plan.added.length, total: tracks.length, skipped: plan.skipped })
    if (canUndoPlaylistImport(spotify, plan.added.length)) setImportUndo(previous)
  }

  const undoPlaylistImport = () => {
    if (!importUndo) return
    commit(snapshotSongRows(importUndo))
    setImportUndo(null)
    setImportSummary(null)
    setImportMessage('')
  }

  const trimmedQuery = query.trim()
  const showList = open && trimmedQuery.length > 0 && !full
  const optionCount = 1 + results.length
  const acceptTyped = (raw: string) => {
    const song = typedCocktailSong(raw)
    setOpen(false)
    if (!song || rows.length >= maxSongs) return
    addSong(song)
    if (searchingLive && !songInRepertoire(raw.trim())) {
      setHeldLearn(raw.trim())
      setLiveMiss(raw.trim())
    }
  }
  useEffect(() => {
    pickResult.current = (index) => {
      if (index === 0) {
        acceptTyped(query)
        return
      }
      const song = results[index - 1]
      if (!song) return
      addSong({
        title: song.title,
        artist: song.artist,
        artwork: song.artwork,
        mustPlay: false,
        note: '',
      })
    }
  })
  const typed = typedCocktailSong(query)

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && showList) {
      event.preventDefault()
      setOpen(true)
      const delta = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((current) => (current + delta + optionCount) % optionCount)
      return
    }
    if (event.key === 'Escape') {
      setOpen(false)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      if (typed) acceptTyped(query)
    }
  }

  const countLabel = showMustPlay
    ? `${rows.length} of ${maxSongs} songs, ${mustPlays} of ${maxMustPlays} must-plays`
    : `${rows.length} of ${maxSongs} songs`

  const editor = (
    <div
      className={`planner-songlist${
        picker && !(pickerMode === 'dj' || (pickerMode === 'mix' && mixView === 'dj')) ? ' is-list-only' : ''
      }`}
      ref={rootRef}
    >
      {pickerMode === 'mix' && <LiveSearchSwitch value={mixView} onChange={setMixView} />}
      <div className="planner-songlist__heading">
        <p className="planner-dance__label" id={`${listId}-label`}>
          {picker && !searchingLive ? "DJ'ed songs" : label}
        </p>
        <p className="planner-songlist__count">
          {countLabel}
        </p>
      </div>
      <div className="planner-venue__control">
        <input
          type="text"
          aria-labelledby={`${listId}-label`}
          role="combobox"
          aria-expanded={showList}
          aria-controls={`${listId}-results`}
          aria-autocomplete="list"
          placeholder={full ? 'Song list is full' : searchingLive ? "Search Anders's repertoire" : 'Search Apple Music or type a song'}
          ref={searchRef}
          value={query}
          disabled={full}
          autoComplete="off"
          onChange={(event) => {
            retainFocus.current = true
            setHeldLearn('')
            setQuery(event.target.value)
            setOpen(event.target.value.trim().length > 0)
            setMessage('')
            if (event.target.value.trim().length < MIN_QUERY) setResults([])
          }}
          onFocus={() => {
            retainFocus.current = true
            if (query.trim()) setOpen(true)
            window.setTimeout(() => searchRef.current?.scrollIntoView({ block: 'center', inline: 'nearest' }), 300)
          }}
          onBlur={() => {
            retainFocus.current = false
            const raw = query
            window.setTimeout(() => {
              if (retainFocus.current || picking.current) {
                picking.current = false
                return
              }
              acceptTyped(raw)
            }, 0)
          }}
          onKeyDown={onSearchKeyDown}
        />
        {showList && (
          <ul
            className="planner-venue__list"
            id={`${listId}-results`}
            role="listbox"
            {...suggestionTap}
            onPointerDown={(event) => {
              picking.current = true
              suggestionTap.onPointerDown(event)
            }}
          >
            <li role="presentation">
              <button
                type="button"
                role="option"
                data-option-index={0}
                aria-selected={activeIndex === 0}
                className={`planner-venue__option${activeIndex === 0 ? ' is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(0)}
              >
                Use "{trimmedQuery}"
              </button>
            </li>
            {loading && results.length === 0 && trimmedQuery.length >= MIN_QUERY && (
              <li className="planner-venue__status">Searching songs…</li>
            )}
            {results.map((song, index) => (
              <li key={song.id} role="presentation">
                <button
                  type="button"
                  role="option"
                  data-option-index={index + 1}
                  aria-selected={index + 1 === activeIndex}
                  className={`planner-venue__option planner-song__option${index + 1 === activeIndex ? ' is-active' : ''}`}
                  onMouseEnter={() => setActiveIndex(index + 1)}
                >
                  {song.artwork ? (
                    <img className="planner-song__art" src={song.artwork} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <span className="planner-song__art" />
                  )}
                  <span className="planner-song__text">
                    <span className="planner-venue__name">{song.title}</span>
                    {song.artist && <span className="planner-venue__address">{song.artist}</span>}
                  </span>
                  <span className={rows.some((row) => sameSong(row, song)) ? 'planner-song__added' : 'planner-song__add'}>
                    {rows.some((row) => sameSong(row, song)) ? 'Added ✓' : 'Add'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {searchingLive && (
        <LearnLivePrompt
          momentKey={pickerKey}
          query={heldLearn || query}
          missed={
            (heldLearn ? liveMiss === heldLearn : liveMiss === query.trim()) &&
            (heldLearn || query).trim().length >= MIN_QUERY &&
            !loading &&
            catalogStatus !== 'loading'
          }
          showRequested={false}
          onPicked={(song) => {
            addSong({
              title: song.title,
              artist: song.artist,
              artwork: song.artwork,
              mustPlay: false,
              note: '',
            })
            setHeldLearn('')
            setQuery('')
            setLiveMiss('')
            setOpen(false)
            setResults([])
          }}
        />
      )}
      {full && <p className="planner-songlist__message">You can add up to {maxSongs} songs.</p>}
      {message && (
        <p className="planner-songlist__message" role="status">
          {message}
        </p>
      )}
      {rows.length > 0 && (
        <>
        <label className="planner-songlist__sort">
          Sort
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value as 'custom' | 'title' | 'artist')}>
            <option value="custom">Order added</option>
            <option value="title">Title</option>
            <option value="artist">Artist</option>
          </select>
        </label>
        <ol className="planner-songlist__rows">
          {(sortBy === 'custom'
            ? rows
            : [...rows].sort((left, right) => {
                const key = sortBy === 'title' ? 'title' : 'artist'
                return left[key].localeCompare(right[key], undefined, { sensitivity: 'base' }) || left.title.localeCompare(right.title)
              })
          ).slice(0, showAll ? rows.length : 10).map((song) => {
            const noteOpen = allowNotes && (openNotes[song.id] ?? song.note.trim() !== '')
            return (
              <li key={song.id} className="planner-songlist__row">
                {song.artwork ? (
                  <img className="planner-song__art" src={song.artwork} alt="" loading="lazy" decoding="async" />
                ) : (
                  <span className="planner-song__art" />
                )}
                <span className="planner-song__text">
                  <span className="planner-venue__name">
                    {song.title}
                    {song.artist ? ` – ${song.artist}` : ''}
                  </span>
                  {learn && requestForTrack(learn.requests, pickerKey, song.title, song.artist) && (
                    <span className="planner-song__requested">Requested</span>
                  )}
                </span>
                <div className="planner-songlist__actions">
                  {showMustPlay && (
                    <button
                      type="button"
                      className={`planner-songlist__must${song.mustPlay ? ' is-selected' : ''}`}
                      aria-pressed={song.mustPlay}
                      onClick={() => {
                        if (!song.mustPlay && mustPlays >= maxMustPlays) {
                          setMessage(`You can mark up to ${maxMustPlays} must-plays.`)
                          return
                        }
                        setMessage('')
                        commit(rows.map((row) => (row.id === song.id ? { ...row, mustPlay: !row.mustPlay } : row)))
                      }}
                    >
                      Must-play
                    </button>
                  )}
                  {allowNotes && (
                    <button
                      type="button"
                      aria-expanded={noteOpen}
                      onClick={() => setOpenNotes((current) => ({ ...current, [song.id]: !noteOpen }))}
                    >
                      {noteOpen ? 'Hide note' : 'Note'}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Remove ${song.title}`}
                    onClick={() => {
                      setMessage('')
                      commit(rows.filter((row) => row.id !== song.id))
                    }}
                  >
                    Remove
                  </button>
                </div>
                {noteOpen && (
                  <label className="planner-songlist__note">
                    <span className="sr-only">Note for {song.title}</span>
                    <input
                      type="text"
                      value={song.note}
                      placeholder="Optional note"
                      onChange={(event) =>
                        commit(rows.map((row) => (row.id === song.id ? { ...row, note: event.target.value } : row)))
                      }
                    />
                  </label>
                )}
              </li>
            )
          })}
        </ol>
        {rows.length > 10 && (
          <button type="button" className="planner-show-more" onClick={() => setShowAll((current) => !current)}>
            {showAll ? 'Show less' : `Show ${rows.length - 10} more`}
          </button>
        )}
        </>
      )}
    </div>
  )

  if (!picker) return editor

  const summary = (
    <div className="planner-songcompact">
      <p className="planner-songcompact__count">{countLabel}</p>
      {rows.length > 0 && (
        <ul>
          {rows.slice(0, showAll ? rows.length : 10).map((song) => (
            <li key={song.id}>
              <span>
                {song.title}
                {song.artist ? ` – ${song.artist}` : ''}
              </span>
              {song.mustPlay && <span className="planner-songcompact__must">Must-play</span>}
              {song.note.trim() && <span className="planner-songcompact__note">{song.note}</span>}
            </li>
          ))}
        </ul>
      )}
      {rows.length > 10 && (
        <button type="button" className="planner-show-more" onClick={() => setShowAll((current) => !current)}>
          {showAll ? 'Show less' : `Show ${rows.length - 10} more`}
        </button>
      )}
      {sectionNote.trim() && <p className="planner-songcompact__note">{sectionNote.trim()}</p>}
      <button type="button" className="planner-songcompact__open" onClick={openScreen}>
        {rows.length > 0 ? 'Edit songs' : 'Select Songs'}
      </button>
    </div>
  )

  if (!screen) return summary

  return (
    <div className="planner-picker" role="dialog" aria-modal="true" aria-label={label}>
      <div className="planner-picker__bar">
        <button ref={backRef} type="button" className="planner-picker__back" onClick={closeScreen}>
          Back
        </button>
        <p>{screenTitle || label}</p>
      </div>
      <div className="planner-picker__body">
        {editor}
        {(pickerMode === 'live' || (pickerMode === 'mix' && mixView === 'live')) && (
          <RepertoireBrowser
            isAdded={(song) => rows.some((row) => sameSong(row, song))}
            onAdd={(song) => addTracks([song])}
            onUseTyped={(text) => acceptTyped(text)}
          />
        )}
        {allowImport && (
          <div className="planner-import">
            <label htmlFor={`${listId}-playlist`}>Paste a Spotify or Apple Music playlist link</label>
            <div className="planner-import__row">
              <input
                id={`${listId}-playlist`}
                type="text"
                inputMode="url"
                value={importUrl}
                placeholder="https://music.apple.com/… or open.spotify.com/playlist/…"
                onChange={(event) => setImportUrl(event.target.value)}
              />
              <button type="button" disabled={importing || !importUrl.trim()} onClick={() => void loadPlaylist()}>
                {importing ? 'Loading…' : 'Load tracks'}
              </button>
            </div>
            {importMessage && <p>{importMessage}</p>}
            {importSummary && (
              <div className="planner-import__summary" role="status">
                <div className="planner-import__summary-head">
                  <p>
                    Added {importSummary.added} of {importSummary.total} {importSummary.total === 1 ? 'song' : 'songs'}.
                  </p>
                  {importUndo && (
                    <button type="button" className="planner-import__undo" onClick={undoPlaylistImport}>
                      Undo
                    </button>
                  )}
                </div>
                {importSummary.skipped.length > 0 && (
                  <>
                    <p>Not added:</p>
                    <ul>
                      {importSummary.skipped.map((item, index) => (
                        <li key={`${item.title}-${item.artist}-${index}`}>
                          {item.title}
                          {item.artist ? ` – ${item.artist}` : ''} — {item.reason}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </div>
        )}
        {(pickerMode === 'dj' || (pickerMode === 'mix' && mixView === 'dj')) && (
          <SuggestionPlaylists
            playlists={playlists}
            isAdded={(song) => rows.some((row) => sameSong(row, song))}
            onAdd={(song) => addTracks([song])}
          />
        )}
      </div>
    </div>
  )
}
