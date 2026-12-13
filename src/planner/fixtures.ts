import type { PlannerLoadSuccess } from './api'
import type { GigType } from './gigType'
import { defaultLockDays } from './gigType'

export function plannerFixture(kind: 'wedding' | 'party' | 'corporate'): PlannerLoadSuccess {
  const gigType: GigType = kind === 'party' ? 'Party' : kind === 'corporate' ? 'Corporate' : 'Wedding'
  const wedding = gigType === 'Wedding'
  return {
    ok: true,
    couple: { names: wedding ? 'Jordan & Sam' : kind === 'party' ? 'Avery Chen' : 'Northwind', date: '2027-05-15', venue: 'The Example Barn' },
    basics: {
      names: wedding ? 'Jordan & Sam' : kind === 'party' ? 'Avery Chen' : 'Northwind',
      eventType: wedding ? 'Wedding' : kind === 'party' ? 'Party' : 'Corporate Event',
      date: '2027-05-15',
      venue: 'The Example Barn',
      venueAddress: '100 Example Road',
      startTime: '4:00 PM',
      length: '5 hours',
      guestCount: wedding ? '120' : '80',
      booked: 'Anders Hyatt\nBen Solis',
    },
    fields: {
      'Wedding party processional song': 'Perfect – Ed Sheeran',
      'Wedding party processional style (instrumental/vocals)': 'Live - vocals, Full',
      'Bridal processional song': 'A Thousand Years – Christina Perri',
      'Bridal processional style': 'Live - instrumental, Shortened',
      "Couple's first dance song": 'Our Song – Taylor Swift',
      'First dance format (live/DJ, full/shortened)': 'Live, Full',
      'Having a first dance': 'Yes',
      'Father/daughter dance song': 'My Girl – The Temptations',
      'Father/daughter format': 'Live, Shortened',
      'Having parent dances': 'Yes',
      'Cocktail hour songs': JSON.stringify([{ title: 'Lovely Day', artist: 'Bill Withers', artwork: '', mustPlay: true, note: '' }]),
      'Cocktail hour music type': 'Live',
      'Crowd party rating': '8',
      'How late is the photographer scheduled?': 'Through the first dance',
      Photographer: 'Northlight Photo',
      'Event music notes': 'Keep it warm and conversational.',
      'Event songs': JSON.stringify([{ title: "What's up", artist: '4 Non Blondes', artwork: '', mustPlay: false, note: '' }]),
      'Who did you book?': 'Anders Hyatt\nBen Solis',
      Timeline: wedding ? '4:00 Ceremony\n5:00 Cocktail hour\n6:00 Dinner' : '',
      'Learn live requests': JSON.stringify([{ key: "Couple's first dance song", song: 'Our Song – Taylor Swift' }]),
      'Songs to learn': 'Learn live: Our Song - Taylor Swift',
      'Collapsed sections': JSON.stringify(['reception:Having a first dance']),
    },
    timelinePdf: null,
    services: {
      live: true,
      dj: wedding,
      photobooth: kind !== 'party',
      venueQuestions: false,
      knownVenue: true,
    },
    photo: null,
    floorPlan: null,
    genderNeutral: false,
    bookingStatus: 'Booked',
    lockOverride: '',
    gigType,
    lockDays: defaultLockDays(gigType),
    lastUpdated: '2026-12-01T15:00:00',
  }
}
