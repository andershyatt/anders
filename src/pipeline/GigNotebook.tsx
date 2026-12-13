import { useState, type ReactNode } from 'react'
import VenueField from '../planner/VenueField'
import type { VenueMatch } from '../planner/venueSearch'
import { gigTypeLabel } from '../planner/gigType'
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
  isAnders,
  learnSongSummary,
  lockDaysFor,
  moneyLabel,
  normalizeBookingTasks,
  otherDetailRows,
  otherDetailSummary,
  paysForTeam,
  photoBoothRows,
  photoBoothSummary,
  pskFee,
  taskCounts,
  teamSummary,
  timelineNote,
  timelineSummary,
  writtenSummary,
} from './gig'
import type { SongMomentRow } from '../planner/songLine'
import LeadSourceSelect from './LeadSourceSelect'
import type { PipelineCouple } from './types'

function Section({
  title,
  tag,
  summary,
  defaultOpen,
  children,
}: {
  title: string
  tag?: string
  summary?: string
  defaultOpen: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <details className="pipeline-notebook" data-section={title} open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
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
  onChange,
  onSave,
  onVenuePick,
  onServices,
}: {
  couple: PipelineCouple
  leadSources: string[]
  startOpen: boolean
  onChange: (next: PipelineCouple) => void
  onSave: (patch: NotebookPatch) => void
  onVenuePick: (place: VenueMatch) => void
  onServices: (services: PipelineCouple['services']) => void
}) {
  const fields = couple.fields ?? {}
  const wedding = couple.gigType === 'Wedding'
  const tasks = taskCounts(couple.bookingTasks)
  const savedTasks = normalizeBookingTasks(couple.bookingTasks)
  const performers = paysForTeam(couple.team, couple.teamPay)
  const otherPerformers = Object.entries(performers).filter(([name]) => !isAnders(name))
  const contractHref = contractUrl(couple.contractLink)
  const payValues = Object.entries(performers)
    .filter(([name]) => !isAnders(name))
    .map(([, row]) => row.pay)
  if (couple.services.photobooth) payValues.push(couple.attendant.pay)
  const referral = couple.leadSource === PSK_LEAD_SOURCE ? pskFee(couple.totalFee, payValues) : ''
  const pdfNote = timelineNote(fields)

  function patch(next: Partial<PipelineCouple>, save: NotebookPatch) {
    onChange({ ...couple, ...next })
    onSave(save)
  }

  function saveField(key: string, value: string) {
    patch({ fields: { ...fields, [key]: value } }, { plannerFields: { [key]: value } })
  }

  return (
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
          value={couple.names}
          onChange={(event) => onChange({ ...couple, names: event.target.value })}
          onBlur={(event) => onSave({ names: event.target.value })}
        />
        {!wedding && (
          <>
            <label htmlFor={`more-${couple.token}`}>More info</label>
            <input
              id={`more-${couple.token}`}
              value={couple.moreInfo}
              placeholder="Company, or the reason for the party"
              onChange={(event) => onChange({ ...couple, moreInfo: event.target.value })}
              onBlur={(event) => onSave({ moreInfo: event.target.value })}
            />
          </>
        )}
        <div className="pipeline-pair pipeline-pair--date">
          <div>
            <label htmlFor={`date-${couple.token}`}>{wedding ? 'Wedding date' : 'Event date'}</label>
            <input
              id={`date-${couple.token}`}
              type="date"
              value={/^\d{4}-\d{2}-\d{2}$/.test(couple.date) ? couple.date : ''}
              onChange={(event) => {
                const date = event.target.value
                onChange({ ...couple, date })
                if (date) onSave({ date })
              }}
            />
          </div>
          <div>
            <label htmlFor={`guests-${couple.token}`}>Guest count</label>
            <input
              id={`guests-${couple.token}`}
              value={couple.guestCount}
              onChange={(event) => onChange({ ...couple, guestCount: event.target.value })}
              onBlur={(event) => onSave({ guestCount: event.target.value })}
            />
          </div>
        </div>
        <VenueField
          id={`venue-${couple.token}`}
          value={couple.venue}
          onChange={(venue) => onChange({ ...couple, venue })}
          onPick={onVenuePick}
        />
        <label htmlFor={`address-${couple.token}`}>Venue address</label>
        <input
          id={`address-${couple.token}`}
          value={couple.venueAddress}
          onChange={(event) => onChange({ ...couple, venueAddress: event.target.value })}
          onBlur={(event) => onSave({ venueAddress: event.target.value })}
        />
        <div className="pipeline-pair">
          <div>
            <label htmlFor={`start-${couple.token}`}>Start time</label>
            <input
              id={`start-${couple.token}`}
              value={couple.startTime}
              onChange={(event) => onChange({ ...couple, startTime: event.target.value })}
              onBlur={(event) => onSave({ startTime: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor={`length-${couple.token}`}>Length of service</label>
            <input
              id={`length-${couple.token}`}
              value={couple.length}
              onChange={(event) => onChange({ ...couple, length: event.target.value })}
              onBlur={(event) => onSave({ length: event.target.value })}
            />
          </div>
        </div>
        <label htmlFor={`lead-${couple.token}`}>Lead source</label>
        <LeadSourceSelect
          id={`lead-${couple.token}`}
          value={couple.leadSource}
          options={leadSources}
          onChange={(leadSource) => patch({ leadSource }, { leadSource })}
        />
        <LockDaysField couple={couple} onChange={onChange} onSave={onSave} />
        <p className="pipeline-note">Services booked</p>
        <div className="pipeline-service-toggles" role="group" aria-label="Services booked">
          {(
            [
              ['live', 'Live'],
              ['dj', 'DJ'],
              ['photobooth', 'Photo booth'],
            ] as const
          )
            .filter(([key]) => wedding || key !== 'dj')
            .map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={couple.services[key]}
                className={couple.services[key] ? 'is-on' : ''}
                onClick={() => onServices({ ...couple.services, [key]: !couple.services[key] })}
              >
                {label}
              </button>
            ))}
        </div>
        <p className="pipeline-note">Gig type: {gigTypeLabel(couple.gigType)}</p>
      </Section>

      <Section title="Booking details" tag="pipeline only" summary={bookingPaySummary(couple)} defaultOpen={startOpen}>
        <label htmlFor={`contract-${couple.token}`}>Contract link</label>
        <input
          id={`contract-${couple.token}`}
          type="url"
          inputMode="url"
          value={couple.contractLink}
          placeholder="https://"
          onChange={(event) => onChange({ ...couple, contractLink: event.target.value })}
          onBlur={(event) => onSave({ contractLink: event.target.value.trim() })}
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
          onChange={(event) => {
            const dateBooked = event.target.value
            onChange({ ...couple, dateBooked })
            onSave({ dateBooked })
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
              onChange={(event) => onChange({ ...couple, clientEmail: event.target.value })}
              onBlur={(event) => onSave({ clientEmail: event.target.value.trim() })}
            />
          </div>
          <div>
            <label htmlFor={`phone-${couple.token}`}>Client phone</label>
            <input
              id={`phone-${couple.token}`}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={couple.clientPhone}
              onChange={(event) => onChange({ ...couple, clientPhone: event.target.value })}
              onBlur={(event) => onSave({ clientPhone: event.target.value.trim() })}
            />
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
            const balance = balanceFromFees(totalFee, couple.retainer)
            onChange({ ...couple, totalFee, balance })
          }}
          onCommit={(totalFee) => {
            const balance = balanceFromFees(totalFee, couple.retainer)
            patch({ totalFee, balance }, { totalFee, balance })
          }}
        />
        <MoneyRow
          id={`retainer-${couple.token}`}
          label="Retainer"
          amount={couple.retainer}
          paid={couple.retainerPaid}
          onAmount={(retainer) => {
            const balance = balanceFromFees(couple.totalFee, retainer)
            onChange({ ...couple, retainer, balance })
          }}
          onCommit={(retainer) => {
            const balance = balanceFromFees(couple.totalFee, retainer)
            patch({ retainer, balance }, { retainer, balance })
          }}
          onPaid={(retainerPaid) => patch({ retainerPaid }, { retainerPaid })}
        />
        <MoneyRow
          id={`balance-${couple.token}`}
          label="Balance"
          amount={couple.balance}
          paid={couple.balancePaid}
          onAmount={(balance) => onChange({ ...couple, balance })}
          onCommit={(balance) => patch({ balance }, { balance })}
          onPaid={(balancePaid) => patch({ balancePaid }, { balancePaid })}
        />
        {otherPerformers.length > 0 && <p className="pipeline-note">Performers come from Your team.</p>}
        {otherPerformers.map(([name, row]) => (
            <div className="pipeline-pay" key={name}>
              <span>{name}</span>
              <input
                aria-label={`Pay for ${name}`}
                inputMode="decimal"
                value={row.pay}
                placeholder="Pay"
                onChange={(event) => {
                  const teamPay = { ...performers, [name]: { ...row, pay: event.target.value } }
                  onChange({ ...couple, teamPay })
                }}
                onBlur={(event) => {
                  const teamPay = { ...performers, [name]: { ...row, pay: event.target.value } }
                  onSave({ teamPay })
                }}
              />
              <Tick
                checked={row.added}
                label="Added to sheets"
                onChange={(added) => {
                  const teamPay = { ...performers, [name]: { ...row, added } }
                  patch({ teamPay }, { teamPay })
                }}
              />
              <Tick
                checked={row.paid}
                label="Paid"
                onChange={(paid) => {
                  const teamPay = { ...performers, [name]: { ...row, paid } }
                  patch({ teamPay }, { teamPay })
                }}
              />
            </div>
          ))}
        {couple.services.photobooth && (
          <div className="pipeline-pay">
            <input
              aria-label="Photo booth attendant"
              value={couple.attendant.name}
              placeholder="Attendant name"
              onChange={(event) => onChange({ ...couple, attendant: { ...couple.attendant, name: event.target.value } })}
              onBlur={(event) => onSave({ attendant: { ...couple.attendant, name: event.target.value } })}
            />
            <input
              aria-label="Attendant pay"
              inputMode="decimal"
              value={couple.attendant.pay}
              placeholder="Pay"
              onChange={(event) => onChange({ ...couple, attendant: { ...couple.attendant, pay: event.target.value } })}
              onBlur={(event) => onSave({ attendant: { ...couple.attendant, pay: event.target.value } })}
            />
            <Tick
              checked={couple.attendant.paid}
              label="Paid"
              onChange={(paid) => {
                const attendant = { ...couple.attendant, paid }
                patch({ attendant }, { attendant })
              }}
            />
          </div>
        )}
        {couple.leadSource === PSK_LEAD_SOURCE && (
          <div className="pipeline-pay">
            <span>PSK referral fee {referral ? moneyLabel(referral) : ''}</span>
            <Tick
              checked={couple.pskPaid}
              label="Paid"
              onChange={(pskPaid) => patch({ pskPaid }, { pskPaid })}
            />
          </div>
        )}
      </Section>

      <Section title="Your team" tag="shared with planner" summary={teamSummary(couple.team)} defaultOpen>
        <textarea
          rows={4}
          value={couple.team}
          onChange={(event) => onChange({ ...couple, team: event.target.value, teamPay: paysForTeam(event.target.value, couple.teamPay) })}
          onBlur={(event) => {
            const team = event.target.value
            const teamPay = paysForTeam(team, couple.teamPay)
            patch({ team, teamPay }, { team, teamPay })
          }}
        />
      </Section>

      <Section title="Private notes" tag="pipeline only" summary={writtenSummary(couple.privateNotes)} defaultOpen={false}>
        <textarea
          id={`private-${couple.token}`}
          aria-label="Private notes"
          rows={3}
          value={couple.privateNotes ?? ''}
          onChange={(event) => onChange({ ...couple, privateNotes: event.target.value })}
          onBlur={(event) => onSave({ privateNotes: event.target.value })}
        />
      </Section>

      <Section title="Additional Notes" tag="shared with planner" summary={writtenSummary(fields.Notes)} defaultOpen={false}>
        <textarea
          id={`shared-notes-${couple.token}`}
          aria-label="Additional Notes"
          rows={4}
          value={fields.Notes ?? ''}
          onChange={(event) => onChange({ ...couple, fields: { ...fields, Notes: event.target.value } })}
          onBlur={(event) => saveField('Notes', event.target.value)}
        />
      </Section>

      <Section title="Songs to learn" tag="shared with planner" summary={learnSongSummary(fields['Songs to learn'])} defaultOpen={false}>
        <textarea
          rows={4}
          value={fields['Songs to learn'] ?? ''}
          onChange={(event) => onChange({ ...couple, fields: { ...fields, 'Songs to learn': event.target.value } })}
          onBlur={(event) => saveField('Songs to learn', event.target.value)}
        />
      </Section>

      <Section title="Timeline" tag="shared with planner" summary={timelineSummary(fields)} defaultOpen={false}>
        {pdfNote && <p className="pipeline-note">{pdfNote}</p>}
        <textarea
          rows={6}
          value={fields.Timeline ?? ''}
          onChange={(event) => onChange({ ...couple, fields: { ...fields, Timeline: event.target.value } })}
          onBlur={(event) => saveField('Timeline', event.target.value)}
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
                onChange={(event) => onChange({ ...couple, boothStart: event.target.value })}
                onBlur={(event) => onSave({ boothStart: event.target.value })}
              />
            </div>
            <div>
              <label htmlFor={`booth-end-${couple.token}`}>
                End <span className="pipeline-tag">pipeline only</span>
              </label>
              <input
                id={`booth-end-${couple.token}`}
                value={couple.boothEnd}
                onChange={(event) => onChange({ ...couple, boothEnd: event.target.value })}
                onBlur={(event) => onSave({ boothEnd: event.target.value })}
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
      </Section>
      <Section title="Booking tasks" tag="pipeline only" summary={`${tasks.done}/${tasks.total}`} defaultOpen={startOpen}>
        <ul className="pipeline-tasks">
          {BOOKING_TASKS.map((task) => (
            <li key={task}>
              <Tick
                checked={savedTasks[task] === true}
                label={task}
                onChange={(on) => {
                  const bookingTasks = { ...savedTasks, [task]: on }
                  patch({ bookingTasks }, { bookingTasks })
                }}
              />
            </li>
          ))}
        </ul>
      </Section>
    </div>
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
  return (
    <span className="pipeline-tick" onClick={(event) => event.stopPropagation()} onPointerUp={(event) => event.stopPropagation()}>
      <input
        type="checkbox"
        checked={checked}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => onChange(event.target.checked)}
      />
      <button type="button" className="pipeline-tick__text" onClick={() => onChange(!checked)}>
        {label}
      </button>
    </span>
  )
}

function LockDaysField({
  couple,
  onChange,
  onSave,
}: {
  couple: PipelineCouple
  onChange: (next: PipelineCouple) => void
  onSave: (patch: NotebookPatch) => void
}) {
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
        onFocus={() => setDraft(neverSet ? fallback : unlocked ? '' : stored)}
        onChange={(event) => setDraft(event.target.value.replace(/[^\d]/g, ''))}
        onBlur={() => {
          const digits = (draft ?? shown).replace(/[^\d]/g, '')
          const next = digits === '' || digits === '0' ? '0' : String(Math.min(Number.parseInt(digits, 10), 365))
          setDraft(null)
          if (next === stored) return
          onChange({ ...couple, lockDays: next })
          onSave({ lockDays: next })
        }}
      />
      {unlocked && draft === null && <p className="pipeline-lock is-open">No lock</p>}
    </>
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
  onCommit: (value: string) => void
  onPaid?: (paid: boolean) => void
}) {
  return (
    <div className="pipeline-pay">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode="decimal"
        value={amount}
        onChange={(event) => onAmount(event.target.value)}
        onBlur={(event) => onCommit(event.target.value)}
      />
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
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}
