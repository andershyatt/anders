import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fitNotesHeight, NOTES_MIN_LINES, notesMinHeightPx } from './growNotes.ts'

test('private notes keep a three-line minimum and grow to the full text height', () => {
  assert.equal(NOTES_MIN_LINES, 3)
  const minHeight = notesMinHeightPx(22, 18, 2)
  assert.equal(minHeight, 86)
  assert.equal(fitNotesHeight(40, minHeight), minHeight)
  assert.equal(fitNotesHeight(140.2, minHeight), 141)
  assert.equal(fitNotesHeight(0, minHeight), minHeight)
})
