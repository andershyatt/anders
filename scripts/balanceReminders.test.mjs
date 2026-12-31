import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')
const PAY_URL = 'https://andershyattmusic.com/pay/?c=couple-token'

function pad2(n) {
  return String(n).padStart(2, '0')
}

function mockCouplesSheet(rows) {
  const headers = [
    'Token',
    'Couple Names',
    'Event Date',
    'Event Type',
    'Gig type',
    'Booking status',
    'Client email',
    'Balance',
    'Balance paid',
    'Balance pending',
    'Balance due date',
    'Date booked',
    'Balance reminders',
  ]
  const data = rows.map((row) => headers.map((header) => (row[header] == null ? '' : row[header])))

  function ensureCol(name) {
    if (headers.indexOf(name) !== -1) return
    headers.push(name)
    data.forEach((row) => row.push(''))
  }

  function cell(row, col) {
    if (row === 1) return headers[col - 1] || ''
    return data[row - 2] ? data[row - 2][col - 1] : ''
  }

  function setCell(row, col, value) {
    if (row === 1) {
      headers[col - 1] = value
      return
    }
    data[row - 2][col - 1] = value
  }

  const sheet = {
    getLastRow() {
      return data.length + 1
    },
    getLastColumn() {
      return headers.length
    },
    getRange(row, col, numRows = 1, numCols = 1) {
      return {
        getValues() {
          const out = []
          for (let r = 0; r < numRows; r++) {
            const line = []
            for (let c = 0; c < numCols; c++) line.push(cell(row + r, col + c))
            out.push(line)
          }
          return out
        },
        getDisplayValues() {
          return this.getValues().map((line) => line.map((value) => (value == null ? '' : String(value))))
        },
        setValues(values) {
          values.forEach((line, r) => {
            line.forEach((value, c) => {
              if (row + r === 1) ensureCol(value)
              setCell(row + r, col + c, value)
            })
          })
        },
        setValue(value) {
          setCell(row, col, value)
        },
      }
    },
    reminder(index = 0) {
      const col = headers.indexOf('Balance reminders')
      return col === -1 ? '' : String(data[index][col] || '')
    },
  }
  return sheet
}

function loadApi({ today = '2027-01-04', rows, enabled, gmailSearch, triggerError } = {}) {
  const drafts = []
  const headsUp = []
  const triggerState = { listed: 0, created: [], deleted: 0 }
  const sheet = mockCouplesSheet(
    rows || [
      {
        Token: 'couple-token',
        'Couple Names': 'Jordan Hale & Sam Ortiz',
        'Event Date': '2027-02-11',
        'Event Type': 'Wedding',
        'Gig type': 'Wedding',
        'Booking status': 'Booked',
        'Client email': 'jordan@example.com, sam@example.com',
        Balance: 3500,
        'Balance paid': 'No',
        'Balance pending': '',
        'Balance due date': '2027-01-11',
        'Date booked': '2026-10-01',
      },
    ],
  )
  const props = {
    BALANCE_REMINDERS_ENABLED: enabled == null ? '' : enabled,
  }
  const context = {
    Utilities: {
      formatDate(date, _tz, pattern) {
        if (pattern === 'yyyy-MM-dd') {
          if (date instanceof Date && Math.abs(date.getTime() - Date.now()) < 5000) return today
          if (date instanceof Date) {
            return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate())
          }
        }
        throw new Error('unexpected date pattern: ' + pattern)
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: {
      flush() {},
      openById() {
        return {
          getSheetByName(name) {
            return name === 'Couples' ? sheet : null
          },
        }
      },
    },
    Session: {
      getScriptTimeZone() {
        return 'America/New_York'
      },
    },
    DriveApp: {},
    DocumentApp: {},
    MailApp: {
      sendEmail(mail) {
        headsUp.push(mail)
      },
    },
    GmailApp: {
      search() {
        return gmailSearch ? gmailSearch() : []
      },
      createDraft(to, subject, body, options) {
        const draft = {
          to,
          subject,
          body,
          html: options && options.htmlBody,
          getMessage() {
            return { getId() { return 'draft-' + drafts.length } }
          },
        }
        drafts.push(draft)
        return draft
      },
    },
    PropertiesService: {
      getScriptProperties() {
        return {
          getProperty(key) {
            return props[key] == null ? '' : String(props[key])
          },
          setProperty(key, value) {
            props[key] = value
          },
          deleteProperty(key) {
            delete props[key]
          },
        }
      },
    },
    LockService: {
      getScriptLock() {
        return {
          tryLock() {
            return true
          },
          releaseLock() {},
        }
      },
    },
    ScriptApp: {
      getProjectTriggers() {
        triggerState.listed++
        if (triggerError) throw new Error(triggerError)
        return triggerState.created.map((handler) => ({
          getHandlerFunction() {
            return handler
          },
        }))
      },
      newTrigger(handler) {
        return {
          timeBased() {
            return this
          },
          everyDays() {
            return this
          },
          atHour() {
            return this
          },
          inTimezone() {
            return this
          },
          create() {
            triggerState.created.push(handler)
            return {}
          },
        }
      },
      deleteTrigger() {
        triggerState.deleted++
      },
    },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return { api: context, sheet, drafts, headsUp, props, triggerState }
}

function weddingRow(overrides = {}) {
  return {
    Token: 'couple-token',
    'Couple Names': 'Jordan Hale & Sam Ortiz',
    'Event Date': '2027-02-11',
    'Event Type': 'Wedding',
    'Gig type': 'Wedding',
    'Booking status': 'Booked',
    'Client email': 'jordan@example.com, sam@example.com',
    Balance: 3500,
    'Balance paid': 'No',
    'Balance pending': '',
    'Balance due date': '2027-01-11',
    'Date booked': '2026-10-01',
    ...overrides,
  }
}

test('seven days before the due date creates the friendly reminder draft once', () => {
  const env = loadApi({ today: '2027-01-04', rows: [weddingRow()] })
  const plan = env.api.balanceReminderPlan_(
    {
      bookingStatus: 'Booked',
      balance: 3500,
      balancePaid: false,
      balancePending: false,
      eventDate: '2027-02-11',
      due: '2027-01-11',
      reminders: '',
    },
    '2027-01-04',
  )
  assert.equal(plan.create7d, true)
  assert.equal(plan.createDue, false)

  const result = env.api.processBalanceReminders_('2027-01-04')
  assert.equal(result.drafted, 1)
  assert.equal(env.drafts.length, 1)
  assert.equal(env.drafts[0].to, 'jordan@example.com, sam@example.com')
  assert.match(env.drafts[0].body, /^Hi Jordan & Sam,/)
  assert.match(env.drafts[0].body, /final balance of \$3,500 for your wedding on February 11 is due January 11/)
  assert.match(env.drafts[0].html, /<a href="https:\/\/andershyattmusic.com\/pay\/\?c=couple-token">HERE<\/a>/)
  assert.match(env.drafts[0].html, /Best,<br>Anders<br><br><div dir="ltr">/)
  assert.equal(env.drafts[0].html.includes('ANDERS HYATT MUSIC'), true)
  assert.equal(env.drafts[0].body.includes('--\nANDERS HYATT MUSIC\n(c) 215-407-8454\nandershyattmusic.com'), true)
  assert.equal(env.headsUp[0].body.includes('ANDERS HYATT MUSIC'), false)
  assert.equal(env.sheet.reminder(), '7d:2027-01-04')
  assert.equal(env.headsUp.length, 1)
  assert.equal(env.headsUp[0].to, 'anders@andershyattmusic.com')
  assert.match(env.headsUp[0].body, /Jordan Hale & Sam Ortiz/)
  assert.equal(PAY_URL, env.api.couplePayLink_('couple-token'))
})

test('on the due date the unpaid balance gets the check-in draft', () => {
  const env = loadApi({
    today: '2027-01-11',
    rows: [weddingRow({ 'Balance reminders': '7d:2027-01-04' })],
  })
  const plan = env.api.balanceReminderPlan_(
    {
      bookingStatus: 'Booked',
      balance: 3500,
      eventDate: '2027-02-11',
      due: '2027-01-11',
      reminders: '7d:2027-01-04',
    },
    '2027-01-11',
  )
  assert.equal(plan.create7d, false)
  assert.equal(plan.createDue, true)

  const result = env.api.processBalanceReminders_('2027-01-11')
  assert.equal(result.drafted, 1)
  assert.equal(env.drafts.length, 1)
  assert.match(env.drafts[0].body, /^Hi Jordan & Sam, just checking in on the final balance of \$3,500/)
  assert.match(env.drafts[0].body, /which was due today/)
  assert.equal(env.sheet.reminder(), '7d:2027-01-04; due:2027-01-11')
})

test('party reminders greet the client and say event instead of wedding', () => {
  const env = loadApi({
    today: '2027-01-04',
    rows: [
      weddingRow({
        'Couple Names': 'Avery Chen',
        'Event Type': 'Party',
        'Gig type': 'Party',
        'Client email': 'avery@example.com',
        'Balance due date': '2027-01-11',
        'Event Date': '2027-01-25',
      }),
    ],
  })
  env.api.processBalanceReminders_('2027-01-04')
  assert.equal(env.drafts.length, 1)
  assert.match(env.drafts[0].body, /^Hi Avery,/)
  assert.match(env.drafts[0].body, /your event on January 25/)
})

test('past events never get reminder drafts', () => {
  const env = loadApi({
    today: '2027-02-12',
    rows: [weddingRow({ 'Event Date': '2027-02-11', 'Balance due date': '2027-01-11' })],
  })
  const plan = env.api.balanceReminderPlan_(
    {
      bookingStatus: 'Booked',
      balance: 3500,
      eventDate: '2027-02-11',
      due: '2027-01-11',
      reminders: '',
    },
    '2027-02-12',
  )
  assert.equal(plan.skip, true)
  assert.equal(plan.reason, 'past_event')
  const result = env.api.processBalanceReminders_('2027-02-12')
  assert.equal(result.drafted, 0)
  assert.equal(env.drafts.length, 0)
  assert.equal(env.sheet.reminder(), '')
})

test('whole-dollar balances use a thousands separator and drop .00', () => {
  const env = loadApi({
    today: '2027-01-04',
    rows: [weddingRow({ Balance: 3000, 'Balance due date': '2027-01-11' })],
  })
  env.api.processBalanceReminders_('2027-01-04')
  assert.equal(env.drafts.length, 1)
  assert.match(env.drafts[0].body, /final balance of \$3,000 /)
  assert.equal(env.drafts[0].body.includes('$3000'), false)
  assert.equal(env.drafts[0].body.includes('$3,000.00'), false)
  assert.match(env.drafts[0].html, /final balance of \$3,000 /)

  const cents = loadApi({
    today: '2027-01-04',
    rows: [weddingRow({ Balance: 3000.5, 'Balance due date': '2027-01-11' })],
  })
  cents.api.processBalanceReminders_('2027-01-04')
  assert.match(cents.drafts[0].body, /final balance of \$3,000\.50 /)
})

test('a late due-date draft names the original due date instead of saying today', () => {
  const env = loadApi({
    today: '2026-12-30',
    rows: [weddingRow({
      'Event Date': '2027-02-11',
      'Balance due date': '2026-12-28',
      Balance: 3000,
    })],
  })
  env.api.processBalanceReminders_('2026-12-30')
  assert.equal(env.drafts.length, 1)
  assert.match(env.drafts[0].body, /which was due on December 28/)
  assert.equal(env.drafts[0].body.includes('which was due today'), false)
  assert.match(env.drafts[0].html, /which was due on December 28/)
})

test('when the due date is already past on first sight, skip the 7-day draft', () => {
  const env = loadApi({
    today: '2027-01-15',
    rows: [weddingRow()],
  })
  const plan = env.api.balanceReminderPlan_(
    {
      bookingStatus: 'Booked',
      balance: 3500,
      eventDate: '2027-02-11',
      due: '2027-01-11',
      reminders: '',
    },
    '2027-01-15',
  )
  assert.equal(plan.create7d, false)
  assert.equal(plan.createDue, true)
  assert.equal(plan.mark7dSkipped, true)

  const result = env.api.processBalanceReminders_('2027-01-15')
  assert.equal(result.drafted, 1)
  assert.equal(env.drafts.length, 1)
  assert.match(env.drafts[0].body, /just checking in/)
  assert.match(env.drafts[0].body, /which was due on January 11/)
  assert.equal(env.drafts[0].body.includes('which was due today'), false)
  assert.equal(env.sheet.reminder(), '7d:skipped; due:2027-01-15')
})

test('upon signing skips the 7-day reminder and drafts the due-date check-in', () => {
  const env = loadApi({
    today: '2027-01-20',
    rows: [weddingRow({ 'Balance due date': 'Upon signing', 'Event Date': '2027-01-25' })],
  })
  const plan = env.api.balanceReminderPlan_(
    {
      bookingStatus: 'Booked',
      balance: 3500,
      eventDate: '2027-01-25',
      due: 'Upon signing',
      reminders: '',
    },
    '2027-01-20',
  )
  assert.equal(plan.create7d, false)
  assert.equal(plan.createDue, true)
  env.api.processBalanceReminders_('2027-01-20')
  assert.equal(env.drafts.length, 1)
  assert.match(env.drafts[0].body, /just checking in/)
})

test('computed due dates reuse the contract short-notice helper', () => {
  const env = loadApi({ today: '2026-12-20' })
  assert.equal(env.api.contractDefaultBalanceDue_('2027-01-15', 'Wedding', '2026-12-20'), '2027-01-01')
  const fields = {
    txt(name) {
      const values = {
        'Balance due date': '',
        'Event Date': '2027-01-15',
        'Event Type': 'Wedding',
        'Gig type': 'Wedding',
        'Date booked': '2026-12-20',
      }
      return values[name] || ''
    },
    get(name) {
      return this.txt(name)
    },
  }
  assert.equal(env.api.balanceReminderDueValue_(fields, '2026-12-28'), '2027-01-01')
})

test('a second run does not create the same reminder draft again', () => {
  const env = loadApi({ today: '2027-01-04', rows: [weddingRow()] })
  env.api.processBalanceReminders_('2027-01-04')
  env.api.processBalanceReminders_('2027-01-04')
  assert.equal(env.drafts.length, 1)
  assert.equal(env.headsUp.length, 1)
  assert.equal(env.sheet.reminder(), '7d:2027-01-04')
})

test('paid, pending, and disabled rows do not create drafts', () => {
  const paid = loadApi({ today: '2027-01-04', rows: [weddingRow({ 'Balance paid': 'Yes' })] })
  paid.api.processBalanceReminders_('2027-01-04')
  assert.equal(paid.drafts.length, 0)

  const pending = loadApi({ today: '2027-01-04', rows: [weddingRow({ 'Balance pending': 'Yes' })] })
  pending.api.processBalanceReminders_('2027-01-04')
  assert.equal(pending.drafts.length, 0)

  const disabled = loadApi({ today: '2027-01-04', rows: [weddingRow()], enabled: 'false' })
  const result = disabled.api.processBalanceReminders_('2027-01-04')
  assert.equal(result.disabled, true)
  assert.equal(disabled.drafts.length, 0)
})

test('the 1-minute contract trigger installs the balance reminder clock once', () => {
  const env = loadApi()
  env.api.syncSentContracts_ = () => ({ ok: true })
  env.api.syncSignedContracts_ = () => ({ ok: true })

  env.api.syncSignedContracts()
  assert.deepEqual(env.triggerState.created, ['sendBalanceReminders'])
  assert.equal(env.props.balanceReminderTriggerSpec, 'v1-daily-8-america-new-york')
  assert.equal(env.triggerState.listed, 1)

  env.api.syncSignedContracts()
  assert.deepEqual(env.triggerState.created, ['sendBalanceReminders'])
  assert.equal(env.triggerState.listed, 1)
})

test('a failed balance reminder trigger install stores the error and still syncs contracts', () => {
  const env = loadApi({ triggerError: 'triggers unavailable' })
  env.api.syncSentContracts_ = () => ({ ok: true, moved: 0 })
  env.api.syncSignedContracts_ = () => ({ ok: true, saved: 0 })

  const result = env.api.syncSignedContracts()
  assert.equal(result.ok, true)
  assert.match(String(env.props.balanceReminderTriggerError), /triggers unavailable/)
  assert.deepEqual(env.triggerState.created, [])
})
