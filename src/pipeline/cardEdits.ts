import type { NotebookPatch } from './api'
import { commitCoupleNames } from './coupleNames'
import { paysForTeam } from './gig'
import { canonicalPayMap } from './payKey'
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
  'partnerName',
  'clientFullName',
  'partnerFullName',
  'archiveReason',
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
    const before = String(saved[key] ?? '').trim()
    let after = String(current[key] ?? '').trim()
    if (key === 'names' && current.gigType === 'Wedding' && before !== after) after = commitCoupleNames(after)
    if (before !== after) patch[key] = after
  }
  const beforePay = paysForTeam(saved.team, saved.teamPay)
  const afterPay = paysForTeam(current.team, current.teamPay)
  if (JSON.stringify(beforePay) !== JSON.stringify(afterPay)) patch.teamPay = afterPay
  const beforeName = saved.attendant.name.trim()
  const afterName = current.attendant.name.trim()
  const beforePayAmount = saved.attendant.pay.trim()
  const afterPayAmount = current.attendant.pay.trim()
  if (beforeName !== afterName || beforePayAmount !== afterPayAmount) {
    patch.attendant = { ...current.attendant, name: afterName, pay: afterPayAmount }
  }
  const plannerFields: Record<string, string> = {}
  for (const key of PLANNER_KEYS) {
    const before = (saved.fields?.[key] ?? '').trim()
    const after = (current.fields?.[key] ?? '').trim()
    if (before !== after) plannerFields[key] = after
  }
  if (Object.keys(plannerFields).length > 0) patch.plannerFields = plannerFields
  return patch
}

/** The server values this card last loaded, for the fields in this save. */
export function withBase(saved: PipelineCouple, patch: NotebookPatch): NotebookPatch {
  const base: Record<string, unknown> = {}
  const record = saved as unknown as Record<string, unknown>
  for (const key of Object.keys(patch)) {
    if (key === 'base') continue
    if (key === 'plannerFields') {
      const fields: Record<string, string> = {}
      for (const name of Object.keys(patch.plannerFields ?? {})) fields[name] = saved.fields?.[name] ?? ''
      base.plannerFields = fields
      continue
    }
    if (key === 'teamPay') {
      base.teamPay = canonicalPayMap(saved.teamPay)
      continue
    }
    if (key === 'services') {
      const services: Record<string, boolean> = {}
      for (const name of Object.keys(patch.services ?? {})) {
        services[name] = Boolean(saved.services[name as keyof PipelineCouple['services']])
      }
      base.services = services
      continue
    }
    if (key === 'attendant') {
      base.attendant = saved.attendant
      continue
    }
    if (key === 'bookingTasks') {
      base.bookingTasks = saved.bookingTasks
      continue
    }
    if (key in record) base[key] = record[key]
  }
  return { ...patch, base }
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
