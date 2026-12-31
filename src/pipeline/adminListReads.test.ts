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
  reads: Array<{ row: number; column: number; numRows: number; numColumns: number }>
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
    reads: [],
    getLastRow: () => (sheet.headers.length ? sheet.rows.length + 1 : 0),
    getLastColumn: () => sheet.headers.length,
    getRange: (row, column, numRows, numColumns) => {
      sheet.reads.push({ row, column, numRows, numColumns })
      return {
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
      }
    },
  }
  return sheet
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

function loadScript_(options: {
  sheets: Record<string, MockSheet>
  cache?: Map<string, string>
  cacheThrows?: boolean
  opens?: string[]
}) {
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../Code.gs'), 'utf8')
  const spreadsheet = {
    getSheetByName: (name: string) => options.sheets[name] ?? null,
    insertSheet: (name: string) => {
      options.sheets[name] = mockSheet([], [])
      return options.sheets[name]
    },
    getSpreadsheetTimeZone: () => 'America/New_York',
  }
  const cacheStore = options.cache ?? new Map<string, string>()
  const context = {
    console,
    SpreadsheetApp: {
      openById: (id: string) => {
        options.opens?.push(id)
        return spreadsheet
      },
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
    CacheService: {
      getScriptCache: () => {
        if (options.cacheThrows) throw new Error('cache unavailable')
        return {
          get: (key: string) => cacheStore.get(key) ?? null,
          put: (key: string, value: string) => {
            cacheStore.set(key, value)
          },
        }
      },
    },
    DriveApp: {
      getFileById: (id: string) => {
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
  return context as {
    adminList_: () => { getContent: () => string }
    leadSources_: () => string[]
    plannerPhotoUrls_: () => Record<string, string>
    plannerListMaps_: () => { fieldsByToken: Record<string, Record<string, string>>; photoUrlsByToken: Record<string, string> }
  }
}

function sampleSheets() {
  return {
    Couples: mockSheet(COUPLE_HEADERS, [
      ['tok-photo', 'Ada & Ben', '2027-06-12', 'The Barn', '', '', '', '', '', '', '', 'Wedding', '', '', '', '', '', '', '', 'Booked', '', '', ''],
    ]),
    Planner: mockSheet(['Token', 'Last Updated', 'Couple photo', 'Names', 'Venue'], [
      ['tok-photo', '', 'https://drive.google.com/file/d/abc123DEF_-/view', 'Ada & Ben', 'The Barn'],
    ]),
    'Lead sources': mockSheet(['Source'], [['Website'], ['Referral'], ['Website']]),
  }
}

test('adminList_ reads the Planner sheet once for fields and photo keys', () => {
  const sheets = sampleSheets()
  const api = loadScript_({ sheets })
  sheets.Planner.reads = []
  const payload = JSON.parse(api.adminList_().getContent()) as {
    ok: boolean
    couples: Array<{ token: string; photoKey: string; fields: Record<string, string> }>
    leadSources: string[]
  }
  assert.equal(payload.ok, true)
  assert.equal(payload.couples[0]?.photoKey, 'abc123DEF_-')
  assert.equal(payload.couples[0]?.fields.Names, 'Ada & Ben')
  assert.equal(payload.couples[0]?.fields['Couple photo'], undefined)
  const fullPlannerReads = sheets.Planner.reads.filter((read) => read.row >= 2 && read.numColumns > 2)
  assert.equal(fullPlannerReads.length, 1)
  assert.deepEqual([...payload.leadSources], ['Google', 'Website', 'Referral'])
  assert.equal(sheets.Couples.headers.includes('Team'), true)
  assert.equal(sheets.Couples.headers.includes('Short link'), true)
  assert.equal(sheets.Couples.headers.includes('Last sections'), true)
})

test('plannerPhotoUrls_ reads token and photo columns only', () => {
  const sheets = sampleSheets()
  const api = loadScript_({ sheets })
  sheets.Planner.reads = []
  const photos = api.plannerPhotoUrls_()
  assert.equal(photos['tok-photo'], 'https://drive.google.com/file/d/abc123DEF_-/view')
  const dataReads = sheets.Planner.reads.filter((read) => read.row >= 2)
  assert.equal(dataReads.length, 2)
  assert.equal(dataReads.every((read) => read.numColumns === 1), true)
})

test('leadSources_ caches the sheet list and falls back when cache is unavailable', () => {
  const sheets = sampleSheets()
  const cache = new Map<string, string>()
  const opens: string[] = []
  const api = loadScript_({ sheets, cache, opens })
  assert.deepEqual([...api.leadSources_()], ['Google', 'Website', 'Referral'])
  const firstOpens = opens.length
  sheets['Lead sources'].rows = [['Changed']]
  assert.deepEqual([...api.leadSources_()], ['Google', 'Website', 'Referral'])
  assert.equal(opens.length, firstOpens)
  assert.equal(cache.has('leadSources'), true)

  const uncached = loadScript_({ sheets: sampleSheets(), cacheThrows: true })
  assert.deepEqual([...uncached.leadSources_()], ['Google', 'Website', 'Referral'])
})
