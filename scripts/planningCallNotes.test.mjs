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
  'Client email',
]

function coupleRow({ token, names, date, notes = '', client = '', partner = '', email = '', status = 'Booked' }) {
  const row = pad([], COUPLE_HEADERS.length)
  row[0] = token
  row[1] = names
  row[2] = date
  row[7] = 'active'
  row[19] = status
  row[22] = notes
  row[23] = client
  row[24] = partner
  row[25] = email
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

function mockEvent({ id, title, start, end, guests = [], description = '' }) {
  return {
    getId: () => id,
    getTitle: () => title,
    getStartTime: () => start,
    getEndTime: () => end,
    getDescription: () => description,
    getGuestList: () => guests.map((email) => ({ getEmail: () => email })),
  }
}

function loadApi({ couples, files = [], seed = null, events = [], now = new Date('2027-01-02T16:00:00Z'), props = {} }) {
  const sheet = mockSheet(COUPLE_HEADERS, couples)
  const fetches = []
  const logs = []
  const store = { ...props }
  const driveSearches = []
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
        getProperty: (key) => (key === 'SYNC_WEBHOOK_SECRET' ? 'cache-secret-test' : store[key] || ''),
        setProperty: (key, value) => {
          store[key] = String(value)
        },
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
        const date = value instanceof Date ? value : new Date(value)
        if (pattern === 'yyyy-MM-dd') return date.toISOString().slice(0, 10)
        return date.toISOString()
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
      searchFiles: (query) => {
        driveSearches.push(query)
        let index = 0
        return {
          hasNext: () => index < files.length,
          next: () => files[index++],
        }
      },
    },
    CalendarApp: {
      getDefaultCalendar: () => ({
        getEvents: () => events,
      }),
    },
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create() {} }) }) }) },
    Date: class extends Date {
      constructor(...args) {
        if (args.length === 0) super(now.getTime())
        else super(...args)
      }
      static now() {
        return now.getTime()
      }
    },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return { api: context, sheet, fetches, logs, store, driveSearches }
}

test('normalizePersonName_ ignores case, curly apostrophes, and accents', () => {
  const { api } = loadApi({ couples: [] })
  assert.equal(api.normalizePersonName_("Alana O’Grady"), api.normalizePersonName_("alana o'grady"))
  assert.equal(api.normalizePersonName_('José Álvarez'), 'jose alvarez')
})

test('planning call events match the live Alana title and guest email first', () => {
  const { api } = loadApi({ couples: [] })
  const event = mockEvent({
    id: 'evt-alana',
    title: 'Planning call (Alana O’Grady)',
    start: new Date('2026-12-31T23:30:00Z'),
    end: new Date('2027-01-01T00:00:00Z'),
    guests: ['aogrady360@gmail.com', 'anders@andershyattmusic.com'],
    description: '<b>Booked by</b>\nAlana O’Grady\naogrady360@gmail.com',
  })
  assert.equal(api.isPlanningCallEvent_(event), true)
  assert.equal(api.planningCallEventName_(event), 'Alana O’Grady')
  assert.deepEqual(Array.from(api.planningCallGuestEmails_(event)), ['aogrady360@gmail.com'])
  const match = api.matchPlanningCallEvent_(
    event,
    [
      { token: 'other', clientEmail: 'other@example.com', clientFullName: 'Other Person', partnerFullName: '', names: 'Other', date: '2027-08-01' },
      { token: 'alana-aidan-0313', clientEmail: 'aogrady360@gmail.com', clientFullName: "Alana O'Grady", partnerFullName: 'Aidan Byrne', names: 'Alana & Aidan', date: '2027-03-13' },
    ],
    '2027-01-02',
  )
  assert.equal(match.reason, 'guest_email')
  assert.equal(match.couple.token, 'alana-aidan-0313')
})

test('seed doc is linked once and does not rewrite existing notes', () => {
  const seed = mockFile({ id: SEED_ID, name: SEED_TITLE, url: SEED_URL })
  const { api, sheet, fetches, store } = loadApi({
    seed,
    couples: [
      coupleRow({
        token: 'alana-aidan-0313',
        names: 'Alana & Aidan',
        date: '2027-03-13',
        notes: 'Parents are hosting.',
        client: "Alana O'Grady",
        partner: 'Aidan Byrne',
        email: 'aogrady360@gmail.com',
      }),
    ],
  })
  const result = api.linkPlanningCallNotes_()
  assert.equal(result.linked, 1)
  assert.equal(sheet.writes.length, 1)
  assert.equal(sheet.rows[0][22], `Parents are hosting.\nPlanning call notes (Dec 31, 2026): ${SEED_URL}`)
  assert.equal(store.planningCallNotesSeed, 'done')
  assert.equal(fetches.some((item) => String(item.url).includes('/api/sync/couple')), true)
  const again = api.linkPlanningCallNotes_()
  assert.equal(again.linked, 0)
  assert.equal(sheet.writes.length, 1)
})

test('calendar checks wait until 15 minutes after the call ends before touching Drive', () => {
  const file = mockFile({
    id: 'doc-sam-1',
    name: 'Planning call (Sam Jordan) - 2027/01/02 10:00 EST - Notes by Gemini',
  })
  const event = mockEvent({
    id: 'evt-sam',
    title: 'Planning call (Sam Jordan)',
    start: new Date('2027-01-02T15:00:00Z'),
    end: new Date('2027-01-02T15:50:00Z'),
    guests: ['sam@example.com'],
  })
  const early = loadApi({
    files: [file],
    events: [event],
    now: new Date('2027-01-02T16:00:00Z'),
    props: { planningCallNotesSeed: 'done' },
    couples: [coupleRow({ token: 'sam-soon', names: 'Sam & Jordan', date: '2027-08-01', client: 'Sam Jordan', email: 'sam@example.com' })],
  })
  assert.equal(early.api.linkPlanningCallNotes_().scanned, 0)
  assert.equal(early.driveSearches.length, 0)
  assert.equal(early.sheet.writes.length, 0)

  const due = loadApi({
    files: [file],
    events: [event],
    now: new Date('2027-01-02T16:10:00Z'),
    props: { planningCallNotesSeed: 'done' },
    couples: [coupleRow({ token: 'sam-soon', names: 'Sam & Jordan', date: '2027-08-01', client: 'Sam Jordan', email: 'sam@example.com' })],
  })
  const result = due.api.linkPlanningCallNotes_()
  assert.equal(result.linked, 1)
  assert.equal(due.driveSearches.length, 1)
  assert.match(String(due.sheet.rows[0][22]), /Planning call notes \(Jan 2, 2027\):/)
})

test('linked events are not checked again', () => {
  const file = mockFile({
    id: 'doc-sam-1',
    name: 'Planning call (Sam Jordan) - 2027/01/02 10:00 EST - Notes by Gemini',
  })
  const event = mockEvent({
    id: 'evt-sam',
    title: 'Planning call (Sam Jordan)',
    start: new Date('2027-01-02T14:00:00Z'),
    end: new Date('2027-01-02T14:30:00Z'),
    guests: ['sam@example.com'],
  })
  const { api, driveSearches, sheet } = loadApi({
    files: [file],
    events: [event],
    now: new Date('2027-01-02T16:00:00Z'),
    props: {
      planningCallNotesSeed: 'done',
      'planningCallNotes:evt-sam': JSON.stringify({ status: 'linked', attempts: 1, lastAttempt: 1, docId: 'doc-sam-1' }),
    },
    couples: [coupleRow({ token: 'sam-soon', names: 'Sam & Jordan', date: '2027-08-01', client: 'Sam Jordan', email: 'sam@example.com' })],
  })
  assert.equal(api.linkPlanningCallNotes_().scanned, 0)
  assert.equal(driveSearches.length, 0)
  assert.equal(sheet.writes.length, 0)
})

test('unmatched ended calls retry later and give up after 24 hours', () => {
  const event = mockEvent({
    id: 'evt-unknown',
    title: 'Planning call (Nobody Here)',
    start: new Date('2027-01-01T14:00:00Z'),
    end: new Date('2027-01-01T14:30:00Z'),
    guests: ['nobody@example.com'],
  })
  const first = loadApi({
    events: [event],
    now: new Date('2027-01-01T15:00:00Z'),
    props: { planningCallNotesSeed: 'done' },
    couples: [coupleRow({ token: 'sam-soon', names: 'Sam & Jordan', date: '2027-08-01', client: 'Sam Jordan', email: 'sam@example.com' })],
  })
  first.api.linkPlanningCallNotes_()
  assert.equal(JSON.parse(first.store['planningCallNotes:evt-unknown']).status, 'pending')

  const later = loadApi({
    events: [event],
    now: new Date('2027-01-02T15:00:00Z'),
    props: {
      planningCallNotesSeed: 'done',
      'planningCallNotes:evt-unknown': first.store['planningCallNotes:evt-unknown'],
    },
    couples: [coupleRow({ token: 'sam-soon', names: 'Sam & Jordan', date: '2027-08-01', client: 'Sam Jordan', email: 'sam@example.com' })],
  })
  later.api.linkPlanningCallNotes_()
  assert.equal(JSON.parse(later.store['planningCallNotes:evt-unknown']).status, 'gaveup')
})

test('Code.gs uses CalendarApp and DriveApp and does not declare new oauthScopes', () => {
  assert.match(source, /CalendarApp\.getDefaultCalendar/)
  assert.match(source, /DriveApp\.searchFiles/)
  assert.match(source, /DriveApp\.getFileById/)
  assert.equal(source.includes('oauthScopes'), false)
  assert.equal(source.includes('Calendar.Events'), false)
})
