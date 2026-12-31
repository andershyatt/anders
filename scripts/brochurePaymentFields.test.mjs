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
    SpreadsheetApp: {
      flush() {},
      openById() {
        throw new Error('Spreadsheet unavailable in unit tests')
      },
    },
    Session: {
      getScriptTimeZone() {
        return 'America/New_York'
      },
    },
    DriveApp: {},
    DocumentApp: {},
    MailApp: {},
    GmailApp: {},
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

function mockCouplesSheet(initial = {}) {
  const headers = [
    'Token',
    'Couple Names',
    'Event Date',
    'Event Type',
    'Gig type',
    'Venue',
    'Booking status',
    'Stage date',
    'Client email',
    'Email',
    'Total fee',
    'Retainer',
    'Retainer paid',
    'Balance',
    'Balance paid',
    'Balance due date',
    'More info',
    'Brochure note',
  ]
  const values = headers.map((header) => (initial[header] == null ? '' : initial[header]))
  const writes = []

  function cell(row, col) {
    if (row === 1) return headers[col - 1]
    return values[col - 1]
  }

  const sheet = {
    getLastColumn() {
      return headers.length
    },
    getRange(row, col, numRows = 1, numCols = 1) {
      return {
        getValues() {
          const rows = []
          for (let r = 0; r < numRows; r++) {
            const line = []
            for (let c = 0; c < numCols; c++) line.push(cell(row + r, col + c))
            rows.push(line)
          }
          return rows
        },
        getDisplayValues() {
          return this.getValues().map((line) => line.map((value) => String(value == null ? '' : value)))
        },
        getDisplayValue() {
          return String(cell(row, col) == null ? '' : cell(row, col))
        },
        setValue(value) {
          writes.push({ row, col, header: headers[col - 1], value })
          if (row === 2) values[col - 1] = value
        },
        setValues(rows) {
          const line = rows[0] || []
          for (let c = 0; c < line.length; c++) {
            if (row === 1) headers[col - 1 + c] = line[c]
            else values[col - 1 + c] = line[c]
          }
        },
        setNumberFormat() {},
      }
    },
  }

  return {
    sheet,
    headers,
    values,
    writes,
    get(name) {
      return values[headers.indexOf(name)]
    },
  }
}

function bindPipeline(api, mock, bookingStatus = 'Brochure sent') {
  api.findCouple_ = () => ({
    sheet: mock.sheet,
    row: 2,
    bookingStatus,
    token: mock.get('Token'),
    names: mock.get('Couple Names'),
    date: mock.get('Event Date'),
  })
  api.couplesSheet_ = () => mock.sheet
  api.brochureLeadStage_ = () => bookingStatus
  api.syncLeadFromCouple_ = () => {}
}

const weddingBody = {
  token: 'gus-kay-0304',
  email: 'gus@example.com',
  coupleNames: 'Gus & Kay',
  eventDate: '2027-03-04',
  eventType: 'Wedding',
  venue: 'The Example Barn',
  packageName: 'Full Wedding Package: Guitar & Violin Duo',
  estimateTotal: 5500,
  retainer: 2000,
}

test('contract payment amounts match the Gus & Kay brochure totals', () => {
  const api = loadApi()
  const amounts = api.contractPaymentAmounts_(weddingBody)
  assert.equal(amounts.total, 5500)
  assert.equal(amounts.retainer, 2000)
  assert.equal(amounts.balance, 3500)

  const plan = api.contractValues_(
    { ...weddingBody, packageId: 'ben', lookup: false },
    { lookup: false },
  )
  assert.equal(plan.values.TOTAL_AMOUNT, '5,500')
  assert.equal(plan.values.RETAINER_AMOUNT, '2,000')
  assert.equal(plan.values.BALANCE_AMOUNT, '3,500')
})

test('brochure submit writes Total fee, Retainer, and Balance for a wedding', () => {
  const api = loadApi()
  const mock = mockCouplesSheet({
    Token: 'gus-kay-0304',
    'Couple Names': 'Gus & Kay',
    'Event Date': '2027-03-04',
    'Event Type': 'Wedding',
    'Booking status': 'Brochure sent',
  })
  bindPipeline(api, mock)

  api.applyBrochurePipeline_(weddingBody)

  assert.equal(mock.get('Total fee'), 5500)
  assert.equal(mock.get('Retainer'), 2000)
  assert.equal(mock.get('Balance'), 3500)
  assert.equal(mock.get('Retainer paid'), '')
  assert.equal(mock.get('Balance paid'), '')
  assert.equal(mock.get('Balance due date'), '2027-02-04')
})

test('brochure submit fills blank Retainer and Balance when Total fee is already set', () => {
  const api = loadApi()
  const mock = mockCouplesSheet({
    Token: 'gus-kay-0304',
    'Couple Names': 'Gus & Kay',
    'Event Date': '2027-03-04',
    'Event Type': 'Wedding',
    'Total fee': 5500,
    'Booking status': 'Brochure submitted',
  })
  bindPipeline(api, mock, 'Brochure submitted')

  api.applyBrochurePipeline_(weddingBody)

  assert.equal(mock.get('Total fee'), 5500)
  assert.equal(mock.get('Retainer'), 2000)
  assert.equal(mock.get('Balance'), 3500)
})

test('party and corporate brochure submits write the same payment amounts', () => {
  const api = loadApi()
  for (const eventType of ['Party', 'Corporate Event']) {
    const mock = mockCouplesSheet({
      Token: 'party-token',
      'Couple Names': 'Jordan Hale',
      'Event Date': '2027-06-12',
      'Event Type': eventType,
      'Booking status': 'Brochure sent',
    })
    bindPipeline(api, mock)
    api.applyBrochurePipeline_({
      token: 'party-token',
      email: 'jordan@example.com',
      coupleNames: 'Jordan Hale',
      eventDate: '2027-06-12',
      eventType,
      estimateTotal: 3200,
      retainer: 1500,
    })
    assert.equal(mock.get('Total fee'), 3200, eventType)
    assert.equal(mock.get('Retainer'), 1500, eventType)
    assert.equal(mock.get('Balance'), 1700, eventType)
    assert.equal(mock.get('Balance due date'), '2027-05-29', eventType)
  }
})

test('brochure submit stores the photo booth line price used by the contract', () => {
  const api = loadApi()
  const mock = mockCouplesSheet({
    Token: 'gus-kay-0304',
    'Couple Names': 'Gus & Kay',
    'Event Date': '2027-03-04',
    'Event Type': 'Wedding',
    'Booking status': 'Brochure sent',
  })
  bindPipeline(api, mock)

  api.applyBrochurePipeline_({
    ...weddingBody,
    photoBooth: true,
    photoBoothPrice: 1000,
    estimateTotal: 6500,
  })

  assert.equal(mock.get('Photo booth price'), 1000)
  assert.equal(api.brochurePhotoBoothAmount_({
    photoBooth: true,
    photoBoothPrice: 1000,
    photoBoothExtraHour: true,
    photoBoothExtraHourPrice: 250,
  }), 1250)
})

test('photo-booth-only brochure submit writes retainer and remaining balance', () => {
  const api = loadApi()
  const mock = mockCouplesSheet({
    Token: 'booth-token',
    'Couple Names': 'Sam Ortiz',
    'Event Date': '2027-08-21',
    'Event Type': 'Wedding',
    'Gig type': 'Wedding',
    'Booking status': 'Inquiry',
  })
  bindPipeline(api, mock, 'Inquiry')

  api.applyBrochurePipeline_({
    token: 'booth-token',
    email: 'sam@example.com',
    coupleNames: 'Sam Ortiz',
    eventDate: '2027-08-21',
    eventType: 'Wedding',
    packageId: 'booth',
    packageName: 'Photo Booth Only',
    photoBooth: true,
    estimateTotal: 1000,
    retainer: 1000,
  })

  assert.equal(mock.get('Total fee'), 1000)
  assert.equal(mock.get('Retainer'), 1000)
  assert.equal(mock.get('Balance'), 0)
})

test('short-notice brochure submits write the fallback balance due date', () => {
  const api = loadApi()
  const twoWeeks = mockCouplesSheet({
    Token: 'short-notice',
    'Couple Names': 'Jack Prine & Sally Pine',
    'Event Date': '2027-01-15',
    'Event Type': 'Wedding',
    'Booking status': 'Brochure sent',
  })
  bindPipeline(api, twoWeeks)
  api.applyBrochurePipeline_({
    ...weddingBody,
    token: 'short-notice',
    coupleNames: 'Jack Prine & Sally Pine',
    eventDate: '2027-01-15',
  })
  assert.equal(twoWeeks.get('Balance due date'), '2027-01-01')

  const uponSigning = mockCouplesSheet({
    Token: 'very-soon',
    'Couple Names': 'Jack Prine & Sally Pine',
    'Event Date': '2027-01-11',
    'Event Type': 'Wedding',
    'Booking status': 'Brochure sent',
  })
  bindPipeline(api, uponSigning)
  api.applyBrochurePipeline_({
    ...weddingBody,
    token: 'very-soon',
    coupleNames: 'Jack Prine & Sally Pine',
    eventDate: '2027-01-11',
  })
  assert.equal(uponSigning.get('Balance due date'), 'Upon signing')
})

test('existing Pipeline fee edits and paid flags are left unchanged', () => {
  const api = loadApi()
  const mock = mockCouplesSheet({
    Token: 'gus-kay-0304',
    'Couple Names': 'Gus & Kay',
    'Event Date': '2027-03-04',
    'Event Type': 'Wedding',
    'Total fee': 5600,
    Retainer: 2100,
    'Retainer paid': 'Yes',
    Balance: 3500,
    'Balance paid': 'No',
    'Balance due date': '2027-01-15',
    'Booking status': 'Brochure submitted',
  })
  bindPipeline(api, mock, 'Brochure submitted')

  api.applyBrochurePipeline_(weddingBody)

  assert.equal(mock.get('Total fee'), 5600)
  assert.equal(mock.get('Retainer'), 2100)
  assert.equal(mock.get('Retainer paid'), 'Yes')
  assert.equal(mock.get('Balance'), 3500)
  assert.equal(mock.get('Balance paid'), 'No')
  assert.equal(mock.get('Balance due date'), '2027-01-15')
})

test('contract draft generation writes blank Couples payment fields', () => {
  const api = loadApi()
  const mock = mockCouplesSheet({
    Token: 'gus-kay-0304',
    'Couple Names': 'Gus & Kay',
    'Event Date': '2027-03-04',
    'Event Type': 'Wedding',
    'Total fee': 5500,
  })
  api.findCouple_ = () => ({ sheet: mock.sheet, row: 2 })

  api.applyContractPaymentFieldsForDraft_(weddingBody, {
    names: 'Gus & Kay',
    eventIso: '2027-03-04',
    eventType: 'Wedding',
  })

  assert.equal(mock.get('Retainer'), 2000)
  assert.equal(mock.get('Balance'), 3500)
  assert.equal(mock.get('Retainer paid'), '')
})

test('sample contract drafts with lookup disabled do not touch the Couples sheet', () => {
  const api = loadApi()
  let lookedUp = false
  api.findCouple_ = () => {
    lookedUp = true
    return null
  }
  api.applyContractPaymentFieldsForDraft_(
    { ...weddingBody, lookup: false },
    { names: 'SAMPLE Smith & Jones', eventIso: '2027-06-12', eventType: 'Wedding' },
  )
  assert.equal(lookedUp, false)
})

test('generateContractDraft_ copies payment amounts onto the Couples row', () => {
  assert.equal(source.includes('applyContractPaymentFieldsForDraft_(input, plan)'), true)
})

test('brochure submit saves the couple note on the Couples row', () => {
  const api = loadApi()
  const mock = mockCouplesSheet({
    Token: 'gus-kay-0304',
    'Couple Names': 'Gus & Kay',
    'Event Date': '2027-03-04',
    'Event Type': 'Wedding',
    'Booking status': 'Brochure sent',
  })
  bindPipeline(api, mock)
  api.applyBrochurePipeline_({
    ...weddingBody,
    notes: 'Please learn our first dance song.',
  })
  assert.equal(mock.get('Brochure note'), 'Please learn our first dance song.')
})
