import type { PipelineCouple } from './types'
import { ensureCouple, paysForTeam } from './gig'

const KEY = 'anders-pipeline-list'

export function readPipelineCache(): PipelineCouple[] | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return null
    return parsed.filter((item): item is PipelineCouple => {
      return Boolean(item && typeof item === 'object' && typeof (item as PipelineCouple).token === 'string')
    }).map((item) => ensureCouple({ ...item, photo: '' }))
  } catch {
    return null
  }
}

export function writePipelineCache(couples: PipelineCouple[]) {
  const slim = couples.map((couple) => ({ ...couple, photo: '' }))
  try {
    localStorage.setItem(KEY, JSON.stringify(slim))
  } catch {
    /* Ignore a full cache. Photos live in the shared IndexedDB cache. */
  }
}

export function clearPipelineCache() {
  localStorage.removeItem(KEY)
}

export function coupleLocallyEdited(local: PipelineCouple, baseline: PipelineCouple): boolean {
  return notebookSignature(local) !== notebookSignature(baseline)
}

/** Keep in-progress card edits when a background list refresh arrives. */
export function mergeFreshCouples(
  fresh: PipelineCouple[],
  current: PipelineCouple[],
  baseline: PipelineCouple[],
  keepLocal?: (token: string, local: PipelineCouple, saved: PipelineCouple | undefined) => boolean,
): PipelineCouple[] {
  return fresh.map((item) => {
    const local = current.find((couple) => couple.token === item.token)
    const saved = baseline.find((couple) => couple.token === item.token)
    const keep = local
      ? keepLocal
        ? keepLocal(item.token, local, saved)
        : Boolean(saved && coupleLocallyEdited(local, saved))
      : false
    if (!local || !keep) return item
    return {
      ...item,
      ...local,
      photo: item.photo || local.photo,
      photoKey: item.photoKey,
      fields: { ...item.fields, ...local.fields },
    }
  })
}

function notebookSignature(couple: PipelineCouple): string {
  return JSON.stringify({
    team: couple.team,
    privateNotes: couple.privateNotes ?? '',
    bookingStatus: couple.bookingStatus,
    partnerName: couple.partnerName ?? '',
    clientFullName: couple.clientFullName ?? '',
    partnerFullName: couple.partnerFullName ?? '',
    stageDate: couple.stageDate ?? '',
    archiveReason: couple.archiveReason ?? '',
    services: couple.services,
    lockOverride: couple.lockOverride ?? '',
    names: couple.names,
    moreInfo: couple.moreInfo,
    leadSource: couple.leadSource,
    lockDays: couple.lockDays,
    contractLink: couple.contractLink ?? '',
    dateBooked: couple.dateBooked ?? '',
    clientEmail: couple.clientEmail ?? '',
    clientPhone: couple.clientPhone ?? '',
    startTime: couple.startTime,
    length: couple.length,
    guestCount: couple.guestCount,
    date: couple.date,
    venue: couple.venue,
    venueAddress: couple.venueAddress,
    totalFee: couple.totalFee,
    totalPaid: couple.totalPaid,
    retainer: couple.retainer,
    retainerPaid: couple.retainerPaid,
    balance: couple.balance,
    balancePaid: couple.balancePaid,
    teamPay: paysForTeam(couple.team, couple.teamPay),
    boothStart: couple.boothStart,
    boothEnd: couple.boothEnd,
    attendant: couple.attendant,
    pskPaid: couple.pskPaid,
    bookingTasks: couple.bookingTasks,
    notes: couple.fields?.Notes ?? '',
    songs: couple.fields?.['Songs to learn'] ?? '',
    timeline: couple.fields?.Timeline ?? '',
  })
}
