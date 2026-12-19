import assert from 'node:assert/strict'
import { test } from 'node:test'
import { plannerHasLocalEdits, preservePlannerEdits } from './preserveEdits.ts'

test('fresh load keeps fields the user changed while updating', () => {
  const saved = { Names: 'Jordan', Timeline: 'Old' }
  const current = { Names: 'Jordan', Timeline: 'Edited while updating' }
  const server = { Names: 'Jordan & Sam', Timeline: 'Server timeline', Notes: 'New' }
  assert.equal(plannerHasLocalEdits(current, saved), true)
  assert.deepEqual(preservePlannerEdits(server, current, saved), {
    Names: 'Jordan & Sam',
    Timeline: 'Edited while updating',
    Notes: 'New',
  })
})
