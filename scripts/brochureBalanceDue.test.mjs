import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const brochure = readFileSync(join(root, 'public/brochure/index.html'), 'utf8')
const dueSource = readFileSync(join(root, 'public/brochure/balance-due.js'), 'utf8')
const gsSource = readFileSync(join(root, 'Code.gs'), 'utf8')

const dueContext = { module: { exports: {} }, globalThis: {} }
vm.createContext(dueContext)
vm.runInContext(dueSource, dueContext)
const due = dueContext.module.exports

function pad2(n) {
  return String(n).padStart(2, '0')
}

function loadContractApi() {
  const context = {
    Utilities: {
      formatDate(date, _tz, pattern) {
        if (pattern === 'yyyy-MM-dd') {
          if (Math.abs(date.getTime() - Date.now()) < 5000) return '2026-12-30'
          return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate())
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
  vm.runInContext(gsSource, context)
  return context
}

const contract = loadContractApi()
const TODAY = '2026-12-30'

test('brochure page loads the shared balance-due helper and review amount styles', () => {
  assert.match(brochure, /<script src="balance-due\.js"><\/script>/)
  assert.match(brochure, /id="tBalNote"/)
  assert.match(brochure, /remainingBalanceLabel\(\)/)
  assert.match(brochure, /\.review \.rv-list li > span:first-child\{flex:1 1 auto;min-width:0\}/)
  assert.match(brochure, /\.review \.rv-list li > span\.amt,\.review \.rv-totals dd\{white-space:nowrap;flex-shrink:0;flex:none\}/)
  assert.match(brochure, /\.review \.rv-totals dt\{flex:1 1 auto;min-width:0\}/)
  assert.match(brochure, /\.review \.rv-list li > span:last-child\{font-weight:500;text-align:right;overflow-wrap:break-word;word-break:normal\}/)
  assert.doesNotMatch(brochure, /Remaining balance \(due one month prior to wedding\)/)
  assert.doesNotMatch(brochure, /\.review \.rv-list li span:last-child\{[^}]*overflow-wrap:anywhere/)
})

test('brochure default due dates match the contract helper', () => {
  const cases = [
    ['2027-06-12', 'Wedding', TODAY],
    ['2027-03-31', 'Wedding', TODAY],
    ['2027-01-15', 'Wedding', TODAY],
    ['2027-01-11', 'Wedding', TODAY],
    ['2027-06-12', 'Party', TODAY],
    ['2027-06-12', 'Corporate Event', TODAY],
    ['2027-01-10', 'Party', TODAY],
    ['2027-01-15', 'Wedding', '2026-12-15'],
    ['2027-01-15', 'Wedding', '2026-12-20'],
    ['2027-01-11', 'Wedding', '2026-12-28'],
    ['', 'Wedding', TODAY],
    ['2027-02-31', 'Wedding', TODAY],
  ]
  for (const [eventIso, eventType, today] of cases) {
    assert.equal(
      due.defaultBalanceDue(eventIso, eventType, today),
      contract.contractDefaultBalanceDue_(eventIso, eventType, today),
      `${eventIso} ${eventType} ${today}`,
    )
  }
})

test('wedding booked far ahead keeps the one-month remaining-balance note', () => {
  assert.equal(due.brochureDueNote('2027-06-12', 'Wedding', TODAY), '(due one month prior to wedding)')
})

test('short-notice wedding uses two weeks before, then upon signing', () => {
  assert.equal(due.defaultBalanceDue('2027-01-15', 'Wedding', '2026-12-20'), '2027-01-01')
  assert.equal(due.brochureDueNote('2027-01-15', 'Wedding', '2026-12-20'), '(due two weeks before the wedding)')
  assert.equal(due.defaultBalanceDue('2027-01-11', 'Wedding', TODAY), 'Upon signing')
  assert.equal(due.brochureDueNote('2027-01-11', 'Wedding', TODAY), '(due upon signing)')
})

test('party and corporate notes follow the 14-day contract rule', () => {
  assert.equal(due.brochureDueNote('2027-06-12', 'Party', TODAY), '(due two weeks before the event)')
  assert.equal(due.brochureDueNote('2027-06-12', 'Corporate Event', TODAY), '(due two weeks before the event)')
  assert.equal(due.brochureDueNote('2027-01-10', 'Party', TODAY), '(due upon signing)')
})
