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
  if (status === 'signed') return 'Signed'
  if (status === 'ready') return 'Ready'
  return 'Pending'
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

/** Signed when the sheet task is ticked, or a contract file is on file and marked signed. */
export function contractIsSigned(contract: PlannerContract | null | undefined): boolean {
  if (!contract) return false
  if (contract.signed || contract.status === 'signed') return true
  return Boolean(contract.link) && contract.signed
}
