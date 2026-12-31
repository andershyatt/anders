import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const brochure = readFileSync(join(root, 'public/brochure/index.html'), 'utf8')

function loadApi() {
  const context = {
    Utilities: {
      formatDate(date, tz, pattern) {
        if (tz === 'America/New_York' && pattern === 'yyyy-MM-dd HH:mm') return '2026-12-31 14:46'
        return '2026-12-31'
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: { flush() {} },
    DriveApp: {},
    DocumentApp: {},
    MailApp: {},
    GmailApp: {},
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

function mockCouplesSheet(opened = '') {
  const headers = ['Token', 'Brochure opened']
  const values = ['couple-token', opened]
  const writes = []
  const sheet = {
    getLastColumn() {
      return headers.length
    },
    getRange(row, col) {
      return {
        getDisplayValue() {
          return row === 1 ? headers[col - 1] : String(values[col - 1] == null ? '' : values[col - 1])
        },
        setNumberFormat() {},
        setValue(value) {
          writes.push({ row, col, header: headers[col - 1], value })
          if (row === 2) values[col - 1] = value
        },
      }
    },
  }
  return {
    sheet,
    writes,
    get(name) {
      return values[headers.indexOf(name)]
    },
  }
}

function bindCouple(api, mock) {
  api.findCouple_ = (token) => (token === 'couple-token' ? { sheet: mock.sheet, row: 2, token } : null)
  api.couplesSheet_ = () => mock.sheet
  api.ensureHeaders_ = (sh) => sh
  api.headerRow_ = () => ['Token', 'Brochure opened']
  api.pushCoupleToCache_ = (token) => {
    mock.pushed = token
  }
}

test('brochure page records a first open without blocking load and skips Anders previews', () => {
  assert.match(brochure, /action: "brochureOpened", token: brochureToken/)
  assert.match(brochure, /anders-pipeline-admin-key/)
  assert.match(brochure, /q\.get\("preview"\)/)
  assert.match(brochure, /q\.get\("admin"\)/)
  assert.equal(brochure.includes('await fetch'), false)
  assert.match(brochure, /\.catch\(function\(\)\{ \/\* First-open tracking must never block the brochure\. \*\/ \}\)/)
})

test('first brochure open writes an America/New_York stamp and pushes the cache', () => {
  const api = loadApi()
  const mock = mockCouplesSheet('')
  bindCouple(api, mock)
  const result = api.brochureOpened_({ token: 'couple-token' })
  assert.equal(result.ok, true)
  assert.equal(result.recorded, true)
  assert.equal(result.opened, '2026-12-31 14:46')
  assert.equal(mock.get('Brochure opened'), '2026-12-31 14:46')
  assert.equal(mock.pushed, 'couple-token')
})

test('later brochure opens leave the first stamp unchanged', () => {
  const api = loadApi()
  const mock = mockCouplesSheet('2026-12-30 09:15')
  bindCouple(api, mock)
  const result = api.brochureOpened_({ token: 'couple-token' })
  assert.equal(result.ok, true)
  assert.equal(result.recorded, false)
  assert.equal(result.opened, '2026-12-30 09:15')
  assert.equal(mock.writes.length, 0)
  assert.equal(mock.pushed, undefined)
})

test('preview and admin brochure opens are not recorded', () => {
  const api = loadApi()
  const mock = mockCouplesSheet('')
  bindCouple(api, mock)
  const preview = api.brochureOpened_({ token: 'couple-token', preview: '1' })
  assert.equal(preview.ok, true)
  assert.equal(preview.skipped, true)
  assert.equal(preview.reason, 'preview')
  assert.equal(mock.writes.length, 0)
  assert.equal(api.brochureOpened_({ token: 'couple-token', admin: true }).skipped, true)
})
