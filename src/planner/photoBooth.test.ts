import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PHOTO_BOOTH_FIELDS, PHOTO_BOOTH_ITEMS } from './photoBooth.ts'

function fieldKeys(knownVenue: boolean): string[] {
  return PHOTO_BOOTH_ITEMS.filter((item) => item.kind === 'field' && (knownVenue ? !item.newVenue : true)).map(
    (item) => (item.kind === 'field' ? item.key : ''),
  )
}

test('photo booth attendant food and other info sit at the bottom of the section', () => {
  const newVenueKeys = fieldKeys(false)
  const knownVenueKeys = fieldKeys(true)
  assert.deepEqual(newVenueKeys.slice(-2), ['Photo Booth: Attendant food', 'Photo Booth: Other info'])
  assert.deepEqual(knownVenueKeys.slice(-2), ['Photo Booth: Attendant food', 'Photo Booth: Other info'])
  assert.equal(newVenueKeys.includes('Photo Booth: Backdrop'), true)
  assert.ok(newVenueKeys.indexOf('Photo Booth: Props') < newVenueKeys.indexOf('Photo Booth: Attendant food'))
  assert.ok(knownVenueKeys.indexOf('Photo Booth: Day-of contact') < knownVenueKeys.indexOf('Photo Booth: Backdrop'))
})

test('photo booth field keys stay the same after the reorder', () => {
  const keys = PHOTO_BOOTH_FIELDS.map((field) => field.key)
  assert.deepEqual(
    [...keys].sort(),
    [
      'Photo Booth: Attendant food',
      'Photo Booth: Backdrop',
      'Photo Booth: Ceiling height',
      'Photo Booth: Connectivity',
      'Photo Booth: Day-of contact',
      'Photo Booth: Load-in instructions',
      'Photo Booth: Load-in time',
      'Photo Booth: Other info',
      'Photo Booth: Personalization',
      'Photo Booth: Power',
      'Photo Booth: Print size',
      'Photo Booth: Props',
      'Photo Booth: Space',
      'Photo Booth: Template',
      'Photo Booth: Terrain',
      'Photo Booth: Weather plan',
      'Photo Booth: WiFi details',
    ].sort(),
  )
})

test('photo booth schedule-a-call link uses the Google Calendar planning URL', () => {
  const note = PHOTO_BOOTH_ITEMS.find((item) => item.kind === 'note' && item.href)
  assert.equal(note && note.kind === 'note' ? note.href : '', 'https://calendar.app.google/eDaNw6DmHQ8dWAWdA')
})
