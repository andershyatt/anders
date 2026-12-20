import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PHOTO_BATCH, adminPhotos } from './api.ts'

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
}

function tokensFrom(init?: RequestInit): string[] {
  const body = JSON.parse(String(init?.body ?? '{}')) as { tokens?: unknown }
  return Array.isArray(body.tokens) ? body.tokens.flatMap((item) => (typeof item === 'string' ? [item] : [])) : []
}

test('adminPhotos applies each batch as it arrives', async () => {
  const original = globalThis.fetch
  const tokens = Array.from({ length: PHOTO_BATCH + 1 }, (_, index) => `t${index + 1}`)
  const seen: string[][] = []
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const chunk = tokensFrom(init)
    const photos: Record<string, string> = {}
    const photoKeys: Record<string, string> = {}
    for (const token of chunk) {
      photos[token] = `data:image/jpeg;base64,${token}`
      photoKeys[token] = `file-${token}`
    }
    return jsonResponse({ ok: true, photos, photoKeys })
  }) as typeof fetch

  try {
    const result = await adminPhotos('secret', tokens, (batch) => {
      seen.push(Object.keys(batch.photos))
    })
    assert.equal(seen.length, 2)
    assert.deepEqual(seen[0], tokens.slice(0, PHOTO_BATCH))
    assert.deepEqual(seen[1], tokens.slice(PHOTO_BATCH))
    assert.equal(Object.keys(result.photos).length, tokens.length)
    assert.equal(result.photoKeys.t1, 'file-t1')
  } finally {
    globalThis.fetch = original
  }
})

test('adminPhotos keeps earlier batches when a later batch fails', async () => {
  const original = globalThis.fetch
  const tokens = Array.from({ length: PHOTO_BATCH + 1 }, (_, index) => `t${index + 1}`)
  let calls = 0
  const seen: string[] = []
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    calls += 1
    const chunk = tokensFrom(init)
    if (calls > 1) throw new Error('The planner service timed out.')
    const photos: Record<string, string> = {}
    const photoKeys: Record<string, string> = {}
    for (const token of chunk) {
      photos[token] = `data:image/jpeg;base64,${token}`
      photoKeys[token] = `file-${token}`
    }
    return jsonResponse({ ok: true, photos, photoKeys })
  }) as typeof fetch

  try {
    const result = await adminPhotos('secret', tokens, (batch) => {
      seen.push(...Object.keys(batch.photos))
    })
    assert.equal(calls, 2)
    assert.deepEqual(seen, tokens.slice(0, PHOTO_BATCH))
    assert.equal(Object.keys(result.photos).length, PHOTO_BATCH)
    assert.equal(result.photos.t1, 'data:image/jpeg;base64,t1')
    assert.equal(result.photos[`t${PHOTO_BATCH + 1}`], undefined)
  } finally {
    globalThis.fetch = original
  }
})
