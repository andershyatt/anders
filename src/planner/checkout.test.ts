import assert from 'node:assert/strict'
import test from 'node:test'
import {
  achSavingsDollars,
  checkoutCents,
  checkoutDue,
  paymentDollars,
  paymentSuccessCopy,
} from './checkout.ts'

test('ACH checkout is 1% off and card checkout is the full amount', () => {
  assert.equal(checkoutCents(1000, 'card'), 100000)
  assert.equal(checkoutCents(1000, 'ach'), 99000)
  assert.equal(checkoutCents(2200, 'card'), 220000)
  assert.equal(checkoutCents(2200, 'ach'), 217800)
})

test('ACH and card cents round to the nearest cent', () => {
  assert.equal(checkoutCents(10.1, 'ach'), 1000)
  assert.equal(checkoutCents(10.01, 'ach'), 991)
  assert.equal(checkoutCents(10.015, 'card'), 1002)
  assert.equal(checkoutCents(99.99, 'ach'), 9899)
  assert.equal(achSavingsDollars(1000), 10)
})

test('payment amounts read sheet currency text', () => {
  assert.equal(paymentDollars('$1,000.00'), 1000)
  assert.equal(paymentDollars('2200'), 2200)
  assert.equal(paymentDollars(''), 0)
})

test('retainer buttons wait for a signed contract, then balance buttons follow a paid retainer', () => {
  assert.deepEqual(
    checkoutDue({ signed: true, retainer: '1000', retainerPaid: false, balance: '2200', balancePaid: false }),
    { kind: 'retainer', amount: 1000 },
  )
  assert.equal(
    checkoutDue({ signed: false, retainer: '1000', retainerPaid: false, balance: '2200', balancePaid: false }),
    null,
  )
  assert.deepEqual(
    checkoutDue({ signed: true, retainer: '1000', retainerPaid: true, balance: '2200', balancePaid: false }),
    { kind: 'balance', amount: 2200 },
  )
  assert.equal(
    checkoutDue({ signed: true, retainer: '1000', retainerPaid: true, balance: '2200', balancePaid: true }),
    null,
  )
})

test('success banners distinguish ACH settlement from card receipt', () => {
  assert.match(paymentSuccessCopy('retainer', 'ach'), /few business days/)
  assert.match(paymentSuccessCopy('balance', 'card'), /received/)
})
