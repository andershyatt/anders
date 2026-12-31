import { coupleFirstNames } from './coupleNames'
import { formatBalanceDueDate, resolvedBalanceDue } from '../planner/balanceDue'
import type { PipelineCouple } from './types'

export const LEAD_STAGES = [
  'Inquiry',
  'Follow up',
  'Brochure sent',
  'Brochure submitted',
  'Contract sent',
  'Booked',
  'Completed',
  'Archive',
] as const

export type LeadStage = (typeof LEAD_STAGES)[number]

export const ACTIVE_LEAD_STAGES: LeadStage[] = [
  'Inquiry',
  'Follow up',
  'Brochure sent',
  'Brochure submitted',
  'Contract sent',
  'Booked',
  'Completed',
]

const STAGE_SET = new Set<string>(LEAD_STAGES)

/** Old Pipeline values. Booked and Completed stay as they are. */
export function leadStageOf(status: string): LeadStage {
  const text = status.trim()
  if (STAGE_SET.has(text)) return text as LeadStage
  if (text === 'Completed') return 'Completed'
  if (text === 'Booked') return 'Booked'
  return 'Inquiry'
}

export function isLeadStage(value: string): value is LeadStage {
  return STAGE_SET.has(value)
}

export function isBookedGig(status: string): boolean {
  const stage = leadStageOf(status)
  return stage === 'Booked' || stage === 'Completed'
}

export function coupleFacingStatus(status: string): 'Booked' | 'Not booked' | 'Completed' {
  const stage = leadStageOf(status)
  if (stage === 'Booked' || stage === 'Completed') return stage
  return 'Not booked'
}

export function nextLeadStage(stage: LeadStage): LeadStage | null {
  if (stage === 'Inquiry') return 'Follow up'
  if (stage === 'Follow up') return 'Brochure sent'
  if (stage === 'Brochure sent') return 'Brochure submitted'
  if (stage === 'Brochure submitted') return 'Contract sent'
  if (stage === 'Contract sent') return 'Booked'
  if (stage === 'Booked') return 'Completed'
  return null
}

export function nextStepFor(stage: LeadStage): string {
  if (stage === 'Inquiry') return 'Reply to the inquiry'
  if (stage === 'Follow up') return 'Send the brochure'
  if (stage === 'Brochure sent') return 'Wait for brochure selections'
  if (stage === 'Brochure submitted') return 'Review selections and send the contract'
  if (stage === 'Contract sent') return 'Signature and retainer'
  if (stage === 'Booked') return 'Planning call'
  if (stage === 'Completed') return 'Nothing open'
  return 'Kept out of the active pipeline'
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatLeadDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
  if (!match) return value.trim()
  const month = MONTHS[Number(match[2]) - 1] ?? match[2]
  return `${month} ${Number(match[3])}, ${match[1]}`
}

export function formatStageDay(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
  if (!match) return value.trim()
  const month = SHORT_MONTHS[Number(match[2]) - 1] ?? match[2]
  return `${month} ${Number(match[3])}`
}

export function coupleLabel(couple: Pick<PipelineCouple, 'names' | 'partnerName' | 'gigType'>): string {
  const stored = couple.names.trim()
  const wedding = couple.gigType !== 'Party' && couple.gigType !== 'Corporate'
  const names = wedding ? coupleFirstNames(stored) || stored : stored
  const partner = couple.partnerName?.trim() ?? ''
  if (!partner) return names
  const partnerFirst = wedding ? coupleFirstNames(partner) || partner : partner
  if (names.toLowerCase().includes(partnerFirst.toLowerCase())) return names
  if (names.includes('&')) return names
  return `${names} & ${partnerFirst}`
}

function packageLabel(couple: PipelineCouple): string {
  const parts = [
    couple.services.live ? 'Live' : '',
    couple.services.dj ? 'DJ' : '',
    couple.services.photobooth ? 'Photo booth' : '',
  ].filter(Boolean)
  return parts.join(' & ')
}

function money(value: string): string {
  const amount = Number(String(value).replace(/[$,]/g, '').trim())
  if (!value.trim() || !Number.isFinite(amount)) return ''
  return amount.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
}

/** Lines under the couple name, matching the approved stage-card preview. */
export function leadCardLines(couple: PipelineCouple): string[] {
  const stage = leadStageOf(couple.bookingStatus)
  const stageDay = formatStageDay(couple.stageDate ?? '')
  const source = couple.leadSource.trim()
  const venue = couple.venue.trim()
  const guests = couple.guestCount.trim()
  const pack = packageLabel(couple)
  const retainer = money(couple.retainer)
  const lines: string[] = []

  if (stage === 'Inquiry') {
    lines.push(couple.clientEmail.trim() ? 'Came in from the contact form' : 'New inquiry')
    if (source) lines.push(`Lead source: ${source}`)
    if (venue) lines.push(`Venue: ${venue}`)
    return lines
  }
  if (stage === 'Follow up') {
    if (stageDay) lines.push(`Last contact: ${stageDay}`)
    if (couple.privateNotes.trim()) lines.push(couple.privateNotes.trim().split('\n')[0] ?? '')
    if (source) lines.push(`Lead source: ${source}`)
    return lines.filter(Boolean)
  }
  if (stage === 'Brochure sent') {
    if (stageDay) lines.push(`Brochure sent ${stageDay}`)
    if (pack) lines.push(`Package: ${pack}`)
    if (guests) lines.push(`Guests: about ${guests}`)
    return lines
  }
  if (stage === 'Brochure submitted') {
    if (stageDay) lines.push(`Brochure submitted ${stageDay}`)
    if (pack) lines.push(`Package: ${pack}`)
    if (guests) lines.push(`Guests: about ${guests}`)
    return lines
  }
  if (stage === 'Contract sent') {
    if (stageDay) lines.push(`Contract sent ${stageDay}`)
    if (retainer) lines.push(`Retainer: ${retainer}, ${couple.retainerPaid ? 'paid' : 'unpaid'}`)
    lines.push(couple.bookingTasks['Contract signed & linked to card'] ? 'Contract signed' : 'Contract not signed')
    return lines
  }
  if (stage === 'Booked') {
    lines.push(couple.bookingTasks['Contract signed & linked to card'] || couple.contractLink.trim() ? 'Contract signed' : 'Booked')
    if (couple.retainerPaid) lines.push('Retainer paid')
    else if (retainer) lines.push(`Retainer: ${retainer}, unpaid`)
    if (couple.balancePaid && couple.retainerPaid) lines.push('Paid in full')
    else {
      const due = formatBalanceDueDate(
        resolvedBalanceDue(couple.balanceDueDate, couple.date, couple.eventType || couple.gigType),
      )
      lines.push(due ? `Balance due ${due}` : 'Balance due one month before')
    }
    return lines
  }
  if (stage === 'Completed') {
    lines.push('Event played')
    lines.push(couple.balancePaid && couple.retainerPaid ? 'Paid in full' : 'See booking details')
    return lines
  }
  lines.push('Not booked')
  if (couple.archiveReason?.trim()) lines.push(`Reason: ${couple.archiveReason.trim()}`)
  return lines
}

export function eventLine(couple: Pick<PipelineCouple, 'gigType' | 'eventType' | 'date'>): string {
  const kind = couple.gigType === 'Wedding' ? 'Wedding' : couple.eventType.trim() || couple.gigType
  const date = formatLeadDate(couple.date)
  return date ? `${kind} · ${date}` : kind
}

export function showsBrochureLink(stage: LeadStage): boolean {
  return stage === 'Inquiry' || stage === 'Follow up' || stage === 'Brochure sent' || stage === 'Brochure submitted'
}

/** CSS class for a stage filter, menu item, pill, or card badge. */
export function stageTone(stage: LeadStage): string {
  if (stage === 'Inquiry') return 'inquiry'
  if (stage === 'Follow up') return 'follow-up'
  if (stage === 'Brochure sent') return 'brochure-sent'
  if (stage === 'Brochure submitted') return 'brochure-submitted'
  if (stage === 'Contract sent') return 'contract-sent'
  if (stage === 'Booked') return 'booked'
  if (stage === 'Completed') return 'done'
  return 'archive'
}
