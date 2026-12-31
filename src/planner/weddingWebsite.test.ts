import assert from 'node:assert/strict'
import { test } from 'node:test'
import { weddingWebsiteHref } from './weddingWebsite.ts'

test('wedding website links add https when it is missing', () => {
  assert.equal(weddingWebsiteHref('averyandjordan.example'), 'https://averyandjordan.example/')
  assert.equal(weddingWebsiteHref('www.zola.com/wedding/avery'), 'https://www.zola.com/wedding/avery')
  assert.equal(weddingWebsiteHref('https://lauraandcarmen.example'), 'https://lauraandcarmen.example/')
  assert.equal(weddingWebsiteHref('http://example.com/wedding'), 'http://example.com/wedding')
})

test('wedding website links stay hidden for blank or unsafe values', () => {
  assert.equal(weddingWebsiteHref(''), null)
  assert.equal(weddingWebsiteHref('   '), null)
  assert.equal(weddingWebsiteHref('javascript:alert(1)'), null)
  assert.equal(weddingWebsiteHref('mailto:hello@example.com'), null)
})
