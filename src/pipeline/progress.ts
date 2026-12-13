import { coerceFields } from '../planner/format'
import {
  COUPLE_PHOTO_FIELD,
  TIMELINE_PREFILL,
  answeredProgress,
  applyDjCeremonyStyleLabels,
  applyLegacyPlannerAnswers,
  cocktailMusicChoices,
  plannerFieldKeys,
  stripOldTimelineHeader,
  applyRemovedSections,
  visibleSections,
  type BookedServices,
} from '../planner/fields'
import { applyPreCeremonyMusicTypeLabel } from '../planner/liveDj'
import { isWeddingGig } from '../planner/gigType'
import type { PipelineCouple } from './types'

/** Same percentage the couple sees on their planner. */
export function coupleProgress(couple: PipelineCouple): number | null {
  if (!couple.fields) return null
  const services: BookedServices = {
    live: couple.services.live,
    dj: couple.services.dj,
    photobooth: couple.services.photobooth,
    knownVenue: couple.knownVenue,
    venueQuestions: !couple.knownVenue,
  }
  let fields = coerceFields(plannerFieldKeys, couple.fields)
  const locked: Array<[string, string]> = [
    ['Names', couple.names],
    ['Event type', couple.eventType],
    ['Event date', couple.date],
    ['Venue', couple.venue],
    ['Venue address', couple.venueAddress],
    ['Start time', couple.startTime],
    ['Length of service', couple.length],
    ['Guest count', couple.guestCount],
    ['Who did you book?', couple.team],
  ]
  for (const [key, value] of locked) {
    if (value.trim()) fields[key] = value
  }
  const timeline = fields.Timeline ?? ''
  if ((couple.gigType ?? 'Wedding') === 'Wedding') {
    fields.Timeline = timeline.trim() === '' ? TIMELINE_PREFILL : stripOldTimelineHeader(timeline)
  } else {
    fields.Timeline = stripOldTimelineHeader(timeline)
  }
  const choices = cocktailMusicChoices(services)
  if (choices.length === 1) fields['Cocktail hour music type'] = choices[0]
  const gigType = couple.gigType ?? 'Wedding'
  if (isWeddingGig(gigType) && (couple.photo || (couple.fields[COUPLE_PHOTO_FIELD] ?? '').trim())) {
    fields[COUPLE_PHOTO_FIELD] = couple.fields[COUPLE_PHOTO_FIELD] || couple.photo || 'yes'
  }
  fields = applyLegacyPlannerAnswers(
    applyPreCeremonyMusicTypeLabel(applyDjCeremonyStyleLabels(fields, services), services),
  )
  const sections = applyRemovedSections(visibleSections(services, fields, couple.genderNeutral, gigType), fields)
  return answeredProgress(sections, fields, services.knownVenue, isWeddingGig(gigType))
}

/** Collapsed-card bubble. 0 red, 1–50 yellow, 51–99 orange, 100 green. */
export type CompletionTone = 'zero' | 'low' | 'mid' | 'done'

export function completionTone(percent: number): CompletionTone {
  if (percent <= 0) return 'zero'
  if (percent <= 50) return 'low'
  if (percent < 100) return 'mid'
  return 'done'
}
