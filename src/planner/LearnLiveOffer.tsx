import { useEffect, useState, type ReactNode } from 'react'
import {
  LEARN_LIVE_LIMIT,
  LEARN_LIVE_LIMIT_NOTE,
  LEARN_LIVE_NOTICE_NOTE,
  LEARN_LIVE_PROMPT,
  learnRequestsClosed,
  requestForMoment,
} from './learnLive'
import { LearnLiveContext, useLearnLive, type LearnLiveApi } from './learnLiveContext'
import { searchSongs, type SongMatch } from './songSearch'

export function LearnLiveProvider({
  eventDate,
  requests,
  save,
  remove,
  children,
}: LearnLiveApi & { children: ReactNode }) {
  return <LearnLiveContext.Provider value={{ eventDate, requests, save, remove }}>{children}</LearnLiveContext.Provider>
}

function AppleResults({ query, onPick }: { query: string; onPick: (song: SongMatch) => void }) {
  const [results, setResults] = useState<SongMatch[]>([])
  const [loading, setLoading] = useState(false)
  const [settled, setSettled] = useState('')

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setLoading(true)
      searchSongs(trimmed, controller.signal)
        .then((matches) => {
          setResults(matches)
          setSettled(trimmed)
          setLoading(false)
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return
          setResults([])
          setSettled(trimmed)
          setLoading(false)
        })
    }, 300)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  return (
    <ul className="planner-learn-live__results" role="listbox" aria-label="Apple Music results">
      {loading && results.length === 0 && <li className="planner-learn-live__status">Searching Apple Music…</li>}
      {settled === query.trim() && !loading && results.length === 0 && query.trim().length >= 2 && (
        <li className="planner-learn-live__status">No matching songs on Apple Music.</li>
      )}
      {results.map((song) => (
        <li key={song.id} role="presentation">
          <button type="button" role="option" className="planner-learn-live__result" onClick={() => onPick(song)}>
            {song.artwork ? <img className="planner-song__art" src={song.artwork} alt="" /> : null}
            <span>
              {song.title}
              {song.artist ? ` - ${song.artist}` : ''}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export default function LearnLivePrompt({
  momentKey,
  query,
  missed,
  songValue = '',
  showRequested = true,
  onPicked,
}: {
  momentKey: string
  query: string
  missed: boolean
  songValue?: string
  showRequested?: boolean
  onPicked?: (song: SongMatch) => void
}) {
  const learn = useLearnLive()
  const [open, setOpen] = useState(false)
  if (!learn) return null
  const current = showRequested ? requestForMoment(learn.requests, momentKey, songValue) : undefined
  const closed = learnRequestsClosed(learn.eventDate)
  const atLimit = learn.requests.length >= LEARN_LIVE_LIMIT
  const sameAsSaved =
    Boolean(current) && query.trim().toLowerCase() === songValue.trim().toLowerCase()
  const showMiss = missed && query.trim().length >= 2 && !sameAsSaved

  const pick = (song: SongMatch) => {
    if (closed || (atLimit && !current)) return
    learn.save({
      momentKey,
      title: song.title,
      artist: song.artist,
      trackViewUrl: song.trackViewUrl ?? '',
      replaceMoment: showRequested,
      songKey: showRequested ? momentKey : undefined,
    })
    setOpen(false)
    onPicked?.(song)
  }

  if (!current && !showMiss) return null

  return (
    <div className="planner-learn-live">
      {current && (
        <p className="planner-learn-live__requested">
          Requested
          <button type="button" onClick={() => learn.remove(current.key)}>
            Remove request
          </button>
        </p>
      )}
      {showMiss && closed && <p className="planner-learn-live__note">{LEARN_LIVE_NOTICE_NOTE}</p>}
      {showMiss && !closed && atLimit && <p className="planner-learn-live__note">{LEARN_LIVE_LIMIT_NOTE}</p>}
      {showMiss && !closed && !atLimit && (
        <button type="button" className="planner-learn-live__prompt" onClick={() => setOpen(true)}>
          {LEARN_LIVE_PROMPT}
        </button>
      )}
      {open && showMiss && !closed && !atLimit && <AppleResults query={query} onPick={pick} />}
    </div>
  )
}
