import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

type SheetRow = unknown[]

function pad(row: SheetRow, length: number): SheetRow {
  const next = row.slice()
  while (next.length < length) next.push('')
  return next
}

function mockSheet(headers: string[], rows: SheetRow[]) {
  const sheet = {
    headers: headers.slice(),
    rows: rows.map((row) => pad(row, headers.length)),
    getLastRow: () => sheet.rows.length + 1,
    getLastColumn: () => sheet.headers.length,
    getRange: (row: number, column: number, numRows: number, numColumns: number) => ({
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
      setValues: (values: SheetRow[]) => {
        values.forEach((line, lineIndex) => {
          const targetRow = row + lineIndex
          line.forEach((cell, cellIndex) => {
            const targetCol = column + cellIndex
            while (sheet.headers.length < targetCol) sheet.headers.push('')
            if (targetRow === 1) sheet.headers[targetCol - 1] = String(cell ?? '')
            else {
              const current = pad(sheet.rows[targetRow - 2] ?? [], sheet.headers.length)
              current[targetCol - 1] = cell
              sheet.rows[targetRow - 2] = current
            }
          })
        })
      },
    }),
  }
  return sheet
}

function loadRefresh_(options: { pendingFlag?: boolean; pendingStore?: Record<string, unknown> }) {
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../Code.gs'), 'utf8')
  const headers = [
    'Token',
    'Couple Names',
    'Event Date',
    'Venue',
    'Planner Link',
    'Created',
    'Last Updated',
    'Status',
    'Booking status',
    'Retainer',
    'Retainer paid',
    'Balance',
    'Balance paid',
    'Retainer pending',
    'Balance pending',
  ]
  const sheets = {
    Couples: mockSheet(headers, [[
      'tok-pay',
      'Ada & Ben',
      '2027-06-12',
      'The Barn',
      '',
      '',
      '',
      '',
      'Booked',
      '1000',
      '',
      '2200',
      '',
      options.pendingFlag ? 'Yes' : '',
      '',
    ]]),
    Planner: mockSheet(['Token', 'Last Updated'], []),
  }
  const fetches: string[] = []
  const props: Record<string, string> = {
    STRIPE_SECRET_KEY: 'sk_test_123',
    STRIPE_PENDING_PAYMENTS: JSON.stringify(options.pendingStore ?? {}),
  }
  const spreadsheet = {
    getSheetByName: (name: string) => sheets[name as keyof typeof sheets] ?? null,
    insertSheet: (name: string) => {
      sheets[name as keyof typeof sheets] = mockSheet([], [])
      return sheets[name as keyof typeof sheets]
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
        getProperty: (key: string) => props[key] ?? '',
        setProperty: (key: string, value: string) => {
          props[key] = value
        },
      }),
    },
    UrlFetchApp: {
      fetch: (url: string) => {
        fetches.push(url)
        return {
          getResponseCode: () => 200,
          getContentText: () => JSON.stringify({ data: [] }),
        }
      },
    },
    CacheService: {
      getScriptCache: () => ({ get: () => null, put() {} }),
    },
    Utilities: {
      formatDate: (value: Date) => value.toISOString(),
    },
    Session: {
      getScriptTimeZone: () => 'America/New_York',
    },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  const api = context as {
    findCouple_: (token: string) => { token: string; sheet: unknown; row: number }
    refreshCoupleStripePayments_: (couple: unknown) => boolean
  }
  return { api, fetches }
}

test('refreshCoupleStripePayments_ skips Stripe when no payment is pending', () => {
  const { api, fetches } = loadRefresh_({})
  const couple = api.findCouple_('tok-pay')
  assert.equal(api.refreshCoupleStripePayments_(couple), false)
  assert.deepEqual(fetches, [])
})

test('refreshCoupleStripePayments_ checks Stripe when a pending session is stored', () => {
  const { api, fetches } = loadRefresh_({
    pendingStore: { 'tok-pay': { retainer: { sessionId: 'cs_test_pending', method: 'ach' } } },
  })
  const couple = api.findCouple_('tok-pay')
  api.refreshCoupleStripePayments_(couple)
  assert.equal(fetches.some((url) => url.includes('/v1/checkout/sessions/cs_test_pending')), true)
  assert.equal(fetches.some((url) => url.includes('/v1/checkout/sessions?limit=50')), true)
})

test('refreshCoupleStripePayments_ checks Stripe when the couple row is marked pending', () => {
  const { api, fetches } = loadRefresh_({ pendingFlag: true })
  const couple = api.findCouple_('tok-pay')
  api.refreshCoupleStripePayments_(couple)
  assert.equal(fetches.some((url) => url.includes('/v1/checkout/sessions?limit=50')), true)
})
