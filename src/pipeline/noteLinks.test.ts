import assert from 'node:assert/strict'
import { test } from 'node:test'
import { noteLinks } from './noteLinks.ts'

test('noteLinks finds unique http URLs and keeps the textarea text unchanged', () => {
  const notes = [
    'Parents are hosting the rehearsal.',
    'Planning call notes (Dec 31, 2026): https://docs.google.com/document/d/1tCecg5vaC14mgqsg5nxFF09EpWR-5quULG9RhECNZzY/edit',
    'Same doc again: https://docs.google.com/document/d/1tCecg5vaC14mgqsg5nxFF09EpWR-5quULG9RhECNZzY/edit',
    'Ignore javascript:alert(1)',
  ].join('\n')
  assert.deepEqual(noteLinks(notes), [
    { href: 'https://docs.google.com/document/d/1tCecg5vaC14mgqsg5nxFF09EpWR-5quULG9RhECNZzY/edit', label: 'Open' },
  ])
})

test('noteLinks returns nothing when Private notes have no URLs', () => {
  assert.deepEqual(noteLinks('Call after 6.'), [])
  assert.deepEqual(noteLinks(''), [])
})
