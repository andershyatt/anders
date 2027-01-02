import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const DIRECT = 'https://andershyattmusic.com/planner/?c=tok-neal'
const SHORT = 'https://andershyattmusic.com/021327NealSaraPlanner'

function pad(row, length) {
  const next = row.slice()
  while (next.length < length) next.push('')
  return next
}

function mockSheet(headers, rows) {
  const sheet = {
    headers: headers.slice(),
    rows: rows.map((row) => pad(row, headers.length)),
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
      getDisplayValues() {
        return this.getValues().map((line) => line.map((cell) => String(cell ?? '')))
      },
      setValues() {},
      setValue() {},
      setNumberFormat() {
        return this
      },
    }),
  }
  return sheet
}

function loadApi(options = {}) {
  const sheets = options.sheets || {}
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
      openById: () => spreadsheet,
      getActiveSpreadsheet: () => spreadsheet,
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
    LockService: {
      getScriptLock() {
        return { waitLock() {}, releaseLock() {} }
      },
    },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

const HEADERS = ['Token', 'Couple Names', 'Event Date', 'Venue', 'Short link']

test('couplePlannerLink_ builds the direct token URL', () => {
  const api = loadApi()
  assert.equal(api.couplePlannerLink_('tok-neal'), DIRECT)
  assert.equal(api.couplePlannerLink_(' tok-neal '), DIRECT)
})

test('plannerUrlsByToken_ and coupleDigestMeta_ prefer the direct link even when a short link exists', () => {
  const couples = mockSheet(HEADERS, [
    ['tok-neal', 'Neal & Sara', '2027-02-13', 'The Barn', '021327NealSaraPlanner'],
  ])
  const api = loadApi({ sheets: { Couples: couples } })
  const urls = api.plannerUrlsByToken_()
  assert.equal(urls['tok-neal'], DIRECT)
  assert.equal(urls['tok-neal'] === SHORT, false)

  const meta = api.coupleDigestMeta_()
  assert.equal(meta['tok-neal'].planner, DIRECT)
  assert.equal(String(meta['tok-neal'].planner).includes('021327NealSaraPlanner'), false)
})

test('post-booking planner URLs stay on the direct token link when a short link is stored', () => {
  const api = loadApi()
  const fields = {
    txt(name) {
      if (name === 'Short link') return '021327NealSaraPlanner'
      if (name === 'Couple Names') return 'Neal & Sara'
      if (name === 'Event Date') return '2027-02-13'
      if (name === 'Venue') return 'The Barn'
      if (name === 'Venue Address') return ''
      if (name === 'Start Time') return '4:00 PM'
      if (name === 'Length of Service') return '5 hours'
      if (name === 'Gig type' || name === 'Event Type') return 'Wedding'
      if (name === 'Live music' || name === 'DJ') return 'Yes'
      if (name === 'Photo booth') return 'No'
      if (name === 'Team' || name === 'Who did you book?') return 'Anders'
      if (name === 'Client full name') return 'Neal'
      if (name === 'Partner full name' || name === 'Partner name') return 'Sara'
      if (name === 'Lead source') return ''
      if (name === 'Total fee') return '3200'
      if (name === 'Retainer') return '1000'
      if (name === 'Date booked') return '2026-12-01'
      if (name === 'Photo booth start' || name === 'Photo booth end') return ''
      if (name === 'Photo booth attendant') return ''
      if (name === 'Contract link') return ''
      if (name === 'More info') return ''
      return ''
    },
    get(name) {
      return this.txt(name)
    },
  }
  assert.equal(api.postBookingPlannerUrl_(fields, 'tok-neal'), DIRECT)
  const gig = api.postBookingGigFromFields_({ token: 'tok-neal' }, fields, 'card')
  assert.equal(gig.slug, '021327NealSaraPlanner')
  assert.equal(gig.plannerUrl, DIRECT)
  assert.equal(api.postBookingMainDescription_(gig).includes(DIRECT), true)
  assert.equal(api.postBookingMainDescription_(gig).includes(SHORT), false)
  assert.equal(api.postBookingReminderDescription_(gig, '3-month check-in').includes(DIRECT), true)
})

test('create-couple writes the direct planner link and still stores a short link', () => {
  assert.equal(source.includes("var link = couplePlannerLink_(token);"), true)
  assert.equal(source.includes("'Planner Link': link"), true)
  assert.equal(source.includes("'Short link': slug"), true)
  assert.equal(source.includes('PAGE_URL + \'?c=\' + token'), false)
  assert.equal(source.includes("POST_BOOKING_PLANNER_ORIGIN + slug"), false)
  assert.equal(source.includes("slug\n        ? 'https://andershyattmusic.com/' + slug"), false)
})

test('short-link fallback stays in place', () => {
  assert.equal(source.includes('function resolveSlug_'), true)
  assert.equal(source.includes('function backfillShortLinks_'), true)
  assert.equal(source.includes("var SHORT_LINK_HEADER = 'Short link'"), true)
  const fallback = readFileSync(join(root, 'public/resolve-planner-slug.js'), 'utf8')
  const notFound = readFileSync(join(root, 'public/404.html'), 'utf8')
  assert.equal(fallback.includes('resolveSlug'), true)
  assert.equal(notFound.includes('/resolve-planner-slug.js'), true)
})
