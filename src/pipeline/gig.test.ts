import assert from 'node:assert/strict'
import { test } from 'node:test'
import { basicInfoSummary, danceRows, otherDetailRows, otherDetailSummary } from './gig.ts'
import type { PipelineCouple } from './types.ts'

function couple(fields: Record<string, string>): PipelineCouple {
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

test('basic info counts wedding full names and does not count a hidden party or corporate full name', () => {
  const wedding = {
    ...couple({}),
    clientFullName: 'Avery Collins',
    partnerFullName: 'Jordan Hale',
    venueAddress: '100 Example Road',
    leadSource: 'Website',
  }
  assert.equal(basicInfoSummary(wedding), '10 of 10 filled')

  const corporate = {
    ...couple({}),
    gigType: 'Corporate' as const,
    eventType: 'Corporate Event',
    names: 'Jackie Trullinger',
    clientFullName: '',
    moreInfo: 'Holiday dinner',
    venueAddress: '138 Lancaster Ave',
    leadSource: 'Terrain',
  }
  assert.equal(basicInfoSummary(corporate), '9 of 9 filled')

  const party = {
    ...corporate,
    gigType: 'Party' as const,
    eventType: 'Party',
    names: 'Avery Chen',
    moreInfo: '40th birthday',
  }
  assert.equal(basicInfoSummary(party), '9 of 9 filled')
})

test('pipeline special dances hide last dance length unless the couple said Yes', () => {
  const declined = couple({
    'Private last dance wanted': 'No',
    'Private last dance': 'God Only Knows – The Beach Boys',
    'Private last dance format': 'Full',
    'Private last dance notes': 'Photographer stays.',
  })
  assert.deepEqual(danceRows(declined), [])
  assert.deepEqual(
    otherDetailRows(declined.fields ?? {}, 'Wedding').map((row) => row.label),
    ['Private last dance wanted'],
  )

  const accepted = couple({
    'Private last dance wanted': 'Yes',
    'Private last dance': 'God Only Knows – The Beach Boys',
    'Private last dance format': 'Full',
  })
  assert.equal(danceRows(accepted)[0]?.moment, 'Private last dance')
  assert.equal(danceRows(accepted)[0]?.length, 'full')
})

test('other details keep leftover planner answers and count additional notes', () => {
  const wedding = couple({
    Notes: 'Please keep cocktail hour acoustic.',
    Photographer: 'Northlight Photo',
    Timeline: '4:00 Ceremony',
  })
  assert.deepEqual(otherDetailRows(wedding.fields ?? {}, 'Wedding'), [{ label: 'Photographer', value: 'Northlight Photo' }])
  assert.equal(otherDetailSummary(wedding), '2 filled')
  assert.equal(otherDetailSummary(couple({ Notes: 'Only notes' })), '1 filled')
  assert.equal(otherDetailSummary(couple({})), 'Empty')
})
