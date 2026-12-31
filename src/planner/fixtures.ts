import type { PlannerLoadSuccess } from './api'
import type { GigType } from './gigType'
import { defaultLockDays } from './gigType'
import type { PlannerContract } from './contract'

export function plannerFixture(kind: 'wedding' | 'party' | 'corporate'): PlannerLoadSuccess {
  const gigType: GigType = kind === 'party' ? 'Party' : kind === 'corporate' ? 'Corporate' : 'Wedding'
  const wedding = gigType === 'Wedding'
  const data: PlannerLoadSuccess = {
    ok: true,
    couple: { names: wedding ? 'Avery Collins & Jordan Hale' : kind === 'party' ? 'Avery Chen' : 'Northwind', date: '2027-05-15', venue: 'The Example Barn' },
    basics: {
      names: wedding ? 'Avery Collins & Jordan Hale' : kind === 'party' ? 'Avery Chen' : 'Northwind',
      eventType: wedding ? 'Wedding' : kind === 'party' ? 'Party' : 'Corporate Event',
      date: '2027-05-15',
      venue: 'The Example Barn',
      venueAddress: '100 Example Road',
      startTime: '4:00 PM',
      length: '5 hours',
      guestCount: wedding ? '120' : '80',
      booked: 'Anders\nBen\nPhoto booth attendant',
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
      'Who did you book?': 'Anders\nBen\nPhoto booth attendant',
      'Have a wedding website': wedding ? 'Yes' : '',
      'Wedding website': wedding ? 'averyandjordan.example' : '',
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
    team: 'Anders\nBen\nPhoto booth attendant',
    lockOverride: '',
    gigType,
    lockDays: defaultLockDays(gigType),
    lastUpdated: '2026-12-01T15:00:00',
    plannerPaymentsEnabled: false,
    payment: {
      total: '3200',
      retainer: '1000',
      balance: '2200',
      retainerPaid: true,
      balancePaid: false,
      balanceDueDate: wedding ? '2027-04-15' : '2027-05-01',
    },
    contract: wedding
      ? { status: 'signed', signed: true, link: 'https://example.com/contracts/avery-jordan' }
      : kind === 'corporate'
        ? { status: 'ready', signed: false, link: 'https://example.com/contracts/northwind' }
        : { status: 'pending', signed: false, link: '' },
  }
  if (typeof window !== 'undefined') {
    const demo = new URLSearchParams(window.location.search).get('learnDemo')
    if (demo === 'limit') {
      data.fields['Learn live requests'] = JSON.stringify([
        { key: 'demo::One::Artist A', song: 'One - Artist A', title: 'One', artist: 'Artist A', trackViewUrl: 'https://music.apple.com/song/1' },
        { key: 'demo::Two::Artist B', song: 'Two - Artist B', title: 'Two', artist: 'Artist B', trackViewUrl: 'https://music.apple.com/song/2' },
        { key: 'demo::Three::Artist C', song: 'Three - Artist C', title: 'Three', artist: 'Artist C', trackViewUrl: 'https://music.apple.com/song/3' },
      ])
      data.fields['Songs to learn'] = 'Learn live: One - Artist A\nLearn live: Two - Artist B\nLearn live: Three - Artist C'
    }
    if (demo === 'soon' && data.basics && data.couple) {
      const soon = new Date()
      soon.setDate(soon.getDate() + 10)
      const iso = `${soon.getFullYear()}-${String(soon.getMonth() + 1).padStart(2, '0')}-${String(soon.getDate()).padStart(2, '0')}`
      data.couple.date = iso
      data.basics.date = iso
    }
    if (new URLSearchParams(window.location.search).get('due') === 'retainer' && data.payment) {
      data.payment.retainerPaid = false
      data.payment.retainerPending = false
      data.bookingStatus = 'Not booked'
      data.contract = { status: 'signed', signed: true, link: data.contract?.link || 'https://example.com/contracts/avery-jordan' } satisfies PlannerContract
    }
    if (new URLSearchParams(window.location.search).get('pending') === 'retainer' && data.payment) {
      data.payment.retainerPaid = false
      data.payment.retainerPending = true
      data.bookingStatus = 'Not booked'
      data.contract = { status: 'signed', signed: true, link: data.contract?.link || 'https://example.com/contracts/avery-jordan' } satisfies PlannerContract
    }
    if (new URLSearchParams(window.location.search).get('pending') === 'balance' && data.payment) {
      data.payment.retainerPaid = true
      data.payment.balancePaid = false
      data.payment.balancePending = true
      data.bookingStatus = 'Booked'
    }
    if (new URLSearchParams(window.location.search).get('paid') === 'retainer' && data.payment) {
      data.payment.retainerPaid = true
      data.payment.retainerPending = false
      data.bookingStatus = 'Booked'
    }
  }
  return data
}
