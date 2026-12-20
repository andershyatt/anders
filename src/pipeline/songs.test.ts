import assert from 'node:assert/strict'
import { test } from 'node:test'
import { playlistChoices, playlistSongCountLabel } from './songs.ts'
import type { PipelineDetail } from './types.ts'

function detail(fields: Record<string, string>): PipelineDetail {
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
    services: { live: true, dj: true, photobooth: false },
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

test('playlist choices keep each section song list so the Make menu can show a count', () => {
  const choices = playlistChoices(
    detail({
      'Cocktail hour songs': JSON.stringify([
        { title: 'Lovely Day', artist: 'Bill Withers' },
        { title: 'September', artist: 'Earth, Wind & Fire' },
      ]),
      'Dinner songs': JSON.stringify([{ title: 'The Way You Look Tonight', artist: 'Frank Sinatra' }]),
    }),
  )
  assert.deepEqual(
    choices.map((choice) => [choice.label, choice.songs.length, playlistSongCountLabel(choice.songs.length)]),
    [
      ['cocktails', 2, '2 songs'],
      ['dinner', 1, '1 song'],
    ],
  )
})
