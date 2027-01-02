import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { fitNotesTextarea } from './growNotes'
import VenueField from '../planner/VenueField'
import type { VenueMatch } from '../planner/venueSearch'
import type { NotebookPatch } from './api'
import {
  BOOKING_TASKS,
  PSK_LEAD_SOURCE,
  balanceFromFees,
  basicInfoSummary,
  bookingPaySummary,
  ceremonyRows,
  ceremonySummary,
  danceRows,
  danceSummary,
  contractUrl,
  bookingTaskLabel,
  isBenOrAngella,
  learnSongSummary,
  lockDaysFor,
  normalizeBookingTasks,
  toggleBookingTask,
  otherDetailRows,
  otherDetailSummary,
  attendantInformedFor,
  attendantPayFor,
  paysForTeam,
  teamPayWithAttendantInformed,
  photoBoothRows,
  photoBoothSummary,
  pskFee,
  taskCounts,
  teamPayPeople,
  teamSummary,
  wholeDollars,
  timelineNote,
  timelineSummary,
  writtenSummary,
} from './gig'
import { formatBalanceDueDate, resolvedBalanceDue } from '../planner/balanceDue'
import type { SongMomentRow } from '../planner/songLine'
import { noteLinks } from './noteLinks'
import { formatUpdatedStamp } from '../lib/timestamps'
import LeadSourceSelect from './LeadSourceSelect'
import { commitCoupleNames, coupleFirstNames, coupleNamesInputValue, partnerFullNameInput } from './coupleNames'
import { mailtoHref, smsHref, telHref } from './contactLinks'
import { formatTip } from './tip'
import { websiteHref } from './websiteLink'
import type { PipelineCouple } from './types'

const NotebookReadOnly = createContext(false)

function useNotebookReadOnly() {
  return useContext(NotebookReadOnly)
}

function NotesTextarea({
  id,
  value,
  readOnly,
  onChange,
}: {
  id: string
  value: string
  readOnly: boolean
  onChange: (value: string) => void
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    if (ref.current) fitNotesTextarea(ref.current)
  }, [value])

  useEffect(() => {
    const textarea = ref.current
    if (!textarea) return
    const fit = () => fitNotesTextarea(textarea)
    const details = textarea.closest('details')
    details?.addEventListener('toggle', fit)
    window.addEventListener('resize', fit)
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null
    if (textarea.parentElement) observer?.observe(textarea.parentElement)
    fit()
    return () => {
      details?.removeEventListener('toggle', fit)
      window.removeEventListener('resize', fit)
      observer?.disconnect()
    }
  }, [])

  return (
    <textarea
      ref={ref}
      id={id}
      className="pipeline-notes-grow"
      aria-label="Private notes"
      rows={3}
      value={value}
      readOnly={readOnly}
      onChange={(event) => {
        onChange(event.target.value)
        fitNotesTextarea(event.currentTarget)
      }}
    />
  )
}

function Section({
  title,
  tag,
  summary,
  defaultOpen,
  className,
  children,
}: {
  title: string
  tag?: string
  summary?: string
  defaultOpen: boolean
  className?: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <details className={className ? `pipeline-notebook ${className}` : 'pipeline-notebook'} data-section={title} open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <span className="pipeline-notebook__title">{title}</span>
        {tag && <span className="pipeline-tag">{tag}</span>}
        {summary && <span className="pipeline-notebook__count">{summary}</span>}
      </summary>
      <div className="pipeline-notebook__body">{children}</div>
    </details>
  )
}

export default function GigNotebook({
  couple,
  leadSources,
  startOpen,
  readOnly = false,
  onChange,
  onSave,
  onVenuePick,
}: {
  couple: PipelineCouple
  leadSources: string[]
  startOpen: boolean
  readOnly?: boolean
  onChange: (next: PipelineCouple) => void
  onSave: (patch: NotebookPatch) => void
  onVenuePick: (place: VenueMatch) => void
}) {
  const fields = couple.fields ?? {}
  const wedding = couple.gigType === 'Wedding'
  const [namesDraft, setNamesDraft] = useState<string | null>(null)
  const namesAtFocus = useRef(couple.names)
  const tasks = taskCounts(couple.bookingTasks)
  const savedTasks = normalizeBookingTasks(couple.bookingTasks)
  const coupleRef = useRef(couple)
  const tasksRef = useRef(savedTasks)
  const teamPayRef = useRef(couple.teamPay)
  const attendantRef = useRef(couple.attendant)
  useEffect(() => {
    coupleRef.current = couple
    tasksRef.current = normalizeBookingTasks(couple.bookingTasks)
    teamPayRef.current = couple.teamPay
    attendantRef.current = couple.attendant
  }, [couple])
  const attendant = attendantPayFor(couple.attendant, couple.teamPay)
  const attendantInformed = attendantInformedFor(couple.team, couple.teamPay, attendant.name)
  const otherPerformers = teamPayPeople(
    couple.team,
    couple.teamPay,
    couple.services.photobooth ? attendant.name : '',
  )
  const contractHref = contractUrl(couple.contractLink)
  const payValues = otherPerformers.map(([, row]) => row.pay)
  if (couple.services.photobooth) payValues.push(attendant.pay)
  const referral = couple.leadSource === PSK_LEAD_SOURCE ? pskFee(couple.totalFee, payValues) : ''
  const pdfNote = timelineNote(fields)
  const referredBy = (couple.referredBy ?? '').trim()
  const brochureOpened = formatUpdatedStamp(couple.brochureOpened)
  const tipLabel = formatTip(couple.tip)
  const emailHref = mailtoHref(couple.clientEmail)
  const callHref = telHref(couple.clientPhone)
  const textHref = smsHref(couple.clientPhone)

  function patch(next: Partial<PipelineCouple>, save: NotebookPatch) {
    if (readOnly) return
    const merged = { ...coupleRef.current, ...next }
    coupleRef.current = merged
    onChange(merged)
    onSave(save)
  }

  const change = (next: PipelineCouple) => {
    if (readOnly) return
    coupleRef.current = next
    onChange(next)
  }

  const changeField = (patch: Partial<PipelineCouple>) => {
    change({ ...coupleRef.current, ...patch })
  }

  return (
    <NotebookReadOnly.Provider value={readOnly}>
    <div
      className="pipeline-notebooks"
      onPointerDown={(event) => event.stopPropagation()}
      onPointerUp={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      <Section title="Basic info" tag="pipeline only" summary={basicInfoSummary(couple)} defaultOpen>
        <label htmlFor={`names-${couple.token}`}>{wedding ? 'Couple names' : 'Client name'}</label>
        <input
          id={`names-${couple.token}`}
          value={wedding ? coupleNamesInputValue(couple.names, namesDraft) : couple.names}
          readOnly={readOnly}
          onFocus={() => {
            if (!wedding || readOnly) return
            namesAtFocus.current = couple.names
            setNamesDraft(coupleFirstNames(couple.names) || couple.names)
          }}
          onChange={(event) => {
            const next = event.target.value
            if (wedding) setNamesDraft(next)
            changeField({ names: next })
          }}
          onBlur={() => {
            if (!wedding) return
            const raw = namesDraft ?? couple.names
            const original = namesAtFocus.current
            const displayed = coupleFirstNames(original) || original
            setNamesDraft(null)
            if (raw === displayed) {
              if (coupleRef.current.names !== original) change({ ...coupleRef.current, names: original })
              return
            }
            change({ ...coupleRef.current, names: commitCoupleNames(raw) })
          }}
        />
        {wedding && (
          <>
            <label htmlFor={`full-name-${couple.token}`}>Partner 1 full name</label>
            <input
              id={`full-name-${couple.token}`}
              value={couple.clientFullName ?? ''}
              placeholder="First and last name"
              readOnly={readOnly}
              onChange={(event) => changeField({ clientFullName: event.target.value })}
            />
            <label htmlFor={`partner-full-name-${couple.token}`}>Partner 2 full name</label>
            <input
              id={`partner-full-name-${couple.token}`}
              value={partnerFullNameInput(couple)}
              placeholder="First and last name"
              readOnly={readOnly}
              onChange={(event) =>
                changeField({ partnerFullName: event.target.value, partnerName: event.target.value })
              }
            />
          </>
        )}
        {!wedding && (
          <>
            <label htmlFor={`more-${couple.token}`}>More info</label>
            <input
              id={`more-${couple.token}`}
              value={couple.moreInfo}
              placeholder="Company, or the reason for the party"
              readOnly={readOnly}
              onChange={(event) => changeField({ moreInfo: event.target.value })}
            />
          </>
        )}
        <label htmlFor={`event-type-${couple.token}`}>Event type</label>
        <input
          id={`event-type-${couple.token}`}
          value={couple.eventType.trim() || (couple.gigType === 'Corporate' ? 'Corporate Event' : couple.gigType)}
          readOnly
        />
        <div className="pipeline-pair pipeline-pair--date">
          <div>
            <label htmlFor={`date-${couple.token}`}>{wedding ? 'Wedding date' : 'Event date'}</label>
            <input
              id={`date-${couple.token}`}
              type="date"
              value={/^\d{4}-\d{2}-\d{2}$/.test(couple.date) ? couple.date : ''}
              readOnly={readOnly}
              onChange={(event) => changeField({ date: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor={`guests-${couple.token}`}>Guest count</label>
            <input
              id={`guests-${couple.token}`}
              value={couple.guestCount}
              readOnly={readOnly}
              onChange={(event) => changeField({ guestCount: event.target.value })}
            />
          </div>
        </div>
        <VenueField
          id={`venue-${couple.token}`}
          value={couple.venue}
          readOnly={readOnly}
          onChange={(venue) => changeField({ venue })}
          onPick={onVenuePick}
        />
        <label htmlFor={`address-${couple.token}`}>Venue address</label>
        <input
          id={`address-${couple.token}`}
          value={couple.venueAddress}
          readOnly={readOnly}
          onChange={(event) => changeField({ venueAddress: event.target.value })}
        />
        <div className="pipeline-pair">
          <div>
            <label htmlFor={`start-${couple.token}`}>Start time</label>
            <input
              id={`start-${couple.token}`}
              value={couple.startTime}
              readOnly={readOnly}
              onChange={(event) => changeField({ startTime: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor={`length-${couple.token}`}>Length of service</label>
            <input
              id={`length-${couple.token}`}
              value={couple.length}
              readOnly={readOnly}
              onChange={(event) => changeField({ length: event.target.value })}
            />
          </div>
        </div>
        <label htmlFor={`lead-${couple.token}`}>Lead source</label>
        <LeadSourceSelect
          id={`lead-${couple.token}`}
          value={couple.leadSource}
          options={leadSources}
          disabled={readOnly}
          onChange={(leadSource) => changeField({ leadSource })}
        />
        {referredBy && (
          <>
            <label htmlFor={`referred-${couple.token}`}>Referred by</label>
            <input id={`referred-${couple.token}`} value={referredBy} readOnly />
          </>
        )}
        {brochureOpened && (
          <>
            <label htmlFor={`brochure-opened-${couple.token}`}>Brochure opened</label>
            <input id={`brochure-opened-${couple.token}`} value={brochureOpened} readOnly />
          </>
        )}
        <LockDaysField couple={couple} onChange={change} />
      </Section>

      <Section
        title="Booking"
        tag="pipeline only"
        summary={`${bookingPaySummary(couple)} · Tasks ${tasks.done}/${tasks.total}`}
        defaultOpen={startOpen}
      >
        <label htmlFor={`contract-${couple.token}`}>Contract link</label>
        <input
          id={`contract-${couple.token}`}
          type="url"
          inputMode="url"
          value={couple.contractLink}
          placeholder="https://"
          readOnly={readOnly}
          onChange={(event) => changeField({ contractLink: event.target.value })}
        />
        {contractHref && (
          <p className="pipeline-contract-link">
            <a href={contractHref} target="_blank" rel="noopener noreferrer">
              {couple.contractLink.trim()}
            </a>
          </p>
        )}
        <label htmlFor={`booked-${couple.token}`}>Date booked</label>
        <input
          id={`booked-${couple.token}`}
          type="date"
          value={/^\d{4}-\d{2}-\d{2}$/.test(couple.dateBooked) ? couple.dateBooked : ''}
          readOnly={readOnly}
          onChange={(event) => {
            changeField({ dateBooked: event.target.value })
          }}
        />
        <p className="pipeline-note">Client contact info</p>
        <div className="pipeline-pair">
          <div>
            <label htmlFor={`email-${couple.token}`}>Client email</label>
            <input
              id={`email-${couple.token}`}
              type="email"
              inputMode="email"
              autoComplete="email"
              value={couple.clientEmail}
              readOnly={readOnly}
              onChange={(event) => changeField({ clientEmail: event.target.value })}
            />
            {emailHref && (
              <div className="pipeline-contact-actions">
                <a className="pipeline-contact-btn" href={emailHref}>
                  Email
                </a>
              </div>
            )}
          </div>
          <div>
            <label htmlFor={`phone-${couple.token}`}>Client phone</label>
            <input
              id={`phone-${couple.token}`}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={couple.clientPhone}
              readOnly={readOnly}
              onChange={(event) => changeField({ clientPhone: event.target.value })}
            />
            {callHref && (
              <div className="pipeline-contact-actions">
                <a className="pipeline-contact-btn" href={callHref}>
                  Call
                </a>
                <a className="pipeline-contact-btn" href={textHref}>
                  Text
                </a>
              </div>
            )}
          </div>
        </div>
        <MoneyRow
          id={`total-${couple.token}`}
          label="Total fee"
          amount={couple.totalFee}
          paid={false}
          showPaid={false}
          aside={couple.retainerPaid && couple.balancePaid ? 'Paid in full' : ''}
          onAmount={(totalFee) => {
            const current = coupleRef.current
            change({ ...current, totalFee, balance: balanceFromFees(totalFee, current.retainer) })
          }}
          onCommit={(totalFee) => {
            const current = coupleRef.current
            change({ ...current, totalFee, balance: wholeDollars(balanceFromFees(totalFee, current.retainer)) })
          }}
        />
        <MoneyRow
          id={`retainer-${couple.token}`}
          label="Retainer"
          amount={couple.retainer}
          paid={couple.retainerPaid}
          onAmount={(retainer) => {
            const current = coupleRef.current
            change({ ...current, retainer, balance: balanceFromFees(current.totalFee, retainer) })
          }}
          onCommit={(retainer) => {
            const current = coupleRef.current
            change({ ...current, retainer, balance: wholeDollars(balanceFromFees(current.totalFee, retainer)) })
          }}
          onPaid={(retainerPaid) => patch({ retainerPaid }, { retainerPaid })}
        />
        <MoneyRow
          id={`balance-${couple.token}`}
          label="Balance"
          amount={couple.balance}
          paid={couple.balancePaid}
          onAmount={(balance) => changeField({ balance })}
          onPaid={(balancePaid) => patch({ balancePaid }, { balancePaid })}
        />
        {tipLabel && (
          <p className="pipeline-note pipeline-tip">
            Tip {tipLabel}
          </p>
        )}
        {(() => {
          const due = formatBalanceDueDate(
            resolvedBalanceDue(couple.balanceDueDate, couple.date, couple.eventType || couple.gigType),
          )
          return due ? <p className="pipeline-note">Balance due {due}</p> : null
        })()}
        {otherPerformers.length > 0 && <p className="pipeline-note">Performers come from Your team.</p>}
        {otherPerformers.map(([name, row]) => (
            <div className="pipeline-pay" key={name}>
              <span>{name}</span>
              <DollarField
                aria-label={`Pay for ${name}`}
                value={row.pay}
                placeholder="Pay"
                onValue={(pay) => {
                  const current = paysForTeam(coupleRef.current.team, teamPayRef.current)
                  const teamPay = { ...current, [name]: { ...(current[name] ?? row), pay } }
                  teamPayRef.current = teamPay
                  change({ ...coupleRef.current, teamPay })
                }}
              />
              <Tick
                checked={row.added}
                label={isBenOrAngella(name) ? 'Added to sheets' : 'Informed'}
                onChange={(added) => {
                  const current = paysForTeam(coupleRef.current.team, teamPayRef.current)
                  const teamPay = { ...current, [name]: { ...(current[name] ?? row), added } }
                  teamPayRef.current = teamPay
                  patch({ teamPay }, { teamPay })
                }}
              />
              <Tick
                checked={row.paid}
                label="Paid"
                onChange={(paid) => {
                  const current = paysForTeam(coupleRef.current.team, teamPayRef.current)
                  const teamPay = { ...current, [name]: { ...(current[name] ?? row), paid } }
                  teamPayRef.current = teamPay
                  patch({ teamPay }, { teamPay })
                }}
              />
            </div>
          ))}
        {couple.services.photobooth && (
          <div className="pipeline-pay">
            <span>Photo booth attendant</span>
            <input
              aria-label="Photo booth attendant"
              value={attendant.name}
              placeholder="Name"
              readOnly={readOnly}
              onChange={(event) =>
                change({
                  ...coupleRef.current,
                  attendant: { ...attendantPayFor(coupleRef.current.attendant, coupleRef.current.teamPay), name: event.target.value },
                })
              }
            />
            <DollarField
              aria-label="Attendant pay"
              value={attendant.pay}
              placeholder="Pay"
              onValue={(pay) =>
                change({
                  ...coupleRef.current,
                  attendant: { ...attendantPayFor(coupleRef.current.attendant, coupleRef.current.teamPay), pay },
                })
              }
            />
            <Tick
              checked={attendantInformed}
              label="Informed"
              onChange={(added) => {
                const current = coupleRef.current
                const teamPay = teamPayWithAttendantInformed(
                  current.team,
                  teamPayRef.current,
                  attendantPayFor(current.attendant, current.teamPay).name,
                  added,
                )
                teamPayRef.current = teamPay
                patch({ teamPay }, { teamPay })
              }}
            />
            <Tick
              checked={attendant.paid}
              label="Paid"
              onChange={(paid) => {
                const next = { ...attendantPayFor(attendantRef.current, coupleRef.current.teamPay), paid }
                attendantRef.current = next
                patch({ attendant: next }, { attendant: next })
              }}
            />
          </div>
        )}
        {couple.leadSource === PSK_LEAD_SOURCE && (
          <div className="pipeline-pay">
            <span>PSK referral fee {referral ? wholeDollars(referral) : ''}</span>
            <Tick
              checked={couple.pskPaid}
              label="Paid"
              onChange={(pskPaid) => patch({ pskPaid }, { pskPaid })}
            />
          </div>
        )}
        <h3 className="pipeline-tasks-heading">Tasks</h3>
        <ul className="pipeline-tasks">
          {BOOKING_TASKS.map((task) => (
            <li key={task}>
              <Tick
                checked={savedTasks[task] === true}
                label={bookingTaskLabel(task)}
                onChange={(on) => {
                  const bookingTasks = toggleBookingTask(tasksRef.current, task, on)
                  tasksRef.current = bookingTasks
                  patch({ bookingTasks }, { bookingTasks })
                }}
              />
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="Your team"
        tag="shared with planner"
        summary={teamSummary(couple.team, couple.services.photobooth ? couple.attendant.name : '')}
        defaultOpen={false}
      >
        <textarea
          rows={4}
          value={couple.team}
          readOnly={readOnly}
          onChange={(event) =>
            change({
              ...coupleRef.current,
              team: event.target.value,
              teamPay: paysForTeam(event.target.value, coupleRef.current.teamPay),
            })
          }
        />
      </Section>

      <Section title="Private notes" tag="pipeline only" summary={writtenSummary(couple.privateNotes)} defaultOpen={false} className="pipeline-notes-only">
        <NotesTextarea
          id={`private-${couple.token}`}
          value={couple.privateNotes ?? ''}
          readOnly={readOnly}
          onChange={(privateNotes) => changeField({ privateNotes })}
        />
        {noteLinks(couple.privateNotes).length > 0 && (
          <div className="pipeline-note-links">
            {noteLinks(couple.privateNotes).map((link) => (
              <a
                key={link.href}
                className="pipeline-note-link"
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.label}
              </a>
            ))}
          </div>
        )}
      </Section>

      <Section title="Songs to learn" tag="shared with planner" summary={learnSongSummary(fields['Songs to learn'])} defaultOpen={false}>
        <textarea
          rows={4}
          value={fields['Songs to learn'] ?? ''}
          readOnly={readOnly}
          onChange={(event) =>
            change({
              ...coupleRef.current,
              fields: { ...(coupleRef.current.fields ?? {}), 'Songs to learn': event.target.value },
            })
          }
        />
      </Section>

      <Section title="Timeline" tag="shared with planner" summary={timelineSummary(fields)} defaultOpen={false}>
        {pdfNote && <p className="pipeline-note">{pdfNote}</p>}
        <textarea
          rows={6}
          value={fields.Timeline ?? ''}
          readOnly={readOnly}
          onChange={(event) =>
            change({
              ...coupleRef.current,
              fields: { ...(coupleRef.current.fields ?? {}), Timeline: event.target.value },
            })
          }
        />
      </Section>

      {couple.services.photobooth && (
        <Section title="Photo booth" tag="from planner" summary={photoBoothSummary(couple)} defaultOpen={startOpen}>
          <div className="pipeline-pair">
            <div>
              <label htmlFor={`booth-start-${couple.token}`}>
                Start <span className="pipeline-tag">pipeline only</span>
              </label>
              <input
                id={`booth-start-${couple.token}`}
                value={couple.boothStart}
                readOnly={readOnly}
                onChange={(event) => changeField({ boothStart: event.target.value })}
              />
            </div>
            <div>
              <label htmlFor={`booth-end-${couple.token}`}>
                End <span className="pipeline-tag">pipeline only</span>
              </label>
              <input
                id={`booth-end-${couple.token}`}
                value={couple.boothEnd}
                readOnly={readOnly}
                onChange={(event) => changeField({ boothEnd: event.target.value })}
              />
            </div>
          </div>
          <ReadRows rows={photoBoothRows(fields)} empty="Backdrop, template, logo, and props are filled in from the planner." />
        </Section>
      )}

      {wedding && (
        <Section title="Ceremony songs" tag="from planner" summary={ceremonySummary(couple)} defaultOpen={startOpen}>
          <SongMoments rows={ceremonyRows(couple)} empty="No ceremony songs yet." />
        </Section>
      )}
      {wedding && (
        <Section title="Special dances" tag="from planner" summary={danceSummary(couple)} defaultOpen={startOpen}>
          <SongMoments rows={danceRows(couple)} empty="No special dances yet." />
        </Section>
      )}
      <Section title="Other details" tag="from planner" summary={otherDetailSummary(couple)} defaultOpen={startOpen}>
        <ReadRows rows={otherDetailRows(fields, couple.gigType)} empty="Nothing else from the planner yet." />
        <label htmlFor={`shared-notes-${couple.token}`}>
          Additional Notes <span className="pipeline-tag">shared with planner</span>
        </label>
        <textarea
          id={`shared-notes-${couple.token}`}
          aria-label="Additional Notes"
          rows={4}
          value={fields.Notes ?? ''}
          readOnly={readOnly}
          onChange={(event) =>
            change({
              ...coupleRef.current,
              fields: { ...(coupleRef.current.fields ?? {}), Notes: event.target.value },
            })
          }
        />
      </Section>
    </div>
    </NotebookReadOnly.Provider>
  )
}

function Tick({
  checked,
  label,
  onChange,
}: {
  checked: boolean
  label: string
  onChange: (next: boolean) => void
}) {
  const readOnly = useNotebookReadOnly()
  return (
    <span className="pipeline-tick" onClick={(event) => event.stopPropagation()} onPointerUp={(event) => event.stopPropagation()}>
      <input
        type="checkbox"
        checked={checked}
        disabled={readOnly}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => {
          if (readOnly) return
          onChange(event.target.checked)
        }}
      />
      <button
        type="button"
        className="pipeline-tick__text"
        disabled={readOnly}
        onClick={() => {
          if (readOnly) return
          onChange(!checked)
        }}
      >
        {label}
      </button>
    </span>
  )
}

function LockDaysField({
  couple,
  onChange,
}: {
  couple: PipelineCouple
  onChange: (next: PipelineCouple) => void
}) {
  const readOnly = useNotebookReadOnly()
  const [draft, setDraft] = useState<string | null>(null)
  const stored = couple.lockDays.trim()
  const neverSet = stored === ''
  const unlocked = stored === '0'
  const fallback = String(lockDaysFor({ ...couple, lockDays: '' }))
  const shown = draft !== null ? draft : neverSet ? fallback : unlocked ? '' : stored
  return (
    <>
      <label htmlFor={`lock-${couple.token}`}>Planner locks (days before event)</label>
      <input
        id={`lock-${couple.token}`}
        inputMode="numeric"
        value={shown}
        readOnly={readOnly}
        onFocus={() => {
          if (readOnly) return
          setDraft(neverSet ? fallback : unlocked ? '' : stored)
        }}
        onChange={(event) => {
          if (readOnly) return
          const digits = event.target.value.replace(/[^\d]/g, '')
          setDraft(digits)
          const next = digits === '' || digits === '0' ? '0' : String(Math.min(Number.parseInt(digits, 10), 365))
          onChange({ ...couple, lockDays: next })
        }}
        onBlur={() => {
          if (readOnly) return
          const digits = (draft ?? shown).replace(/[^\d]/g, '')
          const next = digits === '' || digits === '0' ? '0' : String(Math.min(Number.parseInt(digits, 10), 365))
          setDraft(null)
          if (next === stored) return
          onChange({ ...couple, lockDays: next })
        }}
      />
      {unlocked && draft === null && <p className="pipeline-lock is-open">No lock</p>}
    </>
  )
}

function DollarField({
  value,
  onValue,
  onCommit,
  ...rest
}: {
  value: string
  onValue: (value: string) => void
  onCommit?: (value: string) => void
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'onBlur' | 'onFocus'>) {
  const readOnly = useNotebookReadOnly()
  const [focused, setFocused] = useState(false)
  return (
    <input
      {...rest}
      inputMode="decimal"
      readOnly={readOnly}
      value={focused ? value : wholeDollars(value) || value}
      onFocus={() => setFocused(true)}
      onChange={(event) => {
        if (readOnly) return
        onValue(event.target.value)
      }}
      onBlur={(event) => {
        setFocused(false)
        if (readOnly) return
        const formatted = wholeDollars(event.target.value)
        if (onCommit) onCommit(formatted)
        else onValue(formatted)
      }}
    />
  )
}

function MoneyRow({
  id,
  label,
  amount,
  paid,
  showPaid = true,
  aside = '',
  onAmount,
  onCommit,
  onPaid,
}: {
  id: string
  label: string
  amount: string
  paid: boolean
  showPaid?: boolean
  aside?: string
  onAmount: (value: string) => void
  onCommit?: (value: string) => void
  onPaid?: (paid: boolean) => void
}) {
  return (
    <div className="pipeline-pay">
      <label htmlFor={id}>{label}</label>
      <DollarField id={id} value={amount} onValue={onAmount} onCommit={onCommit} />
      {showPaid && onPaid && <Tick checked={paid} label="Paid" onChange={onPaid} />}
      {aside && <span className="pipeline-paid-note">{aside}</span>}
    </div>
  )
}

function SongMoments({ rows, empty }: { rows: SongMomentRow[]; empty: string }) {
  if (rows.length === 0) return <p className="pipeline-note">{empty}</p>
  return (
    <ul className="pipeline-songs">
      {rows.map((row) => (
        <li key={`${row.moment}-${row.song}`}>
          <p className="pipeline-songs__moment">{row.moment}</p>
          <p className="pipeline-songs__line">
            {row.song && <span className="pipeline-songs__title">{row.song}</span>}
            {(row.delivery || row.length) && (
              <span className="pipeline-songs__tags">
                {row.delivery && <span className="pipeline-songs__tag">{row.delivery}</span>}
                {row.length && <span className="pipeline-songs__tag">{row.length}</span>}
              </span>
            )}
          </p>
        </li>
      ))}
    </ul>
  )
}

function ReadRows({ rows, empty }: { rows: Array<{ label: string; value: string }>; empty: string }) {
  if (rows.length === 0) return <p className="pipeline-note">{empty}</p>
  return (
    <dl className="pipeline-readout">
      {rows.map((row) => (
        <div key={`${row.label}-${row.value}`}>
          {row.label && <dt>{row.label}</dt>}
          <dd>
            {row.label === 'Wedding website' && websiteHref(row.value) ? (
              <a href={websiteHref(row.value)} target="_blank" rel="noopener noreferrer">
                {row.value}
              </a>
            ) : (
              row.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
