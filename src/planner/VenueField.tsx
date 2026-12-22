import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { googlePlacesConfigured } from './googlePlacesKey'
import {
  isPrivateResidenceMatch,
  isPrivateResidenceQuery,
  loadGooglePlace,
  searchVenues,
  withPrivateResidenceOption,
  type VenueMatch,
  type VenueProvider,
} from './venueSearch'
import { useSuggestionTap } from './useSuggestionTap'

const MIN_QUERY = 3
const DEBOUNCE_MS = 250

interface VenueFieldProps {
  id: string
  value: string
  onChange: (value: string) => void
  onPick: (place: VenueMatch) => void
  readOnly?: boolean
}

function newSessionToken(): string {
  return crypto.randomUUID()
}

export default function VenueField({ id, value, onChange, onPick, readOnly = false }: VenueFieldProps) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState<VenueMatch[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [provider, setProvider] = useState<VenueProvider>(googlePlacesConfigured() ? 'google' : 'photon')
  const rootRef = useRef<HTMLDivElement>(null)
  const sessionRef = useRef(newSessionToken())
  const pickGeneration = useRef(0)
  const detailsAbort = useRef<AbortController | null>(null)
  const pickResult = useRef<(index: number) => void>(() => {})
  const suggestionTap = useSuggestionTap((index) => pickResult.current(index))

  useEffect(() => {
    if (!open) return
    const query = value.trim()
    if (query.length < MIN_QUERY) return

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setStatus('loading')
      searchVenues(query, controller.signal, sessionRef.current)
        .then((result) => {
          setResults(result.matches)
          setProvider(result.provider)
          setActiveIndex(0)
          setStatus('done')
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return
          setResults([])
          setProvider('photon')
          setStatus('error')
        })
    }, DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [open, value])

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  useEffect(() => {
    return () => detailsAbort.current?.abort()
  }, [])

  const choose = (place: VenueMatch) => {
    const generation = ++pickGeneration.current
    setOpen(false)
    setResults([])
    setStatus('idle')
    onPick(place)
    if (isPrivateResidenceMatch(place) || place.source !== 'google' || !place.placeId) return

    const token = sessionRef.current
    sessionRef.current = newSessionToken()
    detailsAbort.current?.abort()
    const controller = new AbortController()
    detailsAbort.current = controller
    void loadGooglePlace(place, token, controller.signal)
      .then((detailed) => {
        if (pickGeneration.current !== generation) return
        onPick(detailed)
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
      })
  }

  const query = value.trim()
  const displayedResults = withPrivateResidenceOption(query, results)
  const showPrivateResidence = isPrivateResidenceQuery(query)
  const showList = open && query.length >= MIN_QUERY && (status !== 'idle' || showPrivateResidence)
  useEffect(() => {
    pickResult.current = (index) => {
      const place = displayedResults[index]
      if (place) choose(place)
    }
  })

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((current) => (displayedResults.length === 0 ? 0 : (current + 1) % displayedResults.length))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((current) =>
        displayedResults.length === 0 ? 0 : (current - 1 + displayedResults.length) % displayedResults.length,
      )
      return
    }
    if (event.key === 'Escape') {
      setOpen(false)
      return
    }
    if (event.key === 'Enter' && showList && displayedResults[activeIndex]) {
      event.preventDefault()
      choose(displayedResults[activeIndex])
    }
  }

  return (
    <div className="planner-field planner-venue" ref={rootRef}>
      <label htmlFor={id}>Venue</label>
      <div className="planner-venue__control">
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && displayedResults[activeIndex] ? `${listId}-${activeIndex}` : undefined}
        value={value}
        placeholder="Start typing a venue name"
        autoComplete="off"
        readOnly={readOnly}
        onChange={(event) => {
          if (readOnly) return
          const next = event.target.value
          pickGeneration.current += 1
          onChange(next)
          setOpen(true)
          if (next.trim().length < MIN_QUERY) {
            setResults([])
            setStatus('idle')
          }
        }}
        onFocus={() => {
          if (!readOnly && value.trim().length >= MIN_QUERY) setOpen(true)
        }}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <ul className="planner-venue__list" id={listId} role="listbox" {...suggestionTap}>
          {displayedResults.map((place, index) => (
            <li key={place.id} role="presentation">
              <button
                type="button"
                id={`${listId}-${index}`}
                role="option"
                data-option-index={index}
                aria-selected={index === activeIndex}
                className={`planner-venue__option${index === activeIndex ? ' is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
              >
                <span className="planner-venue__name">{place.name}</span>
                {isPrivateResidenceMatch(place) ? (
                  <span className="planner-venue__address">Enter the address below after choosing this</span>
                ) : (
                  place.address && <span className="planner-venue__address">{place.address}</span>
                )}
              </button>
            </li>
          ))}
          {status === 'loading' && <li className="planner-venue__status">Searching places…</li>}
          {status === 'error' && (
            <li className="planner-venue__status">Place search is unavailable. You can still type the venue.</li>
          )}
          {status === 'done' && displayedResults.length === 0 && (
            <li className="planner-venue__status">No matching places. Keep typing, or enter the venue yourself.</li>
          )}
          {provider === 'google' && status !== 'loading' && (
            <li className="planner-venue__attrib">
              <span className="planner-venue__google" translate="no">
                Google Maps
              </span>
            </li>
          )}
        </ul>
      )}
      </div>
      {provider === 'google' ? (
        <p className="planner-venue__credit">
          <span className="planner-venue__google" translate="no">
            Google Maps
          </span>
        </p>
      ) : (
        <p className="planner-venue__credit">
          Place search by{' '}
          <a href="https://photon.komoot.io/" target="_blank" rel="noopener noreferrer">
            Photon
          </a>{' '}
          and{' '}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
            OpenStreetMap
          </a>
          .
        </p>
      )}
    </div>
  )
}
