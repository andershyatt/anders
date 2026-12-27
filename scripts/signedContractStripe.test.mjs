import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')

function loadApi() {
  const context = {
    Utilities: {
      formatDate() {
        return '2027-06-12'
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: {},
    DriveApp: {},
    DocumentApp: {},
    MailApp: {},
    GmailApp: {},
    PropertiesService: {
      getScriptProperties() {
        return {
          getProperty() {
            return ''
          },
          setProperty() {},
        }
      },
    },
    UrlFetchApp: {},
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

const api = loadApi()

test('parses couple names and ISO event date from eSigned Document Ready subjects', () => {
  const parsed = api.parseEsignedContractSubject_(
    'eSigned Document Ready: "DRAFT Contract – Al Green & Kat Preen (2027-03-03) - 12/26/26, 3:55 PM"',
  )
  assert.equal(parsed.names, 'Al Green & Kat Preen')
  assert.equal(parsed.eventDate, '2027-03-03')

  const hyphen = api.parseEsignedContractSubject_(
    'eSigned Document Ready: "DRAFT Contract - Jordan Hale & Sam Ortiz (2027-06-12) - 1/2/27, 9:00 AM"',
  )
  assert.equal(hyphen.names, 'Jordan Hale & Sam Ortiz')
  assert.equal(hyphen.eventDate, '2027-06-12')
})

test('unparseable e-sign subjects return null', () => {
  assert.equal(api.parseEsignedContractSubject_('Thanks for signing'), null)
  assert.equal(api.parseEsignedContractSubject_('eSigned Document Ready: "Contract without a date"'), null)
})

test('ACH checkout is 1% off and card checkout is the full price, including rounding', () => {
  assert.equal(api.stripeCheckoutCents_(1000, 'card'), 100000)
  assert.equal(api.stripeCheckoutCents_(1000, 'ach'), 99000)
  assert.equal(api.stripeCheckoutCents_(10.1, 'ach'), 1000)
  assert.equal(api.stripeCheckoutCents_(10.01, 'ach'), 991)
  assert.equal(api.stripeCheckoutCents_(10.015, 'card'), 1002)
  assert.equal(api.stripeCheckoutCents_(99.99, 'ach'), 9899)
})

test('only paid Checkout Sessions with a couple token are fulfilled', () => {
  assert.equal(
    api.stripeSessionShouldFulfill_({
      payment_status: 'paid',
      metadata: { token: 'couple-token', kind: 'retainer' },
    }),
    true,
  )
  assert.equal(
    api.stripeSessionShouldFulfill_({
      payment_status: 'unpaid',
      metadata: { token: 'couple-token', kind: 'retainer', method: 'ach' },
    }),
    false,
  )
  assert.equal(
    api.stripeSessionShouldFulfill_({
      payment_status: 'paid',
      metadata: {},
    }),
    false,
  )
})

test('missing Stripe secret returns a clear checkout error', () => {
  const result = api.stripeCheckout_({ token: 'couple-token', kind: 'retainer', method: 'ach' })
  assert.equal(result.ok, false)
  assert.equal(result.error, 'Stripe is not configured yet.')
})
