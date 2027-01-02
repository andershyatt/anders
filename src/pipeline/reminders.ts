export interface PipelineReminder {
  id: string
  title: string
  date: string
  allDay: boolean
  time: string
  description: string
  token: string
  plannerUrl: string
  coupleName: string
  done: boolean
  pastDue: boolean
  recurring: boolean
}

export const REMINDER_CACHE_KEY = 'anders-pipeline-reminders'
export const REMINDER_CACHE_MS = 3 * 60 * 1000
export const REMINDER_DONE_PREFIX = '✓ '

export function occurrenceKey(reminder: Pick<PipelineReminder, 'id' | 'date'>): string {
  return `${reminder.id}|${reminder.date}`
}

export function reminderTitlePlain(title: string): string {
  return title.replace(/^✓\s*/, '').trim()
}

export function etTodayIso(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function reminderIsPastDue(reminder: Pick<PipelineReminder, 'date' | 'done'>, today: string): boolean {
  return Boolean(reminder.date && today && reminder.date < today && !reminder.done)
}

export function reminderIsDueToday(reminder: Pick<PipelineReminder, 'date' | 'done'>, today: string): boolean {
  return Boolean(reminder.date && today && reminder.date === today && !reminder.done)
}

export function dueReminders(reminders: PipelineReminder[], today: string): PipelineReminder[] {
  return reminders
    .filter((item) => !item.done && item.date && item.date <= today)
    .slice()
    .sort(compareReminders)
}

export function dueReminderCount(reminders: PipelineReminder[], today: string): number {
  return dueReminders(reminders, today).length
}

export function compareReminders(left: PipelineReminder, right: PipelineReminder): number {
  return left.date.localeCompare(right.date) || left.title.localeCompare(right.title) || left.id.localeCompare(right.id)
}

export function groupedReminders(reminders: PipelineReminder[], today: string): {
  pastDue: PipelineReminder[]
  today: PipelineReminder[]
  upcoming: PipelineReminder[]
} {
  const open = reminders.filter((item) => !item.done)
  return {
    pastDue: open.filter((item) => item.date && item.date < today).slice().sort(compareReminders),
    today: open.filter((item) => item.date === today).slice().sort(compareReminders),
    upcoming: open.filter((item) => item.date && item.date > today).slice().sort(compareReminders),
  }
}

export function reminderDateLabel(reminder: Pick<PipelineReminder, 'date' | 'allDay' | 'time'>): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(reminder.date.trim())
  const day = match ? `${Number(match[2])}/${Number(match[3])}/${match[1].slice(2)}` : reminder.date
  if (reminder.allDay || !reminder.time) return day
  return `${day} · ${reminder.time} ET`
}

export function coupleNameFromTitle(title: string): string {
  const text = reminderTitlePlain(title)
  const checkin = /^Check in with (.+):\s*planner$/i.exec(text)
  if (checkin) return checkin[1]?.trim() ?? ''
  const attendant = /^Find photo booth attendant:\s*(.+?)(?:\s+\d{1,2}\/\d{1,2})?$/i.exec(text)
  if (attendant) return attendant[1]?.trim() ?? ''
  return ''
}

export function tokenFromReminderText(text: string): string {
  const raw = text.trim()
  if (!raw) return ''
  const direct = /(?:andershyattmusic\.com\/planner\/?\?|[?&])c=([^&\s#]+)/i.exec(raw) ?? /[?&]c=([^&\s#]+)/i.exec(raw)
  if (direct?.[1]) {
    try {
      return decodeURIComponent(direct[1]).trim()
    } catch {
      return direct[1].trim()
    }
  }
  return ''
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : typeof value === 'number' && Number.isFinite(value) ? String(value) : ''
}

export function reminderOf(value: unknown): PipelineReminder | null {
  const record = asRecord(value)
  if (!record) return null
  const id = text(record.id).trim()
  const date = text(record.date).trim()
  if (!id || !date) return null
  const title = reminderTitlePlain(text(record.title))
  const token = text(record.token).trim() || tokenFromReminderText(`${text(record.description)}\n${title}`)
  return {
    id,
    title,
    date,
    allDay: record.allDay !== false,
    time: text(record.time).trim(),
    description: text(record.description),
    token,
    plannerUrl: text(record.plannerUrl).trim(),
    coupleName: text(record.coupleName).trim() || coupleNameFromTitle(title),
    done: record.done === true,
    pastDue: record.pastDue === true,
    recurring: record.recurring === true,
  }
}

export function remindersFromPayload(data: Record<string, unknown>): { today: string; reminders: PipelineReminder[] } {
  const today = text(data.today).trim() || etTodayIso()
  const list = Array.isArray(data.reminders) ? data.reminders : []
  return {
    today,
    reminders: list.flatMap((item) => {
      const reminder = reminderOf(item)
      return reminder ? [reminder] : []
    }),
  }
}

export interface ReminderCache {
  at: number
  today: string
  reminders: PipelineReminder[]
}

export function readReminderCache(): ReminderCache | null {
  try {
    const raw = localStorage.getItem(REMINDER_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    const record = asRecord(parsed)
    if (!record || typeof record.at !== 'number') return null
    const reminders = Array.isArray(record.reminders)
      ? record.reminders.flatMap((item) => {
          const reminder = reminderOf(item)
          return reminder ? [reminder] : []
        })
      : []
    return { at: record.at, today: text(record.today) || etTodayIso(), reminders }
  } catch {
    return null
  }
}

export function reminderCacheFresh(cache: ReminderCache | null, now = Date.now()): boolean {
  return Boolean(cache && now - cache.at < REMINDER_CACHE_MS)
}

export function writeReminderCache(today: string, reminders: PipelineReminder[], at = Date.now()) {
  try {
    localStorage.setItem(REMINDER_CACHE_KEY, JSON.stringify({ at, today, reminders }))
  } catch {
    /* Ignore a full cache. */
  }
}

export function clearReminderCache() {
  try {
    localStorage.removeItem(REMINDER_CACHE_KEY)
  } catch {
    /* Ignore a blocked storage API. */
  }
}

export function markReminderDoneLocal(reminders: PipelineReminder[], id: string, date: string): PipelineReminder[] {
  return reminders.map((item) => (item.id === id && item.date === date ? { ...item, done: true, pastDue: false } : item))
}
