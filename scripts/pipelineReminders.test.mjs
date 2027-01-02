import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')

function formatEt(date, pattern) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date)
  const get = (type) => parts.find((part) => part.type === type)?.value ?? ''
  const iso = `${get('year')}-${get('month')}-${get('day')}`
  if (pattern === 'yyyy-MM-dd') return iso
  if (pattern === 'h:mm a') return `${get('hour')}:${get('minute')} ${get('dayPeriod')}`
  if (pattern === 'yyyy-MM-dd HH:mm') return `${iso} ${get('hour')}:${get('minute')}`
  return iso
}

function memoryEvent(init) {
  const event = {
    title: init.title,
    description: init.description || '',
    id: init.id,
    date: init.date,
    allDay: init.allDay !== false,
    time: init.time || '',
    recurring: init.recurring === true,
    tags: { ...(init.tags || {}) },
    deleted: false,
    seriesWrites: 0,
    getTitle() {
      return this.title
    },
    setTitle(title) {
      this.title = String(title)
      return this
    },
    getDescription() {
      return this.description
    },
    getId() {
      return this.id
    },
    isAllDayEvent() {
      return this.allDay
    },
    isRecurringEvent() {
      return this.recurring
    },
    getAllDayStartDate() {
      const [year, month, day] = this.date.split('-').map(Number)
      return new Date(Date.UTC(year, month - 1, day, 5, 0, 0))
    },
    getStartTime() {
      const [year, month, day] = this.date.split('-').map(Number)
      if (this.allDay) return new Date(Date.UTC(year, month - 1, day, 5, 0, 0))
      return new Date(`${this.date}T${this.time || '09:00'}:00-05:00`)
    },
    getTag(key) {
      return this.tags[key] || ''
    },
    setTag(key, value) {
      if (this.tagDenied) throw new Error('Action not allowed')
      this.tags[key] = String(value)
      return this
    },
    getEventSeries() {
      return {
        setTitle: () => {
          event.seriesWrites += 1
        },
        setTag: () => {
          event.seriesWrites += 1
        },
      }
    },
    deleteEvent() {
      this.deleted = true
    },
  }
  if (init.tagDenied) event.tagDenied = true
  return event
}

function localIso(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function loadApi(events, options = {}) {
  const calendar = {
    getEvents(start, end) {
      const startIso = localIso(start)
      const endIso = localIso(end)
      return events.filter((event) => event.date >= startIso && event.date < endIso)
    },
  }
  const couples = options.couples || [
    ['wedding-preview', 'Avery & Jordan', '051527AveryJordanPlanner'],
    ['dj-emcee', 'Alexandra & Elijah', ''],
  ]
  const headers = ['Token', 'Couple Names', 'Short link']
  const sheet = {
    getLastRow: () => couples.length + 1,
    getLastColumn: () => headers.length,
    getRange: (row, column, numRows = 1, numColumns = 1) => ({
      getValues: () => {
        const out = []
        for (let index = 0; index < numRows; index++) {
          const sourceRow = row + index === 1 ? headers : couples[row + index - 2] || []
          const line = sourceRow.slice(column - 1, column - 1 + numColumns)
          while (line.length < numColumns) line.push('')
          out.push(line)
        }
        return out
      },
      getDisplayValues() {
        return this.getValues().map((line) => line.map((cell) => String(cell ?? '')))
      },
      setValues(values) {
        values.forEach((line, lineIndex) => {
          if (row + lineIndex !== 1) return
          line.forEach((cell, cellIndex) => {
            headers[column + cellIndex - 1] = String(cell ?? '')
          })
        })
      },
    }),
  }
  const context = {
    Utilities: {
      formatDate(date, _tz, pattern) {
        return formatEt(date, pattern)
      },
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF_8' },
      computeDigest(_alg, value) {
        const text = String(value)
        const out = []
        for (let i = 0; i < 32; i++) out.push(text.charCodeAt(i % Math.max(text.length, 1)) || 0)
        return out
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: {
      openById: () => ({
        getSheetByName: (name) => (name === 'Couples' ? sheet : null),
        insertSheet: () => sheet,
        getSpreadsheetTimeZone: () => 'America/New_York',
      }),
      getActiveSpreadsheet: () => ({
        getSheetByName: (name) => (name === 'Couples' ? sheet : null),
        insertSheet: () => sheet,
        getSpreadsheetTimeZone: () => 'America/New_York',
      }),
      flush() {},
    },
    DriveApp: {},
    DocumentApp: {},
    MailApp: {},
    CalendarApp: {
      getCalendarById(id) {
        return id === context.POST_BOOKING_REMINDERS_CAL_ID ? calendar : null
      },
    },
    GmailApp: { sendEmail() {} },
    PropertiesService: {
      getScriptProperties() {
        return {
          getProperty(key) {
            return key === 'ADMIN_KEY' ? 'secret' : ''
          },
          setProperty() {},
        }
      },
    },
    UrlFetchApp: {},
    LockService: { getScriptLock: () => ({ tryLock() { return true }, releaseLock() {} }) },
    ScriptApp: {},
    Session: { getScriptTimeZone() { return 'America/New_York' } },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (text) => ({
        text,
        setMimeType: () => ({ getContent: () => text }),
      }),
    },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  context.todayIso_ = () => '2027-01-02'
  return context
}

function payload(result) {
  return JSON.parse(result.getContent())
}

test('admin reminder actions use the same admin key gate as adminList', () => {
  assert.equal(source.includes("body.action === 'adminReminders'"), true)
  assert.equal(source.includes("body.action === 'adminReminderDone'"), true)
  const api = loadApi([])
  const denied = payload(api.adminDispatch_({ action: 'adminReminders', key: 'wrong' }))
  assert.equal(denied.ok, false)
  assert.equal(denied.error, 'unauthorized')
})

test('adminReminders_ reads the AHM Reminders calendar window and expands listed occurrences', () => {
  const events = [
    memoryEvent({
      id: 'past',
      title: 'Check in with Avery & Jordan: planner',
      date: '2026-12-20',
      description: '3 months out.\nPlanner: https://andershyattmusic.com/planner/?c=wedding-preview',
    }),
    memoryEvent({
      id: 'today',
      title: 'Find photo booth attendant: Avery & Jordan 05/15',
      date: '2027-01-02',
      description: 'weekly.\nPlanner: https://andershyattmusic.com/planner/?c=wedding-preview',
      recurring: true,
    }),
    memoryEvent({
      id: 'today',
      title: 'Find photo booth attendant: Avery & Jordan 05/15',
      date: '2027-01-09',
      description: 'weekly.\nPlanner: https://andershyattmusic.com/planner/?c=wedding-preview',
      recurring: true,
    }),
    memoryEvent({
      id: 'too-old',
      title: 'Old reminder',
      date: '2026-10-01',
      description: '',
    }),
    memoryEvent({
      id: 'short',
      title: 'Check in with Avery & Jordan: planner',
      date: '2027-01-04',
      description: 'Planner: https://andershyattmusic.com/051527AveryJordanPlanner',
    }),
  ]
  const api = loadApi(events)
  const data = payload(api.adminReminders_())
  assert.equal(data.ok, true)
  assert.equal(data.today, '2027-01-02')
  assert.equal(data.reminders.some((item) => item.id === 'too-old'), false)
  const past = data.reminders.find((item) => item.id === 'past')
  assert.equal(past.token, 'wedding-preview')
  assert.equal(past.coupleName, 'Avery & Jordan')
  assert.equal(past.pastDue, true)
  assert.equal(past.plannerUrl, 'https://andershyattmusic.com/planner/?c=wedding-preview')
  const weekly = data.reminders.filter((item) => item.id === 'today')
  assert.equal(weekly.length, 2)
  assert.equal(weekly[0].recurring, true)
  const short = data.reminders.find((item) => item.id === 'short')
  assert.equal(short.token, 'wedding-preview')
})

test('done reminders stay on the calendar and a series occurrence can be tagged alone', () => {
  const first = memoryEvent({
    id: 'series',
    title: 'Find photo booth attendant: Avery & Jordan 05/15',
    date: '2027-01-02',
    description: 'Planner: https://andershyattmusic.com/planner/?c=wedding-preview',
    recurring: true,
  })
  const second = memoryEvent({
    id: 'series',
    title: 'Find photo booth attendant: Avery & Jordan 05/15',
    date: '2027-01-09',
    description: 'Planner: https://andershyattmusic.com/planner/?c=wedding-preview',
    recurring: true,
  })
  const api = loadApi([first, second])
  const done = payload(api.adminReminderDone_({ id: 'series', date: '2027-01-02' }))
  assert.equal(done.ok, true)
  assert.equal(done.markedBy, 'tag')
  assert.equal(first.deleted, false)
  assert.equal(first.tags.ahmPipelineDone, '1')
  assert.equal(first.title.startsWith('✓ '), false)
  assert.equal(second.tags.ahmPipelineDone, undefined)
  assert.equal(first.seriesWrites, 0)
  const listed = payload(api.adminReminders_())
  assert.equal(listed.reminders.find((item) => item.date === '2027-01-02').done, true)
  assert.equal(listed.reminders.find((item) => item.date === '2027-01-09').done, false)
})

test('title prefix is the fallback when CalendarApp cannot set a tag', () => {
  const event = memoryEvent({
    id: 'office',
    title: 'Check in with Alexandra & Elijah: planner',
    date: '2027-01-02',
    description: 'Planner: https://andershyattmusic.com/planner/?c=dj-emcee',
    tagDenied: true,
  })
  const api = loadApi([event])
  const done = payload(api.adminReminderDone_({ id: 'office', date: '2027-01-02' }))
  assert.equal(done.markedBy, 'title')
  assert.equal(event.title, '✓ Check in with Alexandra & Elijah: planner')
  assert.equal(event.deleted, false)
  const listed = payload(api.adminReminders_())
  assert.equal(listed.reminders[0].done, true)
  assert.equal(listed.reminders[0].title, 'Check in with Alexandra & Elijah: planner')
})

test('token parsing prefers the direct planner link', () => {
  const api = loadApi([])
  assert.equal(
    api.reminderTokenFromEvent_('', 'Planner: https://andershyattmusic.com/planner/?c=tok-neal'),
    'tok-neal',
  )
  assert.equal(api.POST_BOOKING_REMINDERS_CAL_ID.includes('c_d37a6c84710d394ca54e8378c42e0f6b2e4fa4463e14e6e6cc225a442862015a'), true)
})
