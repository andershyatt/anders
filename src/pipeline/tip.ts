/** Parse a Couples-sheet Tip value into a dollar amount. Blank or invalid is 0. */
export function tipAmount(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const raw = typeof value === 'string' ? value : ''
  const amount = Number(raw.replace(/[$,]/g, '').trim())
  return Number.isFinite(amount) ? amount : 0
}

/** Currency text for a paid tip. Empty when the tip is missing or not greater than 0. */
export function formatTip(value: unknown): string {
  const amount = tipAmount(value)
  if (amount <= 0) return ''
  return amount.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

export function tipText(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return typeof value === 'string' ? value.trim() : ''
}
