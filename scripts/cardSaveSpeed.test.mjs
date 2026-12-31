import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const TOKEN = 'tok-save'
const LEAD_TRACKING_ID = '1d1Zc7IvGHfT_R4enRglFaXxkVXD6XRWvZVhhcFYqaj8'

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
    reads: [],
    writes: [],
    getName: () => sheet.name,
    getLastRow: () => (sheet.headers.length ? sheet.rows.length + 1 : 0),
    getLastColumn: () => sheet.headers.length,
    getRange: (row, column, numRows = 1, numColumns = 1) => {
      sheet.reads.push({ row, column, numRows, numColumns })
      return {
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
        getFormula: () => '',
        setValues: (values) => {
          sheet.writes.push({ row, column, numRows: values.length, numColumns: values[0]?.length ?? 0, kind: 'setValues' })
          values.forEach((line, lineIndex) => {
            const targetRow = row + lineIndex
            line.forEach((cell, cellIndex) => {
              const targetCol = column + cellIndex
              while (sheet.headers.length < targetCol) sheet.headers.push('')
              if (targetRow === 1) sheet.headers[targetCol - 1] = String(cell ?? '')
              else {
                while (sheet.rows.length < targetRow - 1) sheet.rows.push(pad([], sheet.headers.length))
                const current = pad(sheet.rows[targetRow - 2] ?? [], sheet.headers.length)
                current[targetCol - 1] = cell
                sheet.rows[targetRow - 2] = current
              }
            })
          })
        },
        setValue: (value) => {
          sheet.writes.push({ row, column, kind: 'setValue', value })
          sheet.getRange(row, column, 1, 1).setValues([[value]])
        },
        setNumberFormat: () => sheet.getRange(row, column, 1, 1),
        setFormula: () => {},
      }
    },
  }
  return sheet
}

function coupleHeaders() {
  return [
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
    'Known venue',
    'Gender neutral',
    'Booking status',
    'Updated by',
    'Lock override',
    'Private notes',
    'Gig type',
    'More info',
    'Lead source',
    'Planner lock days',
    'Total fee',
    'Total fee paid',
    'Retainer',
    'Retainer paid',
    'Balance',
    'Balance paid',
    'Team pay',
    'Photo booth start',
    'Photo booth end',
    'Photo booth attendant',
    'PSK referral paid',
    'Booking tasks',
    'Contract link',
    'Date booked',
    'Client email',
    'Client phone',
    'Team',
    'Partner name',
    'Stage date',
    'Archive reason',
    'Client full name',
    'Partner full name',
    'Retainer pending',
    'Balance pending',
    'Short link',
    'Last sections',
    'Admin done',
    'Photo booth price',
    'Brochure note',
  ]
}

function coupleRow(token, names) {
  const headers = coupleHeaders()
  const row = pad([], headers.length)
  const set = (header, value) => {
    row[headers.indexOf(header)] = value
  }
  set('Token', token)
  set('Couple Names', names)
  set('Event Date', '2027-06-12')
  set('Venue', 'The Barn')
  set('Status', 'active')
  set('Live music', 'Yes')
  set('DJ', 'Yes')
  set('Photo booth', 'No')
  set('Event Type', 'Wedding')
  set('Known venue', 'Yes')
  set('Booking status', 'Booked')
  set('Gig type', 'Wedding')
  set('Client email', 'ada@example.com')
  set('Partner name', 'Ben')
  return row
}

function loadApi() {
  const coupleSheet = mockSheet('Couples', coupleHeaders(), [
    coupleRow(TOKEN, 'Ada & Ben'),
    coupleRow('tok-other', 'Other Couple'),
    coupleRow('tok-third', 'Third Couple'),
  ])
  const plannerHeaders = ['Token', 'Last Updated', 'Couple photo', 'Names', 'Venue', 'Notes']
  const plannerSheet = mockSheet('Planner', plannerHeaders, [
    [TOKEN, '', '', 'Ada & Ben', 'The Barn', 'Hello'],
    ['tok-other', '', '', 'Other Couple', 'Hall', ''],
    ['tok-third', '', '', 'Third Couple', 'Inn', ''],
  ])
  const changeLog = mockSheet('ChangeLog', ['When', 'Token', 'Couple', 'By', 'Field', 'Before', 'After'], [])
  const leadHeaders = [
    'Contact date',
    'Event date',
    'Booked',
    'Stage',
    'Stage date',
    'Partner name',
    'Email',
    'Contact name',
    'Venue',
    'Archive reason',
    'Pipeline token',
  ]
  const leadSheet = mockSheet('Data', leadHeaders, [[
    '2026-01-01',
    '2027-06-12',
    'Yes',
    'Booked',
    '2026-12-01',
    'Ben',
    'ada@example.com',
    'Ada & Ben',
    'The Barn',
    '',
    TOKEN,
  ]])
  const sheets = {
    Couples: coupleSheet,
    Planner: plannerSheet,
    ChangeLog: changeLog,
  }
  const leadSheets = { Data: leadSheet }
  const props = {}
  const cacheStore = new Map()
  const logs = []
  const opens = []
  const plannerBook = {
    getSheetByName: (name) => sheets[name] ?? null,
    insertSheet: (name) => {
      sheets[name] = mockSheet(name, [], [])
      return sheets[name]
    },
    getSpreadsheetTimeZone: () => 'America/New_York',
  }
  const leadBook = {
    getSheetByName: (name) => leadSheets[name] ?? null,
    insertSheet: (name) => {
      leadSheets[name] = mockSheet(name, [], [])
      return leadSheets[name]
    },
    getSpreadsheetTimeZone: () => 'America/New_York',
  }
  const context = {
    console,
    Logger: { log: (message) => logs.push(String(message)) },
    SpreadsheetApp: {
      openById: (id) => {
        opens.push(id)
        return id === LEAD_TRACKING_ID ? leadBook : plannerBook
      },
      getActiveSpreadsheet: () => plannerBook,
      flush() {},
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key) => props[key] ?? '',
        setProperty: (key, value) => {
          props[key] = value
        },
        deleteProperty: (key) => {
          delete props[key]
        },
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (key) => cacheStore.get(key) ?? null,
        put: (key, value) => {
          cacheStore.set(key, value)
        },
        remove: (key) => {
          cacheStore.delete(key)
        },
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
      formatDate: (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : String(value ?? '')),
    },
    Session: { getScriptTimeZone: () => 'America/New_York' },
    DriveApp: {},
    ScriptApp: { getProjectTriggers: () => [] },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return { api: context, sheets, leadSheet, logs, opens, cacheStore, props }
}

function payload(result) {
  return JSON.parse(result.getContent())
}

function wideReads(sheet) {
  return sheet.reads.filter((read) => read.row >= 2 && read.numRows > 1 && read.numColumns > 2)
}

test('findCouple_ scans the Token column instead of the full Couples grid', () => {
  const { api, sheets } = loadApi()
  sheets.Couples.reads = []
  const couple = api.findCouple_(TOKEN)
  assert.equal(couple.token, TOKEN)
  assert.equal(couple.names, 'Ada & Ben')
  assert.equal(wideReads(sheets.Couples).length, 0)
  assert.equal(
    sheets.Couples.reads.some((read) => read.row === 2 && read.column === 1 && read.numRows === 3 && read.numColumns === 1),
    true,
  )
})

test('a names-only card save writes the row once and does not read the Planner sheet', () => {
  const { api, sheets, leadSheet, logs, opens } = loadApi()
  sheets.Couples.reads = []
  sheets.Couples.writes = []
  sheets.Planner.reads = []
  leadSheet.reads = []
  const result = payload(api.adminSetStatus_({ token: TOKEN, names: 'Ada & Benjamin' }))
  assert.equal(result.ok, true)
  const namesCol = sheets.Couples.headers.indexOf('Couple Names')
  assert.equal(sheets.Couples.rows[0][namesCol], 'Ada & Benjamin')
  assert.equal(wideReads(sheets.Planner).length, 0)
  assert.equal(sheets.Planner.reads.length, 0)
  const rowWrites = sheets.Couples.writes.filter((write) => write.kind === 'setValues' && write.row === 2 && write.numColumns > 2)
  assert.equal(rowWrites.length, 1)
  assert.equal(leadSheet.writes.length, 0)
  assert.equal(opens.includes(LEAD_TRACKING_ID), false)
  assert.equal(logs.some((line) => line.includes('adminSetStatus_ find')), true)
  assert.equal(logs.some((line) => line.includes('adminSetStatus_ write')), true)
  assert.equal(logs.some((line) => line.includes('adminSetStatus_ queueLead')), true)
})

test('queued lead sync updates Lead tracking after the save returns', () => {
  const { api, leadSheet } = loadApi()
  payload(api.adminSetStatus_({ token: TOKEN, names: 'Ada & Benjamin' }))
  assert.equal(leadSheet.writes.length, 0)
  api.flushLeadSyncQueue_()
  assert.equal(leadSheet.writes.length > 0, true)
  assert.equal(leadSheet.rows[0][leadSheet.headers.indexOf('Pipeline token')], TOKEN)
  assert.equal(leadSheet.rows[0][leadSheet.headers.indexOf('Stage')], 'Booked')
})

test('adminCouple_ flushes a queued lead sync from the names save', () => {
  const { api, leadSheet } = loadApi()
  payload(api.adminSetStatus_({ token: TOKEN, names: 'Pat & Sam' }))
  assert.equal(leadSheet.writes.length, 0)
  payload(api.adminCouple_(TOKEN))
  assert.equal(leadSheet.writes.length > 0, true)
  assert.equal(leadSheet.rows[0][leadSheet.headers.indexOf('Email')], 'ada@example.com')
})

test('a plannerFields save still reads planner answers for conflict checks', () => {
  const { api, sheets } = loadApi()
  sheets.Planner.reads = []
  const result = payload(
    api.adminSetStatus_({
      token: TOKEN,
      plannerFields: { Notes: 'Updated' },
      base: { plannerFields: { Notes: 'Hello' } },
    }),
  )
  assert.equal(result.ok, true)
  assert.equal(sheets.Planner.reads.length > 0, true)
  const notesCol = sheets.Planner.headers.indexOf('Notes')
  assert.equal(sheets.Planner.rows[0][notesCol], 'Updated')
})
