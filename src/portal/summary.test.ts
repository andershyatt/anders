import assert from 'node:assert/strict'
import test from 'node:test'
import { parsePortalLoad } from './api.ts'
import { portalFixture } from './fixtures.ts'
import {
  contractStatusCopy,
  contractStatusOf,
  moneyLabel,
  safeContractUrl,
  songHighlights,
  songListCounts,
  timelineLines,
} from './summary.ts'

test('timeline lines drop blanks', () => {
  assert.deepEqual(timelineLines('4:00 Ceremony\n\n5:00 Cocktail hour\n'), ['4:00 Ceremony', '5:00 Cocktail hour'])
})

test('song highlights keep filled moments and hide empty ones', () => {
  const rows = songHighlights({
    'Bridal processional song': 'A Thousand Years – Christina Perri',
    "Couple's first dance song": 'Our Song – Taylor Swift',
    'Recessional song': '',
  })
  assert.deepEqual(rows, [
    { label: 'Processional', value: 'A Thousand Years - Christina Perri' },
    { label: 'First dance', value: 'Our Song - Taylor Swift' },
  ])
})

test('song list counts ignore empty lists', () => {
  const rows = songListCounts({
    'Cocktail hour songs': JSON.stringify([{ title: 'Lovely Day', artist: 'Bill Withers' }]),
    'Dinner songs': '[]',
  })
  assert.deepEqual(rows, [{ label: 'Cocktail hour', count: 1 }])
})

test('contract urls stay http(s) and other text is hidden', () => {
  assert.equal(safeContractUrl('https://example.com/contracts/jordan-sam'), 'https://example.com/contracts/jordan-sam')
  assert.equal(safeContractUrl('example.com/contracts/jordan-sam'), 'https://example.com/contracts/jordan-sam')
  assert.equal(safeContractUrl('javascript:alert(1)'), '')
  assert.equal(safeContractUrl('see email'), '')
})

test('contract status prefers signed, then a link, then pending', () => {
  assert.equal(contractStatusOf(true, ''), 'signed')
  assert.equal(contractStatusOf(false, 'https://example.com/c'), 'ready')
  assert.equal(contractStatusOf(false, ''), 'pending')
  assert.match(contractStatusCopy('signed'), /signed/)
})

test('money labels format sheet amounts', () => {
  assert.equal(moneyLabel('1000'), '$1,000.00')
  assert.equal(moneyLabel(''), '')
})

test('portal parser keeps one couple and drops pipeline-only fields', () => {
  const parsed = parsePortalLoad(
    {
      ok: true,
      couple: { names: 'Jordan & Sam', date: '2027-05-15', venue: 'The Example Barn' },
      bookingStatus: 'Inquiry',
      eventType: 'Wedding',
      contract: { status: 'signed', link: 'https://example.com/contracts/jordan-sam', signed: true },
      payment: { total: '3200', retainer: '1000', balance: '2200', retainerPaid: true, balancePaid: false },
      fields: {
        Timeline: '4:00 Ceremony',
        'Bridal processional song': 'A Thousand Years – Christina Perri',
      },
      privateNotes: 'Parents are hosting the rehearsal.',
      team: 'Anders Hyatt (DJ and emcee)',
      clientEmail: 'jordan@example.com',
    },
    'wedding-preview',
  )
  assert.equal(parsed?.ok, true)
  if (!parsed?.ok) return
  assert.equal(parsed.portal.names, 'Jordan & Sam')
  assert.equal(parsed.portal.bookingStatus, 'Not booked')
  assert.equal(parsed.portal.contractLink, 'https://example.com/contracts/jordan-sam')
  assert.equal(JSON.stringify(parsed.portal).includes('Parents are hosting'), false)
  assert.equal(JSON.stringify(parsed.portal).includes('DJ'), false)
  assert.equal(JSON.stringify(parsed.portal).includes('jordan@example.com'), false)
  assert.equal(JSON.stringify(parsed.portal).includes('Avery Chen'), false)
})

test('example fixtures stay on fake names and example.com links', () => {
  const wedding = portalFixture('wedding')
  const party = portalFixture('party')
  assert.equal(wedding?.names, 'Jordan & Sam')
  assert.equal(party?.names, 'Avery Chen')
  assert.equal(wedding?.contractLink.startsWith('https://example.com/'), true)
  assert.equal(portalFixture('invalid'), null)
  assert.notEqual(wedding?.token, party?.token)
})
