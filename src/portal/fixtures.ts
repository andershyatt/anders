import type { PortalView } from './api'

export function portalFixture(kind: 'wedding' | 'party' | 'invalid'): PortalView | null {
  if (kind === 'invalid') return null
  if (kind === 'party') {
    return {
      token: 'party-preview',
      names: 'Avery Chen',
      date: '2027-08-02',
      venue: 'The Example Barn',
      eventType: 'Party',
      bookingStatus: 'Not booked',
      contractStatus: 'pending',
      contractLink: '',
      payment: {
        total: '1800',
        retainer: '600',
        balance: '1200',
        retainerPaid: false,
        balancePaid: false,
        balanceDueDate: '',
      },
      timeline: ['6:00 Guests arrive', '9:00 Cake'],
      timelinePdf: null,
      songs: [],
      songLists: [{ label: 'Event songs', count: 1 }],
      contractPendingBackend: false,
    }
  }
  return {
    token: 'wedding-preview',
    names: 'Jordan & Sam',
    date: '2027-05-15',
    venue: 'The Example Barn',
    eventType: 'Wedding',
    bookingStatus: 'Booked',
    contractStatus: 'signed',
    contractLink: 'https://example.com/contracts/jordan-sam',
    payment: {
      total: '3200',
      retainer: '1000',
      balance: '2200',
      retainerPaid: true,
      balancePaid: false,
      balanceDueDate: '2027-04-15',
    },
    timeline: ['4:00 Ceremony', '5:00 Cocktail hour', '6:00 Dinner', '7:00 Dancing'],
    timelinePdf: { name: 'Jordan-Sam-timeline.pdf', url: 'https://example.com/timelines/jordan-sam.pdf' },
    songs: [
      { label: 'Wedding party processional', value: 'Perfect - Ed Sheeran' },
      { label: 'Processional', value: 'A Thousand Years - Christina Perri' },
      { label: 'First dance', value: 'Our Song - Taylor Swift' },
      { label: 'Parent dance', value: 'My Girl - The Temptations' },
    ],
    songLists: [
      { label: 'Cocktail hour', count: 2 },
      { label: 'Dinner', count: 1 },
      { label: 'Open dancing', count: 3 },
    ],
    contractPendingBackend: false,
  }
}

export function portalFixtureKind(): 'wedding' | 'party' | 'invalid' | '' {
  if (typeof window === 'undefined') return ''
  const value = new URLSearchParams(window.location.search).get('fixture')
  return value === 'wedding' || value === 'party' || value === 'invalid' ? value : ''
}
