import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { usePlaylist } from '../hooks/usePlaylist'
import { isAddedWindow, matchesAddedWindow, type AddedWindow } from '../lib/recentSongs'
import { useSongCatalog } from '../lib/songCatalog'
import {
  playlistSendErrorMessage,
  playlistSendErrors,
  submitPlaylist,
  type PlaylistSendErrors,
  type SubmitMethod,
} from '../lib/submitPlaylist'
import type { PlaylistContact, Song } from '../types/song'
import DisplayTitle from '../components/DisplayTitle'
import { LINEUP_FILTERS, filterSongs, songFilterChoices } from '../planner/filterSongs'

const LINEUP_BUTTONS: { label: string; tag: (typeof LINEUP_FILTERS)[number] }[] = [
  { label: 'Favorites', tag: 'Favorites' },
  { label: 'Duo - Ben', tag: 'Duo - Ben' },
  { label: 'Duo - Angella', tag: 'Duo - Angella' },
  { label: 'The Trio', tag: 'Trio' },
]
import './Playlist.css'

function trayStartsCollapsed(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches
}

export default function Playlist() {
  const { songs, status: songSource } = useSongCatalog()
  const playlist = usePlaylist(songs)
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [genre, setGenre] = useState('')
  const [decade, setDecade] = useState('')
  const [pace, setPace] = useState('')
  const [tag, setTag] = useState('')
  const [lineups, setLineups] = useState<string[]>(['Favorites'])
  const [addedWindow, setAddedWindow] = useState<AddedWindow>('')
  const [sortBy, setSortBy] = useState<'artist' | 'title'>('artist')
  const [step, setStep] = useState<'browse' | 'submit'>('browse')
  const [trayCollapsed, setTrayCollapsed] = useState(trayStartsCollapsed)
  const [contact, setContact] = useState<PlaylistContact>({
    name: '',
    email: '',
    eventDate: '',
    notes: '',
  })
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null)
  const [fieldErrors, setFieldErrors] = useState<PlaylistSendErrors>({})
  const [busy, setBusy] = useState(false)
  const [sendPhase, setSendPhase] = useState<'sending' | 'success' | 'error' | null>(null)
  const [sendError, setSendError] = useState('')
  const dialogRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const eventDateRef = useRef<HTMLInputElement>(null)

  const { genres, decades, paces, tags } = useMemo(() => songFilterChoices(songs), [songs])
  const tagOptions = useMemo(() => {
    const lineupTags = new Set<string>(LINEUP_FILTERS)
    return tags.filter((item) => !lineupTags.has(item))
  }, [tags])

  const filtered = useMemo(() => {
    const list = filterSongs(songs, { query: deferredQuery, genre, decade, pace, tag, lineups, sortBy })
    if (!addedWindow) return list
    return list.filter((song) => matchesAddedWindow(song.added, addedWindow))
  }, [songs, deferredQuery, genre, decade, pace, tag, lineups, sortBy, addedWindow])

  const clearFilters = () => {
    setQuery('')
    setGenre('')
    setDecade('')
    setPace('')
    setTag('')
    setLineups([])
    setAddedWindow('')
  }

  const toggleLineup = (label: string) => {
    setLineups((current) =>
      current.includes(label) ? current.filter((item) => item !== label) : [...current, label],
    )
  }

  const setContactField = (field: keyof PlaylistContact, value: string) => {
    setContact((current) => ({ ...current, [field]: value }))
    if (field === 'notes') return
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  useEffect(() => {
    if (!sendPhase) return
    dialogRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && sendPhase !== 'sending') setSendPhase(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sendPhase])

  const goToSend = () => {
    if (!playlist.count) return
    setStatus(null)
    setStep('submit')
  }

  const onSubmit = async (method: SubmitMethod) => {
    if (!playlist.count) {
      setStatus({ ok: false, message: 'Add at least one song before sending.' })
      return
    }
    if (method === 'send') {
      const errors = playlistSendErrors(contact)
      setFieldErrors(errors)
      const message = playlistSendErrorMessage(errors)
      if (message) {
        setStatus({ ok: false, message })
        const focus = errors.name
          ? nameRef.current
          : errors.email
            ? emailRef.current
            : eventDateRef.current
        focus?.focus()
        return
      }
    }
    setBusy(true)
    setStatus(null)
    if (method === 'send') {
      setSendError('')
      setSendPhase('sending')
    }
    try {
      const result = await submitPlaylist(
        { songs: playlist.selectedSongs, contact },
        method,
      )
      if (method === 'send') {
        if (result.ok) setSendPhase('success')
        else {
          setSendError(result.message)
          setSendPhase('error')
        }
      } else {
        setStatus(result)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.'
      if (method === 'send') {
        setSendError(message)
        setSendPhase('error')
      } else {
        setStatus({ ok: false, message })
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-content playlist-page left">
      <div className="playlist-intro">
        <DisplayTitle as="h2" page>
          Live Song List
        </DisplayTitle>
        {step === 'browse' && (
          <p>
            Search and filter Anders&apos;s live repertoire, add the ones you want, then send your
            playlist. Your selections are saved in this browser until you clear them. The Favorites
            filter is ON by default, hit ‘Clear filters’ to see the full list.
          </p>
        )}
      </div>

      {step === 'browse' ? (
        <>
          <div className="playlist-toolbar">
            <label className="playlist-search">
              <span className="sr-only">Search songs</span>
              <input
                type="search"
                placeholder="Search by title or artist…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>

            <div className="playlist-lineups" role="group" aria-label="Lineup filters">
              {LINEUP_BUTTONS.map(({ label, tag }) => {
                const selected = lineups.includes(tag)
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`playlist-lineup${selected ? ' playlist-lineup--on' : ''}`}
                    aria-pressed={selected}
                    onClick={() => toggleLineup(tag)}
                  >
                    {label}
                  </button>
                )
              })}
            </div>

            <div className="playlist-filters">
              <label>
                Recently added
                <select
                  value={addedWindow}
                  onChange={(e) => {
                    const value = e.target.value
                    if (isAddedWindow(value)) setAddedWindow(value)
                  }}
                >
                  <option value="">All</option>
                  <option value="month">Last month</option>
                  <option value="6months">Last 6 months</option>
                  <option value="year">Last year</option>
                </select>
              </label>
              {genres.length > 0 && (
                <label>
                  Genre
                  <select value={genre} onChange={(e) => setGenre(e.target.value)}>
                    <option value="">All</option>
                    {genres.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {decades.length > 0 && (
                <label>
                  Decade
                  <select value={decade} onChange={(e) => setDecade(e.target.value)}>
                    <option value="">All</option>
                    {decades.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {paces.length > 0 && (
                <label>
                  Pace
                  <select value={pace} onChange={(e) => setPace(e.target.value)}>
                    <option value="">All</option>
                    {paces.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {tagOptions.length > 0 && (
                <label>
                  Tag
                  <select value={tag} onChange={(e) => setTag(e.target.value)}>
                    <option value="">All</option>
                    {tagOptions.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Sort
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'artist' | 'title')}
                >
                  <option value="artist">Artist</option>
                  <option value="title">Title</option>
                </select>
              </label>
              <button type="button" className="btn btn-outline playlist-clear-filters" onClick={clearFilters}>
                Clear filters
              </button>
            </div>

            <p className="playlist-count">
              {songSource === 'loading'
                ? 'Loading songs…'
                : `Showing ${filtered.length} of ${songs.length} songs`}
              {songSource === 'saved' && ' (saved copy — the live sheet did not load)'}
            </p>
          </div>

          <div className="playlist-layout">
            <div className="playlist-results" role="list">
              {songSource === 'loading' ? (
                <p className="playlist-empty">Loading songs…</p>
              ) : (
                <ul>
                  {filtered.map((song) => (
                    <SongRow
                      key={song.id}
                      song={song}
                      selected={playlist.isSelected(song.id)}
                      onToggle={() => playlist.toggle(song.id)}
                    />
                  ))}
                </ul>
              )}
              {songSource !== 'loading' && filtered.length === 0 && (
                <p className="playlist-empty">No songs match those filters.</p>
              )}
            </div>

            <aside className="playlist-tray" aria-live="polite">
              <div className="playlist-tray__header">
                <h3>Your playlist</h3>
                <div className="playlist-tray__header-side">
                  <span>{playlist.count}</span>
                  {trayCollapsed && (
                    <button
                      type="button"
                      className="playlist-tray__send"
                      disabled={!playlist.count}
                      onClick={goToSend}
                    >
                      SEND
                    </button>
                  )}
                  <button
                    type="button"
                    className="playlist-tray__toggle"
                    aria-expanded={!trayCollapsed}
                    aria-controls="your-playlist-body"
                    onClick={() => setTrayCollapsed((collapsed) => !collapsed)}
                  >
                    {trayCollapsed ? 'Expand ▾' : 'Collapse ▴'}
                  </button>
                </div>
              </div>
              <div id="your-playlist-body" className="playlist-tray__body" hidden={trayCollapsed}>
                {playlist.count === 0 ? (
                  <p className="playlist-tray__empty">Click songs to add them here.</p>
                ) : (
                  <ul className="playlist-tray__list">
                    {playlist.selectedSongs.map((song) => (
                      <li key={song.id}>
                        <span className="playlist-tray__line" title={`${song.artist} - ${song.title}`}>
                          {song.artist} - {song.title}
                        </span>
                        <div className="playlist-tray__actions">
                          <button
                            type="button"
                            aria-label={`Remove ${song.title}`}
                            onClick={() => playlist.remove(song.id)}
                          >
                            ×
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="playlist-tray__footer">
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={!playlist.count}
                    onClick={playlist.clear}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    className="btn"
                    disabled={!playlist.count}
                    onClick={goToSend}
                  >
                    Send to Anders
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </>
      ) : (
        <div className="playlist-submit">
          <button type="button" className="playlist-back" onClick={() => setStep('browse')}>
            ← Back to songs
          </button>
          <h3>Send your playlist ({playlist.count} songs)</h3>
          <p>
            Add your contact details, then send the playlist to Anders. You can also copy it or
            download a text or CSV file.
          </p>

          <form
            id="playlist-send-form"
            className="playlist-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              void onSubmit('send')
            }}
          >
            <label>
              <span>
                Name <span className="playlist-required">(required)</span>
              </span>
              <input
                ref={nameRef}
                value={contact.name}
                onChange={(e) => setContactField('name', e.target.value)}
                autoComplete="name"
                required
                aria-invalid={fieldErrors.name ? true : undefined}
                aria-describedby={fieldErrors.name ? 'playlist-name-error' : undefined}
              />
              {fieldErrors.name ? (
                <span id="playlist-name-error" className="playlist-field-error">
                  {fieldErrors.name}
                </span>
              ) : null}
            </label>
            <label>
              <span>
                Email <span className="playlist-required">(required)</span>
              </span>
              <input
                ref={emailRef}
                type="email"
                value={contact.email}
                onChange={(e) => setContactField('email', e.target.value)}
                autoComplete="email"
                required
                aria-invalid={fieldErrors.email ? true : undefined}
                aria-describedby={fieldErrors.email ? 'playlist-email-error' : undefined}
              />
              {fieldErrors.email ? (
                <span id="playlist-email-error" className="playlist-field-error">
                  {fieldErrors.email}
                </span>
              ) : null}
            </label>
            <label>
              <span>
                Event date <span className="playlist-required">(required)</span>
              </span>
              <input
                ref={eventDateRef}
                type="date"
                value={contact.eventDate}
                onChange={(e) => setContactField('eventDate', e.target.value)}
                required
                aria-invalid={fieldErrors.eventDate ? true : undefined}
                aria-describedby={fieldErrors.eventDate ? 'playlist-date-error' : undefined}
              />
              {fieldErrors.eventDate ? (
                <span id="playlist-date-error" className="playlist-field-error">
                  {fieldErrors.eventDate}
                </span>
              ) : null}
            </label>
            <label>
              Notes
              <textarea
                rows={4}
                value={contact.notes}
                onChange={(e) => setContactField('notes', e.target.value)}
                placeholder="Ceremony, cocktail hour, must-plays, do-not-plays…"
              />
            </label>
          </form>

          <div className="playlist-submit-actions">
            <button
              type="submit"
              form="playlist-send-form"
              className="btn playlist-send"
              disabled={busy}
            >
              Send to Anders
            </button>
            <div className="playlist-submit-actions__row">
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => onSubmit('copy')}
              >
                Copy playlist
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy}
                onClick={() => onSubmit('download-txt')}
              >
                Download .txt
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy}
                onClick={() => onSubmit('download-csv')}
              >
                Download .csv
              </button>
            </div>
          </div>

          {status && (
            <p
              className={`playlist-status${status.ok ? '' : ' playlist-status--error'}`}
              role={status.ok ? 'status' : 'alert'}
            >
              {status.message}
            </p>
          )}

          <ol className="playlist-preview">
            {playlist.selectedSongs.map((s) => (
              <li key={s.id}>
                {s.artist} - {s.title}
              </li>
            ))}
          </ol>
        </div>
      )}
      {sendPhase && (
        <div className="playlist-modal">
          <div
            ref={dialogRef}
            className="playlist-modal__card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="playlist-send-title"
            tabIndex={-1}
          >
            {sendPhase === 'sending' ? (
              <>
                <h3 id="playlist-send-title">Sending</h3>
                <p>Sending your playlist to Anders.</p>
              </>
            ) : sendPhase === 'success' ? (
              <>
                <h3 id="playlist-send-title">Sent</h3>
                <p>Sent to Anders. He has your songs and contact details.</p>
                <button type="button" className="btn" onClick={() => setSendPhase(null)}>
                  Close
                </button>
              </>
            ) : (
              <>
                <h3 id="playlist-send-title">Could not send</h3>
                <p>{sendError}</p>
                <button type="button" className="btn" onClick={() => setSendPhase(null)}>
                  Close
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function SongRow({
  song,
  selected,
  onToggle,
}: {
  song: Song
  selected: boolean
  onToggle: () => void
}) {
  return (
    <li role="listitem">
      <button
        type="button"
        className={`playlist-song${selected ? ' playlist-song--selected' : ''}`}
        onClick={onToggle}
        aria-pressed={selected}
      >
        <span className="playlist-song__check" aria-hidden="true">
          {selected ? '✓' : ''}
        </span>
        <span className="playlist-song__line">
          {song.artist} - {song.title}
        </span>
      </button>
    </li>
  )
}
