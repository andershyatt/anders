import { useEffect, useRef } from 'react'
import { urlWithCard } from './cardRoute'
import {
  dueReminderCount,
  dueReminders,
  groupedReminders,
  occurrenceKey,
  reminderDateLabel,
  reminderIsPastDue,
  type PipelineReminder,
} from './reminders'

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
      <path
        d="M6.2 9.4a5.8 5.8 0 0 1 11.6 0c0 4.1 1.5 5.4 1.5 5.4H4.7s1.5-1.3 1.5-5.4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M10 18.2a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export function RemindersButton({
  count,
  open,
  onClick,
}: {
  count: number
  open: boolean
  onClick: () => void
}) {
  const label = count > 0 ? `Reminders, ${count} due` : 'Reminders'
  return (
    <button
      type="button"
      className={`pipeline-reminders-btn${open ? ' is-open' : ''}`}
      aria-label={label}
      aria-expanded={open}
      aria-haspopup="dialog"
      onClick={onClick}
    >
      <BellIcon />
      <span className="pipeline-reminders-btn__label">Reminders</span>
      {count > 0 && (
        <span className="pipeline-reminders-badge" aria-hidden="true">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  )
}

function ReminderRow({
  reminder,
  today,
  coupleName,
  onOpenCouple,
  onDone,
  busy,
}: {
  reminder: PipelineReminder
  today: string
  coupleName: string
  onOpenCouple: (token: string) => void
  onDone: (reminder: PipelineReminder) => void
  busy: boolean
}) {
  const pastDue = reminderIsPastDue(reminder, today)
  const name = coupleName || reminder.coupleName
  const body = (
    <>
      <span className="pipeline-reminder__title">{reminder.title}</span>
      <span className="pipeline-reminder__meta">
        <span className="pipeline-reminder__date">{reminderDateLabel(reminder)}</span>
        {name && <span className="pipeline-reminder__who">{name}</span>}
        {pastDue && <span className="pipeline-reminder__late">Past due</span>}
      </span>
    </>
  )
  return (
    <div className={`pipeline-reminder${pastDue ? ' is-past' : ''}${reminder.date === today ? ' is-today' : ''}`}>
      {reminder.token ? (
        <a
          className="pipeline-reminder__main"
          href={typeof window === 'undefined' ? `?card=${encodeURIComponent(reminder.token)}` : urlWithCard(window.location.href, reminder.token)}
          onClick={(event) => {
            event.preventDefault()
            onOpenCouple(reminder.token)
          }}
        >
          {body}
        </a>
      ) : (
        <div className="pipeline-reminder__main">{body}</div>
      )}
      <button type="button" className="pipeline-reminder__done" disabled={busy || reminder.done} onClick={() => onDone(reminder)}>
        Done
      </button>
    </div>
  )
}

export function RemindersDropdown({
  reminders,
  today,
  namesByToken,
  loading,
  error,
  busyKey,
  onOpenCouple,
  onDone,
  onSeeAll,
  onClose,
}: {
  reminders: PipelineReminder[]
  today: string
  namesByToken: Record<string, string>
  loading: boolean
  error: string
  busyKey: string
  onOpenCouple: (token: string) => void
  onDone: (reminder: PipelineReminder) => void
  onSeeAll: () => void
  onClose: () => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const due = dueReminders(reminders, today)
  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (root.current && event.target instanceof Node && !root.current.contains(event.target)) onClose()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div className="pipeline-reminders-menu" role="dialog" aria-label="Due reminders" ref={root}>
      {loading && due.length === 0 && <p className="pipeline-reminders-menu__note">Loading reminders…</p>}
      {error && <p className="pipeline-error">{error}</p>}
      {!loading && !error && due.length === 0 && <p className="pipeline-reminders-menu__note">No reminders due.</p>}
      <div className="pipeline-reminders-menu__list">
        {due.map((reminder) => (
          <ReminderRow
            key={occurrenceKey(reminder)}
            reminder={reminder}
            today={today}
            coupleName={namesByToken[reminder.token] ?? ''}
            onOpenCouple={onOpenCouple}
            onDone={onDone}
            busy={busyKey === occurrenceKey(reminder)}
          />
        ))}
      </div>
      <button type="button" className="pipeline-reminders-menu__all" onClick={onSeeAll}>
        See all reminders
      </button>
    </div>
  )
}

function ReminderGroup({
  title,
  items,
  today,
  namesByToken,
  busyKey,
  onOpenCouple,
  onDone,
}: {
  title: string
  items: PipelineReminder[]
  today: string
  namesByToken: Record<string, string>
  busyKey: string
  onOpenCouple: (token: string) => void
  onDone: (reminder: PipelineReminder) => void
}) {
  return (
    <section className="pipeline-reminders-group">
      <h2>
        {title} ({items.length})
      </h2>
      {items.length === 0 && <p className="pipeline-reminders-menu__note">None.</p>}
      {items.map((reminder) => (
        <ReminderRow
          key={occurrenceKey(reminder)}
          reminder={reminder}
          today={today}
          coupleName={namesByToken[reminder.token] ?? ''}
          onOpenCouple={onOpenCouple}
          onDone={onDone}
          busy={busyKey === occurrenceKey(reminder)}
        />
      ))}
    </section>
  )
}

export function RemindersPage({
  reminders,
  today,
  namesByToken,
  loading,
  error,
  busyKey,
  onBack,
  onOpenCouple,
  onDone,
}: {
  reminders: PipelineReminder[]
  today: string
  namesByToken: Record<string, string>
  loading: boolean
  error: string
  busyKey: string
  onBack: () => void
  onOpenCouple: (token: string) => void
  onDone: (reminder: PipelineReminder) => void
}) {
  const groups = groupedReminders(reminders, today)
  const dueCount = dueReminderCount(reminders, today)
  return (
    <div className="pipeline-reminders-page">
      <div className="pipeline-card-page__pin">
        <div className="pipeline-card-page__top">
          <button type="button" className="pipeline-card-page__back" onClick={onBack}>
            Back
          </button>
          <div className="pipeline-card-page__who">
            <h2>Reminders</h2>
            <p>{dueCount === 0 ? 'Nothing due today' : `${dueCount} due today or past due`}</p>
          </div>
        </div>
      </div>
      {loading && reminders.length === 0 && <p>Loading reminders…</p>}
      {error && <p className="pipeline-error">{error}</p>}
      <ReminderGroup title="Past due" items={groups.pastDue} today={today} namesByToken={namesByToken} busyKey={busyKey} onOpenCouple={onOpenCouple} onDone={onDone} />
      <ReminderGroup title="Today" items={groups.today} today={today} namesByToken={namesByToken} busyKey={busyKey} onOpenCouple={onOpenCouple} onDone={onDone} />
      <ReminderGroup title="Upcoming" items={groups.upcoming} today={today} namesByToken={namesByToken} busyKey={busyKey} onOpenCouple={onOpenCouple} onDone={onDone} />
    </div>
  )
}
