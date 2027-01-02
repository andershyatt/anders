import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { payPageEventDate, resolvePayPageState } from './payState.ts'
import { formatCoupleDate } from '../planner/format.ts'

const payApp = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'PayApp.tsx'), 'utf8')
const pipelineApp = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../pipeline/PipelineApp.tsx'), 'utf8')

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

test('payment page keeps ACH underway instead of offering another retainer payment', () => {
  const state = resolvePayPageState({
    signed: true,
    payment: { ...unpaidRetainer, retainerPending: true },
  })
  assert.equal(state.mode, 'pending')
  assert.equal(state.pendingKind, 'retainer')
  assert.equal(state.due, null)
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

test('payment page shows the retainer as paid as soon as a card payment settles', () => {
  const state = resolvePayPageState({
    signed: true,
    payment: { ...unpaidRetainer, retainerPaid: true, retainerPending: false },
  })
  assert.equal(state.mode, 'due')
  assert.deepEqual(state.due, { kind: 'balance', amount: 2200 })
})

test('unsigned couples wait to pay the retainer', () => {
  const state = resolvePayPageState({ signed: false, payment: unpaidRetainer })
  assert.equal(state.mode, 'unsigned')
})

test('payment page formats the event date the same way the planner does', () => {
  assert.equal(payPageEventDate('2027-05-15'), formatCoupleDate('2027-05-15'))
  assert.equal(payPageEventDate('2027-05-15'), 'Saturday, May 15th, 2027')
  assert.equal(payPageEventDate('  2027-05-15  '), 'Saturday, May 15th, 2027')
})

test('payment page omits a missing event date', () => {
  assert.equal(payPageEventDate(''), '')
  assert.equal(payPageEventDate('   '), '')
  assert.equal(payPageEventDate(null), '')
  assert.equal(payPageEventDate(undefined), '')
})

test('first payment confirmation hides the planner link and Pipeline still opens planners', () => {
  assert.equal(payApp.includes("You're booked!"), false)
  assert.equal(payApp.includes('firstPaymentConfirmationCopy'), true)
  assert.equal(payApp.includes('payPageShowsPlannerLink'), true)
  assert.equal(payApp.includes('showPlannerLink ?'), true)
  assert.equal(payApp.includes('Open your planner'), true)
  assert.equal(payApp.includes('/planner/?c='), true)
  assert.equal(pipelineApp.includes('Open planner'), true)
  assert.equal(pipelineApp.includes('shortPlannerUrl'), false)
  assert.equal(pipelineApp.includes('plannerLink(token)'), true)
})
