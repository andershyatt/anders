import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  couplePhotoKey,
  photoKeyFromSource,
  tokensNeedingPhotoFetch,
  writeCachedPhoto,
  readCachedPhoto,
  deleteCachedPhoto,
} from './photoCache.ts'

test('photo keys use the Drive file id from the sheet URL', () => {
  assert.equal(photoKeyFromSource('https://drive.google.com/file/d/abc123DEF_-/view'), 'abc123DEF_-')
  assert.equal(photoKeyFromSource('https://drive.google.com/open?id=abc123DEF_-'), 'abc123DEF_-')
  assert.equal(photoKeyFromSource(''), '')
})

test('admin photo requests skip couples whose cached photo still matches', () => {
  const couples = [
    { token: 'keep', photoKey: 'file-a', photo: '' },
    { token: 'changed', photoKey: 'file-b', photo: '' },
    { token: 'none', photoKey: '', photo: '' },
    { token: 'fresh', photoKey: 'file-c', photo: 'data:image/jpeg;base64,abc' },
  ]
  const cached = {
    keep: { token: 'keep', photoKey: 'file-a', dataUrl: 'data:image/jpeg;base64,keep' },
    changed: { token: 'changed', photoKey: 'file-old', dataUrl: 'data:image/jpeg;base64,old' },
  }
  assert.deepEqual(tokensNeedingPhotoFetch(couples, cached), ['changed'])
})

test('couple photo key falls back to the planner Couple photo field', () => {
  assert.equal(
    couplePhotoKey({ fields: { 'Couple photo': 'https://drive.google.com/file/d/xyz987654321/view' } }),
    'xyz987654321',
  )
})

test('memory photo cache returns a stored image for the same key', async () => {
  await writeCachedPhoto('token-1', 'file-a', 'data:image/jpeg;base64,abc')
  assert.equal((await readCachedPhoto('token-1', 'file-a'))?.dataUrl, 'data:image/jpeg;base64,abc')
  assert.equal(await readCachedPhoto('token-1', 'file-b'), null)
  await deleteCachedPhoto('token-1')
  assert.equal(await readCachedPhoto('token-1'), null)
})
