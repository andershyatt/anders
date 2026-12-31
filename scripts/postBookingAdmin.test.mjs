import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')

function memoryProps(initial = {}) {
  const props = { ...initial }
  return {
    props,
    PropertiesService: {
      getScriptProperties() {
        return {
          getProperty(key) {
            return props[key] == null ? '' : String(props[key])
          },
          setProperty(key, value) {
            props[key] = String(value)
          },
        }
      },
    },
  }
}

function loadApi(overrides = {}) {
  const store = overrides.store || memoryProps(overrides.props || {})
  const emails = []
  const context = {
    Utilities: {
      formatDate(date, _tz, pattern) {
        if (pattern === 'yyyy-MM-dd') return '2026-12-29'
        if (pattern === 'yyyy-MM-dd HH:mm') return '2026-12-29 09:00'
        return '2026-12-29'
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: overrides.SpreadsheetApp || { flush() {} },
    DriveApp: overrides.DriveApp || {},
    DocumentApp: {},
    MailApp: {},
    CalendarApp: overrides.CalendarApp || {},
    GmailApp: {
      sendEmail(to, subject, body) {
        emails.push({ to, subject, body })
      },
    },
    PropertiesService: store.PropertiesService,
    UrlFetchApp: overrides.UrlFetchApp || {},
    LockService: {
      getScriptLock() {
        return { tryLock() { return true }, releaseLock() {} }
      },
    },
    ScriptApp: {},
    Session: { getScriptTimeZone() { return 'America/New_York' } },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  context.__emails = emails
  context.__props = store.props
  return context
}

function coupleSheet(rowValues) {
  const headers = [
    'Token', 'Couple Names', 'Event Date', 'Venue', 'Booking status', 'Team', 'Short link',
    'Private notes', 'Gig type', 'Event Type', 'Venue Address', 'Start Time', 'Length of Service',
    'Live music', 'DJ', 'Photo booth', 'Lead source', 'Total fee', 'Retainer', 'Retainer paid',
    'Team pay', 'Photo booth start', 'Photo booth end', 'Photo booth attendant', 'Booking tasks',
    'Contract link', 'Date booked', 'Client full name', 'Partner full name', 'Admin done',
    'Photo booth price', 'More info',
  ]
  const values = headers.map((header) => (rowValues[header] == null ? '' : rowValues[header]))
  const writes = []
  const sheet = {
    getLastColumn() { return headers.length },
    getLastRow() { return 2 },
    getRange(row, col, numRows = 1, numCols = 1) {
      return {
        getValues() {
          if (row === 1) return [headers.slice(col - 1, col - 1 + numCols)]
          return [values.slice(col - 1, col - 1 + numCols)]
        },
        getDisplayValues() {
          return this.getValues().map((line) => line.map((cell) => String(cell == null ? '' : cell)))
        },
        setValue(value) {
          writes.push({ row, col, header: headers[col - 1], value })
          if (row === 2) values[col - 1] = value
        },
        setValues(grid) {
          const line = grid[0] || []
          for (let i = 0; i < line.length; i++) {
            writes.push({ row, col: col + i, header: headers[col - 1 + i], value: line[i] })
            if (row === 1) headers[col - 1 + i] = line[i]
            if (row === 2) values[col - 1 + i] = line[i]
          }
        },
      }
    },
  }
  return { sheet, headers, values, writes }
}

const CRM_ROW = {
  Token: 'jack-sally-0111',
  'Couple Names': 'Jack Prine & Sally Pine',
  'Event Date': '2027-01-11',
  Venue: 'HollyHedge Estate',
  'Booking status': 'Booked',
  Team: 'Anders Hyatt (guitar, vocals, DJ, emcee)\nBen Rogers (violin, vocals, DJ)',
  'Short link': '011127JackSallyPlanner',
  'Private notes': '',
  'Gig type': 'Wedding',
  'Event Type': 'Wedding',
  'Venue Address': 'Upper York Road, New Hope, PA, USA',
  'Start Time': '4:00 PM',
  'Length of Service': '6 hours',
  'Live music': 'Yes',
  DJ: 'Yes',
  'Photo booth': 'Yes',
  'Lead source': 'HollyHedge Estate',
  'Total fee': '5000',
  Retainer: '2000',
  'Retainer paid': 'Yes',
  'Team pay': '{"Ben Rogers":{"pay":"550","added":false,"paid":false}}',
  'Photo booth start': '6:00 PM',
  'Photo booth end': '10:00 PM',
  'Photo booth attendant': '',
  'Booking tasks': '{"Contract signed & linked to card":true,"Retainer received":true}',
  'Contract link': 'https://drive.google.com/file/d/1Ol3D919p8tVSITjVdm7-xYvzj6EjB-It/view',
  'Date booked': '2026-12-28',
  'Client full name': 'Jack Prine',
  'Partner full name': 'Sally Pine',
  'Admin done': '',
}

function stubAdminWorld(api, row = CRM_ROW) {
  const mock = coupleSheet(row)
  api.findCouple_ = () => ({
    sheet: mock.sheet,
    row: 2,
    token: row.Token,
    names: row['Couple Names'],
    date: row['Event Date'],
  })
  api.DriveApp = {
    getFolderById() {
      return {
        getFilesByName() { return { hasNext() { return false } } },
      }
    },
    getFileById() {
      return { makeCopy() { mock.writes.push({ copy: true }) } }
    },
  }
  api.CalendarApp = {
    getDefaultCalendar() {
      return {
        getEvents() { return [] },
        createEvent() { mock.writes.push({ calendar: 'main' }) },
      }
    },
    getCalendarById() {
      return {
        getEvents() { return [] },
        createEvent() { mock.writes.push({ calendar: 'ben' }) },
        createAllDayEvent() { mock.writes.push({ calendar: 'reminder' }) },
        createAllDayEventSeries() { mock.writes.push({ calendar: 'series' }) },
      }
    },
    newRecurrence() {
      return { addWeeklyRule() { return { until() { return {} } } } }
    },
  }
  api.SpreadsheetApp = {
    flush() {},
    CopyPasteType: { PASTE_FORMAT: 'PASTE_FORMAT' },
    openById() {
      return {
        getSheetByName() {
          return {
            getLastColumn() { return 4 },
            getLastRow() { return 2 },
            insertRowsBefore() { mock.writes.push({ insert: true }) },
            getRange() {
              return {
                getValues() { return [['Event Date', 'Date booked', 'Client', 'Type']] },
                getDisplayValues() { return [['Event Date', 'Date booked', 'Client', 'Type']] },
                getValue() { return '' },
                setValue() { mock.writes.push({ sheet: true }) },
                setValues() { mock.writes.push({ sheet: true }) },
                copyTo() {},
              }
            },
          }
        },
      }
    },
  }
  api.lookupRetainerStripeMethod_ = () => 'card'
  return mock
}

test('unset POST_BOOKING_ADMIN_MODE defaults to dryrun, and off/live are honored', () => {
  const unset = loadApi()
  assert.equal(unset.postBookingAdminMode_(), 'dryrun')
  assert.equal(unset.postBookingAdminMode_(''), 'dryrun')
  assert.equal(unset.postBookingAdminMode_('nope'), 'dryrun')

  const off = loadApi({ props: { POST_BOOKING_ADMIN_MODE: 'off' } })
  assert.equal(off.postBookingAdminMode_(), 'off')

  const live = loadApi({ props: { POST_BOOKING_ADMIN_MODE: 'live' } })
  assert.equal(live.postBookingAdminMode_(), 'live')
  assert.equal(live.postBookingAdminMode_('dryrun'), 'dryrun')
})

test('wedding reminder dates skip anything already in the past', () => {
  const api = loadApi()
  const gig = {
    date: '2027-02-13',
    gigType: 'Wedding',
    photobooth: false,
    attendantName: '',
    checkinTitle: 'Check in with Sara & Neal: planner',
    attendantTitle: '',
  }
  const future = api.postBookingReminderPlan_(gig, '2026-12-29')
  assert.equal(future.map((item) => item.date).join(','), '2026-11-13,2027-01-13,2027-01-30')
  assert.equal(future[0].past, true)
  assert.equal(future[1].past, false)
  assert.equal(future[2].past, false)

  const later = api.postBookingReminderPlan_(gig, '2027-01-20')
  assert.equal(later.filter((item) => !item.past).map((item) => item.date).join(','), '2027-01-30')
})

test('party reminders use 3 weeks and 1 week, and photo booth weeks skip past dates', () => {
  const api = loadApi()
  const party = api.postBookingReminderPlan_({
    date: '2027-01-21',
    gigType: 'Corporate',
    photobooth: false,
    checkinTitle: 'Check in with Jackie Trullinger: planner',
  }, '2026-12-29')
  assert.equal(
    party.map((item) => [item.date, item.label, item.past].join('|')).join(','),
    '2026-12-31|3-week check-in|false,2027-01-14|1-week check-in|false',
  )

  const booth = api.postBookingReminderPlan_({
    date: '2027-04-18',
    gigType: 'Wedding',
    photobooth: true,
    attendantName: '',
    checkinTitle: 'Check in with Miranda & Adam: planner',
    attendantTitle: 'Find photo booth attendant: Miranda & Adam 04/18',
  }, '2027-03-20')
  const weekly = booth.find((item) => item.kind === 'attendant-weekly')
  assert.equal(booth.find((item) => item.kind === 'attendant' && item.label === '3 months out').past, true)
  assert.equal(weekly.past, false)
  assert.equal(weekly.date >= '2027-03-20', true)
  assert.equal(weekly.until, '2027-04-17')
})

test('gig log insertion keeps newest event dates first', () => {
  const api = loadApi()
  const dates = ['2028-10-13', '2027-10-30', '2027-07-17', '2027-06-26', '2027-01-21']
  assert.equal(api.gigLogInsertIndex_(dates, '2029-01-01'), 0)
  assert.equal(api.gigLogInsertIndex_(dates, '2027-08-01'), 2)
  assert.equal(api.gigLogInsertIndex_(dates, '2027-01-11'), 5)
  assert.equal(api.gigLogInsertIndex_(dates, '2027-10-30'), 2)
  assert.equal(api.oldestFirstInsertIndex_(['2026-12-20', '2027-01-23', '2027-04-17'], '2027-01-11'), 1)
})

test('mode off writes nothing and sends no email', () => {
  const api = loadApi({ props: { POST_BOOKING_ADMIN_MODE: 'off' } })
  const mock = stubAdminWorld(api)
  const result = api.runPostBookingAdmin_('jack-sally-0111')
  assert.equal(result.skipped, true)
  assert.equal(result.reason, 'off')
  assert.equal(mock.writes.length, 0)
  assert.equal(api.__emails.length, 0)
})

test('dryrun emails Anders a preview, writes only Admin done, and does not copy or insert', () => {
  const api = loadApi({ props: { POST_BOOKING_ADMIN_MODE: 'dryrun' } })
  const mock = stubAdminWorld(api)
  const result = api.runPostBookingAdmin_('jack-sally-0111')
  assert.equal(result.mode, 'dryrun')
  assert.equal(api.__emails.length, 1)
  assert.equal(api.__emails[0].to, 'anders@andershyattmusic.com')
  assert.equal(api.__emails[0].subject, 'Post-booking admin preview: Jack Prine & Sally Pine')
  assert.equal(api.__emails[0].body.includes('Would copy') || api.__emails[0].body.includes('Would create') || api.__emails[0].body.includes('Would insert'), true)
  assert.equal(mock.writes.some((write) => write.copy || write.insert || write.calendar), false)
  const adminWrite = mock.writes.find((write) => write.header === 'Admin done')
  assert.equal(String(adminWrite.value).startsWith('dryrun '), true)
})

test('live mode writes Admin done as a timestamp and never runs twice', () => {
  const api = loadApi({ props: { POST_BOOKING_ADMIN_MODE: 'live' } })
  const mock = stubAdminWorld(api)
  const first = api.runPostBookingAdmin_('jack-sally-0111')
  assert.equal(first.mode, 'live')
  const adminWrite = mock.writes.find((write) => write.header === 'Admin done')
  assert.equal(adminWrite.value, '2026-12-29 09:00')
  assert.equal(api.__emails[0].subject, 'Post-booking admin: Jack Prine & Sally Pine')

  const writesAfterFirst = mock.writes.length
  const emailsAfterFirst = api.__emails.length
  const second = api.runPostBookingAdmin_('jack-sally-0111')
  assert.equal(second.skipped, true)
  assert.equal(second.reason, 'already_done')
  assert.equal(mock.writes.length, writesAfterFirst)
  assert.equal(api.__emails.length, emailsAfterFirst)
})

test('dryrun preview sends once, then live can still run', () => {
  const api = loadApi({ props: { POST_BOOKING_ADMIN_MODE: 'dryrun' } })
  const mock = stubAdminWorld(api)
  api.runPostBookingAdmin_('jack-sally-0111')
  const previewAgain = api.runPostBookingAdmin_('jack-sally-0111')
  assert.equal(previewAgain.reason, 'already_previewed')
  assert.equal(api.__emails.length, 1)

  const live = api.runPostBookingAdmin_('jack-sally-0111', 'live')
  assert.equal(live.mode, 'live')
  assert.equal(live.skipped, false)
  const adminWrite = [...mock.writes].reverse().find((write) => write.header === 'Admin done')
  assert.equal(adminWrite.value, '2026-12-29 09:00')
})

test('HoneyBook rows and unfinished CRM rows are left alone', () => {
  const api = loadApi({ props: { POST_BOOKING_ADMIN_MODE: 'live' } })
  const honey = stubAdminWorld(api, {
    ...CRM_ROW,
    'Private notes': 'Retainer paid via HoneyBook',
    'Booking tasks': '{"Contract signed & linked to card":true,"Retainer received":true,"Booking processed":true}',
  })
  const honeyResult = api.runPostBookingAdmin_('jack-sally-0111')
  assert.equal(honeyResult.reason, 'not_crm_booking')
  assert.equal(honey.writes.length, 0)

  const unsigned = stubAdminWorld(api, {
    ...CRM_ROW,
    'Booking tasks': '{"Retainer received":true}',
    'Contract link': '',
  })
  const unsignedResult = api.runPostBookingAdmin_('jack-sally-0111')
  assert.equal(unsignedResult.reason, 'not_crm_booking')
  assert.equal(unsigned.writes.length, 0)
})

test('photo booth price comes from the Couples brochure/contract amount', () => {
  const api = loadApi()
  const fields = {
    headers: ['Photo booth price', 'More info'],
    txt(name) {
      return name === 'Photo booth price' ? '1000' : ''
    },
    get(name) {
      return this.txt(name)
    },
  }
  assert.equal(api.postBookingPhotoBoothPrice_(fields, { photobooth: true, live: true, dj: true }), 1000)
  assert.equal(
    api.photoBoothPriceFromText_('Add-on: Photo Booth - 4 hours — $1,000'),
    1000,
  )
  assert.equal(
    api.brochurePhotoBoothAmount_({ photoBooth: true, photoBoothPrice: 1000 }),
    1000,
  )
})

test('photo booth preview uses the stored $1,000 price instead of leaving Price blank', () => {
  const api = loadApi({ props: { POST_BOOKING_ADMIN_MODE: 'dryrun' } })
  stubAdminWorld(api, {
    ...CRM_ROW,
    'Photo booth price': '1000',
  })
  api.runPostBookingAdmin_('jack-sally-0111')
  assert.equal(api.__emails.length, 1)
  assert.equal(api.__emails[0].body.includes('Photo booth price is unknown'), false)
  assert.match(api.__emails[0].body, /Photo booth price \$1,000/)
})

test('photo booth preview reads the brochure line when the Couples price cell is blank', () => {
  const api = loadApi({ props: { POST_BOOKING_ADMIN_MODE: 'dryrun' } })
  stubAdminWorld(api, {
    ...CRM_ROW,
    'More info': 'Add-on: Photo Booth - 4 hours — $1,000',
  })
  api.runPostBookingAdmin_('jack-sally-0111')
  assert.equal(api.__emails[0].body.includes('Photo booth price is unknown'), false)
  assert.match(api.__emails[0].body, /Photo booth price \$1,000/)
})

test('authorizeCalendarAccess touches the default calendar and the three group calendars', () => {
  const api = loadApi()
  const seen = []
  api.CalendarApp = {
    getDefaultCalendar() {
      seen.push('default')
      return { getName() { return 'Anders' } }
    },
    getCalendarById(id) {
      seen.push(id)
      return { getName() { return id } }
    },
  }
  const names = api.authorizeCalendarAccess()
  assert.equal(seen[0], 'default')
  assert.equal(seen.includes(api.POST_BOOKING_LEADS_CAL_ID), true)
  assert.equal(seen.includes(api.POST_BOOKING_BEN_CAL_ID), true)
  assert.equal(seen.includes(api.POST_BOOKING_REMINDERS_CAL_ID), true)
  assert.equal(names[0], 'Anders')
  assert.equal(source.includes('CalendarApp.getDefaultCalendar()'), true)
  assert.equal(source.includes('function authorizeCalendarAccess()'), true)
})

test('preview email lists each skip and failure once', () => {
  const api = loadApi({ props: { POST_BOOKING_ADMIN_MODE: 'dryrun' } })
  stubAdminWorld(api)
  api.runPostBookingAdmin_('jack-sally-0111')
  const body = api.__emails[0].body
  const skipMatch = body.match(/No matching Leads calendar event[^\n]*/)
  assert.equal(Boolean(skipMatch), true)
  const skip = skipMatch[0]
  const first = body.indexOf(skip)
  assert.equal(body.indexOf(skip, first + skip.length), -1)
  assert.equal(body.includes('SKIP: '), false)
  assert.equal((body.match(/^Skipped:$/m) || []).length, 1)
})

test('6-hour bookings default Ben and Angella to $550 when Team pay is blank', () => {
  const api = loadApi({ props: { POST_BOOKING_ADMIN_MODE: 'live' } })
  const mock = stubAdminWorld(api, {
    ...CRM_ROW,
    Team: 'Anders Hyatt (guitar, vocals, DJ, emcee)\nBen Rogers (violin, vocals, DJ)\nAngella Irwin (percussion, vocals)',
    'Team pay': '',
    'Length of Service': '6 hours',
  })
  api.runPostBookingAdmin_('jack-sally-0111')
  const payWrite = [...mock.writes].reverse().find((write) => write.header === 'Team pay')
  assert.equal(Boolean(payWrite), true)
  const saved = JSON.parse(payWrite.value)
  assert.equal(saved['Ben Rogers'].pay, '550')
  assert.equal(saved['Angella Irwin'].pay, '550')
  assert.equal(api.__emails[0].body.includes('What should I pay Ben'), false)
  assert.equal(api.postBookingDefaultPayAmount_({ hours: 6, teamPay: saved }, 'Ben'), '550')
})

test('existing Team pay is kept, and other lengths ask what to pay', () => {
  const api = loadApi({ props: { POST_BOOKING_ADMIN_MODE: 'dryrun' } })
  stubAdminWorld(api, {
    ...CRM_ROW,
    'Team pay': '{"Ben Rogers":{"pay":"600","added":false,"paid":false}}',
    'Length of Service': '6 hours',
  })
  api.runPostBookingAdmin_('jack-sally-0111')
  assert.equal(api.__emails[0].body.includes('What should I pay Ben'), false)

  const short = loadApi({ props: { POST_BOOKING_ADMIN_MODE: 'dryrun' } })
  stubAdminWorld(short, {
    ...CRM_ROW,
    'Team pay': '',
    'Length of Service': '4 hours',
  })
  short.runPostBookingAdmin_('jack-sally-0111')
  assert.match(short.__emails[0].body, /What should I pay Ben for Jack Prine & Sally Pine \(4 hours\)\? Set it on the card\./)
})

test('applyPaidRetainer_ calls post-booking admin after the booked draft', () => {
  const bookedAt = source.indexOf('function applyPaidRetainer_')
  const draftAt = source.indexOf('draftCoupleReply_(record.email, retainerReceivedDraftBodies_', bookedAt)
  const adminAt = source.indexOf('runPostBookingAdmin_(record.token', bookedAt)
  assert.equal(bookedAt > -1, true)
  assert.equal(draftAt > bookedAt, true)
  assert.equal(adminAt > draftAt, true)
  assert.equal(source.includes("if (body.action === 'postBookingAdmin')"), true)
  assert.equal(source.includes('function runPostBookingAdminFor(token, mode)'), true)
})
