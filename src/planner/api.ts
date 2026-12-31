import { fetchScript, LOAD_TIMEOUT_MS, SCRIPT_URL } from './scriptFetch'
import { normalizePlannerTime } from './format'
import { ALL_SERVICES, type BookedServices, type PlannerBasics } from './fields'
import { gigTypeOf, resolvedLockDays, type GigType } from './gigType'
import { parsePlannerContract, type PlannerContract } from './contract'
import type { CheckoutKind, CheckoutMethod, CheckoutReturn } from './checkout'

export type { PlannerContract }

export interface CoupleInfo {
  names?: string
  date?: string
  venue?: string
}

/** Read-only Couples-sheet amounts. Absent on an older load. Never part of a planner save. */
export interface PlannerPayment {
  total: string
  retainer: string
  balance: string
  retainerPaid: boolean
  balancePaid: boolean
  /** ACH Checkout completed and the bank transfer is still settling. */
  retainerPending?: boolean
  balancePending?: boolean
  /** True when the load payload included pending flags from the current backend. */
  pendingKnown?: boolean
  /** Set only when the sheet already has a Balance due date column. */
  balanceDueDate?: string
}

export interface PlannerLoadSuccess {
  ok: true
  couple: CoupleInfo
  fields: Record<string, unknown>
  /** Null when an older backend omits `basics`. */
  basics: PlannerBasics | null
  /** Null when an older backend omits payment amounts. */
  payment: PlannerPayment | null
  /** Null when an older backend omits the contract. */
  contract: PlannerContract | null
  /** Uploaded timeline PDF, when the backend has one. */
  timelinePdf: { name: string; url: string } | null
  services: BookedServices
  /** Inline image for the planner. Null when the couple has not sent one. */
  photo: { dataUrl: string } | null
  /** Drive file id for the stored couple photo. Blank when there is no photo. */
  photoKey?: string
  /** Reception floor plan. Null when the couple has not sent one. */
  floorPlan: { name: string; url: string } | null
  /** Sheet-only setting. Never render the question itself. */
  genderNeutral: boolean
  /** Couples-sheet value. Not a planner field. */
  bookingStatus: string
  /** Shared Pipeline team: names and roles only. Absent on an older load. */
  team?: string
  /** "Unlocked" when Anders has overridden the lock. Blank uses the date. */
  lockOverride: '' | 'Unlocked'
  gigType: GigType
  lockDays: number
  lastUpdated?: string | number
  /** Script Property PLANNER_PAYMENTS_ENABLED. Missing or false hides planner pay buttons for real couples. */
  plannerPaymentsEnabled: boolean
}

export interface PlannerFailure {
  ok: false
  error: string
}

export type PlannerLoadResult = PlannerLoadSuccess | PlannerFailure

export interface PlannerSaveSuccess {
  ok: true
  lastUpdated?: string | number
}

export type PlannerSaveResult = PlannerSaveSuccess | PlannerFailure

const LINK_ERRORS = new Set(['invalid_token'])

export function isInvalidLink(error: string | undefined): boolean {
  return error !== undefined && LINK_ERRORS.has(error)
}

async function readJson(response: Response): Promise<unknown | null> {
  const text = await response.text()
  const trimmed = text.trim()
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return null
  try {
    return JSON.parse(trimmed) as unknown
  } catch {
    return null
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

export function plannerBookingStatusText(value: unknown): string {
  if (value === 'Booked' || value === 'Completed') return value
  if (value === 'Not yet booked' || value === 'Not booked') return 'Not booked'
  if (
    value === 'Inquiry' ||
    value === 'Follow up' ||
    value === 'Brochure sent' ||
    value === 'Brochure submitted' ||
    value === 'Contract sent' ||
    value === 'Archive'
  ) {
    return 'Not booked'
  }
  return ''
}

export function plannerBookingStatusConfirmed(status: string | undefined): boolean {
  return status === 'Booked' || status === 'Completed' || status === 'Not booked'
}

export function plannerBookingStatusBooked(status: string | undefined): boolean {
  return status === 'Booked' || status === 'Completed'
}

/**
 * Apps Script is authoritative. Cache Booked can stand until live data arrives.
 * Cache Not booked is not enough: a booked couple must not paint that stale value.
 */
export function mergePlannerBookingStatus(loaded: string, live?: string, retainerPaid = false): string {
  if (plannerBookingStatusConfirmed(live)) return live as string
  if (plannerBookingStatusBooked(loaded) || retainerPaid) return plannerBookingStatusBooked(loaded) ? loaded : 'Booked'
  return ''
}

function parseServices(value: unknown): BookedServices {
  const record = asRecord(value)
  if (!record) return ALL_SERVICES
  return {
    live: record.live === true,
    dj: record.dj === true,
    photobooth: record.photobooth === true,
    venueQuestions: record.venueQuestions === true,
    knownVenue: typeof record.knownVenue === 'boolean' ? record.knownVenue : record.venueQuestions !== true,
  }
}

function basicsText(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

function parsePayment(value: unknown): PlannerPayment | null {
  const record = asRecord(value)
  if (!record) return null
  const payment: PlannerPayment = {
    total: basicsText(record.total),
    retainer: basicsText(record.retainer),
    balance: basicsText(record.balance),
    retainerPaid: record.retainerPaid === true,
    balancePaid: record.balancePaid === true,
    retainerPending: record.retainerPending === true && record.retainerPaid !== true,
    balancePending: record.balancePending === true && record.balancePaid !== true,
    pendingKnown: 'retainerPending' in record || 'balancePending' in record,
  }
  if (typeof record.balanceDueDate === 'string') payment.balanceDueDate = record.balanceDueDate.trim()
  return payment
}

function parseBasics(value: unknown): PlannerBasics | null {
  const record = asRecord(value)
  if (!record) return null
  return {
    names: basicsText(record.names),
    eventType: basicsText(record.eventType),
    date: basicsText(record.date),
    venue: basicsText(record.venue),
    venueAddress: basicsText(record.venueAddress),
    startTime: normalizePlannerTime(basicsText(record.startTime)),
    length: basicsText(record.length),
    guestCount: basicsText(record.guestCount),
    booked: basicsText(record.booked),
  }
}

function parseNamedFile(value: unknown, fallbackName: string): { name: string; url: string } | null {
  if (value == null) return null
  const record = asRecord(value)
  if (!record) return null
  const name = typeof record.name === 'string' ? record.name.trim() : ''
  const url = typeof record.url === 'string' ? record.url.trim() : ''
  if (!name && !url) return null
  return { name: name || fallbackName, url }
}

function parseFloorPlan(value: unknown): { name: string; url: string } | null {
  return parseNamedFile(value, 'Floor plan.pdf')
}

function parsePlannerFile(value: unknown): { name: string; url: string } | null {
  return parseNamedFile(value, 'Timeline.pdf')
}

function parseLoadedPhoto(value: unknown): { dataUrl: string } | null {
  if (value == null) return null
  const record = asRecord(value)
  if (!record) return null
  const dataUrl = typeof record.dataUrl === 'string' ? record.dataUrl.trim() : ''
  return dataUrl ? { dataUrl } : null
}

export function parsePlannerLoad(value: unknown): PlannerLoadResult | null {
  const record = asRecord(value)
  if (!record || typeof record.ok !== 'boolean') return null
  if (!record.ok) {
    return { ok: false, error: typeof record.error === 'string' ? record.error : 'server_error' }
  }
  const coupleRecord = asRecord(record.couple) ?? {}
  const couple: CoupleInfo = {
    names: typeof coupleRecord.names === 'string' ? coupleRecord.names : '',
    date: typeof coupleRecord.date === 'string' ? coupleRecord.date : '',
    venue: typeof coupleRecord.venue === 'string' ? coupleRecord.venue : '',
  }
  const fields = asRecord(record.fields) ?? {}
  const lastUpdated = record.lastUpdated
  return {
    ok: true,
    couple,
    fields,
    basics: parseBasics(record.basics),
    payment: parsePayment(record.payment),
    contract: parsePlannerContract(record.contract),
    timelinePdf: parsePlannerFile(record.timelinePdf),
    services: parseServices(record.services),
    photo: parseLoadedPhoto(record.photo),
    photoKey: typeof record.photoKey === 'string' ? record.photoKey.trim() : '',
    floorPlan: parseFloorPlan(record.floorPlan),
    genderNeutral: record.genderNeutral === true,
    bookingStatus: plannerBookingStatusText(record.bookingStatus),
    team: typeof record.team === 'string' ? record.team.trim() : '',
    lockOverride: record.lockOverride === 'Unlocked' ? 'Unlocked' : '',
    gigType: gigTypeOf(typeof record.gigType === 'string' ? record.gigType : ''),
    lockDays: resolvedLockDays(
      gigTypeOf(typeof record.gigType === 'string' ? record.gigType : ''),
      typeof record.lockDays === 'number' || typeof record.lockDays === 'string' ? record.lockDays : '',
    ),
    lastUpdated:
      typeof lastUpdated === 'string' || typeof lastUpdated === 'number' ? lastUpdated : undefined,
    plannerPaymentsEnabled: record.plannerPaymentsEnabled === true,
  }
}

const parseLoad = parsePlannerLoad

function parseSave(value: unknown): PlannerSaveResult | null {
  const record = asRecord(value)
  if (!record || typeof record.ok !== 'boolean') return null
  if (!record.ok) {
    return { ok: false, error: typeof record.error === 'string' ? record.error : 'server_error' }
  }
  const lastUpdated = record.lastUpdated
  return {
    ok: true,
    lastUpdated:
      typeof lastUpdated === 'string' || typeof lastUpdated === 'number' ? lastUpdated : undefined,
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

/**
 * Load a couple's planner.
 *
 * The page URL is /planner/?c=TOKEN. script.google.com itself rejects a query
 * parameter named `c` (HTTP 400, and no CORS header), so a GET
 * `?action=load&c=TOKEN` never reaches the script from a browser. The same
 * load is sent as a plain POST { action: 'load', c }, which the web app
 * accepts and which avoids a CORS preflight.
 */
async function fetchScriptDirect(body: unknown): Promise<unknown | null> {
  const response = await fetch(SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  })
  return readJson(response)
}

interface LivePlannerPayment {
  payment: PlannerPayment | null
  plannerPaymentsEnabled?: boolean
  bookingStatus?: string
}

/** Payment flags always come from Apps Script. Cache-first planner loads can lag a card payment. */
export async function loadPlannerPayment(token: string): Promise<PlannerPayment | null> {
  const live = await loadPlannerPaymentLive(token)
  return live?.payment ?? null
}

async function loadPlannerPaymentLive(token: string): Promise<LivePlannerPayment | null> {
  try {
    const direct = asRecord(await fetchScriptDirect({ action: 'payment', c: token, token }))
    if (direct?.ok === true) {
      return {
        payment: parsePayment(direct.payment),
        plannerPaymentsEnabled: direct.plannerPaymentsEnabled === true,
        bookingStatus: plannerBookingStatusText(direct.bookingStatus),
      }
    }
    if (direct?.error === 'unknown_action' || direct == null) {
      const loaded = parseLoad(await fetchScriptDirect({ action: 'load', c: token }))
      return loaded?.ok
        ? {
            payment: loaded.payment,
            plannerPaymentsEnabled: loaded.plannerPaymentsEnabled === true,
            bookingStatus: loaded.bookingStatus,
          }
        : null
    }
    return null
  } catch {
    return null
  }
}

export async function loadPlanner(token: string): Promise<PlannerLoadResult> {
  try {
    const response = await fetchScript({ action: 'load', c: token }, { timeoutMs: LOAD_TIMEOUT_MS })
    const parsed = parseLoad(await readJson(response))
    if (!parsed) return { ok: false, error: 'server_error' }
    if (!parsed.ok) return parsed
    const livePayment = await loadPlannerPaymentLive(token)
    let next = livePayment?.payment ? { ...parsed, payment: livePayment.payment } : parsed
    if (livePayment && livePayment.plannerPaymentsEnabled !== undefined) {
      next = { ...next, plannerPaymentsEnabled: livePayment.plannerPaymentsEnabled === true }
    }
    next = {
      ...next,
      bookingStatus: mergePlannerBookingStatus(
        next.bookingStatus,
        livePayment?.bookingStatus,
        next.payment?.retainerPaid === true,
      ),
    }
    const needsLiveLoad =
      (!next.team?.trim() && !next.basics?.booked?.trim()) ||
      !next.contract ||
      !next.payment ||
      !plannerBookingStatusConfirmed(next.bookingStatus)
    if (needsLiveLoad) {
      try {
        const live = parseLoad(await fetchScriptDirect({ action: 'load', c: token }))
        if (live?.ok) {
          const team = (live.team || live.basics?.booked || '').trim()
          if (team && !next.team?.trim() && !next.basics?.booked?.trim()) {
            next = {
              ...next,
              team,
              basics: next.basics ? { ...next.basics, booked: next.basics.booked.trim() || team } : live.basics,
            }
          }
          next = {
            ...next,
            payment: next.payment ?? live.payment,
            contract: next.contract ?? live.contract,
            team: next.team || live.team,
            plannerPaymentsEnabled: live.plannerPaymentsEnabled === true,
            bookingStatus: mergePlannerBookingStatus(
            next.bookingStatus,
            live.bookingStatus,
            (next.payment ?? live.payment)?.retainerPaid === true,
          ),
          }
        }
      } catch {
        /* Keep the cache payload. An unconfirmed Not booked stays blank instead of flashing. */
      }
    }
    next = {
      ...next,
      bookingStatus: mergePlannerBookingStatus(next.bookingStatus, undefined, next.payment?.retainerPaid === true),
    }
    return next
  } catch {
    return { ok: false, error: 'server_error' }
  }
}

const ADMIN_KEY_STORAGE = 'anders-pipeline-admin-key'

/** True when this browser opened the planner from the pipeline and has Anders's key stored locally. The couple link never carries the key. */
export function plannerOpenedAsAdmin(): boolean {
  if (new URLSearchParams(window.location.search).get('from') !== 'pipeline') return false
  try {
    return Boolean(localStorage.getItem(ADMIN_KEY_STORAGE)?.trim())
  } catch {
    return false
  }
}

/** Present only when Anders opened this planner from the pipeline. */
function plannerAdminKey(): string {
  if (!plannerOpenedAsAdmin()) return ''
  try {
    return localStorage.getItem(ADMIN_KEY_STORAGE)?.trim() ?? ''
  } catch {
    return ''
  }
}

export async function savePlanner(
  token: string,
  fields: Record<string, string>,
  keepalive = false,
): Promise<PlannerSaveResult> {
  let last: PlannerSaveResult = { ok: false, error: 'server_error' }
  const attempts = keepalive ? 1 : 3

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetchScript({ c: token, fields, adminKey: plannerAdminKey() }, { keepalive })
      const parsed = parseSave(await readJson(response))
      last = parsed ?? { ok: false, error: 'server_error' }
    } catch {
      last = { ok: false, error: 'server_error' }
    }

    if (last.ok || last.error !== 'busy' || attempt === attempts - 1) return last
    await delay(500 * (attempt + 1))
  }

  return last
}

export interface UploadedPhoto {
  url: string
  name: string
  dataUrl: string
}

export type PhotoUploadResult = { ok: true; photo: UploadedPhoto } | PlannerFailure

function parsePhotoUpload(value: unknown): PhotoUploadResult | null {
  const record = asRecord(value)
  if (!record || typeof record.ok !== 'boolean') return null
  if (!record.ok) {
    return { ok: false, error: typeof record.error === 'string' ? record.error : 'server_error' }
  }
  const photo = asRecord(record.photo) ?? {}
  return {
    ok: true,
    photo: {
      url: typeof photo.url === 'string' ? photo.url : '',
      name: typeof photo.name === 'string' ? photo.name : '',
      dataUrl: typeof photo.dataUrl === 'string' ? photo.dataUrl.trim() : '',
    },
  }
}

export async function uploadCouplePhoto(
  token: string,
  file: { filename: string; mimeType: string; data: string },
): Promise<PhotoUploadResult> {
  try {
    const response = await fetchScript({
      action: 'uploadPhoto',
      c: token,
      filename: file.filename,
      mimeType: file.mimeType,
      data: file.data,
      adminKey: plannerAdminKey(),
    })
    const parsed = parsePhotoUpload(await readJson(response))
    if (parsed) return parsed
    return { ok: false, error: 'server_error' }
  } catch {
    return { ok: false, error: 'server_error' }
  }
}

async function uploadNamedPdf(
  token: string,
  action: 'uploadFloorPlan' | 'uploadTimeline',
  file: { name: string; dataUrl: string },
): Promise<{ ok: true; name: string; url: string } | PlannerFailure> {
  try {
    const response = await fetchScript({
      action,
      c: token,
      name: file.name,
      dataUrl: file.dataUrl,
      adminKey: plannerAdminKey(),
    })
    const record = asRecord(await readJson(response))
    if (!record || typeof record.ok !== 'boolean') return { ok: false, error: 'server_error' }
    if (!record.ok) {
      return { ok: false, error: typeof record.error === 'string' ? record.error : 'server_error' }
    }
    return {
      ok: true,
      name: typeof record.name === 'string' && record.name.trim() ? record.name : file.name,
      url: typeof record.url === 'string' ? record.url : '',
    }
  } catch {
    return { ok: false, error: 'server_error' }
  }
}

export function uploadFloorPlan(
  token: string,
  file: { name: string; dataUrl: string },
): Promise<{ ok: true; name: string; url: string } | PlannerFailure> {
  return uploadNamedPdf(token, 'uploadFloorPlan', file)
}

export function uploadTimelinePdf(
  token: string,
  file: { name: string; dataUrl: string },
): Promise<{ ok: true; name: string; url: string } | PlannerFailure> {
  return uploadNamedPdf(token, 'uploadTimeline', file)
}

export interface ImportedTrack {
  title: string
  artist: string
  artwork: string
  id?: string
}

function importedArtworkUrl(value: unknown): string {
  if (typeof value !== 'string') return ''
  const url = value.trim()
  return url.startsWith('https://') ? url : ''
}

function importedTrackId(value: unknown): string {
  if (typeof value !== 'string') return ''
  const id = value.trim()
  return /^[A-Za-z0-9]+$/.test(id) ? id : ''
}

export function parseImportedTracks(value: unknown): ImportedTrack[] {
  const tracks = Array.isArray(value) ? value : []
  const parsed: ImportedTrack[] = []
  for (const item of tracks) {
    const song = asRecord(item)
    const title = typeof song?.title === 'string' ? song.title.trim() : ''
    if (!title) continue
    const id = importedTrackId(song?.id)
    parsed.push({
      title,
      artist: typeof song?.artist === 'string' ? song.artist.trim() : '',
      artwork: importedArtworkUrl(song?.artwork),
      ...(id ? { id } : {}),
    })
  }
  return parsed
}

export async function importPlaylist(
  token: string,
  url: string,
): Promise<{ ok: true; tracks: ImportedTrack[] } | PlannerFailure> {
  try {
    const response = await fetchScript({ action: 'importPlaylist', c: token, url })
    const record = asRecord(await readJson(response))
    if (!record || record.ok !== true) {
      return { ok: false, error: typeof record?.error === 'string' ? record.error : 'server_error' }
    }
    const parsed = parseImportedTracks(record.tracks)
    if (parsed.length === 0) return { ok: false, error: 'no_tracks' }
    return { ok: true, tracks: parsed }
  } catch {
    return { ok: false, error: 'server_error' }
  }
}

export async function loadPlannerPhoto(token: string): Promise<{ dataUrl: string; photoKey: string } | null> {
  try {
    const response = await fetchScript({ action: 'loadPhoto', c: token })
    const record = asRecord(await readJson(response))
    if (!record || record.ok !== true) return null
    const photo = parseLoadedPhoto(record.photo)
    if (!photo) return null
    return { dataUrl: photo.dataUrl, photoKey: typeof record.photoKey === 'string' ? record.photoKey.trim() : '' }
  } catch {
    return null
  }
}

export async function startStripeCheckout(
  token: string,
  kind: CheckoutKind,
  method: CheckoutMethod,
  returnTo: CheckoutReturn = 'planner',
): Promise<{ ok: true; url: string; sessionId: string } | PlannerFailure> {
  try {
    const response = await fetchScript({
      action: 'stripeCheckout',
      token,
      c: token,
      kind,
      method,
      return: returnTo,
    })
    const record = asRecord(await readJson(response))
    if (!record || typeof record.ok !== 'boolean') return { ok: false, error: 'server_error' }
    if (!record.ok) {
      return { ok: false, error: typeof record.error === 'string' ? record.error : 'server_error' }
    }
    const url = typeof record.url === 'string' ? record.url.trim() : ''
    if (!/^https:\/\/checkout\.stripe\.com\//i.test(url) && !/^https:\/\/.+stripe\.com\//i.test(url)) {
      return { ok: false, error: 'checkout_failed' }
    }
    return {
      ok: true,
      url,
      sessionId: typeof record.sessionId === 'string' ? record.sessionId : '',
    }
  } catch {
    return { ok: false, error: 'server_error' }
  }
}

export async function confirmStripeCheckout(
  token: string,
  sessionId: string,
): Promise<{ ok: true; state: string; payment: PlannerPayment | null } | PlannerFailure> {
  try {
    const response = await fetchScript({
      action: 'stripeConfirm',
      token,
      c: token,
      session_id: sessionId,
      sessionId,
    })
    const record = asRecord(await readJson(response))
    if (!record || typeof record.ok !== 'boolean') return { ok: false, error: 'server_error' }
    if (!record.ok) {
      return { ok: false, error: typeof record.error === 'string' ? record.error : 'server_error' }
    }
    return {
      ok: true,
      state: typeof record.state === 'string' ? record.state : '',
      payment: parsePayment(record.payment),
    }
  } catch {
    return { ok: false, error: 'server_error' }
  }
}

export function saveErrorMessage(error: string): string {
  if (isInvalidLink(error)) {
    return "This planner link doesn't look right, please check the link Anders sent you."
  }
  if (error === 'busy') {
    return "Anders's planner is busy for a moment. Please try saving again."
  }
  return "We couldn't save your changes. Please check your connection and try again."
}
