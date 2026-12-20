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
  getLastRow: () => number
  getLastColumn: () => number
  getRange: (row: number, column: number, numRows: number, numColumns: number) => {
    getValues: () => SheetRow[]
    getDisplayValues: () => string[][]
    setValues: (values: SheetRow[]) => void
  }
}

function pad(row: SheetRow, length: number): SheetRow {
  const next = row.slice()
  while (next.length < length) next.push('')
  return next
}

function mockSheet(headers: string[], rows: SheetRow[]): MockSheet {
  const sheet: MockSheet = {
    headers: headers.slice(),
    rows: rows.map((row) => pad(row, headers.length)),
    getLastRow: () => (sheet.headers.length ? sheet.rows.length + 1 : 0),
    getLastColumn: () => sheet.headers.length,
    getRange: (row, column, numRows, numColumns) => ({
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
    }),
  }
  return sheet
}

function loadAdminList_(sheets: Record<string, MockSheet>) {
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../Code.gs'), 'utf8')
  const driveReads: string[] = []
  const spreadsheet = {
    getSheetByName: (name: string) => sheets[name] ?? null,
    insertSheet: (name: string) => {
      sheets[name] = mockSheet([], [])
      return sheets[name]
    },
    getSpreadsheetTimeZone: () => 'America/New_York',
  }
  const context = {
    console,
    SpreadsheetApp: {
      openById: () => spreadsheet,
      getActiveSpreadsheet: () => spreadsheet,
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
    DriveApp: {
      getFileById: (id: string) => {
        driveReads.push(id)
        throw new Error(`Drive read during adminList: ${id}`)
      },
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
  const adminList = (context as { adminList_?: () => { getContent: () => string } }).adminList_
  if (typeof adminList !== 'function') throw new Error('adminList_ missing from Code.gs')
  return { adminList, driveReads, context: context as { plannerFieldsByToken_?: () => Record<string, Record<string, string>> } }
}

test('adminList_ photoKey comes from the planner sheet URL and skips Drive', () => {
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
    'Known venue',
    'Gender neutral',
    'Booking status',
    'Updated by',
    'Lock override',
    'Private notes',
  ]
  const plannerHeaders = ['Token', 'Last Updated', 'Couple photo', 'Names']
  const sheets = {
    Couples: mockSheet(coupleHeaders, [
      ['tok-photo', 'Ada & Ben', '2027-06-12', 'The Barn', '', '', '', '', '', '', '', 'Wedding', '', '', '', '', '', '', '', 'Booked', '', '', ''],
      ['tok-none', 'Cara & Drew', '2027-07-01', 'The Hall', '', '', '', '', '', '', '', 'Wedding', '', '', '', '', '', '', '', 'Booked', '', '', ''],
    ]),
    Planner: mockSheet(plannerHeaders, [
      ['tok-photo', '', 'https://drive.google.com/file/d/abc123DEF_-/view', 'Ada & Ben'],
      ['tok-none', '', '', 'Cara & Drew'],
    ]),
  }
  const { adminList, driveReads, context } = loadAdminList_(sheets)
  const fields = context.plannerFieldsByToken_?.() ?? {}
  assert.equal(fields['tok-photo']?.['Couple photo'], undefined)
  const payload = JSON.parse(adminList().getContent()) as {
    ok: boolean
    couples: Array<{ token: string; photoKey: string; fields: Record<string, string> }>
  }
  assert.equal(payload.ok, true)
  const withPhoto = payload.couples.find((couple) => couple.token === 'tok-photo')
  const withoutPhoto = payload.couples.find((couple) => couple.token === 'tok-none')
  assert.equal(withPhoto?.photoKey, 'abc123DEF_-')
  assert.equal(withPhoto?.fields['Couple photo'], undefined)
  assert.equal(withoutPhoto?.photoKey, '')
  assert.deepEqual(driveReads, [])
})
