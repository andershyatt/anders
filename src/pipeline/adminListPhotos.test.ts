import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CACHE_API_URL, SCRIPT_URL } from '../planner/config.ts'
import { adminCouple, adminList, adminListFromScript, adminPhotos } from './api.ts'

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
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

function urlOf(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.href
  return input.url
}

function actionOf(init?: RequestInit): string {
  const body = JSON.parse(String(init?.body ?? '{}')) as { action?: unknown }
  return typeof body.action === 'string' ? body.action : ''
}

test('adminList ignores inline photos from the cache payload', async () => {
  const original = globalThis.fetch
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    assert.equal(urlOf(input), CACHE_API_URL)
    return jsonResponse({
      ok: true,
      couples: [{ token: 'alana-aidan-0313', names: 'Alana & Aidan', photo: TINY, photoKey: 'file-a' }],
      leadSources: [],
    })
  }) as typeof fetch

  try {
    const result = await adminList('secret')
    assert.equal(result.couples[0]?.token, 'alana-aidan-0313')
    assert.equal(result.couples[0]?.photo, '')
    assert.equal(result.couples[0]?.photoKey, 'file-a')
  } finally {
    globalThis.fetch = original
  }
})

test('adminListFromScript bypasses the cache', async () => {
  const original = globalThis.fetch
  const urls: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    urls.push(urlOf(input))
    return jsonResponse({
      ok: true,
      couples: [{ token: 'alana-aidan-0313', names: 'Alana & Aidan', venue: 'William Penn Inn', photo: TINY }],
      leadSources: ['Website'],
    })
  }) as typeof fetch

  try {
    const result = await adminListFromScript('secret')
    assert.deepEqual(urls, [SCRIPT_URL])
    assert.equal(result.couples[0]?.venue, 'William Penn Inn')
    assert.equal(result.couples[0]?.photo, '')
  } finally {
    globalThis.fetch = original
  }
})

test('adminPhotos replaces a tiny Drive fallback with the full couple photo', async () => {
  const original = globalThis.fetch
  const actions: string[] = []
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const action = actionOf(init)
    actions.push(action)
    if (action === 'adminPhotos') {
      return jsonResponse({
        ok: true,
        photos: { 'alana-aidan-0313': TINY },
        photoKeys: { 'alana-aidan-0313': 'file-a' },
      })
    }
    if (action === 'loadPhoto') {
      return jsonResponse({ ok: true, photo: { dataUrl: SHARP }, photoKey: 'file-a' })
    }
    return jsonResponse({ ok: false, error: 'unknown_action' })
  }) as typeof fetch

  try {
    const result = await adminPhotos('secret', ['alana-aidan-0313'])
    assert.equal(result.photos['alana-aidan-0313'], SHARP)
    assert.equal(result.photoKeys['alana-aidan-0313'], 'file-a')
    assert.deepEqual(actions, ['adminPhotos', 'loadPhoto'])
  } finally {
    globalThis.fetch = original
  }
})

test('adminPhotos keeps a 501px original and does not treat it as a tiny fallback', async () => {
  const originalPhoto = jpegDataUrl(501, 501)
  const original = globalThis.fetch
  const actions: string[] = []
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    actions.push(actionOf(init))
    return jsonResponse({
      ok: true,
      photos: { 'alana-aidan-0313': originalPhoto },
      photoKeys: { 'alana-aidan-0313': 'file-a' },
    })
  }) as typeof fetch

  try {
    const result = await adminPhotos('secret', ['alana-aidan-0313'])
    assert.equal(result.photos['alana-aidan-0313'], originalPhoto)
    assert.deepEqual(actions, ['adminPhotos'])
  } finally {
    globalThis.fetch = original
  }
})

test('cache adminCouple can recover photoKey from the planner Couple photo field', async () => {
  const original = globalThis.fetch
  globalThis.fetch = (async () => {
    return jsonResponse({
      ok: true,
      couple: { token: 'alana-aidan-0313', names: 'Alana & Aidan', photo: TINY },
      fields: { 'Couple photo': 'https://drive.google.com/file/d/abc123DEF_-/view' },
    })
  }) as typeof fetch

  try {
    const detail = await adminCouple('secret', 'alana-aidan-0313')
    assert.equal(detail.photo, '')
    assert.equal(detail.photoKey, 'abc123DEF_-')
  } finally {
    globalThis.fetch = original
  }
})

test('adminPhotos keeps a sharp batch photo and does not fetch the full file', async () => {
  const original = globalThis.fetch
  const actions: string[] = []
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    actions.push(actionOf(init))
    return jsonResponse({
      ok: true,
      photos: { 'gigi-michael-0717': SHARP },
      photoKeys: { 'gigi-michael-0717': 'file-b' },
    })
  }) as typeof fetch

  try {
    const result = await adminPhotos('secret', ['gigi-michael-0717'])
    assert.equal(result.photos['gigi-michael-0717'], SHARP)
    assert.deepEqual(actions, ['adminPhotos'])
  } finally {
    globalThis.fetch = original
  }
})
