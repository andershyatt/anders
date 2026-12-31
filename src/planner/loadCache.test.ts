import assert from 'node:assert/strict'
import test from 'node:test'
import type { PlannerLoadSuccess } from './api.ts'
import {
  mergePlannerPayment,
  readPlannerCache,
  readSyncedPlannerPayment,
  updatePlannerCachePayment,
  writePlannerCache,
} from './loadCache.ts'
import { rememberCheckoutPayment } from './paymentSync.ts'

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

const unpaid: PlannerLoadSuccess = {
  ok: true,
  couple: { names: 'Al Green & Kat Preen' },
  fields: { Names: 'Al Green & Kat Preen' },
  basics: null,
  payment: {
    total: '3200',
    retainer: '1000',
    balance: '2200',
    retainerPaid: false,
    balancePaid: false,
  },
  contract: { status: 'signed', signed: true, link: '' },
  timelinePdf: null,
  services: { live: true, dj: true, photobooth: true, venueQuestions: false, knownVenue: true },
  photo: null,
  floorPlan: null,
  genderNeutral: false,
  bookingStatus: 'Not booked',
  lockOverride: '',
  gigType: 'Wedding',
  lockDays: 7,
  plannerPaymentsEnabled: false,
}

test('confirming ACH on the payment page updates the planner cache before Open your planner', () => {
  const local = memoryStorage()
  const session = memoryStorage()
  Object.defineProperty(globalThis, 'localStorage', { value: local, configurable: true })
  Object.defineProperty(globalThis, 'sessionStorage', { value: session, configurable: true })

  writePlannerCache('al-kat-0303', unpaid)
  rememberCheckoutPayment('al-kat-0303', unpaid.payment, 'retainer', 'ach')

  const cached = readPlannerCache('al-kat-0303')
  assert.equal(cached?.payment?.retainerPaid, false)
  assert.equal(cached?.payment?.retainerPending, true)
  assert.equal(readSyncedPlannerPayment('al-kat-0303')?.retainerPending, true)
})

test('a settled load replaces underway cache, and an older backend keeps the just-paid overlay', () => {
  const pending = {
    total: '3200',
    retainer: '1000',
    balance: '2200',
    retainerPaid: false,
    balancePaid: false,
    retainerPending: true,
  }
  const settled = {
    ...pending,
    retainerPaid: true,
    retainerPending: false,
    pendingKnown: true,
  }
  assert.equal(mergePlannerPayment(settled, pending)?.retainerPaid, true)
  assert.equal(mergePlannerPayment(settled, pending)?.retainerPending, false)

  const staleUnpaid = {
    ...settled,
    retainerPaid: false,
    retainerPending: false,
  }
  const confirmedPaid = {
    ...pending,
    retainerPaid: true,
    retainerPending: false,
  }
  assert.equal(mergePlannerPayment(staleUnpaid, confirmedPaid)?.retainerPaid, true)
  assert.equal(mergePlannerPayment(staleUnpaid, confirmedPaid)?.retainerPending, false)

  const olderLoad = {
    total: '3200',
    retainer: '1000',
    balance: '2200',
    retainerPaid: false,
    balancePaid: false,
  }
  assert.equal(mergePlannerPayment(olderLoad, pending)?.retainerPending, true)
})

test('card checkout writes paid retainer into the planner cache immediately', () => {
  const local = memoryStorage()
  const session = memoryStorage()
  Object.defineProperty(globalThis, 'localStorage', { value: local, configurable: true })
  Object.defineProperty(globalThis, 'sessionStorage', { value: session, configurable: true })
  writePlannerCache('al-kat-0303', unpaid)
  updatePlannerCachePayment('al-kat-0303', {
    ...unpaid.payment!,
    retainerPaid: true,
    retainerPending: false,
  })
  assert.equal(readPlannerCache('al-kat-0303')?.payment?.retainerPaid, true)
})
