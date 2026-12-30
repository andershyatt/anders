import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cheatSheetNodes, infoSheetNodes } from './sheetContent.ts'
import { privateLastDanceCheatLines } from './songs.ts'
import type { PipelineDetail } from './types.ts'

function detail(fields: Record<string, string>, services = { live: true, dj: true, photobooth: false }): PipelineDetail {
  return {
    token: 'test',
    names: 'Jordan & Sam',
    date: '2027-05-15',
    venue: 'The Example Barn',
    venueAddress: '',
    eventType: 'Wedding',
    gigType: 'Wedding',
    moreInfo: '',
    leadSource: '',
    lockDays: '7',
    contractLink: '',
    dateBooked: '',
    clientEmail: '',
    clientPhone: '',
    startTime: '4:00 PM',
    length: '5 hours',
    guestCount: '120',
    services,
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
    attendant: { name: '', pay: '', paid: false },
    pskPaid: false,
    bookingTasks: {},
    fields,
  }
}

test('private last dance lines include the song, format, and notes', () => {
  const lines = privateLastDanceCheatLines(
    detail({
      'Private last dance wanted': 'Yes',
      'Private last dance': 'God Only Knows – The Beach Boys',
      'Private last dance format': 'DJ, Full',
      'Private last dance notes': 'Photographer stays.',
    }),
  )
  assert.deepEqual(lines, ['God Only Knows - The Beach Boys [DJ, Full]', 'Photographer stays.'])
})

test('private last dance lines stay blank when declined, unanswered, or empty', () => {
  assert.deepEqual(privateLastDanceCheatLines(detail({ 'Private last dance wanted': 'No', 'Private last dance': 'Song' })), [])
  assert.deepEqual(
    privateLastDanceCheatLines(
      detail({
        'Private last dance': 'God Only Knows – The Beach Boys',
        'Private last dance format': 'Full',
      }),
    ),
    [],
  )
  assert.deepEqual(privateLastDanceCheatLines(detail({})), [])
})

test('cheat sheet builders include a filled private last dance after the last guest song', () => {
  const couple = detail({
    'Last song of the night with guests': "Don't Stop Believin' – Journey",
    'Private last dance wanted': 'Yes',
    'Private last dance': 'God Only Knows – The Beach Boys',
    'Do not play songs': JSON.stringify([{ title: 'Chicken Dance', artist: '', mustPlay: false }]),
  })
  const nodes = cheatSheetNodes(couple)
    .map((node) => ('text' in node ? node.text : ''))
    .join('\n')
  assert.match(nodes, /LAST SONG OF THE NIGHT[\s\S]*PRIVATE LAST DANCE[\s\S]*God Only Knows[\s\S]*DO NOT PLAY/)
})

test('info sheets omit last dance length unless the couple said Yes', () => {
  const declined = infoSheetNodes(
    detail({
      'Private last dance wanted': 'No',
      'Private last dance': 'God Only Knows – The Beach Boys',
      'Private last dance format': 'Full',
    }),
  )
    .map((node) => ('text' in node ? node.text : node.kind === 'table' ? node.rows.flat().join(' ') : ''))
    .join('\n')
  assert.equal(declined.includes('God Only Knows'), false)
  assert.equal(/\bFull\b/.test(declined), false)

  const accepted = infoSheetNodes(
    detail({
      'Private last dance wanted': 'Yes',
      'Private last dance': 'God Only Knows – The Beach Boys',
      'Private last dance format': 'Full',
    }),
  )
    .map((node) => ('text' in node ? node.text : ''))
    .join('\n')
  assert.match(accepted, /Private last dance[\s\S]*Full[\s\S]*God Only Knows/)
})

test('live-only cheat sheets omit the private last dance', () => {
  const couple = detail(
    {
      'Private last dance wanted': 'Yes',
      'Private last dance': 'God Only Knows – The Beach Boys',
    },
    { live: true, dj: false, photobooth: false },
  )
  const nodes = cheatSheetNodes(couple)
    .map((node) => ('text' in node ? node.text : ''))
    .join('\n')
  assert.equal(nodes.includes('PRIVATE LAST DANCE'), false)
})
