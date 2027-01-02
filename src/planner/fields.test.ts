import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  answeredProgress,
  applyRemovedSections,
  fieldAnswerVisible,
  fieldsForSave,
  plannerProgressCount,
  visibleSections,
  type BookedServices,
} from './fields.ts'

const LIVE_DJ: BookedServices = {
  live: true,
  dj: true,
  photobooth: false,
  knownVenue: true,
  venueQuestions: false,
}

const DJ_ONLY: BookedServices = {
  live: false,
  dj: true,
  photobooth: false,
  knownVenue: true,
  venueQuestions: false,
}

const FOLLOW_UPS = ['Private last dance', 'Private last dance notes'] as const
const LIVE_DJ_FOLLOW_UPS = ['Private last dance', 'Private last dance format', 'Private last dance notes'] as const

function receptionKeys(services: BookedServices, fields: Record<string, string>): string[] {
  const sections = applyRemovedSections(visibleSections(services, fields), fields)
  return sections.find((section) => section.id === 'reception')?.fields.map((field) => field.key) ?? []
}

test('private last dance follow-ups show only after Yes', () => {
  for (const services of [LIVE_DJ, DJ_ONLY]) {
    for (const wanted of ['', 'No', 'no']) {
      const fields = {
        'Private last dance wanted': wanted,
        'Private last dance': 'God Only Knows – The Beach Boys',
        'Private last dance format': 'Full',
        'Private last dance notes': 'Photographer stays.',
      }
      const keys = receptionKeys(services, fields)
      assert.equal(keys.includes('Private last dance wanted'), true)
      for (const key of FOLLOW_UPS) {
        assert.equal(fieldAnswerVisible(key, services, fields), false, `${key} hidden when wanted is ${wanted || 'blank'}`)
        assert.equal(keys.includes(key), false)
      }
    }

    const yes = {
      'Private last dance wanted': 'Yes',
      'Private last dance': 'God Only Knows – The Beach Boys',
      'Private last dance format': 'Full',
      'Private last dance notes': 'Photographer stays.',
    }
    const keys = receptionKeys(services, yes)
    const shown = services.live && services.dj ? LIVE_DJ_FOLLOW_UPS : FOLLOW_UPS
    for (const key of shown) {
      assert.equal(fieldAnswerVisible(key, services, yes), true)
      assert.equal(keys.includes(key), true)
    }
    if (!(services.live && services.dj)) {
      assert.equal(fieldAnswerVisible('Private last dance format', services, yes), false)
      assert.equal(keys.includes('Private last dance format'), false)
      assert.equal(keys.includes('Last song format'), false)
    } else {
      assert.equal(keys.includes('Last song format'), true)
    }
  }
})

test('last song length stays stored and is not asked on DJ-only planners', () => {
  const fields = {
    'Last song of the night with guests': "Don't Stop Believin' – Journey",
    'Last song format': 'Full',
    'Private last dance wanted': 'Yes',
    'Private last dance': 'God Only Knows – The Beach Boys',
    'Private last dance format': 'Shortened',
  }
  const djKeys = receptionKeys(DJ_ONLY, fields)
  assert.equal(djKeys.includes('Last song format'), false)
  assert.equal(djKeys.includes('Private last dance format'), false)
  const saved = fieldsForSave(fields, DJ_ONLY)
  assert.equal('Last song format' in saved, false)
  assert.equal('Private last dance format' in saved, false)
  assert.equal(fields['Last song format'], 'Full')
  assert.equal(fields['Private last dance format'], 'Shortened')
})

test('hidden last dance answers stay saved and stay out of progress', () => {
  const declined = {
    'Private last dance wanted': 'No',
    'Private last dance': 'God Only Knows – The Beach Boys',
    'Private last dance format': 'Full',
    'Private last dance notes': 'Photographer stays.',
  }
  const blank = {
    'Private last dance': 'God Only Knows – The Beach Boys',
    'Private last dance format': 'Shortened',
  }
  const accepted = { ...declined, 'Private last dance wanted': 'Yes' }

  const declinedSections = applyRemovedSections(visibleSections(LIVE_DJ, declined), declined)
  const blankSections = applyRemovedSections(visibleSections(LIVE_DJ, blank), blank)
  const acceptedSections = applyRemovedSections(visibleSections(LIVE_DJ, accepted), accepted)
  const declinedCount = plannerProgressCount(declinedSections, declined, true)
  const blankCount = plannerProgressCount(blankSections, blank, true)
  const acceptedCount = plannerProgressCount(acceptedSections, accepted, true)

  assert.equal(declinedCount.total, blankCount.total)
  assert.ok(acceptedCount.total > declinedCount.total)
  assert.equal(answeredProgress(declinedSections, declined, true), declinedCount.percent)
  assert.ok(declinedCount.percent >= blankCount.percent)

  const saved = fieldsForSave(declined, LIVE_DJ)
  assert.equal(saved['Private last dance wanted'], 'No')
  assert.equal('Private last dance format' in saved, false)
  assert.equal('Private last dance' in saved, false)
  assert.equal(declined['Private last dance format'], 'Full')
  assert.equal(declined['Private last dance'], 'God Only Knows – The Beach Boys')
})
