import heroPhoto from '../assets/images/duo-ben-01.jpg'
import type { GigType } from '../planner/gigType'
import type { PipelineCouple } from './types'
import { EMPTY_ATTENDANT } from './types'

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
    ...partial,
  }
}

export const FIXTURE_SOURCES = ['Website', 'Referral', 'PSK (Pat & Sean Kelly)', 'Instagram']

export const FIXTURE_COUPLES: PipelineCouple[] = [
  couple({
    token: 'wedding-preview',
    names: 'Jordan & Sam',
    gigType: 'Wedding',
    photo: heroPhoto,
    date: '2027-05-15',
    bookingStatus: 'Booked',
    leadSource: 'PSK (Pat & Sean Kelly)',
    services: { live: true, dj: true, photobooth: true },
    team: 'Anders Hyatt (DJ and emcee)\nBen Solis\nRiley Chen',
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
    privateNotes: 'Parents are hosting the rehearsal.',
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
    names: 'Avery Chen',
    gigType: 'Party' as GigType,
    date: '2027-08-02',
    bookingStatus: 'Not booked',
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
    gigType: 'Corporate',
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
]

export interface FixtureMode {
  add: '' | 'type' | 'wedding' | 'party'
  card: '' | 'wedding' | 'wedding-open' | 'party'
}

export function fixtureMode(): FixtureMode | null {
  if (typeof window === 'undefined') return null
  const params = new URLSearchParams(window.location.search)
  if (params.get('fixture') !== '1') return null
  const add = params.get('add')
  const card = params.get('card')
  return {
    add: add === 'type' || add === 'wedding' || add === 'party' ? add : '',
    card: card === 'wedding' || card === 'wedding-open' || card === 'party' ? card : '',
  }
}
