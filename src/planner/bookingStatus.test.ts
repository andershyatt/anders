import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  mergePlannerBookingStatus,
  parsePlannerLoad,
  plannerBookingStatusText,
} from './api.ts'
import { plannerFirstPaintBookingStatus, plannerLoadCanPaint } from './loadReady.ts'
import { plannerBasicsStatus } from './checkout.ts'
import { readPlannerCache, writePlannerCache } from './loadCache.ts'
import type { PlannerLoadSuccess } from './api.ts'

function memoryStorage() {
  const store = new Map<string, string>()
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null
    },
    setItem(key: string, value: string) {
      store.set(key, String(value))
    },
    removeItem(key: string) {
      store.delete(key)
    },
  }
}

test('lead stages and a missing bookingStatus never become a silent Not booked paint', () => {
  assert.equal(plannerBookingStatusText('Booked'), 'Booked')
  assert.equal(plannerBookingStatusText('Completed'), 'Completed')
  assert.equal(plannerBookingStatusText('Contract sent'), 'Not booked')
  assert.equal(plannerBookingStatusText('Inquiry'), 'Not booked')
  assert.equal(plannerBookingStatusText(''), '')
  assert.equal(plannerBookingStatusText(undefined), '')
})

test('cache Not booked yields to Apps Script Booked, and unconfirmed Not booked stays blank', () => {
  assert.equal(mergePlannerBookingStatus('Not booked', 'Booked'), 'Booked')
  assert.equal(mergePlannerBookingStatus('', 'Booked'), 'Booked')
  assert.equal(mergePlannerBookingStatus('Booked', undefined), 'Booked')
  assert.equal(mergePlannerBookingStatus('Not booked', undefined), '')
  assert.equal(mergePlannerBookingStatus('Not booked', 'Not booked'), 'Not booked')
  assert.equal(mergePlannerBookingStatus('Booked', 'Not booked'), 'Not booked')
})

test('parsePlannerLoad maps a pipeline-cache lead stage of Contract sent to Not booked', () => {
  const parsed = parsePlannerLoad({
    ok: true,
    couple: { names: 'Test & Jordan' },
    fields: {},
    bookingStatus: 'Contract sent',
    payment: { total: '5000', retainer: '2000', balance: '3000', retainerPaid: true, balancePaid: false },
    contract: { status: 'signed', signed: true, link: '' },
  })
  assert.equal(parsed?.ok, true)
  if (!parsed?.ok) return
  assert.equal(parsed.bookingStatus, 'Not booked')
  assert.equal(plannerLoadCanPaint(parsed), true)
  assert.equal(plannerFirstPaintBookingStatus(parsed), 'Booked')
  assert.equal(plannerBasicsStatus(parsed.bookingStatus, parsed.payment), 'Booked')
})

test('couple ?c= first paint stays loading when Booked and Retainer paid Yes are missing', () => {
  const local = memoryStorage()
  Object.defineProperty(globalThis, 'localStorage', { value: local, configurable: true })
  const incomplete = parsePlannerLoad({
    ok: true,
    couple: { names: 'Casey & Jamie' },
    fields: { Names: 'Casey & Jamie' },
    payment: { total: '5000', retainer: '2000', balance: '3000', balancePaid: false },
    contract: { status: 'signed', signed: true, link: '' },
  })
  assert.equal(incomplete?.ok, true)
  if (!incomplete?.ok) return
  assert.equal(incomplete.bookingStatus, '')
  assert.equal(incomplete.payment?.retainerPaid, false)
  writePlannerCache('casey-jamie-0501', incomplete)
  const cached = readPlannerCache('casey-jamie-0501')
  assert.equal(plannerLoadCanPaint(cached), false)
  assert.equal(plannerFirstPaintBookingStatus(cached), '')
  assert.notEqual(plannerBasicsStatus(plannerFirstPaintBookingStatus(cached), cached?.payment), 'Not booked')
})

test('localStorage first paint normalizes bookingStatus and will not treat a missing field as Not booked', () => {
  const local = memoryStorage()
  Object.defineProperty(globalThis, 'localStorage', { value: local, configurable: true })
  const cached = {
    ok: true,
    couple: { names: 'Test & Jordan' },
    fields: { Names: 'Test & Jordan' },
    basics: null,
    payment: {
      total: '5000',
      retainer: '2000',
      balance: '3000',
      retainerPaid: true,
      balancePaid: false,
    },
    contract: { status: 'signed', signed: true, link: '' },
    timelinePdf: null,
    services: { live: true, dj: true, photobooth: true, venueQuestions: false, knownVenue: true },
    photo: null,
    floorPlan: null,
    genderNeutral: false,
    bookingStatus: 'Booked',
    lockOverride: '',
    gigType: 'Wedding',
    lockDays: 7,
    plannerPaymentsEnabled: false,
  } as PlannerLoadSuccess
  writePlannerCache('test-jordan-0501', cached)
  assert.equal(readPlannerCache('test-jordan-0501')?.bookingStatus, 'Booked')

  writePlannerCache('test-jordan-0501', {
    ...cached,
    bookingStatus: '',
    payment: { ...cached.payment!, retainerPaid: false },
  })
  assert.equal(readPlannerCache('test-jordan-0501')?.bookingStatus, '')
  assert.equal(plannerLoadCanPaint(readPlannerCache('test-jordan-0501')), false)
  assert.equal(plannerFirstPaintBookingStatus(readPlannerCache('test-jordan-0501')), '')
})
