import type { GigType } from '../planner/gigType'
import { leadStageOf, type LeadStage } from './leadStage'

export interface BookedServices {
  live: boolean
  dj: boolean
  photobooth: boolean
}

export interface PerformerPay {
  pay: string
  added: boolean
  paid: boolean
}

export interface BoothAttendant {
  name: string
  pay: string
  paid: boolean
}

export interface PipelineCouple {
  token: string
  names: string
  date: string
  venue: string
  venueAddress: string
  eventType: string
  gigType: GigType
  moreInfo: string
  leadSource: string
  /** Contact-form "Who referred you?". Read-only on the Pipeline card. */
  referredBy?: string
  /** First brochure open. ET wall time, ISO, or a Sheets serial. Read-only on the Pipeline card. */
  brochureOpened?: string
  /** Couples-sheet Tip, in dollars. Read-only on the Pipeline card. */
  tip?: string
  /** Blank uses 7 days for weddings and 3 for party or corporate. */
  lockDays: string
  contractLink: string
  /** yyyy-mm-dd. Blank until Anders records when the gig was booked. */
  dateBooked: string
  clientEmail: string
  clientPhone: string
  startTime: string
  length: string
  guestCount: string
  services: BookedServices
  team: string
  /** Anders-only note. Absent from couple-facing planner payloads. */
  privateNotes: string
  bookingStatus: string
  genderNeutral: boolean
  knownVenue: boolean
  photo: string
  /** Drive file id (or other cheap source key) for the couple photo. Absent on an older backend. */
  photoKey?: string
  totalFee: string
  totalPaid: boolean
  retainer: string
  retainerPaid: boolean
  balance: string
  balancePaid: boolean
  /** Contract balance due date, yyyy-mm-dd or "Upon signing". */
  balanceDueDate?: string
  teamPay: Record<string, PerformerPay>
  boothStart: string
  boothEnd: string
  attendant: BoothAttendant
  pskPaid: boolean
  bookingTasks: Record<string, boolean>
  /** Planner answers, when the admin list includes them. Omitted on an older backend. */
  fields?: Record<string, string>
  /** Couples-sheet stamp. Empty until Apps Script records it. */
  lastUpdated?: string
  updatedBy?: '' | 'Anders' | 'couple'
  /** Short planner slug, such as 060127MikeSarahPlanner. */
  slug?: string
  /** Sections changed on the last save, such as "Ceremony › Processional". */
  lastSections?: string
  /** Blank follows the per-gig lock. Unlocked keeps the planner open. */
  lockOverride?: '' | 'Unlocked'
  partnerName?: string
  /** Full name of the first partner. Pipeline only; never sent to the couple planner. */
  clientFullName?: string
  /** Full name of the second partner. Pipeline only; never sent to the couple planner. */
  partnerFullName?: string
  /** yyyy-mm-dd. Day the card last changed stage. */
  stageDate?: string
  archiveReason?: string
}

export const EMPTY_ATTENDANT: BoothAttendant = { name: '', pay: '', paid: false }

export interface PipelineDetail extends PipelineCouple {
  fields: Record<string, string>
}

export type BookingStage = LeadStage

/** Sheet rows saved before lead stages still say "Not booked" or "Not yet booked". */
export function stageOf(status: string): BookingStage {
  return leadStageOf(status)
}
