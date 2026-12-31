import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'planner.css'), 'utf8')

test('save bar clearance uses the measured CSS variable in nested scrollers and fallbacks', () => {
  assert.equal(css.includes('--planner-savebar-clearance'), true)
  assert.equal(css.includes('4.75rem'), false)
  assert.match(css, /\.planner-section\.is-selected \.planner-section__body \{[\s\S]*padding: 0\.35rem 0\.9rem var\(--planner-savebar-clearance\)/)
  assert.match(css, /\.planner-section-nav \{[\s\S]*max-height: calc\(100svh - var\(--planner-top-height\) - var\(--planner-savebar-clearance\)\)/)
  assert.match(css, /\.planner-savebar \{[\s\S]*z-index: 42/)
})
