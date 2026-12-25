import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mergeFreshCouples } from './listCache.ts'
import { shouldKeepLocalCard } from './refresh.ts'
import { EMPTY_ATTENDANT, type PipelineCouple } from './types.ts'

function couple(token: string, venue: string): PipelineCouple {
  return {
    token,
    names: token,
    date: '',
    venue,
    venueAddress: '',
    eventType: '',
    gigType: 'Wedding',
    moreInfo: '',
    leadSource: '',
    lockDays: '',
    contractLink: '',
    dateBooked: '',
    clientEmail: '',
    clientPhone: '',
    startTime: '',
    length: '',
    guestCount: '',
    services: { live: true, dj: false, photobooth: false },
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
    attendant: EMPTY_ATTENDANT,
    pskPaid: false,
    bookingTasks: {},
  }
}

test('Refresh takes the latest sheet values for a card that is not being edited', () => {
  const baseline = couple('ada', 'Old Barn')
  const local = { ...baseline, bookingTasks: { 'Retainer received': true } }
  const fresh = { ...baseline, venue: 'New Barn', bookingTasks: { 'Retainer received': true } }
  const merged = mergeFreshCouples([fresh], [local], [baseline], () =>
    shouldKeepLocalCard({ dirty: false, saving: false, savedAt: 10, loadStartedAt: 20 }),
  )[0]
  assert.equal(merged?.venue, 'New Barn')
  assert.equal(merged?.bookingTasks['Retainer received'], true)
})

test('Refresh keeps unsaved typing on the open card', () => {
  const baseline = couple('ada', 'Old Barn')
  const local = { ...baseline, partnerFullName: 'Jordan ' }
  const fresh = { ...baseline, venue: 'New Barn' }
  const merged = mergeFreshCouples([fresh], [local], [baseline], () =>
    shouldKeepLocalCard({ dirty: true, saving: false, savedAt: 0, loadStartedAt: 20 }),
  )[0]
  assert.equal(merged?.partnerFullName, 'Jordan ')
  assert.equal(merged?.venue, 'Old Barn')
})

test('a list request that started before a save cannot overwrite that save', () => {
  assert.equal(shouldKeepLocalCard({ dirty: false, saving: false, savedAt: 30, loadStartedAt: 20 }), true)
  assert.equal(shouldKeepLocalCard({ dirty: false, saving: false, savedAt: 10, loadStartedAt: 20 }), false)
})
