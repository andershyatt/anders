import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type SyntheticEvent } from 'react'
import LearnLivePrompt from './LearnLiveOffer'
import { replaceSongSegment, searchSongs, songSegment, type SongMatch } from './songSearch'
import { useSongCatalog } from '../lib/songCatalog'
import { repertoireChoices, repertoireMatch, songInRepertoire } from './repertoire'
import SuggestionBrowser from './SuggestionBrowser'
import { LiveSearchSwitch } from './CocktailSongs'
import type { SuggestedSong } from './suggestions'
import { useSuggestionTap } from './useSuggestionTap'

const MIN_QUERY = 2
const DEBOUNCE_MS = 300

interface SongFieldProps {
  id: string
  label: string
  help?: string
  hideLabel?: boolean
  suggestions?: SuggestedSong[]
  /** Playlist name shown on the browse screen. The field label is used when this is omitted. */
  suggestionTitle?: string
  repertoireOnly?: boolean
  /** When live music is booked, start on Apple Music and offer Anders's repertoire. */
  liveSwitch?: boolean
  /** Planner field key. Live moments use it to store a learn-it-live request. */
  momentKey?: string
  value: string
  multiline: boolean
  placeholder?: string
  rows?: number
  onChange: (value: string) => void
  /** Save when the suggestion screen closes back to the planner. */
  onLeaveScreen?: () => void
}

export default function SongField({
  id,
  label,
  help,
  hideLabel = false,
  suggestions = [],
  suggestionTitle,
  repertoireOnly = false,
  liveSwitch = false,
  momentKey = '',
  value,
  multiline,
  placeholder,
  rows = 4,
  onChange,
  onLeaveScreen,
}: SongFieldProps) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [browsing, setBrowsing] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SongMatch[]>([])
  const [resultsQuery, setResultsQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [picked, setPicked] = useState(false)
  const [liveMiss, setLiveMiss] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const fieldRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  const setFieldRef = useCallback((node: HTMLInputElement | HTMLTextAreaElement | null) => {
    fieldRef.current = node
  }, [])
  const segmentRef = useRef({ start: 0, end: 0 })
  const valueRef = useRef(value)
  const caretAfterPick = useRef<number | null>(null)
  const ignoreSelect = useRef(false)
  const retainFocus = useRef(false)
  const requestSeq = useRef(0)
  const pickResult = useRef<(index: number) => void>(() => {})
  const suggestionTap = useSuggestionTap((index) => pickResult.current(index))
  const { songs, status: catalogStatus } = useSongCatalog()
  const [source, setSource] = useState<'live' | 'dj'>('dj')
  const searchingLive = repertoireOnly || (liveSwitch && source === 'live')

  useEffect(() => {
    valueRef.current = value
  }, [value])

  const onLeaveScreenRef = useRef(onLeaveScreen)
  const browseWasOpen = useRef(false)
  useEffect(() => {
    onLeaveScreenRef.current = onLeaveScreen
  }, [onLeaveScreen])
  useEffect(() => {
    if (browseWasOpen.current && !browsing) onLeaveScreenRef.current?.()
    browseWasOpen.current = browsing
  }, [browsing])

  useEffect(() => {
    if (!searchingLive && suggestions.length === 0) return
    const onPop = () => setBrowsing(window.history.state?.plannerBrowse === id)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [id, searchingLive, suggestions.length])

  const openBrowse = () => {
    window.history.pushState({ ...(window.history.state ?? {}), plannerBrowse: id }, '')
    setBrowsing(true)
  }

  const closeBrowse = () => {
    if (window.history.state?.plannerBrowse === id) window.history.back()
    else setBrowsing(false)
  }

  const pickSuggestion = (song: SuggestedSong) => {
    onChange(song.artist ? `${song.title} – ${song.artist}` : song.title)
    setPicked(true)
    setBrowsing(false)
    if (window.history.state?.plannerBrowse === id) window.history.back()
  }

  useEffect(() => {
    if (!picked || browsing) return
    fieldRef.current?.scrollIntoView({ block: 'center' })
    const timer = window.setTimeout(() => setPicked(false), 2400)
    return () => window.clearTimeout(timer)
  }, [picked, browsing])

  const readQuery = (element: HTMLInputElement | HTMLTextAreaElement) => {
    if (!multiline) {
      segmentRef.current = { start: 0, end: element.value.length }
      const next = element.value.trim()
      setQuery(next)
      return next
    }
    const segment = songSegment(element.value, element.selectionStart ?? element.value.length)
    segmentRef.current = { start: segment.start, end: segment.end }
    setQuery(segment.query)
    return segment.query
  }

  const armSearch = (nextQuery: string) => {
    if (!nextQuery.trim()) {
      setOpen(false)
      setResults([])
      setLoading(false)
      setLiveMiss('')
      return
    }
    setOpen(true)
    if (nextQuery.length < MIN_QUERY) {
      setResults([])
      setLoading(false)
      return
    }
    if (resultsQuery === nextQuery && results.length > 0) return
    setLoading(true)
  }

  const keepTyped = () => {
    setOpen(false)
    if (searchingLive && query.trim() && !songInRepertoire(query)) setLiveMiss(query.trim())
  }

  useEffect(() => {
    if (!open || query.length < MIN_QUERY) return
    if (searchingLive && catalogStatus === 'loading') return
    if (resultsQuery === query && results.length > 0) return

    const controller = new AbortController()
    const seq = ++requestSeq.current
    const timer = window.setTimeout(() => {
      const search = searchingLive
        ? Promise.resolve(repertoireMatch(query))
        : searchSongs(query, controller.signal)
      search
        .then((matches) => {
          if (seq !== requestSeq.current) return
          setLoading(false)
          if (matches.length === 0) {
            setResults([])
            setResultsQuery(query)
            if (searchingLive) setLiveMiss(query)
            return
          }
          setLiveMiss('')
          setResults(matches)
          setResultsQuery(query)
          setActiveIndex(0)
        })
        .catch((error: unknown) => {
          if (seq !== requestSeq.current || (error instanceof DOMException && error.name === 'AbortError')) return
          setResults([])
          setLoading(false)
          setOpen(false)
        })
    }, DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [open, query, searchingLive, results.length, resultsQuery, songs, catalogStatus])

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

  useLayoutEffect(() => {
    if (!retainFocus.current) return
    const element = fieldRef.current
    if (element && document.activeElement !== element) element.focus({ preventScroll: true })
  })

  useEffect(() => {
    const caret = caretAfterPick.current
    const element = fieldRef.current
    if (caret == null || !element) return
    caretAfterPick.current = null
    ignoreSelect.current = true
    element.focus()
    element.setSelectionRange(caret, caret)
  }, [value])

  const freshResults = resultsQuery === query ? results : []
  const showList = open && query.trim().length > 0

  useEffect(() => {
    if (!showList || freshResults.length === 0) return
    const list = document.getElementById(listId)
    const option = document.getElementById(`${listId}-${activeIndex}`)
    if (!list || !option) return
    const top = option.offsetTop
    const bottom = top + option.offsetHeight
    if (top < list.scrollTop) list.scrollTop = top
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight
  }, [showList, freshResults.length, activeIndex, listId])

  const choose = (song: SongMatch) => {
    if (multiline) {
      const { start, end } = segmentRef.current
      const next = replaceSongSegment(valueRef.current, start, end, song.label)
      caretAfterPick.current = next.caret
      valueRef.current = next.value
      onChange(next.value)
    } else {
      caretAfterPick.current = song.label.length
      valueRef.current = song.label
      onChange(song.label)
    }
    setOpen(false)
    setResults([])
    setResultsQuery('')
    setLoading(false)
    setQuery('')
  }

  useEffect(() => {
    pickResult.current = (index) => {
      if (index === 0) {
        keepTyped()
        return
      }
      const song = freshResults[index - 1]
      if (song) choose(song)
    }
  })

  const onSelect = (event: SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (ignoreSelect.current) {
      ignoreSelect.current = false
      return
    }
    const nextQuery = readQuery(event.currentTarget)
    if (multiline) armSearch(nextQuery)
  }

  const onInput = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    retainFocus.current = true
    valueRef.current = event.target.value
    onChange(event.target.value)
    armSearch(readQuery(event.target))
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const optionCount = 1 + freshResults.length
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && showList) {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        setActiveIndex(0)
        return
      }
      const delta = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((current) => (current + delta + optionCount) % optionCount)
      return
    }
    if (event.key === 'Escape') {
      if (!open) return
      event.preventDefault()
      setOpen(false)
      return
    }
    if (event.key === 'Enter' && query.trim()) {
      event.preventDefault()
      keepTyped()
    }
  }

  const fieldProps = {
    id,
    value,
    placeholder:
      placeholder ??
      (multiline
        ? 'One song per line, or separated by commas'
        : searchingLive
          ? "Search Anders's repertoire"
          : 'Search Apple Music or type a song'),
    autoComplete: 'off' as const,
    role: 'combobox' as const,
    'aria-expanded': showList,
    'aria-controls': listId,
    'aria-autocomplete': 'list' as const,
    'aria-activedescendant': showList ? `${listId}-${activeIndex}` : undefined,
    onFocus: () => {
      retainFocus.current = true
      if (query.length >= MIN_QUERY) armSearch(query)
      window.setTimeout(() => fieldRef.current?.scrollIntoView({ block: 'center', inline: 'nearest' }), 300)
    },
    onBlur: () => {
      // Leaving the field for a touch-scroll must not dismiss the suggestions.
      retainFocus.current = false
      window.setTimeout(() => {
        if (retainFocus.current) return
        keepTyped()
      }, 0)
    },
    onKeyDown,
    onSelect,
    onChange: onInput,
  }

  if (browsing) {
    return (
      <SuggestionBrowser
        title={suggestionTitle ?? `Suggestions for ${label}`}
        songs={searchingLive ? repertoireChoices() : suggestions}
        onClose={closeBrowse}
        onPick={pickSuggestion}
      />
    )
  }

  return (
    <div className={`planner-field planner-venue${picked ? ' is-picked' : ''}${value.trim() ? ' is-filled' : ''}`} ref={rootRef}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : undefined}>
        {label}
      </label>
      {liveSwitch && (
        <LiveSearchSwitch
          value={source}
          onChange={(next) => {
            setSource(next)
            setResults([])
            setResultsQuery('')
            setLiveMiss('')
          }}
        />
      )}
      {help && <p className="planner-field__help">{help}</p>}
      <div className="planner-venue__control">
        {multiline ? (
          <textarea {...fieldProps} ref={setFieldRef} rows={rows} />
        ) : (
          <input {...fieldProps} ref={setFieldRef} type="text" />
        )}
        {showList && (
          <ul className="planner-venue__list" id={listId} role="listbox" {...suggestionTap}>
            <li role="presentation">
              <button
                type="button"
                id={`${listId}-0`}
                role="option"
                data-option-index={0}
                aria-selected={activeIndex === 0}
                className={`planner-venue__option${activeIndex === 0 ? ' is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(0)}
              >
                Use "{query.trim()}"
              </button>
            </li>
            {loading && freshResults.length === 0 && query.trim().length >= MIN_QUERY && (
              <li className="planner-venue__status">Searching songs…</li>
            )}
            {freshResults.map((song, index) => (
              <li key={song.id} role="presentation">
                <button
                  type="button"
                  id={`${listId}-${index + 1}`}
                  role="option"
                  data-option-index={index + 1}
                  aria-selected={index + 1 === activeIndex}
                  className={`planner-venue__option planner-song__option${index + 1 === activeIndex ? ' is-active' : ''}`}
                  onMouseEnter={() => setActiveIndex(index + 1)}
                >
                  {song.artwork ? (
                    <img loading="lazy" decoding="async"
                      className="planner-song__art"
                      src={song.artwork}
                      alt=""
                      onError={(event) => {
                        event.currentTarget.style.visibility = 'hidden'
                      }}
                    />
                  ) : (
                    <span className="planner-song__art" />
                  )}
                  <span className="planner-song__text">
                    <span className="planner-venue__name">{song.title}</span>
                    {song.artist && <span className="planner-venue__address">{song.artist}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {momentKey && searchingLive && (
        <LearnLivePrompt
          momentKey={momentKey}
          query={query}
          missed={liveMiss === query && query.length >= MIN_QUERY && !loading && catalogStatus !== 'loading'}
          songValue={multiline ? '' : value}
          showRequested={!multiline}
          onPicked={(song) => {
            if (multiline) {
              const label = song.artist ? `${song.title} - ${song.artist}` : song.title
              const { start, end } = segmentRef.current
              const next = replaceSongSegment(valueRef.current, start, end, label)
              caretAfterPick.current = next.caret
              valueRef.current = next.value
              onChange(next.value)
            }
            setQuery('')
            setLiveMiss('')
            setOpen(false)
            setResults([])
            setResultsQuery('')
          }}
        />
      )}
      {(searchingLive || suggestions.length > 0) && !multiline && (
        <button type="button" className="planner-browse" onClick={openBrowse}>
          Browse suggestions
        </button>
      )}
    </div>
  )
}
