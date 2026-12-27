import type { NotebookPatch } from './api'
import { commitCoupleNames } from './coupleNames'
import { normalizeBookingTasks, paysForTeam } from './gig'
import { canonicalPayMap } from './payKey'
import type { BookingStage, PipelineCouple } from './types'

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

/**
 * True when the open card differs from the last confirmed save.
 * Includes booking-task checkboxes and other immediate fields, not only deferred text.
 */
export function cardHasUnsavedChanges(saved: PipelineCouple, current: PipelineCouple): boolean {
  return hasEdits(cardSavePatch(saved, current))
}

/** Save stays clickable whenever leaving would warn about unsaved changes, unless a save is in flight. */
export function cardSaveDisabled(args: { readOnly: boolean; unsaved: boolean; saving: boolean }): boolean {
  return args.readOnly || args.saving || !args.unsaved
}

/** Same unsaved flag the Save button uses. */
export function cardWarnsOnLeave(unsaved: boolean): boolean {
  return unsaved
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

function sameTasks(left: Record<string, boolean> | undefined, right: Record<string, boolean> | undefined): boolean {
  const a = normalizeBookingTasks(left)
  const b = normalizeBookingTasks(right)
  const names = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const name of names) {
    if (!!a[name] !== !!b[name]) return false
  }
  return true
}

function textOf(couple: PipelineCouple, key: (typeof TEXT_KEYS)[number]): string {
  return String(couple[key] ?? '')
}

/** Immediate checkbox-style fields plus deferred text, for the next save after a rebase. */
export function cardSavePatch(saved: PipelineCouple, current: PipelineCouple): NotebookPatch {
  const patch = deferredEdits(saved, current)
  if (saved.bookingStatus !== current.bookingStatus) patch.bookingStatus = current.bookingStatus as BookingStage
  if ((saved.lockOverride ?? '') !== (current.lockOverride ?? '')) patch.lockOverride = current.lockOverride ?? ''
  if (!!saved.retainerPaid !== !!current.retainerPaid) patch.retainerPaid = current.retainerPaid
  if (!!saved.balancePaid !== !!current.balancePaid) patch.balancePaid = current.balancePaid
  if (!!saved.pskPaid !== !!current.pskPaid) patch.pskPaid = current.pskPaid
  if (!!saved.totalPaid !== !!current.totalPaid) patch.totalPaid = current.totalPaid
  if (
    saved.services.live !== current.services.live ||
    saved.services.dj !== current.services.dj ||
    saved.services.photobooth !== current.services.photobooth
  ) {
    patch.services = { ...current.services }
  }
  if (!sameTasks(saved.bookingTasks, current.bookingTasks)) patch.bookingTasks = normalizeBookingTasks(current.bookingTasks)
  if (!!saved.attendant.paid !== !!current.attendant.paid || patch.attendant) {
    patch.attendant = {
      ...current.attendant,
      name: current.attendant.name.trim(),
      pay: current.attendant.pay.trim(),
    }
  }
  const savedPay = paysForTeam(saved.team, saved.teamPay)
  const currentPay = paysForTeam(current.team, current.teamPay)
  if (JSON.stringify(savedPay) !== JSON.stringify(currentPay)) patch.teamPay = currentPay
  return patch
}

function mergeTasks(
  saved: Record<string, boolean>,
  local: Record<string, boolean>,
  latest: Record<string, boolean>,
): { tasks: Record<string, boolean>; conflict: boolean } {
  const base = normalizeBookingTasks(saved)
  const mine = normalizeBookingTasks(local)
  const sheet = normalizeBookingTasks(latest)
  const names = new Set([...Object.keys(base), ...Object.keys(mine), ...Object.keys(sheet)])
  const tasks: Record<string, boolean> = { ...sheet }
  let conflict = false
  for (const name of names) {
    const userChanged = !!mine[name] !== !!base[name]
    const sheetChanged = !!sheet[name] !== !!base[name]
    if (userChanged && sheetChanged && !!mine[name] !== !!sheet[name]) conflict = true
    if (userChanged) tasks[name] = !!mine[name]
  }
  return { tasks, conflict }
}

/**
 * Put in-progress local edits on top of a newer sheet copy.
 * A real conflict is when the sheet and the card both changed the same field to different values.
 */
export function rebaseLocalCard(
  saved: PipelineCouple,
  local: PipelineCouple,
  latest: PipelineCouple,
): { couple: PipelineCouple; conflict: boolean } {
  let conflict = false
  const next: PipelineCouple = {
    ...latest,
    photo: local.photo || latest.photo,
    photoKey: local.photoKey || latest.photoKey,
    fields: { ...(latest.fields ?? {}) },
    services: { ...latest.services },
    attendant: { ...latest.attendant },
    teamPay: { ...latest.teamPay },
    bookingTasks: { ...normalizeBookingTasks(latest.bookingTasks) },
  }

  for (const key of TEXT_KEYS) {
    const before = textOf(saved, key).trim()
    const mine = textOf(local, key)
    const sheet = textOf(latest, key)
    const userChanged = mine.trim() !== before
    const sheetChanged = sheet.trim() !== before
    if (userChanged && sheetChanged && mine.trim() !== sheet.trim()) conflict = true
    if (userChanged) (next as unknown as Record<string, unknown>)[key] = mine
  }

  for (const key of ['retainerPaid', 'balancePaid', 'pskPaid', 'totalPaid'] as const) {
    const userChanged = !!local[key] !== !!saved[key]
    const sheetChanged = !!latest[key] !== !!saved[key]
    if (userChanged && sheetChanged && !!local[key] !== !!latest[key]) conflict = true
    if (userChanged) next[key] = local[key]
  }

  if (local.bookingStatus !== saved.bookingStatus) {
    if (latest.bookingStatus !== saved.bookingStatus && latest.bookingStatus !== local.bookingStatus) conflict = true
    next.bookingStatus = local.bookingStatus
  }
  if ((local.lockOverride ?? '') !== (saved.lockOverride ?? '')) {
    if ((latest.lockOverride ?? '') !== (saved.lockOverride ?? '') && (latest.lockOverride ?? '') !== (local.lockOverride ?? '')) {
      conflict = true
    }
    next.lockOverride = local.lockOverride
  }

  for (const key of ['live', 'dj', 'photobooth'] as const) {
    const userChanged = local.services[key] !== saved.services[key]
    const sheetChanged = latest.services[key] !== saved.services[key]
    if (userChanged && sheetChanged && local.services[key] !== latest.services[key]) conflict = true
    if (userChanged) next.services[key] = local.services[key]
  }

  const tasks = mergeTasks(saved.bookingTasks, local.bookingTasks, latest.bookingTasks)
  next.bookingTasks = tasks.tasks
  if (tasks.conflict) conflict = true

  if (local.attendant.name.trim() !== saved.attendant.name.trim() || local.attendant.pay.trim() !== saved.attendant.pay.trim() || !!local.attendant.paid !== !!saved.attendant.paid) {
    const sheetMoved =
      latest.attendant.name.trim() !== saved.attendant.name.trim() ||
      latest.attendant.pay.trim() !== saved.attendant.pay.trim() ||
      !!latest.attendant.paid !== !!saved.attendant.paid
    const sameAsLocal =
      latest.attendant.name.trim() === local.attendant.name.trim() &&
      latest.attendant.pay.trim() === local.attendant.pay.trim() &&
      !!latest.attendant.paid === !!local.attendant.paid
    if (sheetMoved && !sameAsLocal) conflict = true
    next.attendant = { ...local.attendant }
  }

  const savedPay = JSON.stringify(paysForTeam(saved.team, saved.teamPay))
  const localPay = JSON.stringify(paysForTeam(local.team, local.teamPay))
  const latestPay = JSON.stringify(paysForTeam(latest.team, latest.teamPay))
  if (localPay !== savedPay) {
    if (latestPay !== savedPay && latestPay !== localPay) conflict = true
    next.teamPay = { ...local.teamPay }
  }

  const plannerFields = { ...(latest.fields ?? {}) }
  for (const key of PLANNER_KEYS) {
    const before = (saved.fields?.[key] ?? '').trim()
    const mine = local.fields?.[key] ?? ''
    const sheet = latest.fields?.[key] ?? ''
    const userChanged = mine.trim() !== before
    const sheetChanged = sheet.trim() !== before
    if (userChanged && sheetChanged && mine.trim() !== sheet.trim()) conflict = true
    if (userChanged) plannerFields[key] = mine
  }
  next.fields = { ...plannerFields, ...pickOtherFields(local.fields, latest.fields) }
  return { couple: next, conflict }
}

function pickOtherFields(
  local: Record<string, string> | undefined,
  latest: Record<string, string> | undefined,
): Record<string, string> {
  const next = { ...(latest ?? {}) }
  for (const [key, value] of Object.entries(local ?? {})) {
    if ((PLANNER_KEYS as readonly string[]).includes(key)) continue
    next[key] = value
  }
  return next
}

export function cardSaveLabel(
  saveState: 'idle' | 'saving' | 'saved' | 'error',
  unsaved: boolean,
  conflict: boolean,
): string {
  if (saveState === 'saving') return 'Saving…'
  if (!conflict && saveState === 'saved' && !unsaved) return 'Saved ✓'
  return 'Save'
}

export function cardSaveErrorText(reason: unknown): string {
  const text = reason instanceof Error ? reason.message.trim() : ''
  const detail = text || 'Could not save.'
  const sentence = /[.!?]$/.test(detail) ? detail : `${detail}.`
  return `${sentence} Tap Save to retry.`
}
