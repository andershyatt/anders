import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')

function pad2(n) {
  return String(n).padStart(2, '0')
}

function loadContractApi() {
  const context = {
    Utilities: {
      formatDate(date, _tz, pattern) {
        if (pattern === 'yyyy-MM-dd') {
          return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate())
        }
        if (pattern === 'EEEE, MMMM d, yyyy') {
          const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
          const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
          return weekdays[date.getUTCDay()] + ', ' + months[date.getUTCMonth()] + ' ' + date.getUTCDate() + ', ' + date.getUTCFullYear()
        }
        throw new Error('unexpected date pattern: ' + pattern)
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: {},
    DriveApp: {},
    DocumentApp: {},
    MailApp: {},
    GmailApp: {},
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

const api = loadContractApi()

function draftValues(input) {
  return api.contractValues_(
    {
      packageId: 'ben',
      coupleNames: 'Jordan Hale & Sam Ortiz',
      email: 'jordan@example.com',
      lookup: false,
      ...input,
    },
    { lookup: false },
  )
}

test('wedding balance due is one month before the event, including month-end clamp', () => {
  assert.equal(api.contractDefaultBalanceDue_('2027-06-12', 'Wedding'), '2027-05-12')
  assert.equal(api.contractDefaultBalanceDue_('2027-03-31', 'Wedding'), '2027-02-28')
  assert.equal(api.contractDefaultBalanceDue_('2028-03-31', 'Wedding'), '2028-02-29')
  assert.equal(api.contractDefaultBalanceDue_('2027-05-31', 'Wedding'), '2027-04-30')
  assert.equal(api.contractDefaultBalanceDue_('2027-01-15', 'Wedding'), '2026-12-15')
})

test('unspecified event type uses the wedding one-month default', () => {
  assert.equal(api.contractDefaultBalanceDue_('2027-06-12', ''), '2027-05-12')
  assert.equal(api.contractDefaultBalanceDue_('2027-06-12', null), '2027-05-12')
})

test('party and corporate events are due 14 days before the event', () => {
  assert.equal(api.contractDefaultBalanceDue_('2027-06-12', 'Party'), '2027-05-29')
  assert.equal(api.contractDefaultBalanceDue_('2027-06-12', 'Corporate Event'), '2027-05-29')
  assert.equal(api.contractDefaultBalanceDue_('2027-03-10', 'Party'), '2027-02-24')
  assert.equal(api.contractDefaultBalanceDue_('2028-03-10', 'Corporate Event'), '2028-02-25')
  assert.equal(api.contractDefaultBalanceDue_('2027-01-10', 'Corporate'), '2026-12-27')
})

test('missing or unparseable event dates do not invent a balance due date', () => {
  assert.equal(api.contractDefaultBalanceDue_('', 'Wedding'), '')
  assert.equal(api.contractDefaultBalanceDue_('next Saturday', 'Party'), '')
  assert.equal(api.contractDefaultBalanceDue_('2027-02-31', 'Wedding'), '')
  assert.equal(api.contractDefaultBalanceDue_('2027-13-01', 'Corporate Event'), '')
})

test('contractValues_ fills a computed wedding due date in long form', () => {
  const plan = draftValues({ eventDate: '2027-06-12', eventType: 'Wedding' })
  assert.equal(plan.values.FINAL_BALANCE_DUE_DATE, 'May 12, 2027')
  assert.equal(plan.values.EVENT_DATE, 'June 12, 2027')
})

test('contractValues_ defaults unspecified event type to the wedding due date', () => {
  const plan = draftValues({ eventDate: '2027-03-31' })
  assert.equal(plan.eventType, 'Wedding')
  assert.equal(plan.values.FINAL_BALANCE_DUE_DATE, 'February 28, 2027')
})

test('contractValues_ fills party and corporate due dates 14 days prior', () => {
  const party = draftValues({ eventDate: '2027-06-12', eventType: 'Party' })
  const corporate = draftValues({ eventDate: '2028-03-10', eventType: 'Corporate Event' })
  assert.equal(party.values.FINAL_BALANCE_DUE_DATE, 'May 29, 2027')
  assert.equal(corporate.values.FINAL_BALANCE_DUE_DATE, 'February 25, 2028')
})

test('an explicit finalBalanceDueDate is preserved', () => {
  const iso = draftValues({
    eventDate: '2027-06-12',
    eventType: 'Wedding',
    finalBalanceDueDate: '2027-04-01',
  })
  const text = draftValues({
    eventDate: '2027-06-12',
    eventType: 'Party',
    finalBalanceDueDate: 'Upon signing',
  })
  assert.equal(iso.values.FINAL_BALANCE_DUE_DATE, 'April 1, 2027')
  assert.equal(text.values.FINAL_BALANCE_DUE_DATE, 'Upon signing')
})

test('short-notice weddings still get the one-month default', () => {
  const plan = draftValues({
    eventDate: '2027-06-12',
    eventType: 'Wedding',
    bookingDate: '2027-05-20',
  })
  assert.equal(plan.values.FINAL_BALANCE_DUE_DATE, 'May 12, 2027')
})

test('unparseable event dates leave the balance due placeholder empty', () => {
  const missing = draftValues({ eventDate: '', eventType: 'Wedding' })
  const garbage = draftValues({ eventDate: 'sometime in June', eventType: 'Party' })
  assert.equal(missing.values.FINAL_BALANCE_DUE_DATE, '')
  assert.equal(garbage.values.FINAL_BALANCE_DUE_DATE, '')
})

test('a filled computed due date is not left among empty contract tokens', () => {
  const filled = draftValues({ eventDate: '2027-06-12', eventType: 'Wedding' })
  const empty = draftValues({ eventDate: '', eventType: 'Wedding' })
  const leftover = (plan) =>
    Object.keys(plan.values).filter((token) => plan.values[token] === '' || plan.values[token] == null)
  assert.equal(leftover(filled).includes('FINAL_BALANCE_DUE_DATE'), false)
  assert.equal(leftover(empty).includes('FINAL_BALANCE_DUE_DATE'), true)
})
