import { formatCoupleDate } from './format'

/** One calendar month before a YYYY-MM-DD date. Used only to describe the wedding rule. */
export function oneMonthBefore(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) return ''
  const year = Number(match[1])
  const monthIndex = Number(match[2]) - 1
  const day = Number(match[3])
  const previous = new Date(year, monthIndex - 1, 1)
  const lastDay = new Date(previous.getFullYear(), previous.getMonth() + 1, 0).getDate()
  const due = new Date(previous.getFullYear(), previous.getMonth(), Math.min(day, lastDay))
  const month = String(due.getMonth() + 1).padStart(2, '0')
  const dayText = String(due.getDate()).padStart(2, '0')
  return `${due.getFullYear()}-${month}-${dayText}`
}

/**
 * Balance due line for the planner.
 * A stored sheet date is shown as-is. A missing date is not invented or saved.
 */
export function balanceDueValue(
  amount: string,
  storedDueDate: string | undefined,
  wedding: boolean,
): string {
  const stored = storedDueDate?.trim() ?? ''
  if (stored) return `${amount} · due ${formatCoupleDate(stored)}`
  if (wedding) return `${amount} · due one month before the wedding`
  return amount
}
