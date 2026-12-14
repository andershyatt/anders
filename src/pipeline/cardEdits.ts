import type { NotebookPatch } from './api'
import { paysForTeam } from './gig'
import type { PipelineCouple } from './types'

const TEXT_KEYS = [
  'names',
  'moreInfo',
  'date',
  'guestCount',
  'venue',
  'venueAddress',
  'startTime',
  'length',
  'leadSource',
  'lockDays',
  'contractLink',
  'dateBooked',
  'clientEmail',
  'clientPhone',
  'totalFee',
  'retainer',
  'balance',
  'boothStart',
  'boothEnd',
  'privateNotes',
  'team',
] as const

const PLANNER_KEYS = ['Notes', 'Songs to learn', 'Timeline'] as const

export function hasEdits(patch: NotebookPatch): boolean {
  return Object.keys(patch).length > 0
}

/** Text and other fields that wait for the Save button. Checkboxes are not included. */
export function deferredEdits(saved: PipelineCouple, current: PipelineCouple): NotebookPatch {
  const patch: NotebookPatch = {}
  for (const key of TEXT_KEYS) {
    const trim = key === 'contractLink' || key === 'clientEmail' || key === 'clientPhone'
    const next = trim ? (current[key] ?? '').trim() : (current[key] ?? '')
    if ((saved[key] ?? '') !== next) patch[key] = next
  }
  if (JSON.stringify(paysForTeam(saved.team, saved.teamPay)) !== JSON.stringify(paysForTeam(current.team, current.teamPay))) {
    patch.teamPay = current.teamPay
  }
  if (saved.attendant.name !== current.attendant.name || saved.attendant.pay !== current.attendant.pay) {
    patch.attendant = current.attendant
  }
  const plannerFields: Record<string, string> = {}
  for (const key of PLANNER_KEYS) {
    const before = saved.fields?.[key] ?? ''
    const after = current.fields?.[key] ?? ''
    if (before !== after) plannerFields[key] = after
  }
  if (Object.keys(plannerFields).length > 0) patch.plannerFields = plannerFields
  return patch
}

export function applyCardPatch(couple: PipelineCouple, patch: NotebookPatch): PipelineCouple {
  const { plannerFields, services, ...rest } = patch
  return {
    ...couple,
    ...rest,
    services: services
      ? {
          ...couple.services,
          live: services.live ?? couple.services.live,
          dj: services.dj ?? couple.services.dj,
          photobooth: services.photobooth ?? couple.services.photobooth,
        }
      : couple.services,
    fields: plannerFields ? { ...(couple.fields ?? {}), ...plannerFields } : couple.fields,
  }
}
