import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const TOKEN = 'test-jordan-0501'

function pad(row, length) {
  const next = row.slice()
  while (next.length < length) next.push('')
  return next
}

function mockSheet(name, headers, rows) {
  const sheet = {
    name,
    headers: headers.slice(),
    rows: rows.map((row) => pad(row, headers.length)),
    getName: () => sheet.name,
    getLastRow: () => (sheet.headers.length ? sheet.rows.length + 1 : 0),
    getLastColumn: () => sheet.headers.length,
    getRange: (row, column, numRows = 1, numColumns = 1) => ({
      getValues: () => {
        const values = []
        for (let index = 0; index < numRows; index++) {
          const sourceRow = row + index === 1 ? sheet.headers : sheet.rows[row + index - 2] ?? []
          values.push(pad(sourceRow, sheet.headers.length).slice(column - 1, column - 1 + numColumns))
        }
        return values
      },
      getDisplayValues: () => {
        return sheet.getRange(row, column, numRows, numColumns).getValues().map((line) => line.map((cell) => String(cell ?? '')))
      },
      getDisplayValue: () => String(sheet.getRange(row, column, 1, 1).getValues()[0][0] ?? ''),
      getValue: () => sheet.getRange(row, column, 1, 1).getValues()[0][0] ?? '',
      setValues() {},
      setValue() {},
      setNumberFormat() {
        return this
      },
    }),
  }
  return sheet
}

function loadApi(props = {}) {
  const coupleHeaders = [
    'Token',
    'Couple Names',
    'Event Date',
    'Venue',
    'Planner Link',
    'Created',
    'Last Updated',
    'Status',
    'Live music',
    'DJ',
    'Photo booth',
    'Event Type',
    'Venue Address',
    'Start Time',
    'Length of Service',
    'Guest Count',
    'Who did you book?',
    'Team',
    'Known venue',
    'Gender neutral',
    'Booking status',
    'Updated by',
    'Lock override',
    'Private notes',
    'Gig type',
    'Total fee',
    'Retainer',
    'Retainer paid',
    'Balance',
    'Balance paid',
    'Balance due date',
    'Booking tasks',
    'Contract link',
    'Team pay',
  ]
  const sheets = {
    Couples: mockSheet('Couples', coupleHeaders, [[
      TOKEN,
      'Test & Jordan',
      '2027-05-01',
      "Terrain at Styer's",
      '',
      '',
      '',
      'active',
      'Yes',
      'Yes',
      'Yes',
      'Wedding',
      'Baltimore Pike',
      '4:00 PM',
      '6 hours',
      '120',
      '',
      'Anders\nBen\nPhoto booth attendant',
      'Yes',
      'No',
      'Booked',
      '',
      '',
      '',
      'Wedding',
      '5000',
      '2000',
      'Yes',
      '3000',
      'No',
      '',
      JSON.stringify({ 'Contract signed & linked to card': true }),
      'https://example.com/contracts/test-jordan',
      JSON.stringify({ Anders: { pay: '350', paid: false } }),
    ]]),
    Planner: mockSheet('Planner', ['Token', 'Last Updated', 'Names', 'Who did you book?'], [[
      TOKEN,
      '',
      'Test & Jordan',
      '',
    ]]),
  }
  const spreadsheet = {
    getSheetByName: (name) => sheets[name] ?? null,
    insertSheet: (name) => {
      sheets[name] = mockSheet(name, [], [])
      return sheets[name]
    },
    getSpreadsheetTimeZone: () => 'America/New_York',
  }
  const context = {
    console,
    Logger: { log() {} },
    SpreadsheetApp: {
      openById: () => spreadsheet,
      getActiveSpreadsheet: () => spreadsheet,
      flush() {},
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key) => props[key] ?? '',
        setProperty() {},
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: () => null,
        put() {},
        remove() {},
      }),
    },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => true,
        waitLock() {},
        releaseLock() {},
      }),
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (text) => ({
        text,
        setMimeType: () => ({
          getContent: () => text,
        }),
      }),
    },
    Utilities: {
      formatDate(date, _tz, pattern) {
        if (pattern === 'yyyy-MM-dd') return '2026-12-31'
        if (pattern === 'yyyy-MM-dd HH:mm') return '2026-12-31 12:00'
        return date instanceof Date ? date.toISOString() : String(date ?? '')
      },
    },
    Session: { getScriptTimeZone: () => 'America/New_York' },
    DriveApp: {},
    ScriptApp: {
      getProjectTriggers: () => [],
      deleteTrigger() {},
      newTrigger: () => ({
        timeBased: () => ({ everyMinutes: () => ({ create() {} }) }),
        forSpreadsheet: () => ({ onEdit: () => ({ create() {} }) }),
      }),
    },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

function payloadOf(output) {
  return JSON.parse(output.getContent())
}

test('planner load shares the Pipeline Team when Who did you book? is blank', () => {
  const api = loadApi()
  const payload = payloadOf(api.loadResponse_(TOKEN))
  assert.equal(payload.ok, true)
  assert.equal(payload.team, 'Anders\nBen\nPhoto booth attendant')
  assert.equal(payload.basics.booked, 'Anders\nBen\nPhoto booth attendant')
  assert.equal(payload.fields['Who did you book?'], 'Anders\nBen\nPhoto booth attendant')
  assert.equal(JSON.stringify(payload).includes('teamPay'), false)
  assert.equal(JSON.stringify(payload).includes('"pay"'), false)
  assert.equal(payload.payment.balanceDueDate, '2027-04-01')
  assert.equal(payload.contract.status, 'signed')
})

test('plannersBatch includes payment, contract, and the shared team', () => {
  const api = loadApi()
  const payload = payloadOf(api.plannersBatch_({ planners: [{ token: TOKEN, lastUpdated: 'stale' }] }))
  assert.equal(payload.ok, true)
  assert.equal(payload.planners.length, 1)
  const planner = payload.planners[0]
  assert.equal(planner.team, 'Anders\nBen\nPhoto booth attendant')
  assert.equal(planner.payment.retainerPaid, true)
  assert.equal(planner.payment.balanceDueDate, '2027-04-01')
  assert.equal(planner.contract.status, 'signed')
})

test('planner load keeps Stripe buttons off until PLANNER_PAYMENTS_ENABLED is true', () => {
  const missing = payloadOf(loadApi().loadResponse_(TOKEN))
  assert.equal(missing.plannerPaymentsEnabled, false)

  const off = payloadOf(loadApi({ PLANNER_PAYMENTS_ENABLED: 'false' }).loadResponse_(TOKEN))
  assert.equal(off.plannerPaymentsEnabled, false)

  const on = payloadOf(loadApi({ PLANNER_PAYMENTS_ENABLED: 'true' }).loadResponse_(TOKEN))
  assert.equal(on.plannerPaymentsEnabled, true)

  const payment = payloadOf(loadApi({ PLANNER_PAYMENTS_ENABLED: 'yes' }).paymentResponse_(TOKEN))
  assert.equal(payment.ok, true)
  assert.equal(payment.plannerPaymentsEnabled, true)
})

test('plannersBatch carries the planner payments switch for prefetch first paint', () => {
  const hidden = payloadOf(loadApi().plannersBatch_({ planners: [{ token: TOKEN, lastUpdated: 'stale' }] }))
  assert.equal(hidden.planners[0].plannerPaymentsEnabled, false)

  const shown = payloadOf(
    loadApi({ PLANNER_PAYMENTS_ENABLED: 'on' }).plannersBatch_({ planners: [{ token: TOKEN, lastUpdated: 'stale' }] }),
  )
  assert.equal(shown.planners[0].plannerPaymentsEnabled, true)
})
