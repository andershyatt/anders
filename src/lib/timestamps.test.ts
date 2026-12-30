import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  formatSavedAt,
  formatSavedAtShort,
  formatUpdatedStamp,
  parseTimestamp,
  sheetsSerialToDate,
} from './timestamps.ts'

const KEEGAN_SERIAL = 46386.254166666666

test('Sheets serial 46386.254166666666 is Dec 30, 2026 06:06 UTC', () => {
  const date = sheetsSerialToDate(KEEGAN_SERIAL)
  assert.ok(date)
  assert.equal(date.toISOString(), '2026-12-30T06:06:00.000Z')
})

test('pipeline formatter shows the Keegan serial in America/New_York', () => {
  assert.equal(formatUpdatedStamp(KEEGAN_SERIAL), 'Dec 30, 1:06 AM')
  assert.equal(formatUpdatedStamp(String(KEEGAN_SERIAL)), 'Dec 30, 1:06 AM')
})

test('pipeline formatter never renders a raw number', () => {
  assert.equal(formatUpdatedStamp('46386.254166666666'), 'Dec 30, 1:06 AM')
  assert.equal(formatUpdatedStamp(12), '')
  assert.equal(formatUpdatedStamp('12'), '')
  assert.equal(formatUpdatedStamp(999999999), '')
})

test('pipeline formatter accepts ISO strings and epoch millis', () => {
  assert.equal(formatUpdatedStamp('2026-12-30T06:06:00.000Z'), 'Dec 30, 1:06 AM')
  assert.equal(formatUpdatedStamp('2026-12-30T01:06:00-05:00'), 'Dec 30, 1:06 AM')
  const millis = Date.parse('2026-12-30T06:50:00.000Z')
  assert.equal(formatUpdatedStamp(millis), 'Dec 30, 1:50 AM')
  assert.equal(formatUpdatedStamp(String(millis)), 'Dec 30, 1:50 AM')
})

test('pipeline formatter keeps legacy America/New_York wall-clock stamps', () => {
  assert.equal(formatUpdatedStamp('2026-12-30 01:50'), 'Dec 30, 1:50 AM')
  assert.equal(formatUpdatedStamp('2026-12-05 21:36'), 'Dec 5, 9:36 PM')
})

test('planner saved labels use America/New_York and hide raw serials', () => {
  assert.equal(formatSavedAt('2026-12-30T06:06:00.000Z'), 'Dec 30, 2026, 1:06 AM')
  assert.equal(formatSavedAt(KEEGAN_SERIAL), 'Dec 30, 2026, 1:06 AM')
  assert.equal(formatSavedAtShort(String(KEEGAN_SERIAL)), 'Dec 30, 1:06 AM')
  assert.equal(formatSavedAt(12), '')
})

test('parseTimestamp reads Date objects and rejects empty values', () => {
  const date = new Date('2026-12-30T06:06:00.000Z')
  assert.equal(parseTimestamp(date)?.toISOString(), date.toISOString())
  assert.equal(parseTimestamp(''), null)
  assert.equal(parseTimestamp(null), null)
})
