import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaultBalanceDue, formatBalanceDueDate, resolvedBalanceDue } from './balanceDue.ts'

const TODAY = '2026-12-31'

test('wedding balance due is one month before the event', () => {
  assert.equal(defaultBalanceDue('2027-05-01', 'Wedding', TODAY), '2027-04-01')
  assert.equal(defaultBalanceDue('2027-05-15', 'Wedding', TODAY), '2027-04-15')
  assert.equal(defaultBalanceDue('2027-03-31', 'Wedding', TODAY), '2027-02-28')
})

test('party and corporate events are due 14 days before the event', () => {
  assert.equal(defaultBalanceDue('2027-06-12', 'Party', TODAY), '2027-05-29')
  assert.equal(defaultBalanceDue('2027-06-12', 'Corporate Event', TODAY), '2027-05-29')
})

test('short-notice bookings use two weeks before, then upon signing', () => {
  assert.equal(defaultBalanceDue('2027-01-15', 'Wedding', '2026-12-20'), '2027-01-01')
  assert.equal(defaultBalanceDue('2027-01-11', 'Wedding', TODAY), 'Upon signing')
  assert.equal(defaultBalanceDue('2027-01-10', 'Party', TODAY), 'Upon signing')
})

test('a stored contract due date wins over the computed default', () => {
  assert.equal(resolvedBalanceDue('2027-03-20', '2027-05-01', 'Wedding', TODAY), '2027-03-20')
  assert.equal(resolvedBalanceDue('Upon signing', '2027-05-01', 'Wedding', TODAY), 'Upon signing')
  assert.equal(resolvedBalanceDue('', '2027-05-01', 'Wedding', TODAY), '2027-04-01')
})

test('due dates format in America/New_York', () => {
  assert.equal(formatBalanceDueDate('2027-04-01'), 'Thursday, April 1, 2027')
  assert.equal(formatBalanceDueDate('Upon signing'), 'Upon signing')
})
