import assert from 'node:assert/strict'
import { test } from 'node:test'
import { visibleSections, type BookedServices } from './fields.ts'
import {
  TEAM_DIETARY,
  VENUE_FAQ_INTRO,
  arrivalAnswer,
  arrivalTimeLabel,
  dietaryLinesForTeam,
  plannerShowsVenueFaq,
  venueFaqAnswers,
} from './venueFaq.ts'

const LIVE: BookedServices = {
  live: true,
  dj: false,
  photobooth: false,
  knownVenue: true,
  venueQuestions: false,
}

test('venue FAQ intro uses the couple-facing share line', () => {
  assert.equal(VENUE_FAQ_INTRO, 'If they ask about any of these subjects, you can share these answers.')
})

test('venue FAQ shows only on wedding planners', () => {
  assert.equal(plannerShowsVenueFaq('Wedding'), true)
  assert.equal(plannerShowsVenueFaq('Party'), false)
  assert.equal(plannerShowsVenueFaq('Corporate'), false)
  const wedding = visibleSections({ ...LIVE, dj: true }, {}, false, 'Wedding').map((section) => section.id)
  assert.equal(wedding[0], 'basics')
  assert.equal(wedding[1], 'wedding-details')
})

test('party and corporate planners do not get a Details section or the venue FAQ card', () => {
  for (const gig of ['Party', 'Corporate'] as const) {
    const ids = visibleSections(LIVE, {}, false, gig).map((section) => section.id)
    assert.equal(plannerShowsVenueFaq(gig), false)
    assert.equal(ids.includes('details'), false)
    assert.equal(ids.includes('wedding-details'), false)
    assert.deepEqual(ids.slice(0, 2), ['basics', 'timeline'])
  }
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
