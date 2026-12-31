import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const contact = readFileSync(join(root, 'public/contact-form/index.html'), 'utf8')
const brochure = readFileSync(join(root, 'public/brochure/index.html'), 'utf8')
const connect = readFileSync(join(root, 'src/pages/Connect.tsx'), 'utf8')

test('public contact form hides the test Pipeline token and Fill it out again controls', () => {
  assert.equal(contact.includes('Pipeline token'), false)
  assert.equal(contact.includes('Fill it out again'), false)
  assert.equal(contact.includes('id="saved-token"'), false)
  assert.equal(contact.includes('id="again"'), false)
})

test('brochure still reads the ?c= Pipeline token and sends it with selections', () => {
  assert.equal(brochure.includes('Pipeline token'), false)
  assert.equal(brochure.includes('Fill it out again'), false)
  assert.match(brochure, /var brochureToken = \(q\.get\("c"\) \|\| ""\)\.trim\(\)/)
  assert.match(brochure, /if \(brochureToken\) data\.token = brochureToken/)
  assert.match(brochure, /action: "brochurePrefill", token: brochureToken/)
})

test('contact form includes Google, a missing-field hint, and a friendlier sending label', () => {
  assert.equal(contact.includes('<option>Google</option>'), true)
  assert.equal(contact.includes('id="send-hint"'), true)
  assert.equal(contact.includes('Sending your inquiry'), true)
  assert.equal(contact.includes("send.textContent = 'Sending'"), false)
})

test('brochure summary keeps prices on one line and progress uses the real bar height', () => {
  assert.match(brochure, /\.lines li span\.amt\{[^}]*white-space:nowrap/)
  assert.match(brochure, /\.totals dd\{flex:none;white-space:nowrap/)
  assert.equal(brochure.includes('bar.bottom + 56'), false)
  assert.equal(brochure.includes('function spyLine()'), true)
  assert.equal(brochure.includes('barHeight() + 20'), true)
  assert.equal(brochure.includes('jumpIndex = k'), true)
  assert.equal(brochure.includes('IntersectionObserver'), true)
})

test('contact form waits for a Places venue pick and formats the still-needed list', () => {
  assert.equal(contact.includes('function venueReady()'), true)
  assert.equal(contact.includes('venueManualAllowed'), true)
  assert.equal(contact.includes("items[0] + ' and ' + items[1]"), true)
  assert.equal(contact.includes("missing.slice(0, -1).join(', ') + ', and '"), false)
  assert.equal(contact.includes('Place search is unavailable. You can still type the venue.'), true)
  assert.equal(contact.includes('No matching places. Keep typing, or enter the venue yourself.'), true)
})

test('Connect stays on the HoneyBook widget', () => {
  assert.match(connect, /honeybook\.com/)
  assert.match(connect, /widget\.honeybook\.com/)
})
