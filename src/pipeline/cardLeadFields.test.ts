import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { CACHE_API_URL } from '../planner/config.ts'
import { formatUpdatedStamp } from '../lib/timestamps.ts'
import { adminCouple, adminList } from './api.ts'
import { cardSavePatch } from './cardEdits.ts'
import { EMPTY_ATTENDANT, type PipelineCouple } from './types.ts'

const OPENED_ET = '2026-12-31 14:15'
const OPENED_ISO = '2026-12-31T19:15:00.000Z'
const OPENED_SERIAL = 46387.80208333333
const OPENED_LABEL = 'Dec 31, 2:15 PM'

type SheetRow = unknown[]

interface MockSheet {
  headers: string[]
  rows: SheetRow[]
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
      setNumberFormat: () => sheet.getRange(row, column, 1, 1),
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
  'Lead source',
  'Referred by',
  'Brochure opened',
]

function coupleRow(referredBy: unknown, brochureOpened: unknown): SheetRow {
  return [
    'keegan-carolyn-0424',
    'Keegan & Carolyn',
    '2027-04-24',
    'Stella of New Hope',
    '',
    '',
    '',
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
    'Venue referral',
    referredBy,
    brochureOpened,
  ]
}

function loadApi(referredBy: unknown, brochureOpened: unknown) {
  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../Code.gs'), 'utf8')
  const sheets: Record<string, MockSheet> = {
    Couples: mockSheet(COUPLE_HEADERS, [coupleRow(referredBy, brochureOpened)]),
    Planner: mockSheet(['Token', 'Last Updated', 'Names', 'Venue'], [
      ['keegan-carolyn-0424', '', 'Keegan & Carolyn', 'Stella of New Hope'],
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
        throw new Error(`Drive read during lead-field test: ${id}`)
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
  return context as {
    adminList_: () => { getContent: () => string }
    adminCouple_: (token: string) => { getContent: () => string }
    cacheCoupleRecord_: (token: string) => { referredBy: string; brochureOpened: string }
    adminSetStatus_: (body: Record<string, unknown>) => { getContent: () => string }
  }
}

function couple(partial: Partial<PipelineCouple> = {}): PipelineCouple {
  return {
    token: 'wedding-preview',
    names: 'Jordan & Sam',
    date: '2027-05-15',
    venue: 'The Example Barn',
    venueAddress: '',
    eventType: 'Wedding',
    gigType: 'Wedding',
    moreInfo: '',
    leadSource: 'Venue referral',
    referredBy: 'Jamie at HollyHedge',
    brochureOpened: OPENED_ET,
    lockDays: '7',
    contractLink: '',
    dateBooked: '',
    clientEmail: '',
    clientPhone: '',
    startTime: '4:00 PM',
    length: '5 hours',
    guestCount: '120',
    services: { live: true, dj: true, photobooth: false },
    team: '',
    privateNotes: '',
    bookingStatus: 'Booked',
    genderNeutral: false,
    knownVenue: true,
    photo: '',
    totalFee: '',
    totalPaid: false,
    retainer: '',
    retainerPaid: false,
    balance: '',
    balancePaid: false,
    teamPay: {},
    boothStart: '',
    boothEnd: '',
    attendant: { ...EMPTY_ATTENDANT },
    pskPaid: false,
    bookingTasks: {},
    ...partial,
  }
}

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
}

test('brochure opened stamps format in Eastern Time from wall time, ISO, and serials', () => {
  assert.equal(formatUpdatedStamp(OPENED_ET), OPENED_LABEL)
  assert.equal(formatUpdatedStamp(OPENED_ISO), OPENED_LABEL)
  assert.equal(formatUpdatedStamp(OPENED_SERIAL), OPENED_LABEL)
  assert.equal(formatUpdatedStamp(String(OPENED_SERIAL)), OPENED_LABEL)
  assert.equal(formatUpdatedStamp(''), '')
})

test('adminList_, adminCouple_, and cache records include Referred by and Brochure opened', () => {
  const api = loadApi('Jamie at HollyHedge', OPENED_ET)
  const list = JSON.parse(api.adminList_().getContent()) as {
    couples: Array<{ referredBy: string; brochureOpened: string }>
  }
  assert.equal(list.couples[0]?.referredBy, 'Jamie at HollyHedge')
  assert.equal(list.couples[0]?.brochureOpened, OPENED_ET)

  const detail = JSON.parse(api.adminCouple_('keegan-carolyn-0424').getContent()) as {
    couple: { referredBy: string; brochureOpened: string }
  }
  assert.equal(detail.couple.referredBy, 'Jamie at HollyHedge')
  assert.equal(detail.couple.brochureOpened, OPENED_ET)

  const cached = api.cacheCoupleRecord_('keegan-carolyn-0424')
  assert.equal(cached.referredBy, 'Jamie at HollyHedge')
  assert.equal(cached.brochureOpened, OPENED_ET)
})

test('admin payloads normalize Brochure opened serials and ISO strings', () => {
  const serialApi = loadApi('Jamie', OPENED_SERIAL)
  const serialList = JSON.parse(serialApi.adminList_().getContent()) as {
    couples: Array<{ brochureOpened: string }>
  }
  assert.equal(serialList.couples[0]?.brochureOpened, OPENED_ISO)
  assert.equal(/^\d+(\.\d+)?$/.test(serialList.couples[0]?.brochureOpened ?? ''), false)

  const isoApi = loadApi('Jamie', OPENED_ISO)
  const isoDetail = JSON.parse(isoApi.adminCouple_('keegan-carolyn-0424').getContent()) as {
    couple: { brochureOpened: string }
  }
  assert.equal(isoDetail.couple.brochureOpened, OPENED_ISO)
})

test('adminList and adminCouple keep referredBy and brochureOpened from the payload', async () => {
  const original = globalThis.fetch
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    assert.equal(url, CACHE_API_URL)
    return jsonResponse({
      ok: true,
      couple: {
        token: 'keegan-carolyn-0424',
        names: 'Keegan & Carolyn',
        referredBy: 'Jamie at HollyHedge',
        brochureOpened: OPENED_SERIAL,
      },
      couples: [
        {
          token: 'keegan-carolyn-0424',
          names: 'Keegan & Carolyn',
          referredBy: 'Jamie at HollyHedge',
          brochureOpened: OPENED_ET,
        },
      ],
      fields: {},
      leadSources: [],
    })
  }) as typeof fetch

  try {
    const list = await adminList('secret')
    assert.equal(list.couples[0]?.referredBy, 'Jamie at HollyHedge')
    assert.equal(list.couples[0]?.brochureOpened, OPENED_ET)
    const detail = await adminCouple('secret', 'keegan-carolyn-0424')
    assert.equal(detail.referredBy, 'Jamie at HollyHedge')
    assert.equal(detail.brochureOpened, String(OPENED_SERIAL))
    assert.equal(formatUpdatedStamp(detail.brochureOpened), OPENED_LABEL)
  } finally {
    globalThis.fetch = original
  }
})

test('card saves never include Referred by or Brochure opened', () => {
  const saved = couple()
  const edited = couple({
    referredBy: 'Someone else',
    brochureOpened: '2026-12-30 09:00',
    venue: 'New Barn',
  })
  const patch = cardSavePatch(saved, edited)
  assert.equal('referredBy' in patch, false)
  assert.equal('brochureOpened' in patch, false)
  assert.equal(patch.venue, 'New Barn')

  const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../Code.gs'), 'utf8')
  const setStatus = source.slice(source.indexOf('function adminSetStatus_'), source.indexOf('function writeCoupleTeam_'))
  assert.equal(setStatus.includes('body.referredBy'), false)
  assert.equal(setStatus.includes('body.brochureOpened'), false)
  assert.equal(setStatus.includes("'Referred by'"), false)
  assert.equal(setStatus.includes("'Brochure opened'"), false)
})

test('expanded couple card shows the new fields only when they have a value', () => {
  const notebook = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'GigNotebook.tsx'), 'utf8')
  const start = notebook.indexOf('Lead source')
  const end = notebook.indexOf('<LockDaysField', start)
  assert.ok(start >= 0 && end > start)
  const block = notebook.slice(start, end)
  assert.match(block, /Referred by/)
  assert.match(block, /Brochure opened/)
  assert.match(block, /readOnly/)
  assert.match(block, /referredBy &&/)
  assert.match(block, /brochureOpened &&/)
  assert.equal(block.includes('changeField({ referredBy'), false)
  assert.equal(block.includes('changeField({ brochureOpened'), false)
})
