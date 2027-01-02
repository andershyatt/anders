import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const SEED_ID = '1tCecg5vaC14mgqsg5nxFF09EpWR-5quULG9RhECNZzY'
const SEED_TITLE = 'Planning call (Alana O’Grady) - 2026/12/31 18:29 EST - Notes by Gemini'
const SEED_URL = `https://docs.google.com/document/d/${SEED_ID}/edit`

function pad(row, length) {
  const next = row.slice()
  while (next.length < length) next.push('')
  return next
}

function mockSheet(headers, rows) {
  const sheet = {
    headers: headers.slice(),
    rows: rows.map((row) => pad(row, headers.length)),
    writes: [],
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
      getDisplayValues: () => sheet.getRange(row, column, numRows, numColumns).getValues().map((line) => line.map((cell) => String(cell ?? ''))),
      getValue: () => sheet.getRange(row, column, 1, 1).getValues()[0][0] ?? '',
      setValue: (value) => {
        sheet.writes.push({ row, column, value })
        if (row === 1) sheet.headers[column - 1] = String(value ?? '')
        else {
          while (sheet.rows.length < row - 1) sheet.rows.push(pad([], sheet.headers.length))
          const current = pad(sheet.rows[row - 2] ?? [], sheet.headers.length)
          current[column - 1] = value
          sheet.rows[row - 2] = current
        }
      },
      setValues() {},
      setNumberFormat() {
        return this
      },
    }),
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
  'Client full name',
  'Partner full name',
]

function coupleRow({ token, names, date, notes = '', client = '', partner = '', status = 'Booked' }) {
  const row = pad([], COUPLE_HEADERS.length)
  row[0] = token
  row[1] = names
  row[2] = date
  row[7] = 'active'
  row[19] = status
  row[22] = notes
  row[23] = client
  row[24] = partner
  return row
}

function mockFile({ id, name, url }) {
  return {
    getId: () => id,
    getName: () => name,
    getUrl: () => url || `https://docs.google.com/document/d/${id}/edit`,
    isTrashed: () => false,
  }
}

function loadApi({ couples, files = [], seed = null, today = '2027-01-02' }) {
  const sheet = mockSheet(COUPLE_HEADERS, couples)
  const fetches = []
  const logs = []
  const spreadsheet = {
    getSheetByName: (name) => (name === 'Couples' ? sheet : mockSheet(['Token'], [])),
    insertSheet: () => mockSheet(['Token'], []),
    getSpreadsheetTimeZone: () => 'America/New_York',
  }
  const context = {
    console: { log: (message) => logs.push(String(message)), error() {} },
    Logger: { log: (message) => logs.push(String(message)) },
    SpreadsheetApp: {
      openById: () => spreadsheet,
      getActiveSpreadsheet: () => spreadsheet,
      flush() {},
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (text) => ({ text, setMimeType: () => ({ getContent: () => text }) }),
    },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key) => (key === 'SYNC_WEBHOOK_SECRET' ? 'cache-secret-test' : ''),
        setProperty() {},
      }),
    },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
    UrlFetchApp: {
      fetch: (url, options) => {
        fetches.push({ url, options })
        return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ ok: true }) }
      },
    },
    Utilities: {
      formatDate: (value, _zone, pattern) => {
        if (pattern === 'yyyy-MM-dd') {
          if (value instanceof Date && today && value.toISOString) {
            const iso = value.toISOString().slice(0, 10)
            return iso
          }
          return today
        }
        return value instanceof Date ? value.toISOString() : String(value ?? '')
      },
    },
    Session: { getScriptTimeZone: () => 'America/New_York' },
    DriveApp: {
      getFileById: (id) => {
        if (seed && id === seed.getId()) return seed
        const hit = files.find((file) => file.getId() === id)
        if (!hit) throw new Error(`missing file ${id}`)
        return hit
      },
      searchFiles: () => {
        let index = 0
        return {
          hasNext: () => index < files.length,
          next: () => files[index++],
        }
      },
    },
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create() {} }) }) }) },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return { api: context, sheet, fetches, logs }
}

test('normalizePersonName_ ignores case, curly apostrophes, and accents', () => {
  const { api } = loadApi({ couples: [] })
  assert.equal(api.normalizePersonName_("Alana O’Grady"), api.normalizePersonName_("alana o'grady"))
  assert.equal(api.normalizePersonName_('José Álvarez'), 'jose alvarez')
})

test('planningCallTitleMatch_ reads the booked name and date from a Gemini title', () => {
  const { api } = loadApi({ couples: [] })
  const parsed = api.planningCallTitleMatch_(SEED_TITLE)
  assert.equal(parsed.name, 'Alana O’Grady')
  assert.equal(parsed.year, '2026')
  assert.equal(parsed.month, '12')
  assert.equal(parsed.day, '31')
  assert.equal(api.planningCallNoteDateLabel_('2026', '12', '31'), 'Dec 31, 2026')
})

test('linkPlanningCallNotes_ appends the Alana seed doc without rewriting existing notes', () => {
  const seed = mockFile({ id: SEED_ID, name: SEED_TITLE, url: SEED_URL })
  const { api, sheet, fetches } = loadApi({
    seed,
    couples: [
      coupleRow({
        token: 'alana-aidan-0313',
        names: 'Alana & Aidan',
        date: '2027-03-13',
        notes: 'Parents are hosting.',
        client: "Alana O'Grady",
        partner: 'Aidan Byrne',
      }),
    ],
  })
  const result = api.linkPlanningCallNotes_()
  assert.equal(result.linked, 1)
  assert.equal(sheet.writes.length, 1)
  assert.equal(
    sheet.rows[0][22],
    `Parents are hosting.\nPlanning call notes (Dec 31, 2026): ${SEED_URL}`,
  )
  assert.equal(fetches.some((item) => String(item.url).includes('/api/sync/couple')), true)
})

test('linkPlanningCallNotes_ is idempotent when the doc id is already in Private notes', () => {
  const seed = mockFile({ id: SEED_ID, name: SEED_TITLE, url: SEED_URL })
  const existing = `Planning call notes (Dec 31, 2026): ${SEED_URL}`
  const { api, sheet } = loadApi({
    seed,
    couples: [
      coupleRow({
        token: 'alana-aidan-0313',
        names: 'Alana & Aidan',
        date: '2027-03-13',
        notes: existing,
        client: 'Alana O’Grady',
      }),
    ],
  })
  const result = api.linkPlanningCallNotes_()
  assert.equal(result.linked, 0)
  assert.equal(sheet.writes.length, 0)
  assert.equal(sheet.rows[0][22], existing)
})

test('first-name fallback uses Couple Names plus an upcoming event date', () => {
  const file = mockFile({
    id: 'doc-sam-1',
    name: 'Planning call (Sam) - 2027/01/02 10:00 EST - Notes by Gemini',
  })
  const { api, sheet } = loadApi({
    files: [file],
    couples: [
      coupleRow({ token: 'sam-past', names: 'Sam & Riley', date: '2026-06-01', client: 'Samantha Past' }),
      coupleRow({ token: 'sam-soon', names: 'Sam & Jordan', date: '2027-08-01', client: 'Samuel Soon' }),
    ],
  })
  const result = api.linkPlanningCallNotes_()
  assert.equal(result.linked, 1)
  assert.match(String(sheet.rows[1][22]), /Planning call notes \(Jan 2, 2027\):/)
  assert.equal(sheet.rows[0][22], '')
})

test('ambiguous first-name matches are skipped and logged', () => {
  const file = mockFile({
    id: 'doc-sam-2',
    name: 'Planning call (Sam) - 2027/01/02 10:00 EST - Notes by Gemini',
  })
  const { api, sheet, logs } = loadApi({
    files: [file],
    couples: [
      coupleRow({ token: 'sam-a', names: 'Sam & Riley', date: '2027-08-01' }),
      coupleRow({ token: 'sam-b', names: 'Sam & Jordan', date: '2027-09-01' }),
    ],
  })
  const result = api.linkPlanningCallNotes_()
  assert.equal(result.linked, 0)
  assert.equal(sheet.writes.length, 0)
  assert.equal(logs.some((line) => line.includes('ambiguous_first_name')), true)
})

test('Code.gs still uses DriveApp and does not declare new oauthScopes', () => {
  assert.match(source, /DriveApp\.searchFiles/)
  assert.match(source, /DriveApp\.getFileById/)
  assert.equal(source.includes('oauthScopes'), false)
})
