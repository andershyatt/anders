import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { PlannerField } from './fields.ts'
import { djOnlyCeremony, LIVE_DJ_EXTRA, liveDjCeremony, liveOnlyCeremony } from './liveDj.ts'

function find(key: string): PlannerField {
  return LIVE_DJ_EXTRA.find((field) => field.key === key) ?? { key, label: key, kind: 'text' }
}

const CEREMONY_BLURB =
  'Plan the music for your ceremony, from guest arrival to walking down the aisle (processional) and your exit (recessional).'
const PRE_CEREMONY_NOTE =
  'Background music while guests arrive and take their seats, typically starting up to 30 minutes before the ceremony.'

test('ceremony and pre-ceremony yellow-box wording is shared across wedding templates', () => {
  for (const section of [liveDjCeremony(find), djOnlyCeremony(find), liveOnlyCeremony(find)]) {
    assert.equal(section.blurb, CEREMONY_BLURB)
    const preCeremony = section.fields.find((field) => field.heading === 'Pre-ceremony music / Guest arrival')
    assert.equal(preCeremony?.note, PRE_CEREMONY_NOTE)
  }
})
