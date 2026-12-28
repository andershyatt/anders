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
          if (Math.abs(date.getTime() - Date.now()) < 5000) return '2026-12-28'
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

const TODAY = '2026-12-01'

test('wedding balance due is one month before the event, including month-end clamp', () => {
  assert.equal(api.contractDefaultBalanceDue_('2027-06-12', 'Wedding', TODAY), '2027-05-12')
  assert.equal(api.contractDefaultBalanceDue_('2027-03-31', 'Wedding', TODAY), '2027-02-28')
  assert.equal(api.contractDefaultBalanceDue_('2028-03-31', 'Wedding', TODAY), '2028-02-29')
  assert.equal(api.contractDefaultBalanceDue_('2027-05-31', 'Wedding', TODAY), '2027-04-30')
  assert.equal(api.contractDefaultBalanceDue_('2027-01-15', 'Wedding', TODAY), '2026-12-15')
})

test('unspecified event type uses the wedding one-month default', () => {
  assert.equal(api.contractDefaultBalanceDue_('2027-06-12', '', TODAY), '2027-05-12')
  assert.equal(api.contractDefaultBalanceDue_('2027-06-12', null, TODAY), '2027-05-12')
})

test('party and corporate events are due 14 days before the event', () => {
  assert.equal(api.contractDefaultBalanceDue_('2027-06-12', 'Party', TODAY), '2027-05-29')
  assert.equal(api.contractDefaultBalanceDue_('2027-06-12', 'Corporate Event', TODAY), '2027-05-29')
  assert.equal(api.contractDefaultBalanceDue_('2027-03-10', 'Party', TODAY), '2027-02-24')
  assert.equal(api.contractDefaultBalanceDue_('2028-03-10', 'Corporate Event', TODAY), '2028-02-25')
  assert.equal(api.contractDefaultBalanceDue_('2027-01-10', 'Corporate', TODAY), '2026-12-27')
})

test('short-notice weddings use two weeks before, then Upon signing', () => {
  assert.equal(api.contractDefaultBalanceDue_('2027-01-15', 'Wedding', '2026-12-15'), '2027-01-01')
  assert.equal(api.contractDefaultBalanceDue_('2027-01-15', 'Wedding', '2026-12-20'), '2027-01-01')
  assert.equal(api.contractDefaultBalanceDue_('2027-01-11', 'Wedding', '2026-12-28'), 'Upon signing')
  assert.equal(api.contractDefaultBalanceDue_('2027-01-10', 'Party', '2026-12-27'), 'Upon signing')
  assert.equal(api.contractDefaultBalanceDue_('2027-01-20', 'Corporate Event', '2027-01-06'), 'Upon signing')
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

test('short-notice weddings still get the one-month default when that date is still ahead', () => {
  const plan = draftValues({
    eventDate: '2027-06-12',
    eventType: 'Wedding',
    bookingDate: '2027-05-20',
  })
  assert.equal(plan.values.FINAL_BALANCE_DUE_DATE, 'May 12, 2027')
})

test('a drafted short-notice wedding writes the fallback due date onto the proposal cover', () => {
  const twoWeeks = api.contractValues_(
    {
      packageId: 'ben',
      coupleNames: 'Jack Prine & Sally Pine',
      eventDate: '2027-01-15',
      eventType: 'Wedding',
      lookup: false,
    },
    { lookup: false },
  )
  const uponSigning = api.contractValues_(
    {
      packageId: 'ben',
      coupleNames: 'Jack Prine & Sally Pine',
      eventDate: '2027-01-11',
      eventType: 'Wedding',
      lookup: false,
    },
    { lookup: false },
  )
  assert.equal(api.contractTodayIso_(), '2026-12-28')
  assert.equal(twoWeeks.values.FINAL_BALANCE_DUE_DATE, 'January 1, 2027')
  assert.equal(twoWeeks.values.PROPOSAL_BALANCE_DUE, 'January 1, 2027, 2 weeks before your wedding')
  assert.equal(uponSigning.values.FINAL_BALANCE_DUE_DATE, 'Upon signing')
  assert.equal(uponSigning.values.PROPOSAL_BALANCE_DUE, 'Upon signing')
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
