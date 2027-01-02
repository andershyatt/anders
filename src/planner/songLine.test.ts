import assert from 'node:assert/strict'
import { test } from 'node:test'
import { collapsedSubsectionSongs, specialDanceRows } from './songLine.ts'

const SERVICES = { live: true, dj: true }

test('special dance rows omit a private last dance unless the couple said Yes', () => {
  const saved = {
    'Private last dance': 'God Only Knows – The Beach Boys',
    'Private last dance format': 'Full',
  }
  assert.deepEqual(
    specialDanceRows({ ...saved, 'Private last dance wanted': 'No' }, SERVICES).map((row) => row.moment),
    [],
  )
  assert.deepEqual(
    specialDanceRows(saved, SERVICES).map((row) => row.moment),
    [],
  )
  const yes = specialDanceRows({ ...saved, 'Private last dance wanted': 'Yes' }, SERVICES)
  assert.equal(yes.length, 1)
  assert.equal(yes[0]?.moment, 'Private last dance')
  assert.equal(yes[0]?.length, '')
  assert.equal(yes[0]?.song, 'God Only Knows - The Beach Boys')
})

test('last song rows omit stored Full or Shortened length', () => {
  const rows = specialDanceRows(
    {
      'Last song of the night with guests': "Don't Stop Believin' – Journey",
      'Last song format': 'Full',
    },
    SERVICES,
  )
  assert.equal(rows[0]?.moment, 'Last song of the night')
  assert.equal(rows[0]?.length, '')
})

test('collapsed last dance songs stay hidden unless the couple said Yes', () => {
  const fields = {
    'Private last dance wanted': 'No',
    'Private last dance': 'God Only Knows – The Beach Boys',
  }
  assert.deepEqual(collapsedSubsectionSongs('Private last dance wanted', fields), [])
  assert.deepEqual(collapsedSubsectionSongs('Private last dance section', { 'Private last dance': 'Song' }), [])
  assert.deepEqual(
    collapsedSubsectionSongs('Private last dance wanted', { ...fields, 'Private last dance wanted': 'Yes' }),
    ['God Only Knows - The Beach Boys'],
  )
})
