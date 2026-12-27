import assert from 'node:assert/strict'
import test from 'node:test'
import { resolvePayPageState } from './payState.ts'

const unpaidRetainer = {
  total: '3200',
  retainer: '1000',
  balance: '2200',
  retainerPaid: false,
  balancePaid: false,
}

test('payment page collects the retainer until it is paid', () => {
  const state = resolvePayPageState({ signed: true, payment: unpaidRetainer })
  assert.equal(state.mode, 'due')
  assert.deepEqual(state.due, { kind: 'retainer', amount: 1000 })
})

test('payment page collects the balance after the retainer is paid', () => {
  const state = resolvePayPageState({
    signed: true,
    payment: { ...unpaidRetainer, retainerPaid: true },
  })
  assert.equal(state.mode, 'due')
  assert.deepEqual(state.due, { kind: 'balance', amount: 2200 })
})

test('payment page shows paid in full only when nothing remains due', () => {
  const state = resolvePayPageState({
    signed: true,
    payment: { ...unpaidRetainer, retainerPaid: true, balancePaid: true },
  })
  assert.equal(state.mode, 'paid')
  assert.equal(state.paidInFull, true)
  assert.equal(state.due, null)
})

test('unsigned couples wait to pay the retainer', () => {
  const state = resolvePayPageState({ signed: false, payment: unpaidRetainer })
  assert.equal(state.mode, 'unsigned')
})
