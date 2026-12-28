import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')

function loadApi() {
  const context = {
    Utilities: {
      formatDate() {
        return '2026-12-28'
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: {},
    DriveApp: {},
    DocumentApp: {},
    MailApp: {},
    GmailApp: {},
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

const HEADERS = ['Contact date', 'Event date', 'Booked', 'Stage', 'Stage date', 'Partner name', 'Email', 'Venue', 'Archive reason', 'Pipeline token']

function mockLeadSheet(booked) {
  const values = {
    2: {
      3: booked,
    },
  }
  const sheet = {
    headers: HEADERS.slice(),
    writes: [],
    getRange(row, column) {
      return {
        getDisplayValue() {
          return values[row]?.[column] ?? ''
        },
        setValue(value) {
          values[row] = values[row] || {}
          values[row][column] = value
          sheet.writes.push({ row, column, value })
        },
      }
    },
    booked() {
      return values[2][3]
    },
  }
  return sheet
}

function syncWith(stage, booked) {
  const api = loadApi()
  const sheet = mockLeadSheet(booked)
  api.coupleLeadSnapshot_ = () => ({
    token: 'tok-jack',
    names: 'Jack Prine & Sally Pine',
    date: '2027-01-11',
    bookingStatus: stage,
    stageDate: '2026-12-28',
    partnerName: 'Sally Pine',
    clientEmail: 'jack@example.com',
    venue: 'HollyHedge Estate',
    archiveReason: '',
  })
  api.leadSheet_ = () => sheet
  api.ensureLeadHeaders_ = () => HEADERS.slice()
  api.findLeadRow_ = () => 2
  api.syncLeadFromCouple_('tok-jack')
  return sheet
}

test('booking a lead flips Booked from No to Yes', () => {
  assert.equal(syncWith('Booked', 'No').booked(), 'Yes')
  assert.equal(syncWith('Booked', 'no').booked(), 'Yes')
  assert.equal(syncWith('Completed', 'NO').booked(), 'Yes')
})

test('booking a lead fills a blank Booked cell with Yes', () => {
  assert.equal(syncWith('Booked', '').booked(), 'Yes')
  assert.equal(syncWith('Completed', '   ').booked(), 'Yes')
})

test('booking a lead never overwrites a Booked value other than blank or No', () => {
  assert.equal(syncWith('Booked', 'Yes').booked(), 'Yes')
  assert.equal(syncWith('Booked', 'Pending').booked(), 'Pending')
  assert.equal(syncWith('Completed', 'Hold').booked(), 'Hold')
})

test('inquiry stages leave an existing Booked No value unchanged', () => {
  const sheet = syncWith('Contract sent', 'No')
  assert.equal(sheet.booked(), 'No')
  assert.equal(sheet.writes.some((write) => write.column === 3 && write.value === 'Yes'), false)
})
