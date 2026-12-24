export type PlannerContractStatus = 'signed' | 'ready' | 'pending'

/** Read-only Couples-sheet contract. Absent on an older load. Never part of a planner save. */
export interface PlannerContract {
  status: PlannerContractStatus
  signed: boolean
  link: string
}

/** http(s) contract address only. Other text stays hidden. */
export function safeContractUrl(value: string): string {
  const text = value.trim()
  if (!text || /\s/.test(text)) return ''
  if (/^https?:\/\//i.test(text)) return text
  if (/^[a-z0-9.-]+\.[a-z]{2,}([/?#].*)?$/i.test(text)) return `https://${text}`
  return ''
}

export function contractStatusOf(signed: boolean, link: string): PlannerContractStatus {
  if (signed) return 'signed'
  if (safeContractUrl(link)) return 'ready'
  return 'pending'
}

export function contractStatusCopy(status: PlannerContractStatus): string {
  if (status === 'signed') return 'Your contract is signed.'
  if (status === 'ready') return 'Your contract is ready for you to review.'
  return 'We will add your contract here when it is ready.'
}

export function parsePlannerContract(value: unknown): PlannerContract | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const record = value as Record<string, unknown>
  const link = safeContractUrl(typeof record.link === 'string' ? record.link : '')
  const signed = record.signed === true || record.status === 'signed'
  const statusRaw = typeof record.status === 'string' ? record.status.trim() : ''
  const status: PlannerContractStatus =
    statusRaw === 'signed' || statusRaw === 'ready' || statusRaw === 'pending'
      ? statusRaw
      : contractStatusOf(signed, link)
  return { status, signed: status === 'signed' || signed, link }
}
