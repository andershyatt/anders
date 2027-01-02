import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { readRemindersView, urlWithList, urlWithRemindersView } from './cardRoute.ts'
import {
  REMINDER_CACHE_KEY,
  coupleNameFromTitle,
  dueReminderCount,
  dueReminders,
  etTodayIso,
  groupedReminders,
  markReminderDoneLocal,
  readReminderCache,
  reminderCacheFresh,
  reminderDateLabel,
  reminderOf,
  remindersFromPayload,
  tokenFromReminderText,
  writeReminderCache,
  type PipelineReminder,
} from './reminders.ts'

function reminder(partial: Partial<PipelineReminder> & Pick<PipelineReminder, 'id' | 'date'>): PipelineReminder {
  return {
    title: 'Check in',
    allDay: true,
    time: '',
    description: '',
    token: '',
    plannerUrl: '',
    coupleName: '',
    done: false,
    pastDue: false,
    recurring: false,
    ...partial,
  }
}

const store = new Map<string, string>()

beforeEach(() => {
  store.clear()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem(key: string) {
        return store.has(key) ? store.get(key)! : null
      },
      setItem(key: string, value: string) {
        store.set(key, value)
      },
      removeItem(key: string) {
        store.delete(key)
      },
    },
  })
})

afterEach(() => {
  store.clear()
})

test('due count includes today and past due, and skips done reminders', () => {
  const today = '2027-01-02'
  const list = [
    reminder({ id: 'a', date: '2026-12-30', title: 'Past' }),
    reminder({ id: 'b', date: today, title: 'Today' }),
    reminder({ id: 'c', date: '2027-01-10', title: 'Later' }),
    reminder({ id: 'd', date: '2026-12-31', title: 'Done past', done: true }),
  ]
  assert.equal(dueReminderCount(list, today), 2)
  assert.deepEqual(
    dueReminders(list, today).map((item) => item.id),
    ['a', 'b'],
  )
})

test('see-all groups sort by date and hide done reminders', () => {
  const today = '2027-01-02'
  const groups = groupedReminders(
    [
      reminder({ id: 'later', date: '2027-02-01', title: 'B' }),
      reminder({ id: 'soon', date: '2027-01-05', title: 'A' }),
      reminder({ id: 'today', date: today }),
      reminder({ id: 'old', date: '2026-12-20' }),
      reminder({ id: 'done', date: '2026-12-21', done: true }),
    ],
    today,
  )
  assert.deepEqual(
    groups.pastDue.map((item) => item.id),
    ['old'],
  )
  assert.deepEqual(
    groups.today.map((item) => item.id),
    ['today'],
  )
  assert.deepEqual(
    groups.upcoming.map((item) => item.id),
    ['soon', 'later'],
  )
})

test('planner links yield the couple token, including encoded values', () => {
  assert.equal(tokenFromReminderText('Planner: https://andershyattmusic.com/planner/?c=wedding-preview'), 'wedding-preview')
  assert.equal(tokenFromReminderText('https://andershyattmusic.com/planner/?c=neal%26sara'), 'neal&sara')
  assert.equal(tokenFromReminderText('no link here'), '')
  assert.equal(coupleNameFromTitle('Check in with Avery & Jordan: planner'), 'Avery & Jordan')
  assert.equal(coupleNameFromTitle('Find photo booth attendant: Avery & Jordan 05/15'), 'Avery & Jordan')
  assert.equal(coupleNameFromTitle('✓ Check in with Avery & Jordan: planner'), 'Avery & Jordan')
})

test('payload parsing keeps ET dates, tokens, and done flags', () => {
  const parsed = remindersFromPayload({
    today: '2027-01-02',
    reminders: [
      {
        id: 'evt-1',
        title: '✓ Check in with Avery & Jordan: planner',
        date: '2027-01-02',
        allDay: true,
        description: 'Planner: https://andershyattmusic.com/planner/?c=wedding-preview',
        done: true,
      },
    ],
  })
  assert.equal(parsed.today, '2027-01-02')
  assert.equal(parsed.reminders[0]?.title, 'Check in with Avery & Jordan: planner')
  assert.equal(parsed.reminders[0]?.token, 'wedding-preview')
  assert.equal(parsed.reminders[0]?.coupleName, 'Avery & Jordan')
  assert.equal(parsed.reminders[0]?.done, true)
  assert.equal(reminderOf({ id: '', date: '2027-01-02' }), null)
})

test('marking done is local to one occurrence', () => {
  const list = [
    reminder({ id: 'series', date: '2027-01-02', recurring: true }),
    reminder({ id: 'series', date: '2027-01-09', recurring: true }),
  ]
  const next = markReminderDoneLocal(list, 'series', '2027-01-02')
  assert.equal(next[0]?.done, true)
  assert.equal(next[1]?.done, false)
})

test('reminder cache expires after a few minutes', () => {
  writeReminderCache('2027-01-02', [reminder({ id: 'a', date: '2027-01-02' })], 1_000)
  const cached = readReminderCache()
  assert.equal(cached?.reminders[0]?.id, 'a')
  assert.equal(reminderCacheFresh(cached, 1_000 + 60_000), true)
  assert.equal(reminderCacheFresh(cached, 1_000 + 4 * 60_000), false)
  assert.equal(store.has(REMINDER_CACHE_KEY), true)
})

test('reminders view URLs keep fixture params and clear back to the list', () => {
  assert.equal(readRemindersView('?fixture=1&view=reminders'), true)
  assert.equal(readRemindersView('?fixture=1'), false)
  assert.equal(urlWithRemindersView('https://example.com/pipeline/?fixture=1', true), '/pipeline/?fixture=1&view=reminders')
  assert.equal(urlWithList('https://example.com/pipeline/?fixture=1&view=reminders&card=wedding-preview'), '/pipeline/?fixture=1')
})

test('all-day labels stay on the calendar date, and timed labels add ET', () => {
  assert.equal(reminderDateLabel({ date: '2027-01-02', allDay: true, time: '' }), '1/2/27')
  assert.equal(reminderDateLabel({ date: '2027-01-02', allDay: false, time: '9:00 AM' }), '1/2/27 · 9:00 AM ET')
})

test('ET today uses America/New_York', () => {
  assert.match(etTodayIso(new Date('2027-01-02T04:30:00Z')), /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(etTodayIso(new Date('2027-01-02T04:30:00Z')), '2027-01-01')
})
