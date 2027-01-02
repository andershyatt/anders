import assert from 'node:assert/strict'
import test from 'node:test'
import {
  achSavingsDollars,
  allowedPaymentMethodType,
  checkoutCents,
  checkoutDue,
  checkoutMethodForButton,
  paymentAfterCheckout,
  paymentStatusLabel,
  paymentUnderwayCopy,
  plannerBasicsStatus,
  plannerBasicsStatusTone,
  payCheckoutOptions,
  payPageDue,
  paymentsComplete,
  paymentDollars,
  paymentSuccessCopy,
  firstPaymentConfirmationCopy,
  payPageShowsPlannerLink,
  payPagePaidCopy,
  payPageUnderwayCopy,
  FIRST_PAYMENT_BOOKED_DETAIL,
  FIRST_PAYMENT_PENDING_DETAIL,
} from './checkout.ts'
import { payLink, payPageHref, plannerLink } from './config.ts'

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

test('ACH underway hides the pay button until the transfer settles or fails', () => {
  assert.equal(
    checkoutDue({
      signed: true,
      retainer: '1000',
      retainerPaid: false,
      retainerPending: true,
      balance: '2200',
      balancePaid: false,
    }),
    null,
  )
  assert.equal(
    checkoutDue({
      signed: true,
      retainer: '1000',
      retainerPaid: true,
      balance: '2200',
      balancePaid: false,
      balancePending: true,
    }),
    null,
  )
  assert.equal(paymentStatusLabel(false, true), 'Underway')
  assert.equal(paymentStatusLabel(true, false), 'Yes')
  assert.equal(paymentUnderwayCopy('retainer'), 'Retainer bank transfer underway')
  assert.equal(paymentUnderwayCopy('balance'), 'Balance bank transfer underway')
  assert.equal(
    plannerBasicsStatus('Not booked', { retainerPaid: false, retainerPending: true }),
    'Booked (pending processing)',
  )
  assert.equal(plannerBasicsStatusTone('Booked (pending processing)'), 'booked')
  assert.equal(plannerBasicsStatus('Not booked', { retainerPaid: false, retainerPending: false }), 'Not booked')
  assert.equal(plannerBasicsStatusTone('Not booked'), 'pending')
  assert.equal(plannerBasicsStatus('Booked', { retainerPaid: true, retainerPending: false }), 'Booked')
  assert.equal(plannerBasicsStatus('Not booked', { retainerPaid: true, retainerPending: false }), 'Booked')
  assert.equal(plannerBasicsStatus('', { retainerPaid: true, retainerPending: false }), 'Booked')
  assert.equal(plannerBasicsStatus('Completed', { retainerPaid: false, retainerPending: true }), 'Completed')
  assert.equal(paymentAfterCheckout({
    total: '3200',
    retainer: '1000',
    balance: '2200',
    retainerPaid: false,
    balancePaid: false,
  }, 'retainer', 'ach').retainerPending, true)
  assert.equal(paymentAfterCheckout({
    total: '3200',
    retainer: '1000',
    balance: '2200',
    retainerPaid: false,
    balancePaid: false,
  }, 'retainer', 'card').retainerPaid, true)
})

test('success banners distinguish ACH settlement from card receipt', () => {
  assert.match(paymentSuccessCopy('retainer', 'ach'), /few business days/)
  assert.match(paymentSuccessCopy('balance', 'card'), /received/)
})

test('first payment confirmation says booked and never offers the planner', () => {
  assert.equal(firstPaymentConfirmationCopy(false).title, "You're booked!")
  assert.equal(firstPaymentConfirmationCopy(false).detail, FIRST_PAYMENT_BOOKED_DETAIL)
  assert.match(FIRST_PAYMENT_BOOKED_DETAIL, /link to your planner/)
  assert.equal(firstPaymentConfirmationCopy(false).detail.includes('Open planner'), false)
  assert.equal(payPagePaidCopy({ retainerPaid: true, balance: '2200', balancePaid: false }).title, "You're booked!")
  assert.equal(payPageShowsPlannerLink({ retainerPaid: true }), false)
  assert.equal(payPageShowsPlannerLink({ retainerPending: true }), false)
  assert.equal(payPageShowsPlannerLink({ paymentReturnKind: 'retainer' }), false)
  assert.equal(payPageShowsPlannerLink({ retainerPaid: false, retainerPending: false }), true)
})

test('ACH first payment keeps pending wording and still hides the planner link', () => {
  assert.equal(firstPaymentConfirmationCopy(true).title, 'Payment underway')
  assert.equal(firstPaymentConfirmationCopy(true).detail, FIRST_PAYMENT_PENDING_DETAIL)
  assert.match(payPageUnderwayCopy('retainer').detail, /few business days/)
  assert.equal(payPageUnderwayCopy('retainer').detail.includes("You're booked!"), false)
  assert.equal(payPageShowsPlannerLink({ retainerPending: true, paymentReturnKind: 'retainer' }), false)
})

test('ACH 1% discount applies to retainer and balance amounts', () => {
  const retainer = payCheckoutOptions(1000)
  assert.equal(retainer.ach.discountLabel, '1% discount')
  assert.equal(retainer.ach.cents, 99000)
  assert.equal(retainer.ach.dollars, 990)
  assert.equal(retainer.card.cents, 100000)
  assert.deepEqual(retainer.buttons, ['ach', 'card', 'apple_pay'])

  const balance = payCheckoutOptions(2200)
  assert.equal(balance.ach.cents, 217800)
  assert.equal(balance.ach.dollars, 2178)
  assert.equal(balance.card.cents, 220000)
  assert.equal(achSavingsDollars(2200), 22)
})

test('Apple Pay uses the card Checkout method and ACH stays on US bank account', () => {
  assert.equal(checkoutMethodForButton('apple_pay'), 'card')
  assert.equal(checkoutMethodForButton('card'), 'card')
  assert.equal(checkoutMethodForButton('ach'), 'ach')
  assert.equal(allowedPaymentMethodType('ach'), 'us_bank_account')
  assert.equal(allowedPaymentMethodType('card'), 'card')
})

test('payment page defaults to the amount currently due and honors a valid kind', () => {
  const unpaidRetainer = {
    signed: true,
    retainer: '1000',
    retainerPaid: false,
    balance: '2200',
    balancePaid: false,
  }
  assert.deepEqual(payPageDue(unpaidRetainer), { kind: 'retainer', amount: 1000 })
  assert.deepEqual(payPageDue(unpaidRetainer, 'balance'), { kind: 'retainer', amount: 1000 })
  assert.deepEqual(payPageDue(unpaidRetainer, 'retainer'), { kind: 'retainer', amount: 1000 })

  const unpaidBalance = { ...unpaidRetainer, retainerPaid: true }
  assert.deepEqual(payPageDue(unpaidBalance), { kind: 'balance', amount: 2200 })
  assert.deepEqual(payPageDue(unpaidBalance, 'balance'), { kind: 'balance', amount: 2200 })
  assert.equal(payPageDue({ ...unpaidBalance, balancePaid: true }), null)
  assert.equal(paymentsComplete({ retainer: '1000', retainerPaid: true, balance: '2200', balancePaid: true }), true)
  assert.equal(paymentsComplete({ retainer: '1000', retainerPaid: true, balance: '2200', balancePaid: false }), false)
})

test('couple planner links use the direct token URL', () => {
  assert.equal(plannerLink('couple-token'), 'https://andershyattmusic.com/planner/?c=couple-token')
  assert.equal(plannerLink('couple-token', true), 'https://andershyattmusic.com/planner/?c=couple-token&from=pipeline')
})

test('planner payment buttons open the dedicated payment page', () => {
  assert.equal(payLink('couple-token'), 'https://andershyattmusic.com/pay/?c=couple-token')
  assert.equal(payPageHref({ token: 'couple-token', kind: 'retainer' }), '/pay/?c=couple-token&kind=retainer')
  assert.equal(
    payPageHref({ fixture: 'wedding', due: 'retainer', kind: 'retainer' }),
    '/pay/?fixture=wedding&due=retainer&kind=retainer',
  )
  assert.equal(payPageHref({ fixture: 'wedding', kind: 'balance' }), '/pay/?fixture=wedding&kind=balance')
})
