import { songInRepertoire } from './repertoire'
import { ceremonyPerformance, usesDjOnlyTemplate, usesLiveOnlyTemplate, type BookedServices } from './fields'
import { isLivePerformance, SONG_LIVE_CONTROL } from './repertoire'
import { parseDanceFormat } from './format'
import {
  LEARN_LIVE_LIMIT,
  learnLiveFor,
  type LearnLiveRequest,
} from './learnLive'

function momentIsLive(songKey: string, fields: Record<string, string>, services: BookedServices): boolean {
  if (usesDjOnlyTemplate(services)) return false
  if (songKey.startsWith('extra:')) {
    const format = fields[songKey] ?? ''
    if (usesLiveOnlyTemplate(services)) return !format.toLowerCase().includes('dj')
    return format.toLowerCase().includes('live')
  }
  if (usesLiveOnlyTemplate(services)) return true
  const control = SONG_LIVE_CONTROL[songKey] ?? ''
  const raw = control ? (fields[control] ?? '') : ''
  if (!raw.trim()) return false
  if (control.endsWith('style') || control.includes('style')) return isLivePerformance(ceremonyPerformance(raw).style)
  return isLivePerformance(parseDanceFormat(raw).performance)
}

export default function LearnLiveOffer({
  songKey,
  song,
  requests,
  services,
  fields,
  onToggle,
}: {
  songKey: string
  song: string
  requests: readonly LearnLiveRequest[]
  services: BookedServices
  fields: Record<string, string>
  onToggle: (key: string, song: string, on: boolean) => void
}) {
  const trimmed = song.trim()
  if (!trimmed || !momentIsLive(songKey, fields, services) || songInRepertoire(trimmed)) return null
  const current = learnLiveFor(requests, songKey)
  const full = requests.length >= LEARN_LIVE_LIMIT && !current
  return (
    <div className="planner-learn-live">
      <button
        type="button"
        className={current ? 'is-on' : undefined}
        disabled={full}
        onClick={() => onToggle(songKey, trimmed, !current)}
      >
        {current ? 'Requested · the band will learn this live' : 'Request that the band learn this live'}
      </button>
      {full && <p>You’ve used all 3 live song requests for this planner.</p>}
      {current && (
        <p>
          <button type="button" onClick={() => onToggle(songKey, trimmed, false)}>
            Remove request
          </button>
        </p>
      )}
    </div>
  )
}
