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

function jpegDataUrl(width: number, height: number): string {
  const bytes = Buffer.from([
    0xff, 0xd8,
    0xff, 0xc0, 0x00, 0x11, 0x08,
    (height >> 8) & 0xff, height & 0xff,
    (width >> 8) & 0xff, width & 0xff,
    0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
    0xff, 0xd9,
  ])
  return `data:image/jpeg;base64,${bytes.toString('base64')}`
}

const SHARP = jpegDataUrl(1600, 1200)
const TINY = jpegDataUrl(160, 120)

test('list refresh keeps a cached thumbnail when the server omitted photos', () => {
  const cached = 'data:image/jpeg;base64,abc'
  assert.equal(keepCachedPhoto('', cached), cached)
  const merged = mergeCouplePhotos([couple('a', '')], [couple('a', cached)])
  assert.equal(merged[0]?.photo, cached)
})

test('list refresh does not replace a sharp card photo with a tiny cache thumbnail', () => {
  assert.equal(keepCachedPhoto(TINY, SHARP), SHARP)
  const merged = mergeCouplePhotos([couple('a', TINY)], [couple('a', SHARP)])
  assert.equal(merged[0]?.photo, SHARP)
})

test('a 501px original wins over a tiny Drive fallback', () => {
  const original = jpegDataUrl(501, 501)
  assert.equal(keepCachedPhoto(TINY, original), original)
  assert.equal(keepCachedPhoto(original, TINY), original)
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
