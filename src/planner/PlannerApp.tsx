import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { confirmStripeCheckout, isInvalidLink, loadPlanner, loadPlannerPhoto, plannerOpenedAsAdmin, saveErrorMessage, savePlanner, uploadFloorPlan, uploadTimelinePdf, type PlannerContract, type PlannerLoadSuccess, type PlannerPayment } from './api'
import { formatBalanceDueDate, resolvedBalanceDue } from './balanceDue'
import { plannerFirstPaintBookingStatus, plannerLoadCanPaint } from './loadReady'
import { plannerTeamLines, plannerTeamText } from './team'
import { contractIsSigned, contractStatusCopy } from './contract'
import { checkoutDue, firstPaymentConfirmationCopy, paymentStatusLabel, paymentSuccessCopy, paymentUnderwayCopy, plannerBasicsStatus, plannerBasicsStatusTone } from './checkout'
import { plannerPaymentWithSync, rememberCheckoutPayment, rememberConfirmedPayment } from './paymentSync'
import { payPageHref } from './config'
import { plannerOnlinePayVisible } from './paymentsEnabled'
import { cachedPhotoIsCurrent, deleteCachedPhoto, photoKeyFromSource, readCachedPhoto, writeCachedPhoto } from '../photoCache'
import { plannerHasLocalEdits, preservePlannerEdits } from './preserveEdits'
import ParentDanceList from './ParentDanceList'
import {
  EXTRA_PARENT_DANCES,
  HAVING_PARENT_DANCES,
  PARENT_DANCE_FATHER,
  PARENT_DANCE_MOTHER,
  PARENT_DANCE_YES,
  blankParentDance,
  parseExtraParentDances,
  serializeExtraParentDances,
} from './parentDances'
import {
  DANCE_LENGTH,
  DANCE_PERFORMANCE,
  YES_NO_OPTIONS,
  ceremonyStyleOptions,
  ceremonyStyleValue,
  isCeremonyStyleKey,
  joinCeremonyPerformance,
  ceremonyPerformance,
  applyDjCeremonyStyleLabels,
  applyDanceLengthAnswers,
  applyLiveOnlyPreCeremony,
  COLLAPSED_SECTIONS_FIELD,
  ALL_SERVICES,
  BOOKED_FIELD,
  COUPLE_PHOTO_FIELD,
  EMPTY_BASICS,
  cocktailMusicChoices,
  fieldsForSave,
  plannerFieldKeys,
  resolveBasics,
  servicesFromPreview,
  TIMELINE_PREFILL,
  stripOldTimelineHeader,
  visibleSections,
  usesDjOnlyTemplate,
  usesLiveOnlyTemplate,
  applyDoNotPlayFields,
  hidesSongCount,
  plannerProgressCount,
  progressTone,
  sectionProgress,
  songListStat,
  DJ_POWER_OPTION,
  LIVE_POWER_OPTION,
  MUSICIAN_POWER_OPTION,
  neutralizeField,
  applyRemovedSections,
  MANAGED_SECTION_IDS,
  REMOVED_SECTIONS_FIELD,
  parseRemovedSections,
  removedSectionEntries,
  serializeRemovedSections,
  subsectionId,
  INTRODUCTION_NO_MUSIC,
  PROCESSIONALS,
  SECTION_RENAMES,
  applyLegacyPlannerAnswers,
  parseSectionRenames,
  processionalId,
  processionalTitle,
  parentDanceFormatOptions,
  WEDDING_WEBSITE_FIELD,
  type BookedServices,
  type PlannerBasics,
  type PlannerField,
  type PlannerSection,
} from './fields'
import {
  coerceFields,
  emptyFields,
  fieldsEqual,
  formatDance,
  formatCoupleDate,
  formatSavedAt,
  formatSavedAtShort,
  isIsoDate,
  lockoutDate,
  choiceGroupIsLong,
  normalizePlannerTimes,
  parseDanceFormat,
  plannerLocked,
  toIsoDate,
} from './format'
import CheckAll from './CheckAll'
import IntroSongs from './IntroSongs'
import { PERFORMANCE_OPTIONS, applyPreCeremonyMusicTypeLabel } from './liveDj'
import { SONG_FIELD_SUGGESTIONS, suggestionBrowseTitle, suggestionIds, suggestionPlaylists, suggestedSongs, useSuggestionLists } from './suggestions'
import { clearPlannerDraft, restorePlannerDraft, writePlannerDraft } from './draft'
import { clearPlannerCache, readPlannerCache, updatePlannerCacheFields, writePlannerCache } from './loadCache'
import ChoiceWithOther from './ChoiceWithOther'
import CocktailSongs from './CocktailSongs'
import CouplePhoto from './CouplePhoto'
import PhotoBoothPanel from './PhotoBoothPanel'
import { useSongCatalog } from '../lib/songCatalog'
import {
  isLivePerformance,
  LIVE_SONG_CONTROLS,
  liveSongSwitched,
  LIVE_SONG_PICKER_TITLE,
  LIVE_SONG_REMOVE,
  LIVE_SONG_REMOVED,
  resolveLiveSong,
  SONG_LIVE_CONTROL,
  type LiveSongResolution,
} from './repertoire'
import SongField from './SongField'
import WelcomeInfo from './WelcomeInfo'
import VenueFaq from './VenueFaq'
import { plannerShowsVenueFaq } from './venueFaq'
import { weddingWebsiteHref } from './weddingWebsite'
import { LearnLiveProvider } from './LearnLiveOffer'
import { type LearnLivePick } from './learnLiveContext'
import { LEARN_LIVE_FIELD, LEARN_LIVE_LIMIT, learnRequestsClosed, parseLearnLive, requestForMoment, serializeLearnLive, syncLearnLiveNotes } from './learnLive'
import { collapsedCeremonySongs, collapsedSubsectionSongs } from './songLine'
import { EVENT_MUSIC_POLICY, LIVE_SONG_LIST_URL } from './eventPlanner'
import { isWeddingGig, type GigType } from './gigType'
import { plannerFixture } from './fixtures'

const SECTION_FOLD: Record<string, string> = {
  'Having a first dance': 'First dance section',
  'Having a father-daughter dance': 'Father-daughter section',
  'Having a mother-son dance': 'Mother-son section',
  'Private last dance wanted': 'Private last dance section',
  'Introductions happening': 'Introductions section',
}
import './planner.css'
import PullToRefresh from '../PullToRefresh'
import ThemeToggle from '../lib/ThemeToggle'
import { usePullToRefresh, useStandalone } from '../standalone'

const LINK_MESSAGE = "This planner link doesn't look right, please check the link Anders sent you."

type Status =
  | { kind: 'loading' }
  | { kind: 'invalid' }
  | { kind: 'unavailable' }
  | { kind: 'ready' }

const SECTION_NOTE_FIELD: Record<string, string> = {
  'Cocktail hour songs': 'Cocktail hour vibe',
  'Dinner songs': 'Dinner music notes',
  'Reception music songs': 'Reception music notes',
  'Open dancing songs': 'DJ music requests',
}

/** Dance-floor and do-not-play lists stay on Apple Music. There is no Live switch. */
const APPLE_MUSIC_SONG_FIELDS = new Set(['Open dancing songs', 'Do not play songs'])

/** Apple Music by default. A Live switch appears only when live music is booked. */
const LIVE_SWITCH_SONG_FIELDS = new Set([
  'Slow dance songs',
  'Last song of the night with guests',
  'Private last dance',
])

function songListMode(key: string, answers: Record<string, string>): 'live' | 'dj' | 'mix' {
  if (APPLE_MUSIC_SONG_FIELDS.has(key)) return 'dj'
  if (LIVE_SWITCH_SONG_FIELDS.has(key)) return 'mix'
  const source =
    key === 'Cocktail hour songs'
      ? answers['Cocktail hour music type']
      : key === 'Dinner songs'
        ? answers['Dinner music type']
        : ''
  const text = (source ?? '').trim().toLowerCase()
  if (!text || text.includes('mixture')) return 'mix'
  if (text.startsWith('live')) return 'live'
  return 'dj'
}

function repertoireOnlyFor(
  key: string,
  gigType: GigType,
  services: BookedServices,
  answers: Record<string, string>,
): boolean {
  if (APPLE_MUSIC_SONG_FIELDS.has(key) || LIVE_SWITCH_SONG_FIELDS.has(key)) return false
  if (!isWeddingGig(gigType) || usesLiveOnlyTemplate(services)) return true
  const control = SONG_LIVE_CONTROL[key]
  return Boolean(control) && isLivePerformance(answers[control] ?? '')
}

function pickerModeFor(
  key: string,
  gigType: GigType,
  services: BookedServices,
  answers: Record<string, string>,
): 'live' | 'dj' | 'mix' {
  if (APPLE_MUSIC_SONG_FIELDS.has(key)) return 'dj'
  if (LIVE_SWITCH_SONG_FIELDS.has(key)) return services.live ? 'mix' : 'dj'
  if (!isWeddingGig(gigType) || usesLiveOnlyTemplate(services)) return 'live'
  if (usesDjOnlyTemplate(services)) return 'dj'
  return songListMode(key, answers)
}

function sectionSlug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function hashTarget(hash: string): { id: string; anchor: string } {
  const raw = decodeURIComponent(hash.replace(/^#/, ''))
  const cut = raw.indexOf('/')
  if (cut === -1) return { id: raw, anchor: '' }
  return { id: raw.slice(0, cut), anchor: raw.slice(cut + 1) }
}

function receptionGroups(section: PlannerSection): Array<{ title: string; anchor: string; fields: PlannerField[] }> {
  const groups: Array<{ title: string; anchor: string; fields: PlannerField[] }> = []
  const seen = new Map<string, { title: string; anchor: string; fields: PlannerField[] }>()
  let current: { title: string; anchor: string; fields: PlannerField[] } | null = null
  let pending: PlannerField[] = []
  for (const field of section.fields) {
    if (field.heading) {
      const anchor = `sub-${sectionSlug(field.heading)}`
      const existing = seen.get(anchor)
      if (existing) current = existing
      else {
        current = { title: field.heading, anchor, fields: [] }
        seen.set(anchor, current)
        groups.push(current)
      }
      if (pending.length > 0) {
        current.fields.push(...pending)
        pending = []
      }
    }
    if (current) current.fields.push(field)
    else pending.push(field)
  }
  return groups
}

function sectionStatusLabel(
  tally: { omit?: boolean; percent: number },
  songs: { count: number; limit: number } | null,
  title: string,
): string | null {
  if (tally.omit) return null
  const percent = `${tally.percent}%`
  if (!songs || hidesSongCount(title)) return percent
  return `${songs.count}/${songs.limit} songs · ${percent}`
}

function SectionMenu({ sections }: { sections: PlannerSection[] }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="planner-menu">
      <button
        type="button"
        className="planner-menu__button"
        aria-expanded={open}
        aria-label="Jump to a section"
        disabled={sections.length === 0}
        onClick={() => setOpen((current) => !current)}
      >
        <span />
        <span />
        <span />
      </button>
      {open && sections.length > 0 && (
        <div className="planner-menu__list">
          {sections.map((section) => {
            const children =
              section.id === 'reception'
                ? section.fields.flatMap((field) =>
                    field.heading ? [{ id: `sub-${sectionSlug(field.heading)}`, title: field.heading }] : [],
                  )
                : []
            const seen = new Set<string>()
            return (
              <div key={section.id}>
                {section.id === 'reception' ? (
                  <span>{section.title}</span>
                ) : (
                  <a href={`#${section.id}`} onClick={() => setOpen(false)}>
                    {section.title}
                  </a>
                )}
                {children.map((child) => {
                  if (seen.has(child.id)) return null
                  seen.add(child.id)
                  return (
                    <a
                      key={child.id}
                      className="is-nested"
                      href={`#${section.id}/${child.id}`}
                      onClick={() => setOpen(false)}
                    >
                      {child.title}
                    </a>
                  )
                })}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function servicesBooked(services: BookedServices): string {
  return [services.live ? 'Live music' : '', services.dj ? 'DJ' : '', services.photobooth ? 'Photo booth' : '']
    .filter(Boolean)
    .join(', ')
}

function paymentMoney(value: string): string {
  const raw = value.trim()
  if (!raw) return ''
  const parsed = Number(raw.replace(/[$,]/g, ''))
  if (!Number.isFinite(parsed)) return raw
  return parsed.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

function BasicsCard({
  basics,
  services,
  status,
  eventDate,
  lockOverride,
  lockDays,
  payment,
  contract,
  token,
  fixture = false,
  nameLabel = 'Names',
  adminEditing = false,
  plannerPaymentsEnabled = false,
}: {
  basics: PlannerBasics
  services: BookedServices
  status: string
  eventDate: string
  lockOverride: string
  lockDays: number
  payment: PlannerPayment | null
  contract: PlannerContract | null
  token: string
  fixture?: boolean
  nameLabel?: string
  adminEditing?: boolean
  plannerPaymentsEnabled?: boolean
}) {
  const facingStatus = plannerBasicsStatus(status, payment) || (status ? '' : 'Checking…')
  const rows = [
    { label: nameLabel, value: basics.names },
    { label: 'Event type', value: basics.eventType },
    { label: 'Event date', value: basics.date.trim() ? formatCoupleDate(basics.date) : '' },
    { label: 'Venue', value: basics.venue },
    { label: 'Venue address', value: basics.venueAddress },
    { label: 'Start time', value: basics.startTime },
    { label: 'Length of service', value: basics.length },
    { label: 'Guest count', value: basics.guestCount },
    { label: 'Services booked', value: servicesBooked(services) },
    { label: 'Status', value: facingStatus, tone: plannerBasicsStatusTone(facingStatus) },
    {
      label: 'Lockout',
      value: lockDays <= 0
        ? 'No lock'
        : lockoutDate(eventDate, lockDays)
          ? `${formatCoupleDate(lockoutDate(eventDate, lockDays))} · ${
              plannerLocked(eventDate, undefined, lockOverride, lockDays)
                ? adminEditing
                  ? '🔒 Locked for the couple · you can edit'
                  : '🔒 Locked'
                : '🔓 Unlocked'
            }`
          : '',
    },
  ].filter((row) => row.value.trim() !== '')
  const total = paymentMoney(payment?.total ?? '')
  const retainer = paymentMoney(payment?.retainer ?? '')
  const balance = paymentMoney(payment?.balance ?? '')
  const due = payment
    ? formatBalanceDueDate(resolvedBalanceDue(payment.balanceDueDate, basics.date || eventDate, basics.eventType))
    : ''
  const payments = [
    total ? { label: 'Total amount', value: total } : null,
    retainer ? { label: 'Retainer', value: retainer } : null,
    retainer ? { label: 'Retainer paid', value: paymentStatusLabel(payment?.retainerPaid, payment?.retainerPending) } : null,
    balance ? { label: 'Balance due', value: balance } : null,
    balance ? { label: 'Balance paid', value: paymentStatusLabel(payment?.balancePaid, payment?.balancePending) } : null,
    due ? { label: 'Balance due date', value: due } : null,
  ].filter((row): row is { label: string; value: string } => row !== null)
  const showOnlinePay = plannerOnlinePayVisible(token, plannerPaymentsEnabled)
  const dueCheckout = showOnlinePay
    ? checkoutDue({
        signed: contractIsSigned(contract),
        retainer: payment?.retainer ?? '',
        retainerPaid: payment?.retainerPaid === true,
        retainerPending: payment?.retainerPending === true,
        balance: payment?.balance ?? '',
        balancePaid: payment?.balancePaid === true,
        balancePending: payment?.balancePending === true,
      })
    : null
  const underwayKind = !showOnlinePay
    ? null
    : payment?.retainerPending && !payment.retainerPaid
      ? 'retainer'
      : payment?.retainerPaid && payment.balancePending && !payment.balancePaid
        ? 'balance'
        : null

  const payHref = dueCheckout
    ? payPageHref({
        token,
        fixture: fixture ? new URLSearchParams(window.location.search).get('fixture') || 'wedding' : '',
        due: fixture && dueCheckout.kind === 'retainer' ? 'retainer' : undefined,
        kind: dueCheckout.kind,
      })
    : ''

  return (
    <div className="planner-basics">
      {rows.length > 0 && (
        <dl>
          {rows.map((row) => (
            <div className="planner-basics__row" key={row.label}>
              <dt>{row.label}</dt>
              <dd className={row.tone ? `is-${row.tone}` : undefined}>{row.value.trim()}</dd>
            </div>
          ))}
        </dl>
      )}
      {payments.length > 0 && (
        <dl>
          {payments.map((row) => (
            <div className="planner-basics__row" key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {contract && (
      <div className="planner-contract">
        <h3>Contract</h3>
        <p>
          {contractStatusCopy(contract.status)}
          {contract.link ? (
            <>
              {' · '}
              <a href={contract.link} target="_blank" rel="noopener noreferrer">
                Open
              </a>
            </>
          ) : null}
        </p>
      </div>
      )}
      {underwayKind && (
        <div className="planner-pay">
          <h3>{underwayKind === 'balance' ? 'Remaining balance' : 'Retainer'}</h3>
          <p className="planner-pay__underway" role="status">
            {paymentUnderwayCopy(underwayKind)}
          </p>
        </div>
      )}
      {dueCheckout && (
        <div className="planner-pay">
          <h3>{dueCheckout.kind === 'balance' ? 'Remaining balance' : 'Retainer'}</h3>
          <p className="planner-pay__lead">
            {dueCheckout.kind === 'balance'
              ? 'Pay the remaining balance on the payment page. ACH is 1% off, or pay by card or Apple Pay.'
              : 'Pay the retainer on the payment page. ACH is 1% off, or pay by card or Apple Pay.'}
          </p>
          <a className="planner-pay__link" href={payHref}>
            {dueCheckout.kind === 'balance' ? 'Pay remaining balance' : 'Pay retainer'}
          </a>
        </div>
      )}
      <p className="planner-basics__note">Need to change something here? Just let Anders know.</p>
    </div>
  )
}

function tokenFromLocation(): string {
  return new URLSearchParams(window.location.search).get('c')?.trim() ?? ''
}

function choiceAlreadyOn(event: KeyboardEvent<HTMLInputElement>, selected: boolean): boolean {
  if (!selected || (event.key !== ' ' && event.key !== 'Enter')) return false
  event.preventDefault()
  return true
}

function ChoiceGroup({
  name,
  legend,
  options,
  value,
  onChange,
  stack = false,
}: {
  name: string
  legend: string
  options: readonly string[]
  value: string
  onChange: (next: string) => void
  stack?: boolean
}) {
  const long = choiceGroupIsLong(options)
  const inline = !stack && !long && options.every((option) => option.trim().length <= 12)
  return (
    <fieldset
      className={`planner-choices${stack || !inline ? ' planner-choices--stack' : ' planner-choices--inline'}${long ? ' planner-choices--long' : ''}`}
    >
      <legend>{legend}</legend>
      <div className="planner-choices__row" role="radiogroup" aria-label={legend}>
        {options.map((option) => {
          const selected = value === option
          return (
            <label key={option} className={selected ? 'is-selected' : undefined}>
              <input
                type="radio"
                name={name}
                value={option}
                checked={selected}
                onChange={() => {
                  if (!selected) onChange(option)
                }}
                onClick={() => {
                  if (selected) onChange('')
                }}
                onKeyDown={(event) => {
                  if (choiceAlreadyOn(event, selected)) onChange('')
                }}
              />
              <span>{option}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

function choicesWithSaved(options: readonly string[], value: string): string[] {
  const saved = value.trim()
  if (!saved) return [...options]
  const known = options.some((option) => option.toLowerCase() === saved.toLowerCase())
  return known ? [...options] : [saved, ...options]
}

function FieldControl({
  field,
  value,
  services,
  token,
  repertoireOnly = false,
  pickerMode = 'dj',
  sectionNote = '',
  sampleTimeline = true,
  noIntroMusic = false,
  onToggleNoMusic,
  onLeaveScreen,
  onChange,
}: {
  field: PlannerField
  value: string
  services: BookedServices
  token: string
  repertoireOnly?: boolean
  pickerMode?: 'live' | 'dj' | 'mix'
  sectionNote?: string
  sampleTimeline?: boolean
  noIntroMusic?: boolean
  onToggleNoMusic?: () => void
  onLeaveScreen?: () => void
  onChange: (next: string) => void
}) {
  const id = `field-${field.key.replace(/[^a-z0-9]+/gi, '-')}`
  const suggestions =
    field.key === 'Cocktail hour songs' || field.key === 'Dinner songs'
      ? undefined
      : (field.suggestions ?? SONG_FIELD_SUGGESTIONS[field.key])

  if (field.key === EXTRA_PARENT_DANCES) {
    return <ParentDanceList value={value} formats={parentDanceFormatOptions(services)} onChange={onChange} />
  }

  if (field.key === SECTION_RENAMES || field.key === INTRODUCTION_NO_MUSIC) return null

  if (field.kind === 'style' || field.kind === 'yesno') {
    const ceremony = field.kind === 'style' && isCeremonyStyleKey(field.key)
    const perf = ceremony ? ceremonyPerformance(value) : { style: value, length: '' }
    const answer = field.kind === 'style' ? ceremonyStyleValue(field.key, perf.style, services) : value
    const base = field.options ?? (field.kind === 'yesno' ? YES_NO_OPTIONS : ceremonyStyleOptions(field.key, services))
    const options = field.key === 'Internet access' || field.key === HAVING_PARENT_DANCES ? [...base] : choicesWithSaved(base, answer)
    const selected = options.find((option) => option.toLowerCase() === answer.trim().toLowerCase()) ?? ''
    const legacy =
      (field.key === 'Internet access' || field.key === HAVING_PARENT_DANCES) && value.trim() && !selected
        ? value.trim()
        : ''
    return (
      <div>
        <ChoiceGroup
          name={id}
          legend={field.label}
          options={options}
          value={selected}
          stack={field.stack}
          onChange={(next) => onChange(ceremony ? joinCeremonyPerformance(next, perf.length) : next)}
        />
        {ceremony && (
          <ChoiceGroup
            name={`${id}-length`}
            legend="Full or shortened"
            options={DANCE_LENGTH}
            value={perf.length}
            onChange={(length) => onChange(joinCeremonyPerformance(selected || perf.style, length))}
          />
        )}
        {legacy && <p className="planner-legacy">Saved answer: {legacy}</p>}
      </div>
    )
  }

  if (field.kind === 'checks') {
    return (
      <CheckAll
        name={id}
        legend={field.label}
        options={field.options ?? []}
        value={value}
        help={field.help}
        allowOther={field.allowOther !== false}
        onChange={onChange}
      />
    )
  }

  if (field.kind === 'songlist' || field.kind === 'cocktail-songs') {
    return (
      <CocktailSongs
        label={field.label}
        value={value}
        onChange={onChange}
        maxSongs={field.maxSongs}
        maxMustPlays={field.maxMustPlays}
        picker={field.picker}
        pickerKey={field.key}
        screenTitle={field.screenTitle}
        playlists={suggestionPlaylists(suggestions)}
        allowImport={
          field.key === 'Cocktail hour songs' ||
          field.key === 'Dinner songs' ||
          field.key === 'Open dancing songs' ||
          field.key === 'Do not play songs' ||
          suggestionIds(suggestions).some((listId) => listId === 'cocktail-dinner' || listId === 'open-dancing')
        }
        token={token}
        pickerMode={pickerMode}
        repertoireOnly={repertoireOnly}
        sectionNote={sectionNote}
        allowNotes={field.key !== 'Do not play songs'}
        onLeaveScreen={onLeaveScreen}
      />
    )
  }

  if (field.kind === 'intro-songs') {
    return (
      <IntroSongs
        label={field.label}
        value={value}
        onChange={onChange}
        suggestions={suggestedSongs(suggestions)}
        noMusic={noIntroMusic}
        onToggleNoMusic={onToggleNoMusic}
        onLeaveScreen={onLeaveScreen}
      />
    )
  }

  if (field.kind === 'fold') {
    if (value.trim().toLowerCase() !== 'removed') return null
    return (
      <p className="planner-folded">
        {field.foldLabel ?? field.label} - not having one.{' '}
        <button type="button" onClick={() => onChange('')}>
          Undo
        </button>
      </p>
    )
  }

  if (field.kind === 'check') {
    const checked = value.trim().toLowerCase() === 'yes'
    return (
      <label className="planner-check">
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked ? 'Yes' : '')} />
        <span>{field.label}</span>
      </label>
    )
  }

  if (field.kind === 'choice-other') {
    const options = field.options ?? []
    const choiceValue =
      options.includes(DJ_POWER_OPTION) && value.trim() === MUSICIAN_POWER_OPTION
        ? DJ_POWER_OPTION
        : options.includes(LIVE_POWER_OPTION) && value.trim() === MUSICIAN_POWER_OPTION
          ? LIVE_POWER_OPTION
          : value
    return (
      <ChoiceWithOther
        name={id}
        legend={field.label}
        options={options}
        value={choiceValue}
        help={field.help}
        onChange={onChange}
      />
    )
  }

  if (field.kind === 'floorplan') return null

  if (field.kind === 'dance') {
    const parsed = parseDanceFormat(value)
    const performanceLegend = 'Performance style'
    const repeatedLabel = field.label.trim().toLowerCase() === performanceLegend.toLowerCase()
    const hideLength = field.key === 'Last song format' || field.key === 'Private last dance format'
    return (
      <div className="planner-dance">
        {!repeatedLabel && (
          <p className="planner-dance__label" id={`${id}-label`}>
            {field.label}
          </p>
        )}
        <ChoiceGroup
          name={`${id}-performance`}
          legend={performanceLegend}
          options={DANCE_PERFORMANCE}
          value={parsed.performance}
          onChange={(performance) => onChange(formatDance(performance, parsed.length))}
        />
        {!hideLength && (
          <ChoiceGroup
            name={`${id}-length`}
            legend="Length"
            options={DANCE_LENGTH}
            value={parsed.length}
            onChange={(length) => onChange(formatDance(parsed.performance, length))}
          />
        )}
      </div>
    )
  }

  if (field.kind === 'rating') {
    const scores = Array.from({ length: 10 }, (_, index) => String(index + 1))
    return (
      <div className="planner-rating">
        <p className="planner-dance__label" id={`${id}-label`}>
          {field.label}
        </p>
        <div className="planner-rating__row" role="radiogroup" aria-labelledby={`${id}-label`}>
          {scores.map((score) => {
            const selected = value === score
            return (
              <button
                key={score}
                type="button"
                className={selected ? 'is-selected' : undefined}
                aria-pressed={selected}
                onClick={() => onChange(selected ? '' : score)}
              >
                {score}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  if (field.kind === 'date') {
    const iso = toIsoDate(value)
    const showRaw = value.trim() !== '' && !isIsoDate(value)
    return (
      <label className="planner-field" htmlFor={id}>
        <span>{field.label}</span>
        <input
          id={id}
          type="date"
          value={iso ?? ''}
          onChange={(event) => {
            const next = event.target.value
            if (!next && !isIsoDate(value)) return
            onChange(next)
          }}
        />
        {showRaw && (
          <p className="planner-date-raw">
            Saved value: {value}. It stays as written until you pick a date.
          </p>
        )}
      </label>
    )
  }

  if (field.song) {
    return (
      <SongField
        id={id}
        label={field.label}
        help={field.help}
        hideLabel={field.hideLabel}
        onLeaveScreen={onLeaveScreen}
        suggestions={repertoireOnly ? [] : suggestedSongs(suggestions)}
        suggestionTitle={repertoireOnly ? undefined : suggestionBrowseTitle(suggestions)}
        repertoireOnly={repertoireOnly}
        liveSwitch={services.live && LIVE_SWITCH_SONG_FIELDS.has(field.key)}
        momentKey={field.key}
        value={value}
        multiline={field.song === 'list'}
        placeholder={field.placeholder}
          rows={field.rows ?? (field.key === 'Notes' || field.key === 'Timeline' ? 6 : 4)}
        onChange={onChange}
      />
    )
  }

  if (field.kind === 'textarea') {
    return (
      <label className="planner-field" htmlFor={id}>
        <span className={field.hideLabel ? 'sr-only' : undefined}>
          {field.key === 'Timeline' && sampleTimeline ? (
            <>
              Timeline
              <span className="planner-field__aside"> — sample timeline below, edit as needed</span>
            </>
          ) : (
            field.label
          )}
        </span>
        {field.help && <p className="planner-field__help">{field.help}</p>}
        <textarea
          id={id}
          rows={
            field.rows ??
            (field.key === 'Timeline'
              ? 12
              : field.key === 'Cocktail hour timing notes'
                ? 3
                : field.key === 'Notes' || field.key === 'Basic notes' || field.key === 'Cocktail hour vibe'
                  ? 6
                  : 4)
          }
          value={value}
          placeholder={field.placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    )
  }

  const websiteHref = field.key === WEDDING_WEBSITE_FIELD ? weddingWebsiteHref(value) : null
  return (
    <div>
      <label className="planner-field" htmlFor={id}>
        {!field.hideLabel && <span>{field.label}</span>}
        {field.help && <p className="planner-field__help">{field.help}</p>}
        <input
          id={id}
          type="text"
          value={value}
          placeholder={field.placeholder}
          aria-label={field.hideLabel ? field.label : undefined}
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      {websiteHref && (
        <p className="planner-website-link">
          <a href={websiteHref} target="_blank" rel="noopener noreferrer">
            Open wedding website
          </a>
        </p>
      )}
    </div>
  )
}

function plannerView(result: PlannerLoadSuccess, preview: BookedServices | null) {
  const next = coerceFields(plannerFieldKeys, result.fields)
  const timelineEmpty = next.Timeline.trim() === ''
  const weddingPlan = (result.gigType ?? 'Wedding') === 'Wedding'
  next.Timeline = timelineEmpty && weddingPlan ? TIMELINE_PREFILL : stripOldTimelineHeader(next.Timeline)
  const services = preview ?? result.services
  const musicChoices = cocktailMusicChoices(services)
  if (musicChoices.length === 1) next['Cocktail hour music type'] = musicChoices[0]
  const fields = applyLegacyPlannerAnswers(applyDoNotPlayFields(
    normalizePlannerTimes(
      applyDanceLengthAnswers(
        applyLiveOnlyPreCeremony(
          applyPreCeremonyMusicTypeLabel(applyDjCeremonyStyleLabels(next, services), services),
          services,
        ),
        services,
      ),
    ),
  ))
  const photo = result.fields[COUPLE_PHOTO_FIELD]
  return {
    fields,
    timelineEmpty,
    services,
    basics: (() => {
      const basics = resolveBasics(result.basics, result.fields, result.couple, result.gigType)
      const team = plannerTeamText({
        team: result.team,
        booked: basics.booked,
        fieldBooked: typeof result.fields[BOOKED_FIELD] === 'string' ? String(result.fields[BOOKED_FIELD]) : '',
      })
      return { ...basics, booked: team }
    })(),
    couplePhoto: typeof photo === 'string' ? photo.trim() : '',
    couplePhotoUrl: result.photo?.dataUrl ?? null,
    floorPlan: result.floorPlan,
    timelinePdf: result.timelinePdf,
    genderNeutral: result.genderNeutral,
    bookingStatus:
      result.bookingStatus === 'Completed'
        ? 'Completed'
        : plannerFirstPaintBookingStatus(result) || result.bookingStatus,
    lockOverride: result.lockOverride,
    gigType: result.gigType ?? 'Wedding',
    lockDays: result.lockDays ?? (result.gigType === 'Party' || result.gigType === 'Corporate' ? 3 : 7),
    lastUpdated: result.lastUpdated,
    payment: result.payment ?? null,
    contract: result.contract ?? null,
    plannerPaymentsEnabled: result.plannerPaymentsEnabled === true,
  }
}

export default function PlannerApp() {
  useSongCatalog()
  const token = useMemo(() => tokenFromLocation(), [])
  const fixtureKind = useMemo(() => {
    const value = new URLSearchParams(window.location.search).get('fixture')
    return value === 'wedding' || value === 'party' || value === 'corporate' ? value : ''
  }, [])
  const holdLoading = useMemo(() => {
    return Boolean(fixtureKind) && new URLSearchParams(window.location.search).get('loading') === '1'
  }, [fixtureKind])
  const previewServices = useMemo(() => servicesFromPreview(window.location.search), [])
  const cachedLoad = useMemo(() => {
    if (holdLoading) return null
    if (fixtureKind) return plannerFixture(fixtureKind)
    const cached = token ? readPlannerCache(token) : null
    return cached && plannerLoadCanPaint(cached) ? cached : null
  }, [fixtureKind, holdLoading, token])
  const cachedView = useMemo(() => (cachedLoad ? plannerView(cachedLoad, previewServices) : null), [cachedLoad, previewServices])
  const adminEditing = useMemo(() => plannerOpenedAsAdmin(), [])
  const openingDraft = useMemo(() => {
    const base = cachedView?.fields ?? emptyFields(plannerFieldKeys)
    if (!token || !cachedView) return { fields: base, restored: false, discarded: false }
    const coupleLocked = plannerLocked(cachedView.basics.date, undefined, cachedView.lockOverride, cachedView.lockDays) && !adminEditing
    return restorePlannerDraft(token, base, String(cachedView.lastUpdated ?? ''), coupleLocked)
  }, [adminEditing, cachedView, token])
  const [status, setStatus] = useState<Status>({
    kind: holdLoading ? 'loading' : fixtureKind || cachedView ? 'ready' : token ? 'loading' : 'invalid',
  })
  const [copy, setCopy] = useState<'updating' | 'live' | 'offline'>(() => {
    const params = new URLSearchParams(window.location.search)
    if (fixtureKind && params.get('offline') === '1') return 'offline'
    if (fixtureKind && params.get('updating') === '1') return 'updating'
    return fixtureKind || holdLoading || !cachedView ? 'live' : 'updating'
  })
  const [services, setServices] = useState<BookedServices>(cachedView?.services ?? previewServices ?? ALL_SERVICES)
  const [genderNeutral, setGenderNeutral] = useState(cachedView?.genderNeutral ?? false)
  const [bookingStatus, setBookingStatus] = useState(cachedView?.bookingStatus ?? '')
  const [lockOverride, setLockOverride] = useState<'' | 'Unlocked'>(cachedView?.lockOverride ?? '')
  const [gigType, setGigType] = useState<GigType>(cachedView?.gigType ?? 'Wedding')
  const [lockDays, setLockDays] = useState(cachedView?.lockDays ?? 7)
  const [songNotices, setSongNotices] = useState<Record<string, { kind: 'text'; text: string } | { kind: 'picker'; options: string[] }>>({})
  const [basics, setBasics] = useState<PlannerBasics>(cachedView?.basics ?? EMPTY_BASICS)
  const [payment, setPayment] = useState<PlannerPayment | null>(() =>
    fixtureKind ? (cachedView?.payment ?? null) : plannerPaymentWithSync(token, cachedView?.payment ?? null),
  )
  const [contract, setContract] = useState<PlannerContract | null>(cachedView?.contract ?? null)
  const [plannerPaymentsEnabled, setPlannerPaymentsEnabled] = useState(cachedView?.plannerPaymentsEnabled === true)
  const paymentReturn = (() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('payment') !== 'success') return null
    return {
      kind: params.get('kind') === 'balance' ? 'balance' : 'retainer',
      method: params.get('method') === 'ach' ? 'ach' : 'card',
    }
  })()
  const [fields, setFields] = useState<Record<string, string>>(openingDraft.fields)
  const [savedFields, setSavedFields] = useState<Record<string, string>>(() => cachedView?.fields ?? emptyFields(plannerFieldKeys))
  const [draftNote, setDraftNote] = useState(openingDraft.restored)
  const [couplePhoto, setCouplePhoto] = useState(cachedView?.couplePhoto ?? '')
  const [couplePhotoUrl, setCouplePhotoUrl] = useState<string | null>(cachedView?.couplePhotoUrl ?? null)
  const [floorPlan, setFloorPlan] = useState<{ name: string; url: string } | null>(cachedView?.floorPlan ?? null)
  const [floorPlanMessage, setFloorPlanMessage] = useState('')
  const [uploadingFloorPlan, setUploadingFloorPlan] = useState(false)
  const [timelinePdf, setTimelinePdf] = useState<{ name: string; url: string } | null>(cachedView?.timelinePdf ?? null)
  const [timelineMessage, setTimelineMessage] = useState('')
  const [uploadingTimeline, setUploadingTimeline] = useState(false)
  const timelineWasEmpty = useRef(cachedView?.timelineEmpty ?? false)
  const fieldsRef = useRef(fields)
  const savedRef = useRef(savedFields)
  const copyRef = useRef(copy)
  const saveBarRef = useRef<HTMLDivElement>(null)
  const [lastUpdated, setLastUpdated] = useState<string | number | undefined>(cachedView?.lastUpdated)
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [saveFailed, setSaveFailed] = useState(false)

  useLayoutEffect(() => {
    const bar = saveBarRef.current
    if (!bar || status.kind !== 'ready') return
    const apply = () => {
      const height = Math.ceil(bar.getBoundingClientRect().height)
      const clearance = height + 12
      document.documentElement.style.setProperty('--planner-savebar-height', `${height}px`)
      document.documentElement.style.setProperty('--planner-savebar-clearance', `${clearance}px`)
    }
    apply()
    const header = document.querySelector('.planner-top')
    const applyHeader = () => {
      if (!(header instanceof HTMLElement)) return
      document.documentElement.style.setProperty('--planner-top-height', `${Math.ceil(header.getBoundingClientRect().height)}px`)
    }
    applyHeader()
    const observer = new ResizeObserver(() => {
      apply()
      applyHeader()
    })
    observer.observe(bar)
    if (header) observer.observe(header)
    const viewport = window.visualViewport
    viewport?.addEventListener('resize', apply)
    viewport?.addEventListener('scroll', apply)
    window.addEventListener('resize', apply)
    return () => {
      observer.disconnect()
      viewport?.removeEventListener('resize', apply)
      viewport?.removeEventListener('scroll', apply)
      window.removeEventListener('resize', apply)
      document.documentElement.style.removeProperty('--planner-savebar-height')
      document.documentElement.style.removeProperty('--planner-savebar-clearance')
      document.documentElement.style.removeProperty('--planner-top-height')
    }
  }, [status.kind])

  const locked = plannerLocked(basics.date, undefined, lockOverride, lockDays) && !adminEditing && !fixtureKind
  const dirty = status.kind === 'ready' && !locked && !fieldsEqual(fields, savedFields)
  const suggestionsReady = useSuggestionLists(status.kind === 'ready')

  useEffect(() => {
    fieldsRef.current = fields
    savedRef.current = savedFields
    copyRef.current = copy
  }, [copy, fields, savedFields])

  useEffect(() => {
    if (status.kind !== 'ready') return
    const names = basics.names.trim()
    const product =
      gigType === 'Party' ? 'Party Music Planner' : gigType === 'Corporate' ? 'Corporate Event Music Planner' : 'Wedding Planner'
    document.title = names && isWeddingGig(gigType) ? `${names} – ${product}` : product
    return () => {
      document.title = 'Wedding planner · Anders Hyatt Music'
    }
  }, [basics.names, gigType, status.kind])

  useEffect(() => {
    if (fixtureKind || holdLoading || !token) return
    let cancelled = false
    void readCachedPhoto(token).then((cached) => {
      if (cancelled || !cached?.dataUrl) return
      setCouplePhotoUrl((current) => current || cached.dataUrl)
    })

    void (async () => {
      const params = new URLSearchParams(window.location.search)
      const sessionId = params.get('session_id')?.trim() ?? ''
      if (params.get('payment') === 'success') {
        const cached = readPlannerCache(token)
        if (cached?.payment) {
          rememberCheckoutPayment(
            token,
            cached.payment,
            params.get('kind') === 'balance' ? 'balance' : 'retainer',
            params.get('method') === 'ach' ? 'ach' : 'card',
          )
          setPayment(plannerPaymentWithSync(token, cached.payment))
        }
      }
      if (sessionId) {
        const confirmed = await confirmStripeCheckout(token, sessionId)
        if (cancelled) return
        if (confirmed.ok && confirmed.payment) {
          rememberConfirmedPayment(token, confirmed.payment)
          setPayment(confirmed.payment)
        }
      }
      const result = await loadPlanner(token)
      if (cancelled) return
      if (!result.ok) {
        if (isInvalidLink(result.error)) {
          clearPlannerCache(token)
          void deleteCachedPhoto(token)
          setStatus({ kind: 'invalid' })
        } else if (!readPlannerCache(token)) {
          setStatus({ kind: 'unavailable' })
        } else {
          setCopy('offline')
        }
        return
      }
      const syncedPayment = plannerPaymentWithSync(token, result.payment)
      const loaded = syncedPayment ? { ...result, payment: syncedPayment } : result
      writePlannerCache(token, loaded)
      if (loaded.payment) rememberConfirmedPayment(token, loaded.payment)
      setCopy('live')
      const view = plannerView(loaded, previewServices)
      timelineWasEmpty.current = view.timelineEmpty
      const coupleLocked = plannerLocked(view.basics.date, undefined, view.lockOverride, view.lockDays) && !adminEditing
      const restored = restorePlannerDraft(token, view.fields, String(view.lastUpdated ?? ''), coupleLocked)
      const saved = savedRef.current
      const current = fieldsRef.current
      const edited = !restored.discarded && !coupleLocked && plannerHasLocalEdits(current, saved)
      setSavedFields(view.fields)
      setFields(edited ? preservePlannerEdits(view.fields, current, saved) : restored.fields)
      setDraftNote(edited || restored.restored)
      setCouplePhoto(view.couplePhoto)
      const photoKey =
        (result.photoKey ?? '').trim() ||
        photoKeyFromSource(typeof result.fields[COUPLE_PHOTO_FIELD] === 'string' ? String(result.fields[COUPLE_PHOTO_FIELD]) : view.couplePhoto)
      void (async () => {
        if (!photoKey) {
          await deleteCachedPhoto(token)
          if (!cancelled) setCouplePhotoUrl(null)
          return
        }
        const cached = await readCachedPhoto(token, photoKey)
        if (cancelled) return
        if (cached?.dataUrl) {
          setCouplePhotoUrl(cached.dataUrl)
          if (cachedPhotoIsCurrent(cached, photoKey)) return
        }
        const photo = loaded.photo ?? (await loadPlannerPhoto(token))
        if (cancelled || !photo) return
        const stored = await writeCachedPhoto(token, photoKey, photo.dataUrl)
        if (!cancelled) setCouplePhotoUrl(stored?.dataUrl || photo.dataUrl)
      })()
      setFloorPlan(view.floorPlan)
      setTimelinePdf(view.timelinePdf)
      setBasics(view.basics)
      setPayment(view.payment)
      setContract(view.contract)
      setPlannerPaymentsEnabled(view.plannerPaymentsEnabled === true)
      setServices(view.services)
      setGenderNeutral(view.genderNeutral)
      setBookingStatus(view.bookingStatus)
      setLockOverride(view.lockOverride)
      setGigType(view.gigType)
      setLockDays(view.lockDays)
      setLastUpdated(view.lastUpdated)
      setStatus({ kind: 'ready' })
    })()

    return () => {
      cancelled = true
    }
  }, [adminEditing, fixtureKind, holdLoading, previewServices, token])

  useEffect(() => {
    if (!token || status.kind !== 'ready' || locked) return
    if (!dirty) {
      clearPlannerDraft(token)
      return
    }
    writePlannerDraft(token, String(lastUpdated ?? ''), savedFields, fields)
  }, [dirty, fields, lastUpdated, locked, savedFields, status.kind, token])

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const updateField = useCallback((key: string, value: string) => {
    const songKey = LIVE_SONG_CONTROLS[key] ?? ''
    let resolution: LiveSongResolution | null =
      songKey && isLivePerformance(value) ? resolveLiveSong(fieldsRef.current[songKey] ?? '') : null
    if (songKey && resolution?.kind === 'remove') {
      const song = fieldsRef.current[songKey] ?? ''
      if (requestForMoment(parseLearnLive(fieldsRef.current[LEARN_LIVE_FIELD]), songKey, song)) resolution = { kind: 'already' }
    }
    setFields((current) => {
      const next = { ...current, [key]: value }
      const fold = SECTION_FOLD[key]
      if (fold && value.trim().toLowerCase() !== 'no') next[fold] = ''
      if (songKey && resolution?.kind === 'switch') next[songKey] = resolution.value
      if (songKey && resolution?.kind === 'remove') next[songKey] = ''
      fieldsRef.current = next
      return next
    })
    if (songKey && resolution) {
      setSongNotices((current) => ({
        ...current,
        [songKey]:
          resolution.kind === 'switch'
            ? { kind: 'text', text: resolution.note }
            : resolution.kind === 'remove'
              ? { kind: 'text', text: LIVE_SONG_REMOVED }
              : resolution.kind === 'picker'
                ? { kind: 'picker', options: resolution.options }
                : { kind: 'text', text: '' },
      }))
    } else if (SONG_LIVE_CONTROL[key]) {
      setSongNotices((current) => ({ ...current, [key]: { kind: 'text', text: '' } }))
    }
    setSaveFailed(false)
    setSaveMessage('')
  }, [])

  const chooseLiveSong = useCallback((key: string, value: string) => {
    updateField(key, value)
    setSongNotices((current) => ({
      ...current,
      [key]: { kind: 'text', text: value ? liveSongSwitched(value) : '' },
    }))
  }, [updateField])

  const removeLiveSong = useCallback((key: string) => {
    updateField(key, '')
    setSongNotices((current) => ({ ...current, [key]: { kind: 'text', text: LIVE_SONG_REMOVED } }))
  }, [updateField])

  const saveLearnRequest = useCallback((pick: LearnLivePick) => {
    setFields((current) => {
      if (learnRequestsClosed(basics.date)) return current
      const label = pick.artist ? `${pick.title} - ${pick.artist}` : pick.title
      const key = `${pick.momentKey}::${pick.title}::${pick.artist}`
      let requests = parseLearnLive(current[LEARN_LIVE_FIELD])
      if (pick.replaceMoment) {
        requests = requests.filter((item) => item.key !== pick.momentKey && !item.key.startsWith(`${pick.momentKey}::`))
      } else {
        requests = requests.filter((item) => item.key !== key)
      }
      if (requests.length >= LEARN_LIVE_LIMIT) return current
      const nextRequests = [
        ...requests,
        {
          key,
          song: label,
          title: pick.title,
          artist: pick.artist,
          ...(pick.trackViewUrl ? { trackViewUrl: pick.trackViewUrl } : {}),
        },
      ]
      const next = {
        ...current,
        ...(pick.songKey ? { [pick.songKey]: label } : {}),
        [LEARN_LIVE_FIELD]: serializeLearnLive(nextRequests),
        'Songs to learn': syncLearnLiveNotes(current['Songs to learn'] ?? '', nextRequests),
      }
      fieldsRef.current = next
      return next
    })
    setSaveFailed(false)
    setSaveMessage('')
  }, [basics.date])

  const removeLearnRequest = useCallback((key: string) => {
    setFields((current) => {
      const nextRequests = parseLearnLive(current[LEARN_LIVE_FIELD]).filter((item) => item.key !== key)
      const next = {
        ...current,
        [LEARN_LIVE_FIELD]: serializeLearnLive(nextRequests),
        'Songs to learn': syncLearnLiveNotes(current['Songs to learn'] ?? '', nextRequests),
      }
      fieldsRef.current = next
      return next
    })
    setSaveFailed(false)
    setSaveMessage('')
  }, [])

  const onFloorPlan = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file || !token || copyRef.current === 'offline') return
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
      if (!isPdf) {
        setFloorPlanMessage('Please choose a PDF.')
        return
      }
      if (file.size > 10 * 1024 * 1024) {
        setFloorPlanMessage('Please choose a PDF under 10 MB.')
        return
      }
      setUploadingFloorPlan(true)
      setFloorPlanMessage('')
      const reader = new FileReader()
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : ''
        void uploadFloorPlan(token, { name: file.name, dataUrl }).then((result) => {
          setUploadingFloorPlan(false)
          if (!result.ok) {
            setFloorPlanMessage("We couldn't upload that PDF. Please try again.")
            return
          }
          setFloorPlan({ name: result.name, url: result.url })
          setFloorPlanMessage('')
        })
      }
      reader.onerror = () => {
        setUploadingFloorPlan(false)
        setFloorPlanMessage("We couldn't read that PDF. Please try again.")
      }
      reader.readAsDataURL(file)
    },
    [token],
  )

  const onTimelineFile = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file || !token || copyRef.current === 'offline') return
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
      if (!isPdf) {
        setTimelineMessage('Please choose a PDF.')
        return
      }
      if (file.size > 10 * 1024 * 1024) {
        setTimelineMessage('Please choose a PDF under 10 MB.')
        return
      }
      setUploadingTimeline(true)
      setTimelineMessage('')
      const reader = new FileReader()
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : ''
        void uploadTimelinePdf(token, { name: file.name, dataUrl }).then((result) => {
          setUploadingTimeline(false)
          if (!result.ok) {
            setTimelineMessage("We couldn't upload that PDF. Please try again.")
            return
          }
          setTimelinePdf({ name: result.name, url: result.url })
          setTimelineMessage('')
        })
      }
      reader.onerror = () => {
        setUploadingTimeline(false)
        setTimelineMessage("We couldn't read that PDF. Please try again.")
      }
      reader.readAsDataURL(file)
    },
    [token],
  )

  const savingRef = useRef(false)
  const queuedSave = useRef(false)
  const onSave = useCallback(async () => {
    if (!token || locked || savingRef.current) return
    if (copyRef.current === 'updating') {
      queuedSave.current = true
      setSaveFailed(false)
      setSaveMessage('Waiting to save…')
      return
    }
    if (copyRef.current !== 'live') return
    if (fieldsEqual(fieldsRef.current, savedRef.current)) return
    savingRef.current = true
    setSaving(true)
    setSaveFailed(false)
    setSaveMessage('Saving…')
    const currentFields = fieldsRef.current
    const payload = fieldsForSave(currentFields, services, genderNeutral, gigType)
    if (timelineWasEmpty.current && currentFields.Timeline === TIMELINE_PREFILL) delete payload.Timeline
    const result = await savePlanner(token, payload)
    savingRef.current = false
    setSaving(false)
    if (!result.ok) {
      setSaveFailed(true)
      setSaveMessage(saveErrorMessage(result.error))
      if (isInvalidLink(result.error)) setStatus({ kind: 'invalid' })
      return
    }
    setSavedFields(currentFields)
    savedRef.current = currentFields
    clearPlannerDraft(token)
    setDraftNote(false)
    const savedAt = result.lastUpdated ?? new Date().toISOString()
    setLastUpdated(savedAt)
    updatePlannerCacheFields(token, currentFields, savedAt)
    setSaveMessage('Saved')
  }, [genderNeutral, gigType, locked, services, token])
  const onSaveRef = useRef(onSave)
  useEffect(() => {
    onSaveRef.current = onSave
  }, [onSave])
  useEffect(() => {
    if (copy === 'offline') {
      queuedSave.current = false
      return
    }
    if (copy !== 'live' || !queuedSave.current) return
    queuedSave.current = false
    void onSaveRef.current()
  }, [copy])
  const saveOnNavigate = useCallback(() => {
    window.setTimeout(() => {
      void onSaveRef.current()
    }, 0)
  }, [])

  const sections = useMemo(() => {
    const visible = visibleSections(services, fields, genderNeutral, gigType)
    if (!genderNeutral) return visible
    return visible.map((section) => ({
      ...section,
      fields: section.fields.map((field) => neutralizeField(field, services)),
    }))
  }, [services, fields, genderNeutral, gigType])
  const shownSections = useMemo(() => applyRemovedSections(sections, fields), [sections, fields])
  const removedSections = useMemo(() => removedSectionEntries(sections, fields), [sections, fields])
  const collapsedIds = useMemo(
    () => parseRemovedSections(fields[COLLAPSED_SECTIONS_FIELD]),
    [fields],
  )
  const progressFields = useMemo(() => {
    let next = fields
    if (timelinePdf?.url && !(fields['Timeline PDF'] ?? '').trim()) next = { ...next, 'Timeline PDF': timelinePdf.url }
    if (isWeddingGig(gigType) && (couplePhoto || couplePhotoUrl)) next = { ...next, [COUPLE_PHOTO_FIELD]: couplePhoto || couplePhotoUrl || 'yes' }
    return next
  }, [couplePhoto, couplePhotoUrl, fields, gigType, timelinePdf])
  const progressCount = plannerProgressCount(shownSections, progressFields, services.knownVenue, isWeddingGig(gigType))
  const progress = progressCount.percent
  const progressLook = progressTone(progressCount)
  const contentSections = shownSections
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 900px)').matches)
  const [compactBar, setCompactBar] = useState(() => window.matchMedia('(max-width: 520px)').matches)
  const pendingScroll = useRef<string | null>(null)
  const [sectionHash, setSectionHash] = useState(() => window.location.hash)
  const [renamingProcessional, setRenamingProcessional] = useState<string | null>(null)
  useEffect(() => {
    const media = window.matchMedia('(min-width: 900px)')
    const compact = window.matchMedia('(max-width: 520px)')
    const onMedia = () => setWide(media.matches)
    const onCompact = () => setCompactBar(compact.matches)
    const onHash = () => setSectionHash(window.location.hash)
    media.addEventListener('change', onMedia)
    compact.addEventListener('change', onCompact)
    window.addEventListener('hashchange', onHash)
    window.addEventListener('popstate', onHash)
    return () => {
      media.removeEventListener('change', onMedia)
      compact.removeEventListener('change', onCompact)
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('popstate', onHash)
    }
  }, [])
  const hashParts = hashTarget(sectionHash)
  const sectionPlace = `${hashParts.id}/${hashParts.anchor}`
  const sectionPlaceRef = useRef(sectionPlace)
  useEffect(() => {
    if (sectionPlaceRef.current === sectionPlace) return
    sectionPlaceRef.current = sectionPlace
    saveOnNavigate()
  }, [saveOnNavigate, sectionPlace])
  const bareReception = hashParts.id === 'reception' && !hashParts.anchor
  const selectedId =
    !bareReception && contentSections.some((section) => section.id === hashParts.id)
      ? hashParts.id
      : wide
        ? (contentSections.find((section) => section.id !== 'reception')?.id ?? contentSections[0]?.id ?? '')
        : ''
  useEffect(() => {
    if (status.kind !== 'ready' || contentSections.length === 0) return
    const bare = hashParts.id === 'reception' && !hashParts.anchor
    if (!bare && contentSections.some((section) => section.id === hashParts.id)) return
    if (!wide) {
      if (!bare) return
      window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`)
      return
    }
    const first = contentSections.find((section) => section.id !== 'reception')?.id ?? contentSections[0]?.id
    if (!first) return
    const nextHash = `#${encodeURIComponent(first)}`
    if (window.location.hash === nextHash) return
    window.history.replaceState({ plannerSection: first }, '', `${window.location.pathname}${window.location.search}${nextHash}`)
  }, [contentSections, hashParts.anchor, hashParts.id, status.kind, wide])
  useEffect(() => {
    if (!hashParts.anchor || wide) return
    const frame = window.requestAnimationFrame(() => {
      const section = document.getElementById(hashParts.id)
      const scroller = section?.querySelector('.planner-section__body')
      if (scroller) scroller.scrollTop = 0
    })
    return () => window.cancelAnimationFrame(frame)
  }, [hashParts.anchor, hashParts.id, wide])
  useEffect(() => {
    if (!wide || !pendingScroll.current) return
    const id = pendingScroll.current
    pendingScroll.current = null
    const frame = window.requestAnimationFrame(() => {
      const section = document.getElementById(id)
      if (!section) return
      const headerBottom = document.querySelector('.planner-top')?.getBoundingClientRect().bottom ?? 0
      const y = section.getBoundingClientRect().top + window.scrollY - headerBottom - 8
      window.scrollTo(0, Math.max(0, y))
    })
    return () => window.cancelAnimationFrame(frame)
  }, [sectionHash, wide])
  function selectSection(id: string, anchor = '') {
    const hash = anchor ? `#${encodeURIComponent(id)}/${anchor}` : `#${encodeURIComponent(id)}`
    const url = `${window.location.pathname}${window.location.search}${hash}`
    if (wide) {
      pendingScroll.current = id
      window.history.replaceState({ plannerSection: id }, '', url)
    } else window.history.pushState({ plannerSection: id }, '', url)
    setSectionHash(hash)
  }
  function closeSection() {
    if (window.history.state?.plannerSection) {
      window.history.back()
      return
    }
    window.history.pushState({}, '', `${window.location.pathname}${window.location.search}`)
    setSectionHash('')
  }
  const savedLabel = formatSavedAt(lastUpdated)
  const savedLabelShort = formatSavedAtShort(lastUpdated)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const fitKeyboard = () => {
      const overlap = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
      document.documentElement.style.setProperty('--planner-keyboard', `${Math.round(overlap)}px`)
    }
    viewport.addEventListener('resize', fitKeyboard)
    viewport.addEventListener('scroll', fitKeyboard)
    fitKeyboard()
    return () => {
      viewport.removeEventListener('resize', fitKeyboard)
      viewport.removeEventListener('scroll', fitKeyboard)
      document.documentElement.style.removeProperty('--planner-keyboard')
    }
  }, [])
  const welcomeDate = basics.date.trim() ? formatCoupleDate(basics.date) : ''
  const welcomeBits = [welcomeDate, basics.venue.trim()].filter(Boolean)
  const standalone = useStandalone()
  const pull = usePullToRefresh(standalone)
  const fromPipeline = new URLSearchParams(window.location.search).get('from') === 'pipeline'
  const pipelineHome = new URL('../pipeline/', window.location.href)
  pipelineHome.search = ''
  pipelineHome.hash = ''

  function toggleCollapsed(id: string) {
    const next = parseRemovedSections(fields[COLLAPSED_SECTIONS_FIELD])
    if (next.has(id)) next.delete(id)
    else next.add(id)
    updateField(COLLAPSED_SECTIONS_FIELD, serializeRemovedSections(next))
  }

  function removeManaged(id: string) {
    const next = parseRemovedSections(fields[REMOVED_SECTIONS_FIELD])
    next.add(id)
    updateField(REMOVED_SECTIONS_FIELD, serializeRemovedSections(next))
  }

  function restoreManaged(id: string) {
    const next = parseRemovedSections(fields[REMOVED_SECTIONS_FIELD])
    next.delete(id)
    updateField(REMOVED_SECTIONS_FIELD, serializeRemovedSections(next))
  }

  return (
    <LearnLiveProvider eventDate={basics.date} requests={parseLearnLive(fields[LEARN_LIVE_FIELD])} save={saveLearnRequest} remove={removeLearnRequest}>
    <div className="planner">
      <PullToRefresh pull={pull} />
      <header className="planner-top">
        <SectionMenu sections={status.kind === 'ready' ? shownSections : []} />
        <div className="planner-top__title">
          <p className="planner-top__brand planner-top__brand--full">
            <a href="../">Anders Hyatt Music</a>
            <span className="planner-top__sep" aria-hidden="true">
              •
            </span>
            <span className="planner-top__product">
              {gigType === 'Party' ? 'Party planner' : gigType === 'Corporate' ? 'Corporate event planner' : 'Wedding planner'}
            </span>
          </p>
          <p className="planner-top__brand planner-top__brand--short">
            <a href="../">
              {gigType === 'Party'
                ? 'AHM - PARTY MUSIC PLANNER'
                : gigType === 'Corporate'
                  ? 'AHM - CORPORATE EVENT MUSIC PLANNER'
                  : 'AHM - WEDDING MUSIC PLANNER'}
            </a>
          </p>
          {fromPipeline && basics.names.trim() && <p className="planner-top__names">{basics.names.trim()}</p>}
        </div>
        <div className="planner-top__actions">
          <ThemeToggle />
          {standalone && (
            <button type="button" className="app-refresh" onClick={() => window.location.reload()}>
              Refresh
            </button>
          )}
        </div>
        {fromPipeline && (
          <a className="planner-back" href={pipelineHome.toString()}>
            Back to pipeline
          </a>
        )}
      </header>

      <main className="planner-main">
        {status.kind === 'loading' && <p className="planner-status">Loading your wedding details…</p>}

        {status.kind === 'invalid' && (
          <section className="planner-panel">
            <h1>We couldn't open this planner</h1>
            <p>{LINK_MESSAGE}</p>
          </section>
        )}

        {status.kind === 'unavailable' && (
          <section className="planner-panel">
            <h1>The planner didn't load</h1>
            <p>Something went wrong opening your page. Please try again in a moment.</p>
          </section>
        )}

        {status.kind === 'ready' && (
          <>
            {paymentReturn && (
              <p className="planner-pay-banner" role="status">
                {paymentReturn.kind === 'retainer'
                  ? firstPaymentConfirmationCopy(paymentReturn.method === 'ach').detail
                  : paymentSuccessCopy(paymentReturn.kind, paymentReturn.method)}
              </p>
            )}
            {isWeddingGig(gigType) ? (
            <CouplePhoto
              token={token}
              savedValue={couplePhoto}
              savedDataUrl={couplePhotoUrl}
              title={basics.names.trim() || 'Wedding details'}
              meta={welcomeBits.join(' · ')}
              uploadsDisabled={copy === 'offline'}
            />
            ) : (
              <header className="planner-event-head">
                <h1>{gigType === 'Corporate' ? 'Corporate Event Music Planner' : 'Party Music Planner'}</h1>
              </header>
            )}

            {isWeddingGig(gigType) && <WelcomeInfo live={services.live} dj={services.dj} lockDays={lockDays} />}


            {copy === 'updating' && <p className="planner-hold-note">Updating…</p>}
            {copy === 'offline' && <p className="planner-hold-note">Offline, showing saved copy</p>}
            <form
              className={`planner-form${locked ? ' is-locked' : ''}`}
              data-suggestions={suggestionsReady ? 'ready' : 'loading'}
              onSubmit={(event) => {
                event.preventDefault()
                void onSave()
              }}
            >
              {removedSections.length > 0 && (
                <section className="planner-removed" aria-label="Removed sections">
                  <h2>Removed sections</h2>
                  <ul>
                    {removedSections.map((item) => (
                      <li key={item.id}>
                        <span>{item.label}</span>
                        <button type="button" onClick={() => restoreManaged(item.id)}>
                          Restore
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <div className="planner-layout">
              {shownSections.map((section) => {
                const managed = MANAGED_SECTION_IDS.has(section.id)
                const receptionGroup =
                  section.id === 'reception' ? receptionGroups(section).find((group) => group.anchor === hashParts.anchor) : undefined
                if (section.id === 'reception' && !receptionGroup) return null
                const sectionFields = receptionGroup ? receptionGroup.fields : section.fields
                let hideSubsection = false
                return (
                <section key={section.id} id={section.id} className={`planner-section${section.id === selectedId ? ' is-selected' : ''}${receptionGroup ? ' is-subsection' : ''}${section.id === 'ceremony' && collapsedIds.has('ceremony') ? ' is-collapsed' : ''}`}>
                  {(!receptionGroup || (!wide && section.id === selectedId)) && (
                  <div className="planner-section__head">
                    {!wide && section.id === selectedId && (
                      <div className="planner-section__back-row">
                        <button type="button" className="planner-section__back" onClick={closeSection}>
                          Back
                        </button>
                      </div>
                    )}
                    {!receptionGroup && <h2>{section.title}</h2>}
                    {managed && !receptionGroup && (
                      <div className="planner-section__tools">
                        {section.id === 'ceremony' && (
                          <button type="button" onClick={() => toggleCollapsed('ceremony')}>
                            {collapsedIds.has('ceremony') ? 'Expand' : 'Collapse'}
                          </button>
                        )}
                        <button type="button" onClick={() => removeManaged(section.id)}>
                          Remove
                        </button>
                      </div>
                    )}
                    {section.id === 'ceremony' && collapsedIds.has('ceremony') && (
                      <ul className="planner-collapsed-songs">
                        {collapsedCeremonySongs(fields).map((song) => (
                          <li key={song}>{song}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  )}
                  <div className="planner-section__body">
                  {section.blurb && (
                    <p className="planner-callout">
                      <span>{section.blurb}</span>
                    </p>
                  )}
                  {section.id === 'musical-preferences' && <p className="planner-event-policy">{EVENT_MUSIC_POLICY}</p>}
                  {section.id === 'musical-preferences' && (
                    <p>
                      <a href={LIVE_SONG_LIST_URL} target="_blank" rel="noopener noreferrer">
                        Anders&apos;s live song list
                      </a>
                    </p>
                  )}
                  {section.id === 'ceremony' &&
                    PROCESSIONALS.filter((item) => parseRemovedSections(fields[REMOVED_SECTIONS_FIELD]).has(processionalId(item.anchor))).map(
                      (item) => (
                        <p className="planner-folded" key={item.anchor}>
                          {processionalTitle(item.anchor, fields, genderNeutral)} is removed.{' '}
                          <button type="button" onClick={() => restoreManaged(processionalId(item.anchor))}>
                            Add it back
                          </button>
                        </p>
                      ),
                    )}
                  {section.id === 'basics' && (
                    <>
                    <BasicsCard basics={basics} services={services} status={bookingStatus} eventDate={basics.date} lockOverride={lockOverride} lockDays={lockDays} payment={payment} contract={contract} token={token} fixture={Boolean(fixtureKind)} nameLabel={isWeddingGig(gigType) ? 'Names' : 'Client'} adminEditing={adminEditing} plannerPaymentsEnabled={plannerPaymentsEnabled} />
                    {plannerTeamLines(basics.booked).length > 0 && (
                      <section className="planner-team" aria-label="Your Team">
                        <h3>Your Team</h3>
                        <ul>
                          {plannerTeamLines(basics.booked).map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </section>
                    )}
                    </>
                  )}
                  {section.id === 'photo-booth' && (
                    <PhotoBoothPanel
                      knownVenue={services.knownVenue}
                      fields={fields}
                      locked={locked}
                      neutral={!isWeddingGig(gigType)}
                      onChange={updateField}
                    />
                  )}
                  {section.id === 'venue-questions' && (
                      <p className="planner-callout">
                          <span>
                            These are some good questions to ask during your next visit to your venue or during your
                            next conversation with the venue.
                          </span>
                        </p>
                  )}
                  {section.id === 'timeline' && (
                    <div className="planner-pdf">
                      {timelinePdf && (
                        <p>
                          {timelinePdf.url ? (
                            <a href={timelinePdf.url} target="_blank" rel="noopener noreferrer">
                              {timelinePdf.name}
                            </a>
                          ) : (
                            timelinePdf.name
                          )}
                        </p>
                      )}
                      <label className={`planner-pdf__pick${uploadingTimeline ? ' is-disabled' : ''}`}>
                        {timelinePdf ? 'Replace PDF' : 'Add PDF'}
                        <input
                          type="file"
                          accept="application/pdf"
                          disabled={uploadingTimeline || copy === 'offline'}
                          onChange={onTimelineFile}
                        />
                      </label>
                      {timelineMessage && <p className="planner-pdf__error">{timelineMessage}</p>}
                    </div>
                  )}
                  {sectionFields.map((field) => {
                    const subId = field.heading && section.id === 'reception' ? subsectionId(section.id, field.key) : ''
                    if (subId) hideSubsection = collapsedIds.has(subId)
                    if (hideSubsection && !subId) return null
                    const showField = !hideSubsection
                    return (
                    <Fragment key={field.key}>
                      {field.heading && (
                        <div className={`planner-subhead-row${receptionGroup && field.heading === receptionGroup.title ? ' is-page-title' : ''}`}>
                          {(() => {
                            const processional = section.id === 'ceremony' ? PROCESSIONALS.find((item) => item.anchor === field.key) : undefined
                            const heading = processional ? processionalTitle(processional.anchor, fields, genderNeutral) : field.heading
                            const removeLabel = /processional$/i.test(heading ?? '')
                              ? `We aren't having a ${heading}`
                              : `We aren't having a ${heading} processional`
                            return (
                              <>
                          <h3 className="planner-subhead" id={`sub-${sectionSlug(heading ?? '')}`}>
                            {renamingProcessional === field.key ? (
                              <input
                                className="planner-rename"
                                aria-label="Processional name"
                                defaultValue={heading}
                                autoFocus
                                onBlur={(event) => {
                                  const current = parseSectionRenames(fields[SECTION_RENAMES])
                                  const id = processionalId(field.key)
                                  const title = event.target.value.trim()
                                  const next = { ...current }
                                  if (title) next[id] = title
                                  else delete next[id]
                                  updateField(SECTION_RENAMES, Object.keys(next).length ? JSON.stringify(next) : '')
                                  setRenamingProcessional(null)
                                }}
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter') (event.target as HTMLInputElement).blur()
                                }}
                              />
                            ) : (
                              heading
                            )}
                          </h3>
                          {processional && (
                            <div className="planner-section__tools">
                              <button type="button" onClick={() => setRenamingProcessional(field.key)}>
                                Rename
                              </button>
                              <button type="button" onClick={() => removeManaged(processionalId(field.key))}>
                                {removeLabel}
                              </button>
                            </div>
                          )}
                              </>
                            )
                          })()}
                          {section.id === 'reception' && (
                            <div className="planner-section__tools">
                              {!receptionGroup && (
                                <button
                                  type="button"
                                  className="planner-section__toggle"
                                  aria-expanded={showField}
                                  onClick={() => toggleCollapsed(subId)}
                                >
                                  {showField ? 'Collapse' : 'Expand'}
                                </button>
                              )}
                              <button type="button" onClick={() => removeManaged(subId)}>
                                Remove
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                      {subId && !showField && (
                        <ul className="planner-collapsed-songs">
                          {collapsedSubsectionSongs(field.key, fields).map((song) => (
                            <li key={song}>{song}</li>
                          ))}
                        </ul>
                      )}
                      {showField && field.callout && (
                        <p className="planner-callout">
                          <span>{field.callout}</span>
                        </p>
                      )}
                      {showField && field.note && !(field.key === 'Introduction songs' && (fields[INTRODUCTION_NO_MUSIC] ?? '') === 'Yes') && (
                        field.heading ? (
                          <p className="planner-callout">
                            <span>{field.note}</span>
                          </p>
                        ) : (
                          <p className="planner-note">{field.note}</p>
                        )
                      )}
                      {showField && (field.kind === 'floorplan' ? (
                      <div className="planner-pdf">
                        <p className="planner-dance__label">{field.label}</p>
                        {floorPlan && (
                          <p>
                            {floorPlan.url ? (
                              <a href={floorPlan.url} target="_blank" rel="noopener noreferrer">
                                {floorPlan.name}
                              </a>
                            ) : (
                              floorPlan.name
                            )}
                          </p>
                        )}
                        <label className={`planner-pdf__pick${uploadingFloorPlan ? ' is-disabled' : ''}`}>
                          {floorPlan ? 'Replace PDF' : 'Add PDF'}
                          <input
                            type="file"
                            accept="application/pdf"
                            disabled={uploadingFloorPlan || copy === 'offline'}
                            onChange={onFloorPlan}
                          />
                        </label>
                        {floorPlanMessage && <p className="planner-pdf__error">{floorPlanMessage}</p>}
                      </div>
                    ) : field.key === 'Cocktail hour music type' ? (
                      <>
                        {!(services.live && services.dj) && (
                          <p className="planner-callout">
                            <span>
                              Cocktail hour music is typically more upbeat, but not quite dance party energy. This is a
                              great time to fit in songs you love that aren&apos;t dancefloor-friendly.
                            </span>
                          </p>
                        )}
                        {cocktailMusicChoices(services).length > 1 && (
                          <ChoiceGroup
                            name={`field-${field.key.replace(/[^a-z0-9]+/gi, '-')}`}
                            legend={field.label}
                            options={
                              services.live && services.dj
                                ? choicesWithSaved(PERFORMANCE_OPTIONS, fields[field.key] ?? '')
                                : cocktailMusicChoices(services)
                            }
                            value={
                              services.live && services.dj
                                ? (choicesWithSaved(PERFORMANCE_OPTIONS, fields[field.key] ?? '').find(
                                    (option) => option.toLowerCase() === (fields[field.key] ?? '').trim().toLowerCase(),
                                  ) ?? '')
                                : (fields[field.key] ?? '')
                            }
                            onChange={(value) => updateField(field.key, value)}
                          />
                        )}
                      </>
                    ) : (
                      <>
                        <FieldControl
                          field={field}
                          value={fields[field.key] ?? ''}
                          services={services}
                          token={token}
                          noIntroMusic={(fields[INTRODUCTION_NO_MUSIC] ?? '') === 'Yes'}
                          onToggleNoMusic={() =>
                            updateField(INTRODUCTION_NO_MUSIC, (fields[INTRODUCTION_NO_MUSIC] ?? '') === 'Yes' ? '' : 'Yes')
                          }
                          repertoireOnly={repertoireOnlyFor(field.key, gigType, services, fields)}
                          pickerMode={pickerModeFor(field.key, gigType, services, fields)}
                          onLeaveScreen={saveOnNavigate}
                          sectionNote={fields[SECTION_NOTE_FIELD[field.key] ?? ''] ?? ''}
                          sampleTimeline={isWeddingGig(gigType)}
                          onChange={(value) => {
                            updateField(field.key, value)
                            if (
                              field.key === HAVING_PARENT_DANCES &&
                              genderNeutral &&
                              value === PARENT_DANCE_YES &&
                              parseExtraParentDances(fields[EXTRA_PARENT_DANCES] ?? '').length === 0
                            ) {
                              updateField(EXTRA_PARENT_DANCES, serializeExtraParentDances([blankParentDance()]))
                            }
                          }}
                        />
                        {field.key === HAVING_PARENT_DANCES && fields[field.key] === PARENT_DANCE_MOTHER && (
                          <p>
                            <button type="button" className="planner-section__toggle" onClick={() => updateField(field.key, PARENT_DANCE_YES)}>
                              Add the father-daughter dance
                            </button>
                          </p>
                        )}
                        {field.key === HAVING_PARENT_DANCES && fields[field.key] === PARENT_DANCE_FATHER && (
                          <p>
                            <button type="button" className="planner-section__toggle" onClick={() => updateField(field.key, PARENT_DANCE_YES)}>
                              Add the mother-son dance
                            </button>
                          </p>
                        )}
                        {(() => {
                          const notice = songNotices[field.key]
                          if (!notice || (notice.kind === 'text' && !notice.text)) return null
                          if (notice.kind === 'text') return <p className="planner-song-removed">{notice.text}</p>
                          return (
                            <div className="planner-live-picker">
                              <p>{LIVE_SONG_PICKER_TITLE}</p>
                              <div>
                                {notice.options.map((option) => (
                                  <button key={option} type="button" onClick={() => chooseLiveSong(field.key, option)}>
                                    {option}
                                  </button>
                                ))}
                                <button type="button" onClick={() => removeLiveSong(field.key)}>
                                  {LIVE_SONG_REMOVE}
                                </button>
                              </div>
                            </div>
                          )
                        })()}
                        {field.key === 'IG handle' && (
                          <p className="planner-ig-link">
                            <a
                              className="planner-ig-btn"
                              href="https://instagram.com/andershyattmusic"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <defs>
                                  <radialGradient id="planner-ig-gradient" cx="30%" cy="107%" r="150%">
                                    <stop offset="0%" stopColor="#fdf497" />
                                    <stop offset="45%" stopColor="#fd5949" />
                                    <stop offset="60%" stopColor="#d6249f" />
                                    <stop offset="90%" stopColor="#285AEB" />
                                  </radialGradient>
                                </defs>
                                <path
                                  fill="url(#planner-ig-gradient)"
                                  d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"
                                />
                              </svg>
                              Connect with Anders on Instagram
                            </a>
                          </p>
                        )}
                      </>
                    ))}
                      {showField && SECTION_FOLD[field.key] &&
                        (fields[field.key] ?? '').trim().toLowerCase() === 'no' &&
                        (fields[SECTION_FOLD[field.key]] ?? '').trim().toLowerCase() !== 'removed' &&
                        (fields[SECTION_FOLD[field.key]] ?? '').trim().toLowerCase() !== 'kept' && (
                          <p className="planner-fold-prompt">
                            Remove this section from your planner?{' '}
                            <button type="button" onClick={() => updateField(SECTION_FOLD[field.key], 'removed')}>
                              Remove
                            </button>
                            <button type="button" onClick={() => updateField(SECTION_FOLD[field.key], 'kept')}>
                              Keep
                            </button>
                          </p>
                        )}
                      {showField && field.image === 'chauvet' && (
                        <img
                          className="planner-lighting"
                          src={`${import.meta.env.BASE_URL}chauvet-freedom-par.jpg`}
                          alt="Chauvet DJ uplights placed around a dance floor"
                        />
                      )}
                    </Fragment>
                    )
                  })}
                  {section.id === 'wedding-details' && plannerShowsVenueFaq(gigType) && (
                    <VenueFaq eventType={basics.eventType || gigType} startTime={basics.startTime} team={basics.booked} />
                  )}
                  </div>
                </section>
                )
              })}
              <nav className="planner-section-nav" aria-label="Planner sections">
                {contentSections.map((section) => {
                  const tally = sectionProgress(section, progressFields, services.knownVenue)
                  const songs = section.id === 'reception' ? null : songListStat(section.fields, progressFields)
                  const tone = tally.omit ? 'plain' : progressTone(tally)
                  const status = sectionStatusLabel(tally, songs, section.title)
                  const subs = section.id === 'reception' ? receptionGroups(section) : []
                  const current = section.id === selectedId && !hashParts.anchor
                  const boxClass = `planner-section-box is-${tone}${current ? ' is-current' : ''}${section.id === 'ceremony' ? ' is-tone-ceremony' : ''}${section.id === 'cocktail-hour' ? ' is-tone-cocktail' : ''}`
                  return (
                    <div key={section.id} className="planner-section-nav__group">
                      {section.id === 'reception' ? (
                        <div className={`${boxClass} planner-section-box--heading`}>
                          <span className="planner-section-box__name">{section.title}</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className={boxClass}
                          aria-current={current ? 'true' : undefined}
                          onClick={() => selectSection(section.id)}
                        >
                          <span className="planner-section-box__name">{section.title}</span>
                          {status && <span className="planner-section-box__pct">{status}</span>}
                        </button>
                      )}
                      {subs.map((sub) => {
                        const subSongs = songListStat(sub.fields, progressFields)
                        const subTally = sectionProgress(
                          { ...section, fields: sub.fields },
                          progressFields,
                          services.knownVenue,
                        )
                        const subTone = progressTone(subTally)
                        const subStatus = sectionStatusLabel(subTally, subSongs, sub.title)
                        return (
                          <button
                            key={sub.anchor}
                            type="button"
                            className={`planner-section-box planner-section-box--sub is-${subTone}${hashParts.anchor === sub.anchor ? ' is-current' : ''}`}
                            aria-current={hashParts.anchor === sub.anchor ? 'true' : undefined}
                            onClick={() => selectSection(section.id, sub.anchor)}
                          >
                            <span className="planner-section-box__name">{sub.title}</span>
                            {subStatus && <span className="planner-section-box__pct">{subStatus}</span>}
                          </button>
                        )
                      })}
                    </div>
                  )
                })}
              </nav>
              </div>

              <div className="planner-savebar-spacer" aria-hidden="true" />
              <div className="planner-savebar" ref={saveBarRef}>
                <div className={`planner-progress is-${progressLook}`} aria-label={`Planner progress ${progress} percent`}>
                  <div className="planner-progress__fill" style={{ width: `${progress}%` }} />
                  <span>{progress}% answered</span>
                </div>
                <div className="planner-savebar__status" aria-live="polite">
                  {saving && !saveFailed && <p>Saving…</p>}
                  {saveFailed && <p className="planner-savebar__error">{saveMessage}</p>}
                  {!saving && !saveFailed && saveMessage && <p>{saveMessage}</p>}
                  {draftNote && dirty && <p className="planner-draft-note">We restored changes you hadn't saved yet</p>}
                  {!saveMessage && dirty && <p>Unsaved changes</p>}
                  {savedLabel && !saveFailed && (
                    <p className="planner-savebar__time">
                      Last saved {compactBar ? savedLabelShort : savedLabel}
                    </p>
                  )}
                </div>
                <button type="submit" className="btn" disabled={saving || locked || copy === 'offline'}>
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </>
        )}
      </main>
    </div>
    </LearnLiveProvider>
  )
}
