import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import {
  PHOTO_CACHE_VERSION,
  couplePhotoKey,
  hydrateCouplePhoto,
  photoKeyFromSource,
  photoSizeFromDataUrl,
  readCachedPhoto,
  resetPhotoCacheMemory,
  setPhotoSizeInspector,
  tokensNeedingPhotoFetch,
  writeCachedPhoto,
  deleteCachedPhoto,
} from './photoCache.ts'

afterEach(() => {
  setPhotoSizeInspector(null)
  resetPhotoCacheMemory()
})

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

test('photo keys use the Drive file id from the sheet URL', () => {
  assert.equal(photoKeyFromSource('https://drive.google.com/file/d/abc123DEF_-/view'), 'abc123DEF_-')
  assert.equal(photoKeyFromSource('https://drive.google.com/open?id=abc123DEF_-'), 'abc123DEF_-')
  assert.equal(photoKeyFromSource(''), '')
})

test('JPEG data URLs report pixel dimensions without Image', () => {
  assert.deepEqual(photoSizeFromDataUrl(SHARP), { width: 1600, height: 1200 })
  assert.deepEqual(photoSizeFromDataUrl(TINY), { width: 160, height: 120 })
})

test('admin photo requests skip couples whose cached photo still matches', () => {
  const couples = [
    { token: 'keep', photoKey: 'file-a', photo: '' },
    { token: 'changed', photoKey: 'file-b', photo: '' },
    { token: 'none', photoKey: '', photo: '' },
    { token: 'fresh', photoKey: 'file-c', photo: SHARP },
  ]
  const cached = {
    keep: {
      token: 'keep',
      photoKey: 'file-a',
      dataUrl: SHARP,
      v: PHOTO_CACHE_VERSION,
      width: 1600,
      height: 1200,
    },
    changed: {
      token: 'changed',
      photoKey: 'file-old',
      dataUrl: SHARP,
      v: PHOTO_CACHE_VERSION,
      width: 1600,
      height: 1200,
    },
  }
  assert.deepEqual(tokensNeedingPhotoFetch(couples, cached), ['changed', 'fresh'])
})

test('untagged and v1 cached records need a refresh even when the photo key matches', () => {
  const couples = [
    { token: 'legacy', photoKey: 'file-a', photo: TINY },
    { token: 'v1', photoKey: 'file-b', photo: TINY },
  ]
  const cached = {
    legacy: { token: 'legacy', photoKey: 'file-a', dataUrl: TINY },
    v1: { token: 'v1', photoKey: 'file-b', dataUrl: TINY, v: 1, width: 160, height: 120 },
  }
  assert.deepEqual(tokensNeedingPhotoFetch(couples, cached), ['legacy', 'v1'])
})

test('blank photoKey cache records need a refresh', () => {
  const couples = [{ token: 'blank', photoKey: 'file-a', photo: SHARP }]
  const cached = {
    blank: {
      token: 'blank',
      photoKey: '',
      dataUrl: SHARP,
      v: PHOTO_CACHE_VERSION,
      width: 1600,
      height: 1200,
    },
  }
  assert.deepEqual(tokensNeedingPhotoFetch(couples, cached), ['blank'])
})

test('a cached 501px original is current and does not need a refresh', () => {
  const original = jpegDataUrl(501, 501)
  const couples = [{ token: 'alana-aidan-0313', photoKey: 'file-a', photo: original }]
  const cached = {
    'alana-aidan-0313': {
      token: 'alana-aidan-0313',
      photoKey: 'file-a',
      dataUrl: original,
      v: PHOTO_CACHE_VERSION,
      width: 501,
      height: 501,
    },
  }
  assert.deepEqual(tokensNeedingPhotoFetch(couples, cached), [])
})

test('low-resolution cached records need a refresh', () => {
  const couples = [{ token: 'tiny', photoKey: 'file-a', photo: TINY }]
  const cached = {
    tiny: {
      token: 'tiny',
      photoKey: 'file-a',
      dataUrl: TINY,
      v: PHOTO_CACHE_VERSION,
      width: 160,
      height: 120,
    },
  }
  assert.deepEqual(tokensNeedingPhotoFetch(couples, cached), ['tiny'])
})

test('unknown photo keys still request a thumbnail instead of treating the couple as photo-less', () => {
  const couples = [{ token: 'unknown', photo: '' }]
  assert.deepEqual(tokensNeedingPhotoFetch(couples, {}), ['unknown'])
})

test('unknown photo keys still fetch when the list only included a tiny inline thumbnail', () => {
  const couples = [{ token: 'unknown-tiny', photo: TINY }]
  assert.deepEqual(tokensNeedingPhotoFetch(couples, {}), ['unknown-tiny'])
})

test('hydrate keeps a cached photo when the list omitted the photo key', () => {
  const cached = { token: 'keep', photoKey: 'file-a', dataUrl: SHARP }
  const hydrated = hydrateCouplePhoto({ token: 'keep', photo: '' }, cached)
  assert.equal(hydrated.photo, cached.dataUrl)
  assert.equal(hydrated.photoKey, 'file-a')
})

test('hydrate hides a tiny Drive fallback so a card hero cannot stretch it', () => {
  const cached = { token: 'keep', photoKey: 'file-a', dataUrl: TINY }
  const hydrated = hydrateCouplePhoto({ token: 'keep', photoKey: 'file-a', photo: '' }, cached)
  assert.equal(hydrated.photo, '')
  assert.equal(hydrated.photoKey, 'file-a')
})

test('hydrate keeps a 501px original, which is the full Alana photo', () => {
  const original = jpegDataUrl(501, 501)
  const cached = { token: 'alana-aidan-0313', photoKey: 'file-a', dataUrl: original }
  const hydrated = hydrateCouplePhoto({ token: 'alana-aidan-0313', photoKey: 'file-a', photo: '' }, cached)
  assert.equal(hydrated.photo, original)
})

test('hydrate hides a card photo when the backend says the couple has none, without needing a cache delete', () => {
  const cached = { token: 'gone', photoKey: 'file-a', dataUrl: SHARP }
  const hydrated = hydrateCouplePhoto({ token: 'gone', photoKey: '', photo: '' }, cached)
  assert.equal(hydrated.photo, '')
  assert.equal(hydrated.photoKey, '')
})

test('couple photo key falls back to the planner Couple photo field', () => {
  assert.equal(
    couplePhotoKey({ fields: { 'Couple photo': 'https://drive.google.com/file/d/xyz987654321/view' } }),
    'xyz987654321',
  )
})

test('memory photo cache returns a stored image for the same key', async () => {
  await writeCachedPhoto('token-1', 'file-a', SHARP)
  const stored = await readCachedPhoto('token-1', 'file-a')
  assert.equal(stored?.dataUrl, SHARP)
  assert.equal(stored?.v, PHOTO_CACHE_VERSION)
  assert.equal(stored?.width, 1600)
  assert.equal(await readCachedPhoto('token-1', 'file-b'), null)
  await deleteCachedPhoto('token-1')
  assert.equal(await readCachedPhoto('token-1'), null)
})

test('low-res thumbnails are not persisted and cannot overwrite a sharp cached photo', async () => {
  assert.equal(await writeCachedPhoto('token-tiny', 'file-a', TINY), null)
  assert.equal(await readCachedPhoto('token-tiny'), null)

  await writeCachedPhoto('token-sharp', 'file-a', SHARP)
  const kept = await writeCachedPhoto('token-sharp', 'file-a', TINY)
  assert.equal(kept?.dataUrl, SHARP)
  assert.equal((await readCachedPhoto('token-sharp', 'file-a'))?.dataUrl, SHARP)
})

test('a 501px original is persisted and replaces a tiny cached fallback', async () => {
  const original = jpegDataUrl(501, 501)
  const stored = await writeCachedPhoto('alana-aidan-0313', 'file-a', original)
  assert.equal(stored?.dataUrl, original)
  assert.equal(stored?.width, 501)

  await writeCachedPhoto('token-upgrade', 'file-a', TINY)
  const upgraded = await writeCachedPhoto('token-upgrade', 'file-a', original)
  assert.equal(upgraded?.dataUrl, original)
})

test('injected dimension inspector rejects tiny photos in environments without Image', async () => {
  setPhotoSizeInspector(() => ({ width: 160, height: 90 }))
  assert.equal(await writeCachedPhoto('token-inject', 'file-a', 'data:image/jpeg;base64,abc'), null)
  assert.equal(await readCachedPhoto('token-inject'), null)

  setPhotoSizeInspector(() => ({ width: 1200, height: 800 }))
  const stored = await writeCachedPhoto('token-inject', 'file-a', 'data:image/jpeg;base64,abc')
  assert.equal(stored?.v, PHOTO_CACHE_VERSION)
  assert.equal(stored?.width, 1200)
})
