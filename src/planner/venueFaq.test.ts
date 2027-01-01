import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  TEAM_DIETARY,
  VENUE_FAQ_INTRO,
  arrivalAnswer,
  arrivalTimeLabel,
  dietaryLinesForTeam,
  venueFaqAnswers,
} from './venueFaq.ts'

test('venue FAQ intro uses the couple-facing share line', () => {
  assert.equal(VENUE_FAQ_INTRO, 'If they ask about any of these subjects, you can share these answers.')
})

test('dietary notes stay in one editable constant', () => {
  assert.deepEqual(
    TEAM_DIETARY.map((person) => [person.name, person.note]),
    [
      ['Anders', 'none'],
      ['Ben', 'none'],
      ['Angella', 'vegetarian, but also eats salmon'],
    ],
  )
})

test('dietary answers list only team members with known notes', () => {
  assert.deepEqual(dietaryLinesForTeam('Anders Hyatt (DJ and emcee)\nBen Solis\nPhoto booth attendant'), [
    { name: 'Anders', note: 'none' },
    { name: 'Ben', note: 'none' },
  ])
  assert.deepEqual(dietaryLinesForTeam('Angella\nAnders'), [
    { name: 'Angella', note: 'vegetarian, but also eats salmon' },
    { name: 'Anders', note: 'none' },
  ])
})

test('dietary answers fall back to Anders when no known team member is listed', () => {
  assert.deepEqual(dietaryLinesForTeam(''), [{ name: 'Anders', note: 'none' }])
  assert.deepEqual(dietaryLinesForTeam('Photo booth attendant'), [{ name: 'Anders', note: 'none' }])
})

test('arrival copy uses two hours for weddings and one hour for parties and corporate events', () => {
  assert.equal(arrivalAnswer('Wedding', ''), 'We arrive about 2 hours before the start of a wedding.')
  assert.equal(arrivalAnswer('Party', ''), 'We arrive about 1 hour before the start of a party.')
  assert.equal(arrivalAnswer('Corporate Event', ''), 'We arrive about 1 hour before the start of a corporate event.')
})

test('arrival copy includes the computed time when a start time is saved', () => {
  assert.equal(
    arrivalAnswer('Wedding', '4:00 PM'),
    "We arrive about 2 hours before the start of a wedding. Your event starts at 4:00 PM, so we'll plan to arrive around 2:00 PM.",
  )
  assert.equal(
    arrivalAnswer('Party', '7:30 PM'),
    "We arrive about 1 hour before the start of a party. Your event starts at 7:30 PM, so we'll plan to arrive around 6:30 PM.",
  )
  assert.deepEqual(arrivalTimeLabel('1:00 AM', 2), { time: '11:00 PM', previousDay: true })
  assert.match(arrivalAnswer('Wedding', '1:00 AM'), /11:00 PM the evening before/)
})

test('venue FAQ answers stay read-only copy for the couple to pass along', () => {
  const answers = venueFaqAnswers({
    eventType: 'Wedding',
    startTime: '4:00 PM',
    team: 'Anders\nBen\nPhoto booth attendant',
  })
  assert.match(answers.coi, /certificate of insurance/)
  assert.match(answers.coi, /additionally insured/)
  assert.match(answers.table, /6-foot table with linen/)
  assert.deepEqual(answers.dietary, [
    { name: 'Anders', note: 'none' },
    { name: 'Ben', note: 'none' },
  ])
})
