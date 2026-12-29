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

test('Connect stays on the HoneyBook widget', () => {
  assert.match(connect, /honeybook\.com/)
  assert.match(connect, /widget\.honeybook\.com/)
})
