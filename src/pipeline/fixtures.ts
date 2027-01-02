import heroPhoto from '../assets/images/duo-ben-01.jpg'
import type { GigType } from '../planner/gigType'
import type { PipelineCouple } from './types'
import { EMPTY_ATTENDANT } from './types'
import { etTodayIso, type PipelineReminder } from './reminders'

function soonIso(daysAhead: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysAhead)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function couple(partial: Partial<PipelineCouple> & Pick<PipelineCouple, 'token' | 'names' | 'gigType'>): PipelineCouple {
  return {
    date: '2027-06-12',
    venue: 'The Example Barn',
    venueAddress: '100 Example Road',
    eventType: partial.gigType === 'Corporate' ? 'Corporate Event' : partial.gigType,
    moreInfo: '',
    leadSource: '',
    lockDays: partial.gigType === 'Wedding' ? '7' : '3',
    contractLink: '',
    dateBooked: '',
    clientEmail: '',
    clientPhone: '',
    startTime: '4:00 PM',
    length: '5 hours',
    guestCount: '120',
    services: { live: true, dj: partial.gigType === 'Wedding', photobooth: false },
    team: '',
    privateNotes: '',
    bookingStatus: 'Booked',
    genderNeutral: false,
    knownVenue: true,
    photo: '',
    totalFee: '',
    totalPaid: false,
    retainer: '',
    retainerPaid: false,
    balance: '',
    balancePaid: false,
    teamPay: {},
    boothStart: '',
    boothEnd: '',
    attendant: { ...EMPTY_ATTENDANT },
    pskPaid: false,
    bookingTasks: {},
    fields: {},
    slug: '',
    lockOverride: '',
    partnerName: '',
    clientFullName: '',
    partnerFullName: '',
    stageDate: '',
    archiveReason: '',
    ...partial,
  }
}

export const FIXTURE_SOURCES = ['Website', 'Referral', 'PSK (Pat & Sean Kelly)', 'Instagram']

export const FIXTURE_COUPLES: PipelineCouple[] = [
  couple({
    token: 'wedding-preview',
    names: 'Avery & Jordan',
    clientFullName: 'Avery Collins',
    partnerFullName: 'Jordan Hale',
    partnerName: 'Jordan Hale',
    gigType: 'Wedding',
    photo: heroPhoto,
    date: '2027-05-15',
    balanceDueDate: '2027-04-15',
    bookingStatus: 'Booked',
    leadSource: 'PSK (Pat & Sean Kelly)',
    referredBy: 'Pat & Sean Kelly',
    brochureOpened: '2026-12-31 14:15',
    tip: '75',
    services: { live: true, dj: true, photobooth: true },
    team: 'Anders\nBen\nPhoto booth attendant',
    contractLink: 'https://example.com/contracts/jordan-sam',
    dateBooked: '2026-11-02',
    clientEmail: 'jordan@example.com',
    clientPhone: '215-555-0100',
    teamPay: {
      'Anders Hyatt': { pay: '350', added: true, paid: false },
      'Ben Solis': { pay: '300', added: false, paid: false },
      'Riley Chen': { pay: '200', added: true, paid: true },
    },
    totalFee: '3200',
    retainer: '1000',
    balance: '2200',
    totalPaid: false,
    retainerPaid: true,
    boothStart: '4:30 PM',
    boothEnd: '10:00 PM',
    attendant: { name: 'Casey', pay: '0', paid: false },
    bookingTasks: {
      'Contract signed': true,
      'Retainer received': true,
      'Date added to the calendar': true,
    },
    privateNotes: 'Parents are hosting the rehearsal.\nAsk about the sparkler exit timing.\nAunt is bringing a surprise slideshow.\nPlanning call notes (Dec 31, 2026): https://docs.google.com/document/d/1tCecg5vaC14mgqsg5nxFF09EpWR-5quULG9RhECNZzY/edit',
    slug: '051527JordanSamPlanner',
    fields: {
      Notes: 'Please keep the cocktail hour acoustic.',
      'Songs to learn': 'Learn live: Our Song - Taylor Swift',
      Timeline: '4:00 Ceremony\n5:00 Cocktail hour\n6:00 Reception',
      'Wedding party processional song': 'Perfect – Ed Sheeran',
      'Wedding party processional style (instrumental/vocals)': 'Live - vocals, Full',
      'Bridal processional song': 'A Thousand Years – Christina Perri',
      'Bridal processional style': 'Live - instrumental, Shortened',
      "Couple's first dance song": "What's up – 4 Non Blondes",
      'First dance format (live/DJ, full/shortened)': 'Live, Full',
      'Father/daughter dance song': 'My Girl – The Temptations',
      'Father/daughter format': 'DJ, Shortened',
      'Photo Booth: Backdrop': 'Hedge',
      'Photo Booth: Template': '4x6 - single photo - landscape - option for text/logo overlay',
      'Photo Booth: Personalization': 'Jordan & Sam · May 15, 2027',
      'Photo Booth: Props': 'Wedding Set #1',
      'Crowd party rating': '8',
      'How late is the photographer scheduled?': 'Through the sparkler exit',
      Photographer: 'Northlight Photo',
      'Wedding website': 'averyjordan.example.com',
      'Cocktail hour songs': JSON.stringify([
        { title: 'Lovely Day', artist: 'Bill Withers', artwork: '', mustPlay: true, note: '' },
        { title: 'September', artist: 'Earth, Wind & Fire', artwork: '', mustPlay: false, note: '' },
      ]),
      'Dinner songs': JSON.stringify([{ title: 'The Way You Look Tonight', artist: 'Frank Sinatra', artwork: '', mustPlay: false, note: '' }]),
      'Open dancing songs': JSON.stringify([
        { title: 'September', artist: 'Earth, Wind & Fire', artwork: '', mustPlay: true, note: '' },
        { title: 'Dancing Queen', artist: 'ABBA', artwork: '', mustPlay: false, note: '' },
        { title: 'I Wanna Dance with Somebody', artist: 'Whitney Houston', artwork: '', mustPlay: false, note: '' },
      ]),
      'Private last dance wanted': 'Yes',
      'Private last dance': 'God Only Knows – The Beach Boys',
      'Private last dance format': "DJ, Full",
    },
  }),
  couple({
    token: 'party-preview',
    names: 'Avery',
    clientFullName: 'Avery Chen',
    gigType: 'Party' as GigType,
    eventType: 'Party',
    date: '2027-08-02',
    bookingStatus: 'Inquiry',
    moreInfo: '40th birthday',
    leadSource: 'Instagram',
    services: { live: true, dj: false, photobooth: false },
    team: 'Anders Hyatt',
    guestCount: '40',
    lockDays: '3',
    fields: {
      Notes: 'Backyard, neighbors are close.',
      Timeline: '6:00 Guests arrive\n9:00 Cake',
    },
  }),
  couple({
    token: 'dj-emcee',
    names: 'Alexandra & Elijah',
    gigType: 'Wedding',
    date: soonIso(3),
    bookingStatus: 'Booked',
    services: { live: false, dj: true, photobooth: false },
    team: 'Anders Hyatt (DJ, emcee)',
    leadSource: 'Website',
  }),
  couple({
    token: 'corporate-preview',
    names: 'Northwind',
    clientFullName: 'Northwind',
    gigType: 'Corporate',
    eventType: 'Corporate Event',
    date: '2027-09-18',
    bookingStatus: 'Booked',
    moreInfo: 'Annual client dinner',
    leadSource: 'T',
    services: { live: true, dj: false, photobooth: true },
    team: 'Anders Hyatt\nBen Solis',
    venue: 'The Franklin Institute',
    boothStart: '5:00 PM',
    boothEnd: '8:00 PM',
    fields: {
      'Event music notes': 'Upbeat but not a dance party.',
      'Photo Booth: Backdrop': 'Brilliant white',
      'Photo Booth: Template': '2x6 - three photo strip - square images - small space for text/logo',
      'Photo Booth: Personalization': 'Northwind 2027',
      'Photo Booth: Props': 'Party Set #1',
    },
  }),
  couple({
    token: 'lead-inquiry',
    names: 'Jordan & Sam',
    gigType: 'Wedding',
    date: '2027-06-12',
    venue: 'HollyHedge Estate',
    bookingStatus: 'Inquiry',
    leadSource: 'The Knot',
    clientEmail: 'jordan.sam@example.com',
    clientPhone: '(215) 555-0142',
    stageDate: '2026-12-20',
    guestCount: '',
    services: { live: false, dj: false, photobooth: false },
  }),
  couple({
    token: 'lead-followup',
    names: 'Alex & Riley',
    gigType: 'Wedding',
    date: '2027-07-17',
    venue: 'The Example Barn',
    bookingStatus: 'Follow up',
    leadSource: 'Venue referral',
    referredBy: 'Jamie at HollyHedge',
    brochureOpened: '2026-12-30T19:15:00.000Z',
    clientEmail: 'alex.riley@example.com',
    stageDate: '2026-12-20',
    privateNotes: 'Consultation call booked',
    guestCount: '',
    services: { live: false, dj: false, photobooth: false },
  }),
  couple({
    token: 'lead-brochure',
    names: 'Morgan & Casey',
    gigType: 'Wedding',
    date: '2027-08-21',
    bookingStatus: 'Brochure sent',
    leadSource: 'Website',
    brochureOpened: '46387.80208333333',
    clientEmail: 'morgan.casey@example.com',
    stageDate: '2026-12-18',
    guestCount: '120',
    services: { live: true, dj: true, photobooth: false },
  }),
  couple({
    token: 'lead-brochure-submitted',
    names: 'Riley & Quinn',
    gigType: 'Wedding',
    date: '2027-08-28',
    venue: 'The Example Barn',
    bookingStatus: 'Brochure submitted',
    leadSource: 'Website',
    clientEmail: 'riley.quinn@example.com',
    stageDate: '2026-12-22',
    guestCount: '125',
    services: { live: true, dj: true, photobooth: false },
  }),
  couple({
    token: 'lead-contract',
    names: 'Taylor & Quinn',
    gigType: 'Wedding',
    date: '2027-09-11',
    bookingStatus: 'Contract sent',
    leadSource: 'Website',
    clientEmail: 'taylor.quinn@example.com',
    stageDate: '2026-12-21',
    retainer: '1500',
    retainerPaid: false,
    guestCount: '110',
    services: { live: true, dj: true, photobooth: false },
  }),
  couple({
    token: 'lead-booked',
    names: 'Jamie & Avery',
    gigType: 'Wedding',
    date: '2027-10-02',
    bookingStatus: 'Booked',
    leadSource: 'Website',
    clientEmail: 'jamie.avery@example.com',
    dateBooked: '2026-12-10',
    retainer: '1500',
    retainerPaid: true,
    contractLink: 'https://example.com/contracts/jamie-avery',
    bookingTasks: { 'Contract signed & linked to card': true, 'Retainer received': true },
    guestCount: '130',
  }),
  couple({
    token: 'lead-completed',
    names: 'Parker & Reese',
    gigType: 'Wedding',
    date: '2026-11-14',
    bookingStatus: 'Completed',
    leadSource: 'Website',
    retainerPaid: true,
    balancePaid: true,
    totalPaid: true,
    guestCount: '100',
  }),
  couple({
    token: 'lead-archive',
    names: 'Drew & Cameron',
    gigType: 'Wedding',
    date: '2027-05-08',
    bookingStatus: 'Archive',
    leadSource: 'The Knot',
    archiveReason: 'chose another musician',
    stageDate: '2026-12-15',
    guestCount: '',
    services: { live: false, dj: false, photobooth: false },
  }),
]

export interface FixtureMode {
  add: '' | 'type' | 'wedding' | 'party'
  card: string
  stage: string
}

function reminder(partial: Partial<PipelineReminder> & Pick<PipelineReminder, 'id' | 'title' | 'date'>): PipelineReminder {
  return {
    allDay: true,
    time: '',
    description: '',
    token: '',
    plannerUrl: '',
    coupleName: '',
    done: false,
    pastDue: false,
    recurring: false,
    ...partial,
  }
}

function plannerDescription(label: string, token: string, detail: string): string {
  return `${label}. ${detail}\nPlanner: https://andershyattmusic.com/planner/?c=${token}`
}

function etSoonIso(daysAhead: number, today = etTodayIso()): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today)
  if (!match) return today
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + daysAhead))
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${date.getUTCFullYear()}-${month}-${day}`
}

/** Fixture reminders relative to today so preview URLs always show past due, today, and upcoming. */
export function fixtureReminders(today = etTodayIso()): PipelineReminder[] {
  const past = etSoonIso(-2, today)
  const yesterday = etSoonIso(-1, today)
  const upcoming = etSoonIso(5, today)
  const later = etSoonIso(18, today)
  return [
    reminder({
      id: 'fix-past-checkin',
      title: 'Check in with Avery & Jordan: planner',
      date: past,
      token: 'wedding-preview',
      coupleName: 'Avery & Jordan',
      plannerUrl: 'https://andershyattmusic.com/planner/?c=wedding-preview',
      description: plannerDescription('3 months out', 'wedding-preview', "Avery & Jordan's wedding"),
      pastDue: past < today,
    }),
    reminder({
      id: 'fix-yesterday-alex',
      title: 'Check in with Alexandra & Elijah: planner',
      date: yesterday,
      token: 'dj-emcee',
      coupleName: 'Alexandra & Elijah',
      plannerUrl: 'https://andershyattmusic.com/planner/?c=dj-emcee',
      description: plannerDescription('1 month out', 'dj-emcee', "Alexandra & Elijah's wedding"),
      pastDue: yesterday < today,
    }),
    reminder({
      id: 'fix-today-attendant',
      title: 'Find photo booth attendant: Avery & Jordan 05/15',
      date: today,
      token: 'wedding-preview',
      coupleName: 'Avery & Jordan',
      plannerUrl: 'https://andershyattmusic.com/planner/?c=wedding-preview',
      description: plannerDescription('weekly until the day before the gig', 'wedding-preview', "Avery & Jordan's wedding"),
      recurring: true,
    }),
    reminder({
      id: 'fix-today-northwind',
      title: 'Check in with Northwind: planner',
      date: today,
      token: 'corporate-preview',
      coupleName: 'Northwind',
      plannerUrl: 'https://andershyattmusic.com/planner/?c=corporate-preview',
      description: plannerDescription('3-week check-in', 'corporate-preview', 'Northwind event'),
    }),
    reminder({
      id: 'fix-upcoming-checkin',
      title: 'Check in with Avery & Jordan: planner',
      date: upcoming,
      token: 'wedding-preview',
      coupleName: 'Avery & Jordan',
      plannerUrl: 'https://andershyattmusic.com/planner/?c=wedding-preview',
      description: plannerDescription('1 month out', 'wedding-preview', "Avery & Jordan's wedding"),
    }),
    reminder({
      id: 'fix-upcoming-attendant',
      title: 'Find photo booth attendant: Avery & Jordan 05/15',
      date: later,
      token: 'wedding-preview',
      coupleName: 'Avery & Jordan',
      plannerUrl: 'https://andershyattmusic.com/planner/?c=wedding-preview',
      description: plannerDescription('1 month out', 'wedding-preview', "Avery & Jordan's wedding"),
    }),
    reminder({
      id: 'fix-no-token',
      title: 'Call venue about load-in',
      date: etSoonIso(1, today),
      coupleName: '',
      description: 'Office note with no planner link.',
    }),
    reminder({
      id: 'fix-done',
      title: 'Check in with Avery & Jordan: planner',
      date: yesterday,
      token: 'wedding-preview',
      coupleName: 'Avery & Jordan',
      done: true,
      description: plannerDescription('2 weeks out', 'wedding-preview', "Avery & Jordan's wedding"),
    }),
  ]
}

export function fixtureMode(): FixtureMode | null {
  if (typeof window === 'undefined') return null
  const params = new URLSearchParams(window.location.search)
  if (params.get('fixture') !== '1') return null
  const add = params.get('add')
  const card = params.get('card') ?? ''
  const fixtureCard = card === 'wedding' || card === 'wedding-open' || card === 'party' ? card : ''
  return {
    add: add === 'type' || add === 'wedding' || add === 'party' ? add : '',
    card: fixtureCard || card,
    stage: params.get('stage') ?? '',
  }
}
