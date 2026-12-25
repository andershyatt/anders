import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyHydratedPhotos, keepCachedPhoto, mergeCouplePhotos } from './photoMerge.ts'
import { EMPTY_ATTENDANT, type PipelineCouple } from './types.ts'

function couple(token: string, photo: string): PipelineCouple {
  return {
    token,
    names: token,
    date: '',
    venue: '',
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
    photo,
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

test('list refresh keeps a cached thumbnail when the server omitted photos', () => {
  const cached = 'data:image/jpeg;base64,abc'
  assert.equal(keepCachedPhoto('', cached), cached)
  const merged = mergeCouplePhotos([couple('a', '')], [couple('a', cached)])
  assert.equal(merged[0]?.photo, cached)
})

test('list refresh drops a cached thumbnail when the photo key changed', () => {
  const cached = { ...couple('a', 'data:image/jpeg;base64,abc'), photoKey: 'old-file' }
  const fresh = { ...couple('a', ''), photoKey: 'new-file' }
  assert.equal(mergeCouplePhotos([fresh], [cached])[0]?.photo, '')
})

test('photo hydration keeps typed names and checked tasks on the open card', () => {
  const editing = {
    ...couple('a', ''),
    partnerFullName: 'Jordan Hale',
    clientFullName: 'Avery Collins',
    bookingTasks: { 'Post email booking & planner sent': true },
  }
  const hydrated = [{ ...couple('a', 'data:image/jpeg;base64,thumb'), photoKey: 'file-a' }]
  const next = applyHydratedPhotos([editing], hydrated)[0]
  assert.equal(next?.photo, 'data:image/jpeg;base64,thumb')
  assert.equal(next?.partnerFullName, 'Jordan Hale')
  assert.equal(next?.clientFullName, 'Avery Collins')
  assert.equal(next?.bookingTasks['Post email booking & planner sent'], true)
})
