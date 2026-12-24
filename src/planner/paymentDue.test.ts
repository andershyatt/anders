import assert from 'node:assert/strict'
import test from 'node:test'
import { balanceDueValue, oneMonthBefore } from './paymentDue.ts'

test('one month before May 15 is April 15', () => {
  assert.equal(oneMonthBefore('2027-05-15'), '2027-04-15')
})

test('stored balance due dates are shown with the balance', () => {
  assert.equal(
    balanceDueValue('$2,200.00', '2027-04-15', true),
    '$2,200.00 · due Thursday, April 15th, 2027',
  )
})

test('a missing wedding due date describes the rule and does not invent a stored date', () => {
  assert.equal(balanceDueValue('$2,200.00', '', true), '$2,200.00 · due one month before the wedding')
  assert.equal(balanceDueValue('$2,200.00', undefined, false), '$2,200.00')
})
