import { useEffect, useMemo, useRef, useState } from 'react'
import { plannerLocked } from '../planner/format'
import { formatUpdatedStamp } from '../lib/timestamps'
import '../planner/planner.css'
import {
  isPrivateResidenceMatch,
  isPrivateResidenceQuery,
  loadGooglePlace,
  PRIVATE_RESIDENCE_NAME,
  searchVenues,
  withPrivateResidenceOption,
  type VenueMatch,
} from '../planner/venueSearch'
import {
  adminAddCouple,
  adminCouple,
  adminDeleteCouple,
  adminList,
  adminListFromScript,
  adminPhotos,
  adminReminderDone,
  adminReminders,
  adminSetStatus,
  makeClientDoc,
  clearAdminKey,
  matchesStages,
  plannerLink,
  saveAdminKey,
  sortCouples,
  storedAdminKey,
  type NewCoupleInput,
} from './api'
import { completionTone, coupleProgress } from './progress'
import { clearPipelineCache, coupleLocallyEdited, mergeFreshCouples, readPipelineCache, writePipelineCache } from './listCache'
import { applyHydratedPhotos, keepCachedPhoto, mergeCouplePhotos } from './photoMerge'
import {
  couplePhotoKey,
  hydrateCouplePhoto,
  readCachedPhotos,
  tokensNeedingPhotoFetch,
  writeCachedPhoto,
} from '../photoCache'
import { isScriptTimeout } from '../planner/scriptFetch'
import { prefetchBookedPlanners } from './prefetchPlanners'
import { couplePlaylistName, playlistChoices, playlistSongCountLabel } from './songs'
import type { PendingPlaylist, SpotifyPlaylistResult } from './spotify'
import { stageOf, type BookingStage, type PipelineCouple, type PipelineDetail } from './types'
import { LEAD_STAGES, coupleLabel, formatLeadDate, isBookedGig, nextLeadStage, stageTone } from './leadStage'
import { readCardToken, readRemindersView, urlWithCard, urlWithList, urlWithRemindersView } from './cardRoute'
import { RemindersButton, RemindersDropdown, RemindersPage } from './RemindersPanel'
import {
  clearReminderCache,
  dueReminderCount,
  etTodayIso,
  markReminderDoneLocal,
  occurrenceKey,
  readReminderCache,
  reminderCacheFresh,
  writeReminderCache,
  type PipelineReminder,
} from './reminders'
import LeadStageCard from './LeadStageCard'
import { useStandalone } from '../standalone'
import ThemeToggle from '../lib/ThemeToggle'
import GigNotebook from './GigNotebook'
import {
  applyCardPatch,
  cardHasUnsavedChanges,
  cardSaveDisabled,
  cardSaveErrorText,
  cardSaveLabel,
  cardSavePatch,
  cardWarnsOnLeave,
  deferredEdits,
  hasEdits,
  rebaseLocalCard,
} from './cardEdits'
import { shouldKeepLocalCard } from './refresh'
import { TASK_SAVE_COALESCE_MS, createSaveChain, createTaskSaveScheduler, isBookingTasksOnlyPatch, persistCardPatch } from './cardSave'
import { cardHeading } from './gig'
import { gigTypeLabel, resolvedLockDays } from '../planner/gigType'
import LeadSourceSelect from './LeadSourceSelect'
import { FIXTURE_COUPLES, FIXTURE_SOURCES, fixtureMode, fixtureReminders } from './fixtures'
import type { NotebookPatch } from './api'

const STAGES: BookingStage[] = [...LEAD_STAGES]
const ADD_STAGES: BookingStage[] = ['Inquiry', 'Follow up', 'Brochure sent', 'Brochure submitted', 'Contract sent', 'Booked']
const STAGE_FILTER_KEY = 'anders-pipeline-booking-stages'

function asStage(value: unknown): BookingStage | null {
  if (typeof value !== 'string') return null
  if (value === 'Not booked' || value === 'Not yet booked') return 'Inquiry'
  return STAGES.includes(value as BookingStage) ? (value as BookingStage) : null
}

/** One stage at a time. A stored array of several stages (the previous filter) becomes Booked. */
function readStoredStage(): BookingStage {
  try {
    const raw = localStorage.getItem(STAGE_FILTER_KEY)
    if (!raw) return 'Booked'
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      return asStage(raw) ?? 'Booked'
    }
    if (typeof parsed === 'string') return asStage(parsed) ?? 'Booked'
    if (Array.isArray(parsed) && parsed.length === 1) return asStage(parsed[0]) ?? 'Booked'
    return 'Booked'
  } catch {
    return 'Booked'
  }
}
/** Collapsed cards use a short calendar date. Other dates stay as stored. */
function formatCardDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
  if (!match) return value.trim()
  return `${match[2]}/${match[3]}/${match[1].slice(2)}`
}

function updatedLineFor(couple: PipelineCouple): string {
  const raw = couple.lastUpdated == null ? '' : String(couple.lastUpdated).trim()
  if (!raw) return ''
  const when = formatUpdatedStamp(raw)
  if (!when) return ''
  const who = couple.updatedBy === 'Anders' ? 'by Anders' : couple.updatedBy === 'couple' ? 'by couple' : ''
  const sections = couple.lastSections?.trim()
  const base = who ? `Last updated ${when} ${who}` : `Last updated ${when}`
  return sections ? `${base} · ${sections}` : base
}

function cardControl(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    Boolean(target.closest('button, a, input, textarea, select, label, summary, details, .pipeline-notebooks, .pipeline-dialog-backdrop, .pipeline-save-row'))
  )
}

/** Close a tab opened for the info sheet. If Safari will not close it, leave a short note instead of about:blank. */
function closePreview(preview: Window | null) {
  if (!preview) return
  try {
    if (!preview.closed) preview.close()
  } catch {
    /* The tab can outlive the call on iPhone. */
  }
  try {
    if (preview.closed) return
    const doc = preview.document
    doc.open()
    doc.write('<!DOCTYPE html><title>Info sheet not saved</title><body><p></p></body>')
    doc.close()
    const note = doc.querySelector('p')
    if (note) note.textContent = 'The info sheet was not saved. You can close this tab.'
    preview.close()
  } catch {
    /* Cross-origin or already gone. */
  }
}

function PlannerLinkButton({ token }: { token: string }) {
  const [copied, setCopied] = useState(false)
  const link = plannerLink(token)
  return (
    <button
      type="button"
      className="pipeline-pill pipeline-planner-link"
      onClick={() => {
        void navigator.clipboard.writeText(link).then(() => {
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1500)
        })
      }}
    >
      {copied ? 'Copied' : 'PlannerLink'}
    </button>
  )
}

function spotifyOauthMessage(code: string): string {
  if (code === 'access_denied') return 'Spotify sign-in was cancelled. The playlist was not created.'
  return 'Spotify could not sign in. Please try the playlist again.'
}

function spotifySessionReady(): boolean {
  try {
    const raw = localStorage.getItem('anders-pipeline-spotify-token')
    if (!raw) return false
    const parsed = JSON.parse(raw) as { access?: string; refresh?: string; expires?: number; scopes?: string }
    const scopes = parsed.scopes ?? ''
    if (!scopes.includes('playlist-modify-private') || !scopes.includes('playlist-modify-public')) return false
    return Boolean(parsed.access && ((parsed.expires ?? 0) > Date.now() + 30_000 || parsed.refresh))
  } catch {
    return false
  }
}

type CreateToast = { kind: 'working' | 'done' | 'error'; message: string; link?: string }

const EMPTY_COUPLE: NewCoupleInput = {
  names: '',
  date: '',
  venue: '',
  venueAddress: '',
  eventType: 'Wedding',
  gigType: 'Wedding',
  moreInfo: '',
  leadSource: '',
  startTime: '',
  length: '',
  guestCount: '',
  team: '',
  bookingStatus: 'Booked',
  live: false,
  dj: false,
  photobooth: false,
  knownVenue: false,
  genderNeutral: false,
}

function messageFor(error: unknown): string {
  const text = error instanceof Error ? error.message : ''
  if (text === 'unauthorized' || text === 'forbidden') return 'That passphrase was not accepted.'
  if (text === 'missing_couple') return 'That couple could not be opened.'
  return text || 'Something went wrong. Please try again.'
}

export default function PipelineApp() {
  const standalone = useStandalone()
  const fixture = useMemo(() => fixtureMode(), [])
  const [key, setKey] = useState(fixture ? 'fixture' : storedAdminKey)
  const [draftKey, setDraftKey] = useState('')
  const cachedCouples = useMemo(() => (fixture ? FIXTURE_COUPLES : readPipelineCache()), [fixture])
  const serverList = useRef<PipelineCouple[]>(cachedCouples ?? [])
  const cardGuards = useRef(new Map<string, { dirty: boolean; saving: boolean; revert: () => void }>())
  const loadInFlight = useRef(false)
  const lastLoadAt = useRef(0)
  const loadStartedAt = useRef(0)
  const lastCardSaveAt = useRef(new Map<string, number>())
  const refreshQueued = useRef(false)
  const refreshNowQueued = useRef(false)
  const listReady = useRef(false)
  const [couples, setCouples] = useState<PipelineCouple[]>(cachedCouples ?? [])
  const [leadSources, setLeadSources] = useState<string[]>(fixture ? FIXTURE_SOURCES : [])
  const [activeStage, setActiveStage] = useState<BookingStage>(() => asStage(fixture?.stage) ?? readStoredStage())
  const [status, setStatus] = useState<'gate' | 'loading' | 'ready' | 'error'>(() => {
    if (fixture) return 'ready'
    if (!storedAdminKey()) return 'gate'
    return cachedCouples ? 'ready' : 'loading'
  })
  const [copy, setCopy] = useState<'updating' | 'live' | 'offline' | 'unreachable'>(() => {
    const params = new URLSearchParams(window.location.search)
    if (fixture && params.get('updating') === '1') return 'updating'
    if (fixture && params.get('offline') === '1') return 'offline'
    return fixture || !cachedCouples ? 'live' : 'updating'
  })
  const [stageMenu, setStageMenu] = useState(false)
  const loadEpoch = useRef(0)
  const [notice, setNotice] = useState('')
  const [noticeHref, setNoticeHref] = useState('')
  function showNotice(value: string, href = '') {
    setNotice(value)
    setNoticeHref(href)
  }
  const [error, setError] = useState(() => {
    const oauthError = new URLSearchParams(window.location.search).get('error')
    return oauthError ? spotifyOauthMessage(oauthError) : ''
  })
  const [adding, setAdding] = useState(Boolean(fixture?.add))
  const [gigStep, setGigStep] = useState<'type' | 'details'>(fixture?.add && fixture.add !== 'type' ? 'details' : 'type')
  const [form, setForm] = useState<NewCoupleInput>(() => {
    if (fixture?.add === 'party') return { ...EMPTY_COUPLE, gigType: 'Party', eventType: 'Party', live: true, names: 'Avery Chen', moreInfo: '40th birthday' }
    if (fixture?.add === 'wedding') return { ...EMPTY_COUPLE, names: 'Jordan & Sam' }
    return EMPTY_COUPLE
  })
  const [venueQuery, setVenueQuery] = useState('')
  const [venues, setVenues] = useState<VenueMatch[]>([])
  const [createToast, setCreateToast] = useState<CreateToast | null>(null)
  const createTimer = useRef(0)
  const addFormRef = useRef<HTMLFormElement>(null)
  const [spotifyReady, setSpotifyReady] = useState(spotifySessionReady)
  const [createdPlaylist, setCreatedPlaylist] = useState<SpotifyPlaylistResult | null>(null)
  const [openToken, setOpenToken] = useState(() => readCardToken(typeof window === 'undefined' ? '' : window.location.search))
  const [remindersOpen, setRemindersOpen] = useState(() => readRemindersView(typeof window === 'undefined' ? '' : window.location.search))
  const [reminderMenu, setReminderMenu] = useState(false)
  const [reminders, setReminders] = useState<PipelineReminder[]>(() => (fixture ? fixtureReminders() : readReminderCache()?.reminders ?? []))
  const [reminderToday, setReminderToday] = useState(() => (fixture ? etTodayIso() : readReminderCache()?.today || etTodayIso()))
  const [remindersLoading, setRemindersLoading] = useState(false)
  const [reminderError, setReminderError] = useState('')
  const [reminderBusy, setReminderBusy] = useState('')
  const listScroll = useRef(0)
  const pushedCard = useRef(false)
  const pushedReminders = useRef(false)
  const openTokenRef = useRef(openToken)
  openTokenRef.current = openToken
  const remindersOpenRef = useRef(remindersOpen)
  remindersOpenRef.current = remindersOpen
  const reminderLoadAt = useRef(0)
  const reminderInFlight = useRef(false)

  const visible = useMemo(
    () => sortCouples(couples, activeStage === 'Completed' ? 'desc' : 'asc').filter((couple) => matchesStages(couple, activeStage)),
    [couples, activeStage],
  )
  const stageCounts = useMemo(() => {
    const counts = Object.fromEntries(STAGES.map((stage) => [stage, 0])) as Record<BookingStage, number>
    for (const couple of couples) counts[stageOf(couple.bookingStatus)] += 1
    return counts
  }, [couples])
  function rememberSavedCard(next: PipelineCouple) {
    lastCardSaveAt.current.set(next.token, Date.now())
    const previous = serverList.current.find((item) => item.token === next.token)
    const photo = keepCachedPhoto(next.photo, previous?.photo)
    const merged = { ...next, photo }
    if (previous) serverList.current = serverList.current.map((item) => (item.token === merged.token ? merged : item))
    else serverList.current = [...serverList.current, merged]
    writePipelineCache(serverList.current)
  }

  function applyFresh(list: PipelineCouple[]) {
    const withPhotos = mergeCouplePhotos(list, serverList.current)
    setCouples((current) =>
      mergeFreshCouples(withPhotos, current, serverList.current, (token, local, baseline) => {
        const guard = cardGuards.current.get(token)
        return shouldKeepLocalCard({
          dirty: guard ? guard.dirty : Boolean(baseline && coupleLocallyEdited(local, baseline)),
          saving: Boolean(guard?.saving),
          savedAt: lastCardSaveAt.current.get(token) ?? 0,
          loadStartedAt: loadStartedAt.current,
        })
      }).map((item) => {
        const local = current.find((couple) => couple.token === item.token)
        const photo =
          item.photoKey && local?.photoKey && item.photoKey !== local.photoKey
            ? item.photo
            : keepCachedPhoto(item.photo, local?.photo)
        return { ...item, photo }
      }),
    )
    serverList.current = withPhotos
    writePipelineCache(withPhotos)
  }

  async function hydrateCachedPhotos(list: PipelineCouple[]) {
    const cached = await readCachedPhotos(list.map((couple) => couple.token).filter(Boolean))
    return list.map((couple) => {
      const next = hydrateCouplePhoto(couple, cached[couple.token])
      const photoKey = couplePhotoKey(next)
      if (photoKey && next.photo.startsWith('data:image') && !cached[couple.token]?.dataUrl) {
        void writeCachedPhoto(couple.token, photoKey, next.photo)
      }
      return next
    })
  }

  async function applyPhotoBatch(batch: { photos: Record<string, string>; photoKeys: Record<string, string> }) {
    const kept = new Map<string, { photo: string; photoKey: string }>()
    await Promise.all(
      Object.keys(batch.photos).map(async (token) => {
        const photo = batch.photos[token]
        if (!photo) return
        const couple = serverList.current.find((item) => item.token === token)
        const photoKey = (batch.photoKeys[token] || (couple ? couplePhotoKey(couple) : '')).trim()
        const stored = await writeCachedPhoto(token, photoKey, photo)
        kept.set(token, { photo: stored?.dataUrl || photo, photoKey: photoKey || couple?.photoKey || '' })
      }),
    )
    const apply = (couple: PipelineCouple) => {
      const next = kept.get(couple.token)
      if (!next) return couple
      return { ...couple, photo: next.photo, photoKey: next.photoKey || couple.photoKey }
    }
    setCouples((current) => current.map(apply))
    serverList.current = serverList.current.map(apply)
    writePipelineCache(serverList.current)
  }

  async function fillPhotos(nextKey: string, epoch: number) {
    if (nextKey === 'fixture') return
    const hydrated = await hydrateCachedPhotos(serverList.current)
    if (epoch !== loadEpoch.current) return
    setCouples((current) => applyHydratedPhotos(current, hydrated))
    serverList.current = applyHydratedPhotos(serverList.current, hydrated)
    const cached = await readCachedPhotos(serverList.current.map((couple) => couple.token))
    const tokens = tokensNeedingPhotoFetch(serverList.current, cached)
    if (!tokens.length) return
    try {
      await adminPhotos(nextKey, tokens, (batch) => {
        if (epoch !== loadEpoch.current) return
        return applyPhotoBatch(batch)
      })
    } catch {
      /* Cached thumbnails stay on the cards if the photo request fails. */
    }
  }

  function cardsBusy() {
    return [...cardGuards.current.values()].some((guard) => guard.dirty || guard.saving)
  }

  function authFailure(reason: unknown) {
    return reason instanceof Error && (reason.message === 'unauthorized' || reason.message === 'forbidden')
  }

  function hasSavedCopy() {
    return serverList.current.length > 0
  }

  function showStaleCopy() {
    setCopy(navigator.onLine ? 'unreachable' : 'offline')
    setStatus('ready')
    listReady.current = true
  }

  async function fetchList(nextKey: string, epoch: number) {
    const delays = [1500, 4000]
    let last: unknown
    for (let attempt = 0; attempt < 3; attempt++) {
      if (epoch !== loadEpoch.current) return null
      try {
        return await adminList(nextKey)
      } catch (reason) {
        if (authFailure(reason)) throw reason
        last = reason
        if (isScriptTimeout(reason) || attempt >= delays.length || epoch !== loadEpoch.current) break
        if (hasSavedCopy()) setCopy('updating')
        await new Promise((resolve) => window.setTimeout(resolve, delays[attempt]))
      }
    }
    throw last
  }

  async function revalidateListFromScript(nextKey: string, epoch: number) {
    try {
      const fresh = await adminListFromScript(nextKey)
      if (epoch !== loadEpoch.current) return
      applyFresh(fresh.couples)
      setLeadSources(fresh.leadSources)
      prefetchBookedPlanners(nextKey, fresh.couples)
      void fillPhotos(nextKey, epoch)
    } catch {
      /* The cache copy stays on screen if Sheets is slow or unreachable. */
    }
  }

  async function load(nextKey: string) {
    if (!nextKey || nextKey === 'fixture' || loadInFlight.current) return
    const epoch = ++loadEpoch.current
    loadInFlight.current = true
    loadStartedAt.current = Date.now()
    if (couples.length === 0 && !hasSavedCopy()) setStatus('loading')
    setError('')
    try {
      const result = await fetchList(nextKey, epoch)
      if (!result || epoch !== loadEpoch.current) return
      saveAdminKey(nextKey)
      setKey(nextKey)
      applyFresh(result.couples)
      setLeadSources(result.leadSources)
      setCopy('live')
      setStatus('ready')
      lastLoadAt.current = Date.now()
      listReady.current = true
      refreshQueued.current = false
      prefetchBookedPlanners(nextKey, result.couples)
      void fillPhotos(nextKey, epoch)
      void revalidateListFromScript(nextKey, epoch)
      void loadRemindersRef.current(nextKey)
    } catch (reason) {
      if (epoch !== loadEpoch.current) return
      if (authFailure(reason)) {
        clearAdminKey()
        setKey('')
        setCouples([])
        clearPipelineCache()
        clearReminderCache()
        setReminders([])
        setCopy('live')
        setStatus('gate')
        setError(messageFor(reason))
        return
      }
      if (!hasSavedCopy()) {
        setStatus(storedAdminKey() ? 'error' : 'gate')
        setError(messageFor(reason))
        return
      }
      showStaleCopy()
    } finally {
      if (epoch === loadEpoch.current) {
        loadInFlight.current = false
        if (refreshNowQueued.current) {
          refreshNowQueued.current = false
          refreshNow(true)
        }
      }
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const oauthError = params.get('error')
    if (oauthError) {
      const url = new URL(window.location.href)
      url.searchParams.delete('error')
      url.searchParams.delete('state')
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)
      return
    }
    const code = params.get('code')
    if (!code) return
    void (async () => {
      const spotify = await import('./spotify')
      let pending: PendingPlaylist | null = null
      try {
        pending = await spotify.finishSpotifyLogin(code, params.get('state') ?? '')
        setSpotifyReady(spotify.spotifyConnected())
        if (!pending) {
          setNotice('Spotify is connected on this browser.')
          setNoticeHref('')
          return
        }
        const result = await spotify.createSpotifyPlaylist(pending.name, pending.songs)
        spotify.clearReauthorize()
        setCreatedPlaylist(result)
      } catch (reason) {
        if (pending && spotify.shouldReauthorize(reason)) {
          spotify.markReauthorize()
          spotify.rememberPlaylist(pending)
          await spotify.beginSpotifyLogin(true)
          return
        }
        setError(messageFor(reason))
      }
    })()
  }, [])

  useEffect(() => {
    if (fixture || !cachedCouples?.length) return
    let cancelled = false
    void hydrateCachedPhotos(cachedCouples).then((hydrated) => {
      if (cancelled) return
      const byToken = new Map(hydrated.map((couple) => [couple.token, couple]))
      const apply = (couple: PipelineCouple) => {
        const cached = byToken.get(couple.token)
        if (!cached || couple.photo.startsWith('data:image')) return couple
        if (couple.photoKey && cached.photoKey && couple.photoKey !== cached.photoKey) return couple
        return { ...couple, photo: cached.photo, photoKey: couple.photoKey || cached.photoKey }
      }
      setCouples((current) => current.map(apply))
      serverList.current = serverList.current.map(apply)
    })
    return () => {
      cancelled = true
    }
  }, [cachedCouples, fixture])

  useEffect(() => {
    if (!adding) return
    addFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const timer = window.setTimeout(() => {
      document.getElementById('names')?.focus({ preventScroll: true })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [adding])

  useEffect(() => () => window.clearTimeout(createTimer.current), [])

  const loadRef = useRef(load)
  loadRef.current = load
  useEffect(() => {
    if (fixture) return
    const saved = storedAdminKey()
    if (!saved) return
    void loadRef.current(saved)
    void loadRemindersRef.current(saved)
    return () => {
      loadEpoch.current += 1
      loadInFlight.current = false
    }
  }, [fixture])
  const keyRef = useRef(key)
  keyRef.current = key
  const refreshRef = useRef(refreshFromForeground)
  refreshRef.current = refreshFromForeground
  function confirmLeave() {
    const dirty = [...cardGuards.current.values()].filter((guard) => guard.dirty)
    if (dirty.length === 0) return true
    if (!window.confirm('You have unsaved changes. Leave without saving?')) return false
    for (const guard of dirty) guard.revert()
    return true
  }
  function restoreListScroll() {
    const top = listScroll.current
    window.requestAnimationFrame(() => {
      window.scrollTo(0, top)
    })
  }
  function openCard(token: string) {
    if (!token || token === openTokenRef.current) return
    if (openTokenRef.current && !confirmLeave()) return
    if (!openTokenRef.current) listScroll.current = window.scrollY
    const next = urlWithCard(window.location.href, token)
    if (openTokenRef.current) window.history.replaceState({ pipelineCard: token }, '', next)
    else {
      window.history.pushState({ pipelineCard: token }, '', next)
      pushedCard.current = true
    }
    setOpenToken(token)
    window.scrollTo(0, 0)
  }
  const closingCard = useRef(false)
  const closeCardRef = useRef<(fromHistory?: boolean) => void>(() => undefined)
  function finishClose() {
    setOpenToken('')
    pushedCard.current = false
    restoreListScroll()
  }
  function closeCard(fromHistory = false) {
    if (!openTokenRef.current) return
    if (!fromHistory) {
      if (!confirmLeave()) return
      closingCard.current = true
      if (pushedCard.current) {
        window.history.back()
        return
      }
      window.history.replaceState({}, '', urlWithCard(window.location.href, ''))
      closingCard.current = false
      finishClose()
      return
    }
    if (closingCard.current) {
      closingCard.current = false
      finishClose()
      return
    }
    const dirty = [...cardGuards.current.values()].filter((guard) => guard.dirty)
    if (dirty.length > 0) {
      if (!window.confirm('You have unsaved changes. Leave without saving?')) {
        window.history.pushState({ pipelineCard: openTokenRef.current }, '', urlWithCard(window.location.href, openTokenRef.current))
        pushedCard.current = true
        return
      }
      for (const guard of dirty) guard.revert()
    }
    finishClose()
  }
  closeCardRef.current = closeCard
  const closingReminders = useRef(false)
  function finishCloseReminders() {
    setRemindersOpen(false)
    pushedReminders.current = false
    restoreListScroll()
  }
  function openReminders() {
    if (remindersOpenRef.current) return
    if (!confirmLeave()) return
    setReminderMenu(false)
    listScroll.current = window.scrollY
    const next = urlWithRemindersView(urlWithCard(window.location.href, ''), true)
    window.history.pushState({ pipelineReminders: true }, '', next)
    pushedReminders.current = true
    setRemindersOpen(true)
    window.scrollTo(0, 0)
  }
  function closeReminders(fromHistory = false) {
    if (!remindersOpenRef.current) return
    if (!fromHistory) {
      if (!confirmLeave()) return
      closingReminders.current = true
      if (pushedReminders.current) {
        window.history.back()
        return
      }
      window.history.replaceState({}, '', urlWithList(window.location.href))
      closingReminders.current = false
      finishCloseReminders()
      return
    }
    if (closingReminders.current) {
      closingReminders.current = false
      finishCloseReminders()
      return
    }
    finishCloseReminders()
  }
  async function markReminderDone(reminder: PipelineReminder) {
    const keyName = occurrenceKey(reminder)
    if (reminderBusy === keyName) return
    setReminderBusy(keyName)
    setReminderError('')
    const previous = reminders
    setReminders((current) => markReminderDoneLocal(current, reminder.id, reminder.date))
    try {
      if (key !== 'fixture') await adminReminderDone(key, reminder.id, reminder.date)
      const next = markReminderDoneLocal(previous, reminder.id, reminder.date)
      writeReminderCache(reminderToday, next)
    } catch (reason) {
      setReminders(previous)
      setReminderError(messageFor(reason))
    } finally {
      setReminderBusy('')
    }
  }
  function registerGuard(token: string, guard: { dirty: boolean; saving: boolean; revert: () => void } | null) {
    if (!guard) cardGuards.current.delete(token)
    else cardGuards.current.set(token, guard)
    if (refreshNowQueued.current && ![...cardGuards.current.values()].some((item) => item.saving)) {
      refreshNow(true)
      return
    }
    if (refreshQueued.current) refreshFromForeground()
  }
  async function loadReminders(nextKey: string, force = false) {
    if (!nextKey) return
    if (nextKey === 'fixture') {
      setReminders(fixtureReminders())
      setReminderToday(etTodayIso())
      setReminderError('')
      return
    }
    const cached = readReminderCache()
    if (!force && reminderCacheFresh(cached) && cached) {
      setReminders(cached.reminders)
      setReminderToday(cached.today)
      reminderLoadAt.current = cached.at
      return
    }
    if (reminderInFlight.current) return
    reminderInFlight.current = true
    setRemindersLoading(true)
    try {
      const result = await adminReminders(nextKey)
      setReminders(result.reminders)
      setReminderToday(result.today || etTodayIso())
      writeReminderCache(result.today || etTodayIso(), result.reminders)
      reminderLoadAt.current = Date.now()
      setReminderError('')
    } catch (reason) {
      if (authFailure(reason)) throw reason
      setReminderError(messageFor(reason))
    } finally {
      reminderInFlight.current = false
      setRemindersLoading(false)
    }
  }
  const loadRemindersRef = useRef(loadReminders)
  loadRemindersRef.current = loadReminders

  function refreshNow(confirmed = false) {
    const adminKey = keyRef.current
    if (!adminKey) return
    if (adminKey === 'fixture') {
      setCopy('updating')
      window.setTimeout(() => {
        setCouples(FIXTURE_COUPLES)
        setReminders(fixtureReminders())
        setReminderToday(etTodayIso())
        setCopy('live')
      }, 250)
      return
    }
    void loadRemindersRef.current(adminKey, true).catch(() => undefined)
    if (!listReady.current || loadInFlight.current) {
      refreshNowQueued.current = true
      if (hasSavedCopy()) setCopy('updating')
      return
    }
    const guards = [...cardGuards.current.values()]
    if (!confirmed && guards.some((guard) => guard.dirty)) {
      if (!window.confirm('A card has unsaved changes. Refresh the other cards and keep those edits?')) return
    }
    if (guards.some((guard) => guard.saving)) {
      refreshNowQueued.current = true
      if (hasSavedCopy()) setCopy('updating')
      return
    }
    refreshNowQueued.current = false
    if (hasSavedCopy()) setCopy('updating')
    void loadRef.current(adminKey)
  }
  function refreshFromForeground() {
    const adminKey = keyRef.current
    if (!adminKey || adminKey === 'fixture' || !listReady.current) return
    if (loadInFlight.current) return
    if (Date.now() - lastLoadAt.current < 30_000) {
      refreshQueued.current = false
      return
    }
    if (cardsBusy()) {
      refreshQueued.current = true
      return
    }
    refreshQueued.current = false
    void loadRef.current(adminKey)
    void loadRemindersRef.current(adminKey, true).catch(() => undefined)
  }
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (![...cardGuards.current.values()].some((guard) => guard.dirty)) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [])
  useEffect(() => {
    if (!key || key === 'fixture') return
    let timer = 0
    const schedule = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => refreshRef.current(), 80)
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') schedule()
    }
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) schedule()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', schedule)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', schedule)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [key])

  useEffect(() => {
    if (!key || key === 'fixture') return
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      refreshRef.current()
    }, 120_000)
    return () => window.clearInterval(timer)
  }, [key])

  useEffect(() => {
    if (!key) return
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      void loadRemindersRef.current(key, true).catch(() => undefined)
    }, 180_000)
    return () => window.clearInterval(timer)
  }, [key])

  useEffect(() => {
    if (copy !== 'offline' && copy !== 'unreachable') return
    const retry = () => {
      const adminKey = keyRef.current
      if (!adminKey || adminKey === 'fixture') return
      void loadRef.current(adminKey)
    }
    const tick = () => {
      if (document.visibilityState === 'visible') retry()
    }
    window.addEventListener('online', retry)
    const timer = window.setInterval(tick, 20_000)
    return () => {
      window.removeEventListener('online', retry)
      window.clearInterval(timer)
    }
  }, [copy])

  useEffect(() => {
    const query = venueQuery.trim()
    if (query.length < 3) {
      setVenues([])
      return
    }
    if (isPrivateResidenceQuery(query)) setVenues(withPrivateResidenceOption(query, []))
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      void searchVenues(query, controller.signal, crypto.randomUUID())
        .then((result) => setVenues(result.matches))
        .catch(() => setVenues(withPrivateResidenceOption(query, [])))
    }, 250)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [venueQuery])

  useEffect(() => {
    try {
      localStorage.setItem(STAGE_FILTER_KEY, JSON.stringify(activeStage))
    } catch {
      // Private browsing can reject storage. The in-memory filter still works.
    }
  }, [activeStage])

  useEffect(() => {
    const token = readCardToken(window.location.search)
    const remindersView = readRemindersView(window.location.search)
    if (!token && !remindersView) return
    const listHref = urlWithList(window.location.href)
    window.history.replaceState({ pipelineList: true }, '', listHref)
    if (remindersView) {
      const remindersHref = urlWithRemindersView(listHref, true)
      window.history.pushState({ pipelineReminders: true }, '', remindersHref)
      pushedReminders.current = true
    }
    if (token) {
      const cardHref = urlWithCard(remindersView ? urlWithRemindersView(listHref, true) : listHref, token)
      window.history.pushState({ pipelineCard: token }, '', cardHref)
      pushedCard.current = true
    }
  }, [])

  useEffect(() => {
    const onPop = () => {
      const token = readCardToken(window.location.search)
      const remindersView = readRemindersView(window.location.search)
      setRemindersOpen(remindersView)
      setReminderMenu(false)
      if (token) {
        setOpenToken(token)
        window.scrollTo(0, 0)
        return
      }
      if (openTokenRef.current) {
        closeCardRef.current(true)
        return
      }
      setOpenToken('')
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    if (status !== 'ready' || !openToken) return
    if (couples.some((couple) => couple.token === openToken)) return
    if (copy === 'updating') return
    setOpenToken('')
    window.history.replaceState({}, '', urlWithCard(window.location.href, ''))
  }, [status, openToken, couples, copy])

  async function withDetail(couple: PipelineCouple, task: (detail: PipelineDetail) => Promise<void>) {
    showNotice('')
    setError('')
    try {
      const detail = await adminCouple(key, couple.token)
      await task(detail)
    } catch (reason) {
      setError(messageFor(reason))
    }
  }

  return (
    <div className={`pipeline${openToken ? ' is-card-open' : ''}${remindersOpen && !openToken ? ' is-reminders-open' : ''}`}>
      {createToast && (
        <div className={`pipeline-toast is-${createToast.kind}`} role={createToast.kind === 'error' ? 'alert' : 'status'}>
          <p>
            {createToast.kind === 'working' && <span className="pipeline-spinner" aria-hidden="true" />}
            {createToast.message}
          </p>
          {(createToast.link || createToast.kind !== 'working') && (
            <div className="pipeline-toast__actions">
              {createToast.link && (
                <a href={createToast.link} target="_blank" rel="noopener noreferrer">
                  Open planner
                </a>
              )}
              <button type="button" onClick={() => {
                window.clearTimeout(createTimer.current)
                setCreateToast(null)
              }}>
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}
      {!openToken && !remindersOpen && (
      <div className="pipeline-pin">
      <header className="pipeline-top">
        <div className="pipeline-brand">
          <h1>PIPELINE</h1>
          <p>AH Music</p>
        </div>
        <div className="pipeline-top__actions">
          <ThemeToggle />
          {status === 'ready' && (
            <div className="pipeline-filters">
              <div className="pipeline-stage">
                <button
                  type="button"
                  className={`is-on ${stageTone(activeStage)}`}
                  aria-expanded={stageMenu}
                  aria-haspopup="menu"
                  onClick={() => setStageMenu((current) => !current)}
                >
                  {activeStage} ({stageCounts[activeStage]})
                </button>
                {stageMenu && (
                  <div className="pipeline-stage__menu" role="menu">
                    {STAGES.map((stage) => (
                      <button
                        key={stage}
                        type="button"
                        role="menuitem"
                        className={stageTone(stage)}
                        onClick={() => {
                          setStageMenu(false)
                          if (stage === activeStage) return
                          if (!confirmLeave()) return
                          setActiveStage(stage)
                        }}
                      >
                        {stage} ({stageCounts[stage]})
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                disabled={copy === 'offline' || copy === 'unreachable'}
                onClick={() => {
                  setAdding((current) => !current)
                  setGigStep('type')
                }}
              >
                {adding ? 'Close form' : 'Add gig'}
              </button>
            </div>
          )}
          {status === 'ready' && (
            <div className="pipeline-reminders">
              <RemindersButton
                count={dueReminderCount(reminders, reminderToday)}
                open={reminderMenu}
                onClick={() => {
                  setStageMenu(false)
                  setReminderMenu((current) => !current)
                  if (!reminderMenu) void loadRemindersRef.current(key).catch(() => undefined)
                }}
              />
              {reminderMenu && (
                <RemindersDropdown
                  reminders={reminders}
                  today={reminderToday}
                  namesByToken={Object.fromEntries(couples.map((couple) => [couple.token, couple.names]))}
                  loading={remindersLoading}
                  error={reminderError}
                  busyKey={reminderBusy}
                  onOpenCouple={(token) => {
                    setReminderMenu(false)
                    openCard(token)
                  }}
                  onDone={(reminder) => void markReminderDone(reminder)}
                  onSeeAll={() => {
                    setReminderMenu(false)
                    openReminders()
                  }}
                  onClose={() => setReminderMenu(false)}
                />
              )}
            </div>
          )}
          {status === 'ready' && (
            <button type="button" onClick={() => refreshNow()} disabled={copy === 'updating'}>
              Refresh
            </button>
          )}
          {status === 'ready' && (
            <button
              type="button"
              onClick={() => {
                if (!confirmLeave()) return
                clearAdminKey()
                setKey('')
                setCouples([])
                clearReminderCache()
                setReminders([])
                setReminderMenu(false)
                setStatus('gate')
              }}
            >
              Lock
            </button>
          )}
        </div>
      </header>
      {status === 'ready' && copy === 'updating' && <p className="pipeline-note pipeline-note--sticky">Updating…</p>}
      {status === 'ready' && (copy === 'offline' || copy === 'unreachable') && (
        <p className="pipeline-note pipeline-note--sticky">
          {copy === 'offline' ? 'Offline, showing saved copy. Cards are read-only.' : "Couldn't reach the server, showing saved copy. Cards are read-only."}{' '}
          <button type="button" className="pipeline-note__retry" onClick={() => void load(key)}>
            Try again
          </button>
        </p>
      )}
      </div>
      )}
      <main className="pipeline-main">
        {status === 'gate' && (
          <form
            className="pipeline-gate"
            onSubmit={(event) => {
              event.preventDefault()
              void load(draftKey.trim())
            }}
          >
            <h2>Private pipeline</h2>
            <p>This page does not store wedding details. Enter the admin passphrase to load them.</p>
            <label htmlFor="admin-key">Passphrase</label>
            <input id="admin-key" type="password" value={draftKey} autoComplete="current-password" onChange={(event) => setDraftKey(event.target.value)} />
            {error && <p className="pipeline-error">{error}</p>}
            <p>
              <button className="gold" type="submit">
                Unlock
              </button>
            </p>
          </form>
        )}
        {status === 'loading' && <p>Loading gigs…</p>}
        {status === 'error' && (
          <p className="pipeline-error">
            {error}{' '}
            <button type="button" className="gold" onClick={() => void load(key)}>
              Try again
            </button>
          </p>
        )}
        {status === 'ready' && (
          <>
            {notice && (
              <p className="pipeline-note">
                {notice}
                {noticeHref && (
                  <>
                    {' '}
                    <a href={noticeHref} target="_blank" rel="noopener noreferrer">
                      Open the info sheet
                    </a>
                  </>
                )}
              </p>
            )}
            {error && <p className="pipeline-error">{error}</p>}
            {adding && (
              <form
                ref={addFormRef}
                className="pipeline-panel"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (gigStep !== 'details') return
                  const draft = {
                    ...form,
                    eventType: form.gigType === 'Corporate' ? 'Corporate Event' : form.gigType === 'Party' ? 'Party' : 'Wedding',
                    dj: form.gigType === 'Wedding' ? form.dj : false,
                    live: form.gigType === 'Wedding' ? form.live : true,
                  }
                  if (fixture) {
                    setAdding(false)
                    setCreateToast({ kind: 'done', message: `Planner created for ${draft.names}.` })
                    return
                  }
                  setAdding(false)
                  setError('')
                  window.clearTimeout(createTimer.current)
                  setCreateToast({ kind: 'working', message: 'Creating the planner…' })
                  void adminAddCouple(key, draft)
                    .then((result) => {
                      setForm(EMPTY_COUPLE)
                      setVenueQuery('')
                      setVenues([])
                      setCreateToast({
                        kind: 'done',
                        message: `Planner created for ${draft.names}.`,
                        link: result.link,
                      })
                      createTimer.current = window.setTimeout(() => {
                        setCreateToast((current) => (current?.kind === 'done' ? null : current))
                      }, 6000)
                      return load(key)
                    })
                    .catch((reason: unknown) => {
                      setCreateToast({ kind: 'error', message: messageFor(reason) })
                    })
                }}
              >
                {gigStep === 'type' ? (
                  <div className="pipeline-type-picker">
                    <h2>Add gig</h2>
                    <p>What kind of gig is this?</p>
                    {(['Wedding', 'Party', 'Corporate'] as const).map((gig) => (
                      <button
                        key={gig}
                        type="button"
                        onClick={() => {
                          setGigStep('details')
                          setForm({
                            ...EMPTY_COUPLE,
                            gigType: gig,
                            eventType: gig === 'Corporate' ? 'Corporate Event' : gig,
                            live: gig !== 'Wedding',
                            leadSource: form.leadSource,
                          })
                        }}
                      >
                        {gigTypeLabel(gig)}
                      </button>
                    ))}
                  </div>
                ) : (
                  <>
                <button type="button" className="pipeline-back-link" onClick={() => setGigStep('type')}>
                  ‹ Change gig type
                </button>
                <h2>Add gig · {gigTypeLabel(form.gigType)}</h2>
                <label htmlFor="names">{form.gigType === 'Wedding' ? 'Couple names' : 'Client name'}</label>
                <input id="names" value={form.names} onChange={(event) => setForm({ ...form, names: event.target.value })} required />
                {form.gigType !== 'Wedding' && (
                  <>
                    <label htmlFor="more-info">More info</label>
                    <input
                      id="more-info"
                      value={form.moreInfo}
                      placeholder="Company, or the reason for the party"
                      onChange={(event) => setForm({ ...form, moreInfo: event.target.value })}
                    />
                  </>
                )}
                <label htmlFor="event-date">Event date</label>
                <input id="event-date" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} required />
                <div className="pipeline-suggest">
                  <label htmlFor="venue">Venue</label>
                  <input
                    id="venue"
                    value={form.venue}
                    autoComplete="off"
                    placeholder="Start typing a venue name"
                    onChange={(event) => {
                      setForm({ ...form, venue: event.target.value })
                      setVenueQuery(event.target.value)
                    }}
                  />
                  {venues.length > 0 && (
                    <ul>
                      {venues.map((place) => (
                        <li key={place.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setVenues([])
                              if (isPrivateResidenceMatch(place)) {
                                setForm((current) => ({ ...current, venue: PRIVATE_RESIDENCE_NAME, venueAddress: '' }))
                                return
                              }
                              void loadGooglePlace(place, crypto.randomUUID(), new AbortController().signal)
                                .then((detailed) => setForm((current) => ({ ...current, venue: detailed.name, venueAddress: detailed.address })))
                                .catch(() => setForm((current) => ({ ...current, venue: place.name, venueAddress: place.address })))
                            }}
                          >
                            <strong>{place.name}</strong>
                            {isPrivateResidenceMatch(place) ? (
                              <span> — enter the address below</span>
                            ) : (
                              place.address && <span> — {place.address}</span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <label htmlFor="address">Venue address</label>
                <input id="address" value={form.venueAddress} onChange={(event) => setForm({ ...form, venueAddress: event.target.value })} />
                <div className="pipeline-row">
                  <div>
                    <label htmlFor="start">Start time</label>
                    <input id="start" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} />
                  </div>
                  <div>
                    <label htmlFor="length">Length of service</label>
                    <input id="length" value={form.length} onChange={(event) => setForm({ ...form, length: event.target.value })} />
                  </div>
                </div>
                <label htmlFor="guests">Guest count</label>
                <input id="guests" value={form.guestCount} onChange={(event) => setForm({ ...form, guestCount: event.target.value })} />
                <label htmlFor="team">Your team</label>
                <textarea id="team" rows={5} value={form.team} onChange={(event) => setForm({ ...form, team: event.target.value })} />
                <label htmlFor="lead-source">Lead source</label>
                <LeadSourceSelect
                  id="lead-source"
                  value={form.leadSource}
                  options={leadSources}
                  onChange={(leadSource) => setForm({ ...form, leadSource })}
                />
                <label htmlFor="status">Booking status</label>
                <select
                  id="status"
                  value={ADD_STAGES.includes(form.bookingStatus) ? form.bookingStatus : 'Booked'}
                  onChange={(event) => setForm({ ...form, bookingStatus: event.target.value as BookingStage })}
                >
                  {ADD_STAGES.map((stage) => (
                    <option key={stage}>{stage}</option>
                  ))}
                </select>
                <div className="pipeline-checks">
                  {form.gigType === 'Wedding' && (
                    <label>
                      <input type="checkbox" checked={form.live} onChange={(event) => setForm({ ...form, live: event.target.checked })} /> Live music
                    </label>
                  )}
                  {form.gigType === 'Wedding' && (
                    <label>
                      <input type="checkbox" checked={form.dj} onChange={(event) => setForm({ ...form, dj: event.target.checked })} /> DJ
                    </label>
                  )}
                  <label>
                    <input type="checkbox" checked={form.photobooth} onChange={(event) => setForm({ ...form, photobooth: event.target.checked })} /> Photo booth
                  </label>
                  <label>
                    <input type="checkbox" checked={form.knownVenue} onChange={(event) => setForm({ ...form, knownVenue: event.target.checked })} /> Known venue
                  </label>
                </div>
                {form.gigType === 'Wedding' && (
                <fieldset className="pipeline-yesno">
                  <legend>Gender-neutral</legend>
                  <label>
                    <input
                      type="radio"
                      name="gender-neutral"
                      checked={!form.genderNeutral}
                      onChange={() => setForm({ ...form, genderNeutral: false })}
                    />{' '}
                    No
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="gender-neutral"
                      checked={form.genderNeutral}
                      onChange={() => setForm({ ...form, genderNeutral: true })}
                    />{' '}
                    Yes
                  </label>
                </fieldset>
                )}
                <button className="gold" type="submit">
                  Create planner
                </button>
                  </>
                )}
              </form>
            )}
            {(() => {
              const openCouple = openToken ? couples.find((couple) => couple.token === openToken) : undefined
              const cardProps = {
                adminKey: key,
                spotifyReady,
                onChange: (next: PipelineCouple) => setCouples((current) => current.map((item) => (item.token === next.token ? next : item))),
                onSaved: rememberSavedCard,
                onReplace: (next: PipelineCouple) => {
                  const previous = serverList.current.find((item) => item.token === next.token)
                  const photo =
                    next.photoKey && previous?.photoKey && next.photoKey !== previous.photoKey
                      ? next.photo
                      : keepCachedPhoto(next.photo, previous?.photo)
                  const merged = { ...next, photo, photoKey: next.photoKey || previous?.photoKey }
                  setCouples((current) => current.map((item) => (item.token === merged.token ? merged : item)))
                  serverList.current = serverList.current.map((item) => (item.token === merged.token ? merged : item))
                  if (!serverList.current.some((item) => item.token === merged.token)) serverList.current = [...serverList.current, merged]
                  writePipelineCache(serverList.current)
                },
                onRemove: (token: string) => {
                  setCouples((current) => current.filter((item) => item.token !== token))
                  if (openTokenRef.current === token) {
                    setOpenToken('')
                    window.history.replaceState({}, '', urlWithCard(window.location.href, ''))
                    restoreListScroll()
                  }
                },
                onNotice: showNotice,
                onError: setError,
                onCreated: setCreatedPlaylist,
                run: withDetail,
                standalone,
                leadSources,
                notebookOpen: fixture?.card === 'wedding-open',
                onGuard: registerGuard,
                readOnly: copy === 'offline' || copy === 'unreachable',
              }
              if (openToken && !openCouple) return <p>Opening card…</p>
              if (openCouple) {
                return (
                  <div className="pipeline-cards">
                    <CoupleCard
                      key={openCouple.token}
                      couple={openCouple}
                      {...cardProps}
                      collapsed={false}
                      page
                      onToggle={() => undefined}
                      onBack={() => closeCard()}
                    />
                  </div>
                )
              }
              if (remindersOpen) {
                return (
                  <RemindersPage
                    reminders={reminders}
                    today={reminderToday}
                    namesByToken={Object.fromEntries(couples.map((couple) => [couple.token, couple.names]))}
                    loading={remindersLoading}
                    error={reminderError}
                    busyKey={reminderBusy}
                    onBack={() => closeReminders()}
                    onOpenCouple={(token) => openCard(token)}
                    onDone={(reminder) => void markReminderDone(reminder)}
                  />
                )
              }
              return (
                <>
                  <div className="pipeline-cards">
                    {visible.map((couple) => (
                      <CoupleCard
                        key={couple.token}
                        couple={couple}
                        {...cardProps}
                        collapsed
                        page={false}
                        onToggle={() => openCard(couple.token)}
                        onBack={() => undefined}
                      />
                    ))}
                  </div>
                  {visible.length === 0 && <p>No gigs in this view.</p>}
                </>
              )
            })()}
            {createdPlaylist && (
              <div className="pipeline-dialog-backdrop" onClick={() => setCreatedPlaylist(null)}>
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="playlist-created-title"
                  className="pipeline-dialog"
                  onClick={(event) => event.stopPropagation()}
                >
                  <h2 id="playlist-created-title">Playlist created</h2>
                  <p>{createdPlaylist.name}</p>
                  <p>
                    <a href={createdPlaylist.url} target="_blank" rel="noopener noreferrer">
                      Open in Spotify
                    </a>
                  </p>
                  <p>
                    Found {createdPlaylist.total - createdPlaylist.missing.length} of {createdPlaylist.total} songs
                  </p>
                  {createdPlaylist.missing.length > 0 && (
                    <>
                      <p>Spotify could not find:</p>
                      <ul className="pipeline-missing">
                        {createdPlaylist.missing.map((song) => (
                          <li key={song}>{song}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  <div>
                    <button type="button" className="gold" onClick={() => setCreatedPlaylist(null)}>
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

const SERVICE_TOGGLES = [
  ['live', 'Live'],
  ['dj', 'DJ'],
  ['photobooth', 'PB'],
] as const

function CoupleCard({
  couple,
  adminKey,
  spotifyReady,
  onChange,
  onReplace,
  onSaved,
  onRemove,
  onNotice,
  onError,
  onCreated,
  run,
  standalone,
  collapsed,
  page,
  leadSources,
  notebookOpen,
  onToggle,
  onBack,
  onGuard,
  readOnly,
}: {
  couple: PipelineCouple
  adminKey: string
  spotifyReady: boolean
  onChange: (couple: PipelineCouple) => void
  onReplace: (couple: PipelineCouple) => void
  onSaved: (couple: PipelineCouple) => void
  onRemove: (token: string) => void
  onNotice: (value: string, href?: string) => void
  onError: (value: string) => void
  onCreated: (result: SpotifyPlaylistResult) => void
  run: (couple: PipelineCouple, task: (detail: PipelineDetail) => Promise<void>) => Promise<void>
  standalone: boolean
  collapsed: boolean
  page: boolean
  leadSources: string[]
  notebookOpen: boolean
  onToggle: () => void
  onBack: () => void
  onGuard: (token: string, guard: { dirty: boolean; saving: boolean; revert: () => void } | null) => void
  readOnly: boolean
}) {
  const [menu, setMenu] = useState<'playlist' | ''>('')
  const [detail, setDetail] = useState<PipelineDetail | null>(null)
  const [busy, setBusy] = useState('')
  const [statusOpen, setStatusOpen] = useState(false)
  const [servicesOpen, setServicesOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [saveBeforeDelete, setSaveBeforeDelete] = useState(true)
  const [deletePhase, setDeletePhase] = useState<'saving' | 'deleting' | ''>('')
  const [deleteError, setDeleteError] = useState('')
  const deleting = useRef(false)
  const [pendingVenue, setPendingVenue] = useState<VenueMatch | null>(null)
  const [pendingServices, setPendingServices] = useState<PipelineCouple['services'] | null>(null)
  const [docNote, setDocNote] = useState('')
  const [docUrl, setDocUrl] = useState('')
  const tone = stageOf(couple.bookingStatus)
  const notesOnly = tone === 'Completed' && !readOnly
  const toneClass = stageTone(tone)
  const leadCard = !isBookedGig(couple.bookingStatus)
  const progress = coupleProgress(couple)
  const progressLook = progress === null ? '' : completionTone(progress)
  const locked = plannerLocked(couple.date, undefined, couple.lockOverride ?? '', resolvedLockDays(couple.gigType, couple.lockDays))
  const bookedCollapsed = SERVICE_TOGGLES.filter(([key]) => couple.services[key]).map(([, label]) => label)

  const coupleRef = useRef(couple)
  const savedRef = useRef(couple)
  const editing = useRef(false)
  const accepting = useRef(false)
  const persistCount = useRef(0)
  const saveChain = useRef(createSaveChain())
  const saveRef = useRef<(patch: NotebookPatch) => Promise<void>>(async () => undefined)
  const taskSaveScheduler = useRef(
    createTaskSaveScheduler(TASK_SAVE_COALESCE_MS, () => {
      const bookingTasks = coupleRef.current.bookingTasks
      void saveRef.current({ bookingTasks }).catch((reason: unknown) => onError(messageFor(reason)))
    }),
  )
  if (accepting.current) {
    coupleRef.current = couple
    savedRef.current = couple
    editing.current = false
    accepting.current = false
  } else if (persistCount.current === 0 && !coupleLocallyEdited(coupleRef.current, savedRef.current)) {
    coupleRef.current = couple
    savedRef.current = couple
  } else if (couple.token === coupleRef.current.token && !coupleLocallyEdited(couple, coupleRef.current)) {
    coupleRef.current = couple
  }
  const dirty = hasEdits(deferredEdits(savedRef.current, coupleRef.current))
  const unsaved = cardHasUnsavedChanges(savedRef.current, coupleRef.current)

  function moveToStage(stage: BookingStage) {
    if (stage === tone) return
    let archiveReason = couple.archiveReason ?? ''
    if (stage === 'Archive') {
      const reason = window.prompt('Why is this lead archived?', archiveReason)
      if (reason == null) return
      archiveReason = reason.trim()
    }
    const stageDate = new Date().toISOString().slice(0, 10)
    const next = { ...couple, bookingStatus: stage, archiveReason, stageDate }
    onChange(next)
    void save({ bookingStatus: stage, archiveReason }).catch((reason: unknown) => onError(messageFor(reason)))
  }
  if (!unsaved && persistCount.current === 0) editing.current = false
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [saveError, setSaveError] = useState('')
  const [conflict, setConflict] = useState(false)
  const [refreshingCard, setRefreshingCard] = useState(false)
  const [makeOpen, setMakeOpen] = useState(false)
  const savingRef = useRef(false)
  const saveTimer = useRef(0)

  function edit(next: PipelineCouple) {
    if (coupleLocallyEdited(next, savedRef.current) || hasEdits(deferredEdits(savedRef.current, next))) editing.current = true
    coupleRef.current = next
    onChange(next)
  }

  function revert() {
    editing.current = false
    setSaveState('idle')
    setSaveError('')
    setConflict(false)
    coupleRef.current = savedRef.current
    onChange(savedRef.current)
  }

  function requestToggle() {
    if (page) return
    onToggle()
  }

  const revertRef = useRef(revert)
  revertRef.current = revert
  const onGuardRef = useRef(onGuard)
  onGuardRef.current = onGuard
  useEffect(() => {
    onGuardRef.current(couple.token, { dirty: cardWarnsOnLeave(unsaved), saving: saveState === 'saving' || persistCount.current > 0, revert: () => revertRef.current() })
    return () => onGuardRef.current(couple.token, null)
  }, [unsaved, couple.token, saveState])

  async function persistPatch(patch: NotebookPatch, keepalive = false) {
    const send = (body: NotebookPatch) => adminSetStatus(adminKey, couple.token, body, keepalive)
    const timer = `pipeline-card-save ${couple.token}`
    console.time(timer)
    try {
      const first = await persistCardPatch({
        getSaved: () => savedRef.current,
        setSaved: (saved) => {
          savedRef.current = saved
        },
        patch,
        send,
      })
      if (!first.conflict) return first
      const latest = await adminCouple(adminKey, couple.token)
      const rebased = rebaseLocalCard(savedRef.current, coupleRef.current, latest)
      if (rebased.conflict) return first
      savedRef.current = latest
      coupleRef.current = rebased.couple
      onChange(rebased.couple)
      const retryPatch = cardSavePatch(latest, rebased.couple)
      if (!hasEdits(retryPatch)) return { conflict: false, fields: [], current: {} }
      return persistCardPatch({
        getSaved: () => savedRef.current,
        setSaved: (saved) => {
          savedRef.current = saved
        },
        patch: retryPatch,
        send,
      })
    } finally {
      console.timeEnd(timer)
    }
  }

  function cardStillUnsaved() {
    return cardHasUnsavedChanges(savedRef.current, coupleRef.current)
  }

  function markSaveFailed(reason: unknown) {
    setSaveError(cardSaveErrorText(reason))
    if (persistCount.current > 1) {
      savingRef.current = true
      setSaveState('saving')
      return
    }
    savingRef.current = false
    setSaveState('error')
  }

  function markSaveSucceeded() {
    setConflict(false)
    setSaveError('')
    const stillUnsaved = cardStillUnsaved()
    if (!stillUnsaved) editing.current = false
    if (persistCount.current <= 1) setSaveState(stillUnsaved ? 'idle' : 'saved')
  }

  async function save(patch: NotebookPatch) {
    if (readOnly) return
    if (notesOnly && patch.privateNotes == null) return
    const next = applyCardPatch(coupleRef.current, patch)
    coupleRef.current = next
    onChange(next)
    if (adminKey === 'fixture') {
      savedRef.current = applyCardPatch(savedRef.current, patch)
      return
    }
    persistCount.current += 1
    savingRef.current = true
    setSaveError('')
    setSaveState('saving')
    try {
      await saveChain.current(async () => {
        const result = await persistPatch(patch)
        if (result.conflict) {
          editing.current = true
          setConflict(true)
          savingRef.current = persistCount.current > 1
          setSaveState(persistCount.current > 1 ? 'saving' : 'idle')
          return
        }
        const stamped = { ...coupleRef.current, updatedBy: 'Anders' as const }
        coupleRef.current = stamped
        onChange(stamped)
        onSaved(savedRef.current)
        markSaveSucceeded()
      })
    } catch (reason) {
      markSaveFailed(reason)
    } finally {
      persistCount.current -= 1
      if (persistCount.current === 0) savingRef.current = false
    }
  }
  saveRef.current = save

  async function saveCard(keepalive = false) {
    if (readOnly) return
    window.clearTimeout(saveTimer.current)
    taskSaveScheduler.current.cancel()
    persistCount.current += 1
    try {
      await saveChain.current(async () => {
        const baseline = savedRef.current
        const edits = deferredEdits(baseline, coupleRef.current)
        const patch = notesOnly
          ? edits.privateNotes != null
            ? { privateNotes: edits.privateNotes }
            : {}
          : cardSavePatch(baseline, coupleRef.current)
        if (!hasEdits(patch)) return
        savingRef.current = true
        setSaveError('')
        setSaveState('saving')
        try {
          if (adminKey !== 'fixture') {
            const result = await persistPatch(patch, keepalive)
            if (result.conflict) {
              editing.current = true
              setConflict(true)
              savingRef.current = persistCount.current > 1
              setSaveState(persistCount.current > 1 ? 'saving' : 'idle')
              return
            }
          } else {
            savedRef.current = applyCardPatch(baseline, patch)
          }
          if (adminKey !== 'fixture') {
            const stamped = { ...coupleRef.current, updatedBy: 'Anders' as const }
            coupleRef.current = stamped
            onChange(stamped)
            onSaved(savedRef.current)
          }
          markSaveSucceeded()
        } catch (reason) {
          markSaveFailed(reason)
        } finally {
          if (persistCount.current <= 1) savingRef.current = false
        }
      })
    } finally {
      persistCount.current -= 1
      if (persistCount.current === 0) savingRef.current = false
    }
  }

  const saveCardRef = useRef(saveCard)
  saveCardRef.current = saveCard
  const dirtyRef = useRef(dirty)
  dirtyRef.current = dirty
  const readOnlyRef = useRef(readOnly)
  readOnlyRef.current = readOnly
  useEffect(() => {
    if (!dirty || readOnly || adminKey === 'fixture') return
    saveTimer.current = window.setTimeout(() => {
      void saveCardRef.current()
    }, 3000)
    return () => window.clearTimeout(saveTimer.current)
  }, [dirty, couple, readOnly, adminKey])
  useEffect(() => {
    const flush = () => {
      taskSaveScheduler.current.flushNow()
      if (!dirtyRef.current || readOnlyRef.current) return
      void saveCardRef.current(true)
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', flush)
    }
  }, [])

  async function refreshThisCard() {
    if (refreshingCard || adminKey === 'fixture') return
    setRefreshingCard(true)
    try {
      const detail = await adminCouple(adminKey, couple.token)
      accepting.current = true
      onReplace(detail)
      setConflict(false)
      setSaveError('')
      setSaveState('idle')
    } catch (reason) {
      onError(messageFor(reason))
    } finally {
      setRefreshingCard(false)
    }
  }

  async function storeDoc(kind: 'info sheet' | 'cheat sheet') {
    await run(couple, async () => {
      const made = await makeClientDoc(adminKey, couple.token, kind)
      const opened = window.open(made.url, '_blank', 'noopener')
      const verb = made.replaced ? 'Updated' : 'Saved'
      const tab = opened ? ' It is open in a new tab.' : ''
      setDocUrl(made.url)
      setDocNote(`${verb} ${made.title} in CLIENTS / ${made.folder}.${tab}`)
    })
  }

  function failSpotify(reason: unknown) {
    onError(messageFor(reason))
  }

  function cancelDelete() {
    if (deleting.current) return
    setConfirming(false)
  }

  function confirmDelete() {
    if (deleting.current) return
    const saveFirst = saveBeforeDelete
    const name = couple.names || 'the wedding'
    deleting.current = true
    setBusy('delete')
    setDeleteError('')
    setDeletePhase(saveFirst ? 'saving' : 'deleting')
    // Open during the click. window.open after the save request is usually blocked.
    // Leave opener intact so a failed save can still close this tab. iPhone Safari will not close a tab whose opener was cleared.
    const preview = saveFirst ? window.open('about:blank', '_blank') : null
    void (async () => {
      let saved = false
      let link = ''
      try {
        if (saveFirst) {
          const made = await makeClientDoc(adminKey, couple.token, 'info sheet', 'DELETED PLANNERS')
          saved = true
          if (preview && !preview.closed) {
            try {
              preview.location.replace(made.url)
              preview.opener = null
            } catch {
              link = made.url
              try {
                preview.close()
              } catch {
                /* The notice link still opens the saved sheet. */
              }
            }
          } else {
            const opened = window.open(made.url, '_blank')
            if (opened) opened.opener = null
            else link = made.url
          }
          setDeletePhase('deleting')
        }
        await adminDeleteCouple(adminKey, couple.token)
        onRemove(couple.token)
        onError('')
        onNotice(
          saveFirst ? `Deleted ${name}. Info sheet saved in CLIENTS / DELETED PLANNERS.` : `Deleted ${name}.`,
          link || undefined,
        )
        setConfirming(false)
      } catch (reason) {
        if (!saved) closePreview(preview)
        const message = saved ? `Info sheet saved in CLIENTS / DELETED PLANNERS. ${messageFor(reason)}` : messageFor(reason)
        setDeleteError(message)
        onError(message)
        if (saved && link) onNotice('Info sheet saved in CLIENTS / DELETED PLANNERS.', link)
      } finally {
        deleting.current = false
        setBusy('')
        setDeletePhase('')
      }
    })()
  }

  const updatedLine = updatedLineFor(couple)
  const cardChips = (
    <div className="pipeline-card__chips">
      <div className="pipeline-status">
        <button
          type="button"
          className={`pipeline-pill ${toneClass}`}
          disabled={notesOnly || readOnly}
          aria-expanded={statusOpen}
          aria-haspopup="menu"
          onClick={() => {
            setServicesOpen(false)
            setStatusOpen((current) => !current)
          }}
        >
          {tone}
        </button>
        {statusOpen && (
          <div className="pipeline-pill-menu" role="menu">
            {STAGES.map((stage) => (
              <button
                key={stage}
                type="button"
                role="menuitem"
                onClick={() => {
                  setStatusOpen(false)
                  moveToStage(stage)
                }}
              >
                {stage}
              </button>
            ))}
          </div>
        )}
      </div>
      <span className="pipeline-pill pipeline-pill--event">{couple.eventType.trim() || gigTypeLabel(couple.gigType)}</span>
      <div className="pipeline-services">
        <button
          type="button"
          className="pipeline-services__hit"
          aria-expanded={servicesOpen}
          aria-haspopup="true"
          aria-label="Services booked"
          disabled={notesOnly || readOnly}
          onClick={() => {
            setStatusOpen(false)
            setServicesOpen((current) => !current)
          }}
        >
          {SERVICE_TOGGLES.some(([key]) => couple.services[key]) ? (
            SERVICE_TOGGLES.filter(([key]) => couple.services[key]).map(([key, label]) => (
              <span key={key} className="pipeline-pill">{label}</span>
            ))
          ) : (
            <span className="pipeline-pill">Services</span>
          )}
        </button>
        {servicesOpen && (
          <div className="pipeline-service-toggles" role="group" aria-label="Services booked">
            {(
              [
                ['live', 'Live'],
                ['dj', 'DJ'],
                ['photobooth', 'Photo booth'],
              ] as const
            ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={couple.services[key]}
                  className={couple.services[key] ? 'is-on' : ''}
                  onClick={() => {
                    setServicesOpen(false)
                    setPendingServices({ ...couple.services, [key]: !couple.services[key] })
                  }}
                >
                  {label}
                </button>
              ))}
          </div>
        )}
      </div>
      <PlannerLinkButton token={couple.token} />
    </div>
  )
  const cardPointer = useRef<{ x: number; y: number; id: number } | null>(null)
  const cardMoved = useRef(false)

  return (
    <article
      className={`pipeline-card${collapsed ? ' is-collapsed' : ''}${page ? ' is-page' : ''}${notesOnly ? ' is-completed' : ''}${leadCard ? ' is-lead' : ''}${tone === 'Archive' ? ' is-archive' : ''}`}
      role={page ? undefined : 'button'}
      tabIndex={page ? undefined : 0}
      aria-expanded={page ? undefined : !collapsed}
      onPointerDown={(event) => {
        if (page || cardControl(event.target)) return
        cardPointer.current = { x: event.clientX, y: event.clientY, id: event.pointerId }
        cardMoved.current = false
      }}
      onPointerMove={(event) => {
        const start = cardPointer.current
        if (!start || event.pointerId !== start.id) return
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) cardMoved.current = true
      }}
      onPointerUp={(event) => {
        if (page) return
        const start = cardPointer.current
        cardPointer.current = null
        if (!start || event.pointerId !== start.id || cardMoved.current || cardControl(event.target)) return
        requestToggle()
      }}
      onKeyDown={(event) => {
        if (page || cardControl(event.target)) return
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        requestToggle()
      }}
    >
      {page && (
        <div className="pipeline-card-page__pin">
          <div className="pipeline-card-page__top">
            <button type="button" className="pipeline-card-page__back" onClick={onBack}>
              Back
            </button>
            <div className="pipeline-card-page__who">
              <h2>{coupleLabel(couple)}</h2>
              <p>{formatLeadDate(couple.date) || 'Date TBD'}</p>
            </div>
          </div>
          <div className="pipeline-actions">
            <a
              className="pipeline-open"
              href={plannerLink(couple.token, true)}
              {...(standalone ? {} : { target: '_blank', rel: 'noopener' })}
            >
              Open planner
            </a>
            <button
              type="button"
              className={!conflict && saveState === 'saved' && !unsaved ? 'gold is-saved' : 'gold'}
              disabled={cardSaveDisabled({ readOnly, unsaved, saving: saveState === 'saving' })}
              onClick={() => void saveCard()}
            >
              {cardSaveLabel(saveState, unsaved, conflict)}
            </button>
            <button
              type="button"
              aria-expanded={makeOpen}
              aria-haspopup="menu"
              disabled={readOnly}
              onClick={() => {
                setMakeOpen((current) => !current)
                setMenu('')
              }}
            >
              Make
            </button>
            <button
              type="button"
              disabled={readOnly}
              onClick={() => {
                const next = locked ? 'Unlocked' : ''
                onChange({ ...couple, lockOverride: next })
                void save({ lockOverride: next }).catch((reason: unknown) => onError(messageFor(reason)))
              }}
            >
              {locked ? 'Unlock' : 'Lock'}
            </button>
            <button
              type="button"
              className="pipeline-delete"
              disabled={readOnly || busy === 'delete'}
              onClick={() => {
                setSaveBeforeDelete(true)
                setDeleteError('')
                setConfirming(true)
              }}
            >
              Delete
            </button>
          </div>
        </div>
      )}
      {leadCard ? (
        <>
          <LeadStageCard couple={couple} collapsed={collapsed} />
          {!collapsed && (
            <div className="pipeline-lead-card__tools">
              {cardChips}
              {nextLeadStage(tone) && (
                <button
                  type="button"
                  className="pipeline-pill"
                  disabled={notesOnly || readOnly}
                  onClick={() => moveToStage(nextLeadStage(tone)!)}
                >
                  Move to {nextLeadStage(tone)}
                </button>
              )}
              {tone !== 'Archive' && (
                <button type="button" className="pipeline-pill" disabled={readOnly} onClick={() => moveToStage('Archive')}>
                  Archive
                </button>
              )}
            </div>
          )}
        </>
      ) : collapsed ? (
        <div className="pipeline-card__summary">
          <p className="pipeline-card__line">
            <span className="pipeline-card__names">{cardHeading(couple, formatCardDate(couple.date), true)}</span>
          </p>
          {updatedLine && <p className="pipeline-updated">{updatedLineFor({ ...couple, lastSections: '' })}</p>}
          <div className="pipeline-card__actions">
            {locked && <span className="pipeline-lock is-locked">Locked</span>}
            <a
              className="pipeline-open"
              href={plannerLink(couple.token, true)}
              {...(standalone ? {} : { target: '_blank', rel: 'noopener' })}
            >
              Open
            </a>
            {progress !== null && (
              <span className={`pipeline-complete-pill is-${completionTone(progress)}`} aria-label={`Planner ${progress} percent complete`}>
                {progress}%
              </span>
            )}
            <span className="pipeline-card__services">{bookedCollapsed.join(' + ') || 'None'}</span>
          </div>
        </div>
      ) : couple.photo ? (
        <div className="pipeline-hero">
          <img src={couple.photo} alt="" />
          <div className="pipeline-hero__shade">
            <h2>{cardHeading(couple, formatCardDate(couple.date))}</h2>
            {cardChips}
          </div>
        </div>
      ) : (
        <div className="pipeline-card__summary">
          <h2>{cardHeading(couple, formatCardDate(couple.date))}</h2>
          {cardChips}
        </div>
      )}
      {!collapsed && (
      <>
      <div className="pipeline-card__body">
        <fieldset className={`pipeline-hold${readOnly ? ' is-readonly' : ''}`}>
        {updatedLine && <p className="pipeline-updated">{updatedLine}</p>}
        {progress !== null && (
          <div className={`pipeline-progress is-${progressLook}`} aria-label={`Planner progress ${progress} percent`}>
            <div className="pipeline-progress__fill" style={{ width: `${progress}%` }} />
            <span>{progress}% answered</span>
          </div>
        )}
        <GigNotebook
          couple={couple}
          leadSources={leadSources}
          startOpen={notebookOpen}
          readOnly={readOnly}
          onChange={edit}
          onSave={(patch) => {
            if (isBookingTasksOnlyPatch(patch)) {
              taskSaveScheduler.current.schedule()
              return
            }
            void save(patch).catch((reason: unknown) => onError(messageFor(reason)))
          }}
          onVenuePick={(place) => {
            setPendingVenue((current) => (current && current.id === place.id ? { ...current, ...place } : place))
          }}
        />
        {!page && (
        <div className="pipeline-actions">
          <a
            className="pipeline-open"
            href={plannerLink(couple.token, true)}
            {...(standalone ? {} : { target: '_blank', rel: 'noopener' })}
          >
            Open
          </a>
          <button
            type="button"
            className={!conflict && saveState === 'saved' && !unsaved ? 'gold is-saved' : 'gold'}
            disabled={cardSaveDisabled({ readOnly, unsaved, saving: saveState === 'saving' })}
            onClick={() => void saveCard()}
          >
            {cardSaveLabel(saveState, unsaved, conflict)}
          </button>
          <button
            type="button"
            aria-expanded={makeOpen}
            aria-haspopup="menu"
            disabled={readOnly}
            onClick={() => {
              setMakeOpen((current) => !current)
              setMenu('')
            }}
          >
            Make
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => {
              const next = locked ? 'Unlocked' : ''
              onChange({ ...couple, lockOverride: next })
              void save({ lockOverride: next }).catch((reason: unknown) => onError(messageFor(reason)))
            }}
          >
            {locked ? 'Unlock' : 'Lock'}
          </button>
          <button
            type="button"
            className="pipeline-delete"
            disabled={readOnly || busy === 'delete'}
            onClick={() => {
              setSaveBeforeDelete(true)
              setDeleteError('')
              setConfirming(true)
            }}
          >
            Delete
          </button>
        </div>
        )}
        {saveState === 'error' && saveError && (
          <p className="pipeline-card-save-error" role="alert">
            {saveError}
          </p>
        )}
        {makeOpen && (
          <div className="pipeline-menu" role="menu">
            <button
              type="button"
              role="menuitem"
              disabled={busy === 'info'}
              onClick={() => {
                setMakeOpen(false)
                setBusy('info')
                void storeDoc('info sheet').finally(() => setBusy(''))
              }}
            >
              Make info sheet
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={busy === 'cheat'}
              onClick={() => {
                setMakeOpen(false)
                setBusy('cheat')
                void storeDoc('cheat sheet').finally(() => setBusy(''))
              }}
            >
              Make cheat sheet
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMakeOpen(false)
                setMenu('playlist')
                if (!detail) {
                  if (adminKey === 'fixture') {
                    setDetail({ ...couple, fields: couple.fields ?? {} })
                  } else {
                    void adminCouple(adminKey, couple.token)
                      .then((full) => {
                        setDetail(full)
                        onChange({ ...coupleRef.current, fields: full.fields })
                      })
                      .catch((reason: unknown) => onError(messageFor(reason)))
                  }
                }
              }}
            >
              Make playlist
            </button>
          </div>
        )}
        {menu === 'playlist' && (
          <div className="pipeline-menu">
            {!spotifyReady && (
              <p className="pipeline-note">The first playlist signs this browser into Spotify. Later playlists are created directly.</p>
            )}
            {(detail ? playlistChoices(detail) : []).map((list) => (
              <p key={list.key} className="pipeline-playlist-choice">
                <span>
                  {list.label} · {playlistSongCountLabel(list.songs.length)}
                </span>{' '}
                <button
                  type="button"
                  className="gold"
                  disabled={busy === list.key}
                  onClick={() => {
                    const name = couplePlaylistName(couple.names, list.label)
                    const pending = { name, songs: list.songs }
                    void import('./spotify')
                      .then(async (spotify) => {
                        if (!spotifyReady) {
                          spotify.rememberPlaylist(pending)
                          await spotify.beginSpotifyLogin()
                          return
                        }
                        setBusy(list.key)
                        try {
                          const result = await spotify.createSpotifyPlaylist(name, list.songs)
                          spotify.clearReauthorize()
                          onCreated(result)
                        } catch (reason) {
                          if (spotify.shouldReauthorize(reason)) {
                            spotify.markReauthorize()
                            spotify.rememberPlaylist(pending)
                            await spotify.beginSpotifyLogin(true)
                            return
                          }
                          failSpotify(reason)
                        } finally {
                          setBusy('')
                        }
                      })
                      .catch(failSpotify)
                  }}
                >
                  {busy === list.key ? 'Creating…' : 'Spotify'}
                </button>
              </p>
            ))}
            {detail && playlistChoices(detail).length === 0 && <p>This couple has no song lists yet.</p>}
            {!detail && <p>Loading song lists…</p>}
          </div>
        )}
        {confirming && (
          <div className="pipeline-dialog-backdrop" onClick={cancelDelete}>
            <div
              role="dialog"
              aria-modal="true"
              aria-busy={busy === 'delete'}
              aria-labelledby={`delete-${couple.token}`}
              className="pipeline-dialog"
              onClick={(event) => event.stopPropagation()}
            >
              <p id={`delete-${couple.token}`}>
                Delete {couple.names || (couple.gigType === 'Wedding' ? 'this wedding' : 'this gig')}? This removes the gig and its planner answers.
              </p>
              <label className="pipeline-dialog__save" htmlFor={`save-sheet-${couple.token}`}>
                <input
                  id={`save-sheet-${couple.token}`}
                  type="checkbox"
                  checked={saveBeforeDelete}
                  disabled={busy === 'delete'}
                  onChange={(event) => setSaveBeforeDelete(event.target.checked)}
                />
                Save info sheet to Deleted Planners first
              </label>
              {deleteError && (
                <p className="pipeline-error" role="alert">
                  {deleteError}
                </p>
              )}
              <div>
                <button type="button" disabled={busy === 'delete'} onClick={cancelDelete}>
                  Cancel
                </button>
                <button type="button" className="pipeline-danger" disabled={busy === 'delete'} onClick={confirmDelete}>
                  {deletePhase === 'saving' ? 'Saving…' : deletePhase === 'deleting' ? 'Deleting…' : couple.gigType === 'Wedding' ? 'Delete wedding' : 'Delete gig'}
                </button>
              </div>
            </div>
          </div>
        )}
        {pendingVenue && (
          <div className="pipeline-dialog-backdrop" onClick={() => setPendingVenue(null)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby={`venue-${couple.token}-confirm`}
              className="pipeline-dialog"
              onClick={(event) => event.stopPropagation()}
            >
              <p id={`venue-${couple.token}-confirm`}>
                Change venue to {pendingVenue.name}
                {pendingVenue.address ? `, address ${pendingVenue.address}` : ''}?
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingVenue(null)
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="gold"
                  onClick={() => {
                    const next = pendingVenue
                    setPendingVenue(null)
                    void save({
                      venue: next.name,
                      venueAddress: isPrivateResidenceMatch(next) ? '' : next.address,
                    }).catch((reason: unknown) => onError(messageFor(reason)))
                  }}
                >
                  Change venue
                </button>
              </div>
            </div>
          </div>
        )}
        {pendingServices && (
          <div className="pipeline-dialog-backdrop" onClick={() => setPendingServices(null)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby={`services-${couple.token}`}
              className="pipeline-dialog"
              onClick={(event) => event.stopPropagation()}
            >
              <p id={`services-${couple.token}`}>Are you sure you want to change services booked?</p>
              <div>
                <button type="button" onClick={() => setPendingServices(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="gold"
                  onClick={() => {
                    const services = pendingServices
                    setPendingServices(null)
                    void save({ services }).catch((reason: unknown) => onError(messageFor(reason)))
                  }}
                >
                  Change services
                </button>
              </div>
            </div>
          </div>
        )}
        {docNote && (
          <div className="pipeline-dialog-backdrop" onClick={() => { setDocNote(''); setDocUrl('') }}>
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby={`doc-${couple.token}`}
              className="pipeline-dialog"
              onClick={(event) => event.stopPropagation()}
            >
              <p id={`doc-${couple.token}`}>{docNote}</p>
              {docUrl && (
                <p>
                  <a href={docUrl} target="_blank" rel="noopener noreferrer">
                    Open the document
                  </a>
                </p>
              )}
              <div>
                <button type="button" className="gold" onClick={() => { setDocNote(''); setDocUrl('') }}>
                  OK
                </button>
              </div>
            </div>
          </div>
        )}
        <div className="pipeline-save-row">
          <p className="sr-only" role="status">
            {saveState === 'saving' ? 'Saving…' : !conflict && saveState === 'saved' && !unsaved ? 'Saved' : ''}
          </p>
          {conflict && (
            <p className="pipeline-save-conflict" role="alert">
              This card changed in the sheet since you opened it. Refresh to see the latest, then redo your edit.{' '}
              <button type="button" className="pipeline-note__retry" onClick={() => void refreshThisCard()} disabled={refreshingCard}>
                {refreshingCard ? 'Refreshing…' : 'Refresh card'}
              </button>
            </p>
          )}
        </div>
        </fieldset>
      </div>
      </>
      )}
    </article>
  )
}
