import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

type SheetRow = unknown[]

interface MockSheet {
  headers: string[]
  rows: SheetRow[]
  formats: Record<string, string>
  getLastRow: () => number
  getLastColumn: () => number
  getRange: (row: number, column: number, numRows?: number, numColumns?: number) => {
    getValues: () => SheetRow[]
    getDisplayValues: () => string[][]
    setValues: (values: SheetRow[]) => void
    setValue: (value: unknown) => void
    setNumberFormat: (format: string) => unknown
  }
}

const KEEGAN_SERIAL = 46386.254166666666
const KEEGAN_ISO = '2026-12-30T06:06:00.000Z'

function pad(row: SheetRow, length: number): SheetRow {
  const next = row.slice()
  while (next.length < length) next.push('')
  return next
}

function mockSheet(headers: string[], rows: SheetRow[]): MockSheet {
  const sheet: MockSheet = {
    headers: headers.slice(),
    rows: rows.map((row) => pad(row, headers.length)),
    formats: {},
    getLastRow: () => (sheet.headers.length ? sheet.rows.length + 1 : 0),
    getLastColumn: () => sheet.headers.length,
    getRange: (row, column, numRows = 1, numColumns = 1) => ({
      getValues: () => {
        const values: SheetRow[] = []
        for (let index = 0; index < numRows; index++) {
          const source = row + index === 1 ? sheet.headers : sheet.rows[row + index - 2] ?? []
          values.push(pad(source, sheet.headers.length).slice(column - 1, column - 1 + numColumns))
        }
        return values
      },
      getDisplayValues: () => {
        return sheet.getRange(row, column, numRows, numColumns).getValues().map((line) => line.map((cell) => String(cell ?? '')))
      },
      setValues: (values) => {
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
        sheet.getRange(row, column, 1, 1).setValues([[value]])
      },
      setNumberFormat: (format) => {
        sheet.formats[`${row}:${column}`] = format
        return sheet.getRange(row, column, 1, 1)
      },
    }),
  }
  return sheet
}

function formatInZone(value: Date, timeZone: string, pattern: string): string {
  const zone = timeZone === 'Etc/GMT' ? 'UTC' : timeZone
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(value)
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ''
  let hour = read('hour')
  if (hour === '24') hour = '00'
  const ymd = `${read('year')}-${read('month')}-${read('day')}`
  if (pattern === 'yyyy') return read('year')
  if (pattern === 'HH:mm') return `${hour}:${read('minute')}`
  if (pattern === 'yyyy-MM-dd') return ymd
  if (pattern === 'yyyy-MM-dd HH:mm') return `${ymd} ${hour}:${read('minute')}`
  if (pattern === "yyyy-MM-dd'T'HH:mm:ss") return `${ymd}T${hour}:${read('minute')}:${read('second')}`
  if (pattern === "yyyy-MM-dd'T'HH:mm:ss'Z'") return `${ymd}T${hour}:${read('minute')}:${read('second')}Z`
  return value.toISOString()
}

const COUPLE_HEADERS = [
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
]

function coupleRow(lastUpdated: unknown): SheetRow {
  return [
    'keegan-carolyn-0424',
    'Keegan & Carolyn',
    '2027-04-24',
    'Stella of New Hope',
    '',
    '',
    lastUpdated,
    'active',
    'Yes',
    'Yes',
    'No',
    'Wedding',
    '',
    '',
    '',
    '',
    '',
    'Yes',
    'No',
    'Booked',
    'Anders',
    '',
    '',
  ]
}

function loadApi(lastUpdated: unknown, plannerUpdated: unknown = lastUpdated) {
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../Code.gs'), 'utf8')
  const sheets: Record<string, MockSheet> = {
    Couples: mockSheet(COUPLE_HEADERS, [coupleRow(lastUpdated)]),
    Planner: mockSheet(['Token', 'Last Updated', 'Names', 'Venue'], [
      ['keegan-carolyn-0424', plannerUpdated, 'Keegan & Carolyn', 'Stella of New Hope'],
    ]),
    'Lead sources': mockSheet(['Source'], [['Website']]),
  }
  const spreadsheet = {
    getSheetByName: (name: string) => sheets[name] ?? null,
    insertSheet: (name: string) => {
      sheets[name] = mockSheet([], [])
      return sheets[name]
    },
    getSpreadsheetTimeZone: () => 'Etc/GMT',
  }
  const context = {
    console,
    Logger: { log() {} },
    SpreadsheetApp: {
      openById: () => spreadsheet,
      getActiveSpreadsheet: () => spreadsheet,
      flush() {},
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (text: string) => ({
        text,
        setMimeType: () => ({
          getContent: () => text,
        }),
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: () => null,
        put() {},
      }),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: () => '',
        setProperty() {},
      }),
    },
    DriveApp: {
      getFileById: (id: string) => {
        throw new Error(`Drive read during timestamp test: ${id}`)
      },
    },
    Utilities: {
      formatDate: (value: Date, timeZone: string, pattern: string) => formatInZone(value, timeZone, pattern),
    },
    Session: {
      getScriptTimeZone: () => 'Etc/GMT',
    },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return {
    sheets,
    api: context as {
      timestampIso_: (value: unknown) => string
      writeUpdatedStamp_: (range: { setNumberFormat: (format: string) => unknown; setValue: (value: unknown) => void }, when: Date) => void
      adminList_: () => { getContent: () => string }
      adminCouple_: (token: string) => { getContent: () => string }
      loadResponse_: (token: string) => { getContent: () => string }
      cacheCoupleRecord_: (token: string) => { lastUpdated: string }
      stampCouple_: (couple: { lastUpdatedCol: number; sheet: MockSheet; row: number }, editor: string, now: Date) => void
    },
    context,
  }
}

test('timestampIso_ converts the Keegan serial, numeric string, ISO, and epoch millis', () => {
  const { api, context } = loadApi(KEEGAN_SERIAL)
  assert.equal(api.timestampIso_(KEEGAN_SERIAL), KEEGAN_ISO)
  assert.equal(api.timestampIso_(String(KEEGAN_SERIAL)), KEEGAN_ISO)
  assert.equal(api.timestampIso_(KEEGAN_ISO), KEEGAN_ISO)
  assert.equal(api.timestampIso_(Date.parse(KEEGAN_ISO)), KEEGAN_ISO)
  const date = vm.runInContext(`new Date('${KEEGAN_ISO}')`, context) as Date
  assert.equal(api.timestampIso_(date), KEEGAN_ISO)
  assert.equal(api.timestampIso_(12), '')
  assert.equal(api.timestampIso_(''), '')
})

test('adminList_, adminCouple_, load, and cache records emit ISO lastUpdated for a serial', () => {
  const { api } = loadApi(KEEGAN_SERIAL, KEEGAN_SERIAL)
  const list = JSON.parse(api.adminList_().getContent()) as { couples: Array<{ lastUpdated: string }> }
  assert.equal(list.couples[0]?.lastUpdated, KEEGAN_ISO)
  assert.equal(/^\d+(\.\d+)?$/.test(list.couples[0]?.lastUpdated ?? ''), false)

  const detail = JSON.parse(api.adminCouple_('keegan-carolyn-0424').getContent()) as { couple: { lastUpdated: string } }
  assert.equal(detail.couple.lastUpdated, KEEGAN_ISO)

  const loaded = JSON.parse(api.loadResponse_('keegan-carolyn-0424').getContent()) as { lastUpdated: string }
  assert.equal(loaded.lastUpdated, KEEGAN_ISO)

  assert.equal(api.cacheCoupleRecord_('keegan-carolyn-0424').lastUpdated, KEEGAN_ISO)
})

test('writeUpdatedStamp_ stores a Date and a datetime number format', () => {
  const { api, sheets, context } = loadApi('')
  const now = vm.runInContext(`new Date('${KEEGAN_ISO}')`, context) as Date
  const range = sheets.Couples.getRange(2, 7)
  api.writeUpdatedStamp_(range, now)
  assert.equal(sheets.Couples.formats['2:7'], 'yyyy-mm-dd hh:mm')
  const stored = sheets.Couples.rows[0]?.[6] as Date
  assert.equal(typeof stored?.toISOString, 'function')
  assert.equal(stored.toISOString(), KEEGAN_ISO)
})
