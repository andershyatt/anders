export interface PayRow {
  pay: string
  added: boolean
  paid: boolean
}

const EMPTY_PAY: PayRow = { pay: '', added: false, paid: false }

/** Strip trailing "(...)" groups, then trim. "Ryann Lynch (violin, vocals) (booked 5-7 PM)" becomes "Ryann Lynch". */
export function barePayName(name: string): string {
  let text = name.trim()
  let next = text.replace(/\s*\([^()]*\)\s*$/, '').trim()
  while (next !== text) {
    text = next
    next = text.replace(/\s*\([^()]*\)\s*$/, '').trim()
  }
  return text
}

/** Bare name, trimmed, compared without case. */
export function payKey(name: string): string {
  return barePayName(name).toLowerCase()
}

function payRow(row: PayRow | undefined): PayRow {
  return {
    pay: String(row?.pay ?? ''),
    added: row?.added === true,
    paid: row?.paid === true,
  }
}

/** Read a person's pay whether the sheet key is the bare name or the full Team line. Prefer the bare key when both exist. */
export function payForName(saved: Record<string, PayRow> | undefined, name: string): PayRow {
  const key = payKey(name)
  if (!key) return { ...EMPTY_PAY }
  let fallback: PayRow | null = null
  for (const [stored, row] of Object.entries(saved ?? {})) {
    if (payKey(stored) !== key) continue
    if (stored.trim().toLowerCase() === key) return payRow(row)
    fallback = payRow(row)
  }
  return fallback ?? { ...EMPTY_PAY }
}

/** Write pay under the bare name and drop any full-line key for that same person. */
export function canonicalPayMap(saved: Record<string, PayRow> | undefined): Record<string, PayRow> {
  const chosen = new Map<string, { label: string; row: PayRow; score: number }>()
  for (const [stored, row] of Object.entries(saved ?? {})) {
    const label = barePayName(stored)
    const key = payKey(stored)
    if (!label || !key) continue
    const score = stored.trim().toLowerCase() === key ? 2 : 1
    const existing = chosen.get(key)
    if (existing && existing.score > score) continue
    chosen.set(key, { label, score, row: payRow(row) })
  }
  const next: Record<string, PayRow> = {}
  for (const item of chosen.values()) next[item.label] = item.row
  return next
}
