import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CACHE_API_URL, SCRIPT_URL } from './config.ts'
import { loadPlanner } from './api.ts'

function urlOf(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.href
  return input.url
}

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

const payment = {
  total: '5000',
  retainer: '2000',
  balance: '3000',
  retainerPaid: true,
  balancePaid: false,
}

const contract = { status: 'signed', signed: true, link: 'https://example.com/contracts/test-jordan' }

function cacheLoad(bookingStatus: string | undefined) {
  return {
    ok: true,
    couple: { names: 'Test & Jordan', date: '2027-05-01', venue: "Terrain at Styer's" },
    fields: { Names: 'Test & Jordan' },
    basics: {
      names: 'Test & Jordan',
      eventType: 'Wedding',
      date: '2027-05-01',
      venue: "Terrain at Styer's",
      venueAddress: '',
      startTime: '',
      length: '',
      guestCount: '',
      booked: 'Anders',
    },
    payment,
    contract,
    team: 'Anders',
    bookingStatus,
    plannerPaymentsEnabled: false,
  }
}

test('cache Not booked cannot override Apps Script payment Booked', async () => {
  const original = globalThis.fetch
  const urls: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = urlOf(input)
    urls.push(url)
    const body = JSON.parse(String(init?.body ?? '{}')) as { action?: string }
    if (url.startsWith(CACHE_API_URL)) return jsonResponse(cacheLoad('Not booked'))
    if (body.action === 'payment') {
      return jsonResponse({ ok: true, payment, bookingStatus: 'Booked', plannerPaymentsEnabled: false })
    }
    return jsonResponse(cacheLoad('Booked'))
  }) as typeof fetch

  try {
    const result = await loadPlanner('test-jordan-0501')
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.bookingStatus, 'Booked')
    assert.equal(urls[0]?.startsWith(CACHE_API_URL), true)
    assert.equal(urls.some((url) => url === SCRIPT_URL), true)
  } finally {
    globalThis.fetch = original
  }
})

test('an omitted cache bookingStatus stays blank until Apps Script confirms Booked', async () => {
  const original = globalThis.fetch
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = urlOf(input)
    const body = JSON.parse(String(init?.body ?? '{}')) as { action?: string }
    if (url.startsWith(CACHE_API_URL)) return jsonResponse(cacheLoad(undefined))
    if (body.action === 'payment') {
      return jsonResponse({ ok: true, payment, plannerPaymentsEnabled: false })
    }
    return jsonResponse(cacheLoad('Booked'))
  }) as typeof fetch

  try {
    const result = await loadPlanner('test-jordan-0501')
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.bookingStatus, 'Booked')
  } finally {
    globalThis.fetch = original
  }
})

test('couple ?c= load fills Booked and Retainer paid Yes when the cache first paint omitted those fields', async () => {
  const original = globalThis.fetch
  const incompletePayment = {
    total: '5000',
    retainer: '2000',
    balance: '3000',
    balancePaid: false,
  }
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = urlOf(input)
    const body = JSON.parse(String(init?.body ?? '{}')) as { action?: string; c?: string }
    if (url.startsWith(CACHE_API_URL)) {
      return jsonResponse({
        ...cacheLoad(undefined),
        couple: { names: 'Casey & Jamie', date: '2027-05-01', venue: "Terrain at Styer's" },
        payment: incompletePayment,
      })
    }
    if (body.action === 'payment') {
      return jsonResponse({
        ok: true,
        payment: { ...payment, retainerPaid: true },
        bookingStatus: 'Booked',
        plannerPaymentsEnabled: false,
      })
    }
    return jsonResponse({
      ...cacheLoad('Booked'),
      couple: { names: 'Casey & Jamie', date: '2027-05-01', venue: "Terrain at Styer's" },
      payment: { ...payment, retainerPaid: true },
    })
  }) as typeof fetch

  try {
    const result = await loadPlanner('casey-jamie-0501')
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.bookingStatus, 'Booked')
    assert.equal(result.payment?.retainerPaid, true)
  } finally {
    globalThis.fetch = original
  }
})

test('unconfirmed cache Not booked does not settle as Not booked when Apps Script is unreachable', async () => {
  const original = globalThis.fetch
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = urlOf(input)
    if (url.startsWith(CACHE_API_URL)) {
      return jsonResponse({
        ...cacheLoad('Contract sent'),
        payment: { ...payment, retainerPaid: false },
      })
    }
    throw new TypeError('Failed to fetch')
  }) as typeof fetch

  try {
    const result = await loadPlanner('test-jordan-0501')
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.bookingStatus, '')
  } finally {
    globalThis.fetch = original
  }
})
