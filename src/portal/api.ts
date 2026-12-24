import { fetchScript } from '../planner/scriptFetch'
import { loadPlanner, type PlannerPayment } from '../planner/api'
import { contractStatusOf, safeContractUrl, songHighlights, songListCounts, timelineLines, type ContractStatus, type SongHighlight, type SongListCount } from './summary'

export interface PortalPayment {
  total: string
  retainer: string
  balance: string
  retainerPaid: boolean
  balancePaid: boolean
  balanceDueDate: string
}

export interface PortalView {
  token: string
  names: string
  date: string
  venue: string
  eventType: string
  bookingStatus: string
  contractStatus: ContractStatus
  contractLink: string
  payment: PortalPayment | null
  timeline: string[]
  timelinePdf: { name: string; url: string } | null
  songs: SongHighlight[]
  songLists: SongListCount[]
  contractPendingBackend: boolean
}

export type PortalLoadResult = { ok: true; portal: PortalView } | { ok: false; error: string }

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function text(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

function parsePayment(value: unknown): PortalPayment | null {
  const record = asRecord(value)
  if (!record) return null
  return {
    total: text(record.total),
    retainer: text(record.retainer),
    balance: text(record.balance),
    retainerPaid: record.retainerPaid === true,
    balancePaid: record.balancePaid === true,
    balanceDueDate: text(record.balanceDueDate),
  }
}

function parseNamedFile(value: unknown): { name: string; url: string } | null {
  const record = asRecord(value)
  if (!record) return null
  const name = text(record.name)
  const url = text(record.url)
  if (!name && !url) return null
  return { name: name || 'Timeline.pdf', url }
}

function coupleFacingStatus(value: unknown): string {
  const status = text(value)
  if (status === 'Booked' || status === 'Completed') return status
  if (status === 'Not yet booked' || status === 'Not booked') return 'Not booked'
  return status ? 'Not booked' : ''
}

function viewFromFields(
  token: string,
  couple: Record<string, unknown>,
  fields: Record<string, unknown>,
  extras: {
    eventType: string
    bookingStatus: string
    contractStatus: ContractStatus
    contractLink: string
    payment: PortalPayment | null
    timelinePdf: { name: string; url: string } | null
    contractPendingBackend: boolean
  },
): PortalView {
  return {
    token,
    names: text(couple.names),
    date: text(couple.date),
    venue: text(couple.venue),
    eventType: extras.eventType,
    bookingStatus: extras.bookingStatus,
    contractStatus: extras.contractStatus,
    contractLink: extras.contractLink,
    payment: extras.payment,
    timeline: timelineLines(text(fields.Timeline) || text(fields.timeline)),
    timelinePdf: extras.timelinePdf,
    songs: songHighlights(fields),
    songLists: songListCounts(fields),
    contractPendingBackend: extras.contractPendingBackend,
  }
}

export function parsePortalLoad(value: unknown, token: string): PortalLoadResult | null {
  const record = asRecord(value)
  if (!record || typeof record.ok !== 'boolean') return null
  if (!record.ok) {
    return { ok: false, error: typeof record.error === 'string' ? record.error : 'server_error' }
  }
  const couple = asRecord(record.couple) ?? {}
  const fields = asRecord(record.fields) ?? {}
  const contract = asRecord(record.contract) ?? {}
  const link = safeContractUrl(text(contract.link) || text(record.contractLink))
  const signed = contract.signed === true || text(contract.status) === 'signed'
  const statusRaw = text(contract.status)
  const contractStatus: ContractStatus =
    statusRaw === 'signed' || statusRaw === 'ready' || statusRaw === 'pending'
      ? statusRaw
      : contractStatusOf(signed, link)
  return {
    ok: true,
    portal: viewFromFields(token, couple, fields, {
      eventType: text(record.eventType) || text(couple.eventType),
      bookingStatus: coupleFacingStatus(record.bookingStatus),
      contractStatus,
      contractLink: link,
      payment: parsePayment(record.payment),
      timelinePdf: parseNamedFile(record.timelinePdf),
      contractPendingBackend: false,
    }),
  }
}

function paymentFromPlanner(payment: PlannerPayment | null): PortalPayment | null {
  if (!payment) return null
  return {
    total: payment.total,
    retainer: payment.retainer,
    balance: payment.balance,
    retainerPaid: payment.retainerPaid,
    balancePaid: payment.balancePaid,
    balanceDueDate: payment.balanceDueDate ?? '',
  }
}

async function readJson(response: Response): Promise<unknown | null> {
  const raw = (await response.text()).trim()
  if (!raw.startsWith('{') && !raw.startsWith('[')) return null
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return null
  }
}

/** Fallback when the live script does not yet know portalLoad. Uses the couple planner load only. */
async function loadFromPlanner(token: string): Promise<PortalLoadResult> {
  const result = await loadPlanner(token)
  if (!result.ok) return result
  const fields = asRecord(result.fields) ?? {}
  return {
    ok: true,
    portal: viewFromFields(
      token,
      { names: result.couple.names, date: result.couple.date, venue: result.couple.venue },
      fields,
      {
        eventType: result.basics?.eventType ?? '',
        bookingStatus: coupleFacingStatus(result.bookingStatus),
        contractStatus: 'pending',
        contractLink: '',
        payment: paymentFromPlanner(result.payment),
        timelinePdf: result.timelinePdf,
        contractPendingBackend: true,
      },
    ),
  }
}

export async function loadPortal(token: string): Promise<PortalLoadResult> {
  try {
    const response = await fetchScript({ action: 'portalLoad', c: token })
    const parsed = parsePortalLoad(await readJson(response), token)
    if (parsed?.ok) return parsed
    if (parsed && !parsed.ok && parsed.error === 'invalid_token') return parsed
    if (parsed && !parsed.ok && parsed.error !== 'unknown_action') {
      if (parsed.error === 'server_error') return loadFromPlanner(token)
      return parsed
    }
    return loadFromPlanner(token)
  } catch {
    return loadFromPlanner(token)
  }
}
