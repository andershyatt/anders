import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  cardPhotoForDisplay,
  cardPhotoSrcSet,
  listPhotoForDisplay,
  listPhotoSrcSet,
  photoFitsCard,
  photoFitsList,
} from './photoDisplay.ts'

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

const TINY = jpegDataUrl(160, 120)
const ORIGINAL = jpegDataUrl(501, 501)
const SHARP = jpegDataUrl(1600, 1200)
const LIST_OK = jpegDataUrl(160, 160)

test('card pages reject a tiny Drive fallback and keep a 501px original', () => {
  assert.equal(photoFitsCard(TINY), false)
  assert.equal(cardPhotoForDisplay(TINY), '')
  assert.equal(photoFitsCard(ORIGINAL), true)
  assert.equal(cardPhotoForDisplay(ORIGINAL), ORIGINAL)
  assert.equal(photoFitsCard(SHARP), true)
})

test('list photos need at least 2x the 72px slot', () => {
  assert.equal(photoFitsList(jpegDataUrl(120, 90)), false)
  assert.equal(listPhotoForDisplay(jpegDataUrl(120, 90)), '')
  assert.equal(photoFitsList(LIST_OK), true)
  assert.equal(photoFitsList(ORIGINAL), true)
  assert.equal(photoFitsList(TINY), true)
})

test('card and list images publish srcset sizes from the photo pixels', () => {
  const card = cardPhotoSrcSet(ORIGINAL)
  assert.equal(card.srcSet, `${ORIGINAL} 501w`)
  assert.match(card.sizes, /980px/)
  assert.equal(card.width, 501)
  const list = listPhotoSrcSet(ORIGINAL)
  assert.equal(list.srcSet, `${ORIGINAL} 501w`)
  assert.equal(list.sizes, '72px')
})

test('fixture photo URLs still display on the card and list', () => {
  assert.equal(photoFitsCard('/assets/duo-ben-01.jpg'), true)
  assert.equal(photoFitsList('/assets/duo-ben-01.jpg'), true)
})
