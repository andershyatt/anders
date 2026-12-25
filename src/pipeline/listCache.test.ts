import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { mergeFreshCouples, readPipelineCache, writePipelineCache } from './listCache.ts'
import { EMPTY_ATTENDANT, type PipelineCouple } from './types.ts'

const KEY = 'anders-pipeline-list'
const store = new Map<string, string>()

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

beforeEach(() => {
  store.clear()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
      removeItem: (key: string) => {
        store.delete(key)
      },
    },
  })
})

afterEach(() => {
  store.clear()
})

test('readPipelineCache strips legacy photo fields so old thumbnails cannot re-enter IndexedDB', () => {
  store.set(
    KEY,
    JSON.stringify([
      { ...couple('ada', 'data:image/jpeg;base64,tiny-legacy-thumb'), photoKey: 'file-a' },
    ]),
  )
  const cached = readPipelineCache()
  assert.equal(cached?.length, 1)
  assert.equal(cached?.[0]?.token, 'ada')
  assert.equal(cached?.[0]?.photo, '')
  assert.equal(cached?.[0]?.photoKey, 'file-a')
})

test('writePipelineCache already omits photos from localStorage', () => {
  writePipelineCache([couple('ada', 'data:image/jpeg;base64,should-not-stick')])
  const raw = store.get(KEY)
  assert.ok(raw)
  const parsed = JSON.parse(raw) as Array<{ photo: string }>
  assert.equal(parsed[0]?.photo, '')
})

test('a list refresh keeps in-progress partner-name typing and task checks', () => {
  const baseline = couple('ada', '')
  const local = {
    ...baseline,
    partnerFullName: 'Jordan ',
    bookingTasks: { 'Post email booking & planner sent': true },
  }
  const fresh = { ...baseline, venue: 'New Barn' }
  const merged = mergeFreshCouples([fresh], [local], [baseline])[0]
  assert.equal(merged?.partnerFullName, 'Jordan ')
  assert.equal(merged?.bookingTasks['Post email booking & planner sent'], true)
  assert.equal(merged?.venue, baseline.venue)
})
