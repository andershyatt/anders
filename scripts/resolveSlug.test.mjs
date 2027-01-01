import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')

function pad(row, length) {
  const next = row.slice()
  while (next.length < length) next.push('')
  return next
}

function mockSheet(headers, rows) {
  const sheet = {
    headers: headers.slice(),
    rows: rows.map((row) => pad(row, headers.length)),
    reads: [],
    writes: [],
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
        setValue: (cell) => {
          sheet.writes.push({ row, column, value: cell })
          if (row === 1) sheet.headers[column - 1] = String(cell ?? '')
          else {
            while (sheet.rows.length < row - 1) sheet.rows.push(pad([], sheet.headers.length))
            const current = pad(sheet.rows[row - 2] ?? [], sheet.headers.length)
            current[column - 1] = cell
            sheet.rows[row - 2] = current
          }
        },
      }
    },
  }
  return sheet
}

function loadApi(options = {}) {
  const sheets = options.sheets
  const spreadsheet = {
    getSheetByName: (name) => sheets[name] ?? null,
    insertSheet: (name) => {
      sheets[name] = mockSheet([], [])
      return sheets[name]
    },
    getSpreadsheetTimeZone: () => 'America/New_York',
  }
  const context = {
    console,
    SpreadsheetApp: {
      openById: () => {
        if (options.openThrows) throw new Error('sheet unavailable')
        return spreadsheet
      },
      getActiveSpreadsheet: () => {
        if (options.openThrows) throw new Error('sheet unavailable')
        return spreadsheet
      },
      flush() {},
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
    CacheService: {
      getScriptCache: () => ({
        get: () => null,
        put() {},
      }),
    },
    Utilities: {
      formatDate: (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : String(value || '')),
    },
    Session: {
      getScriptTimeZone: () => 'America/New_York',
    },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

function payload(output) {
  return JSON.parse(output.getContent())
}

const HEADERS = ['Token', 'Couple Names', 'Event Date', 'Venue', 'Short link']

test('resolveSlug_ reads only the Short link and Token columns on a hit', () => {
  const couples = mockSheet(HEADERS, [
    ['tok-other', 'Pat & Lee', '2027-05-01', 'Hall', '050127LeePatPlanner'],
    ['tok-neal', 'Neal & Sara', '2027-02-13', 'The Barn', '021327NealSaraPlanner'],
  ])
  const api = loadApi({ sheets: { Couples: couples } })
  couples.reads = []
  const result = payload(api.resolveSlug_('021327NealSaraPlanner'))
  assert.equal(result.ok, true)
  assert.equal(result.token, 'tok-neal')
  const dataReads = couples.reads.filter((read) => read.row >= 2)
  assert.equal(dataReads.length, 2)
  assert.equal(dataReads.every((read) => read.numColumns === 1), true)
  assert.equal(
    dataReads.some((read) => read.numColumns === couples.headers.length),
    false,
  )
})

test('resolveSlug_ backfills a missing short link, then returns the token', () => {
  const couples = mockSheet(HEADERS, [['tok-new', 'Ada & Ben', '2027-06-12', 'The Barn', '']])
  const api = loadApi({ sheets: { Couples: couples } })
  const result = payload(api.resolveSlug_('061227AdaBenPlanner'))
  assert.equal(result.ok, true)
  assert.equal(result.token, 'tok-new')
  assert.equal(couples.rows[0][4], '061227AdaBenPlanner')
})

test('resolveSlug_ returns not_found for an unknown slug', () => {
  const couples = mockSheet(HEADERS, [['tok-neal', 'Neal & Sara', '2027-02-13', 'The Barn', '021327NealSaraPlanner']])
  const api = loadApi({ sheets: { Couples: couples } })
  const result = payload(api.resolveSlug_('010199NobodyHerePlanner'))
  assert.deepEqual(result, { ok: false, error: 'not_found' })
})

test('resolveSlug_ always returns JSON when the sheet lookup throws', () => {
  const api = loadApi({ sheets: { Couples: mockSheet(HEADERS, []) }, openThrows: true })
  const result = payload(api.resolveSlug_('021327NealSaraPlanner'))
  assert.deepEqual(result, { ok: false, error: 'server_error' })
})
