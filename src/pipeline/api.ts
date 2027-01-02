import { plannerLink } from '../planner/config'
import { fetchScript, LIST_TIMEOUT_MS } from '../planner/scriptFetch'
import { gigTypeOf, type GigType } from '../planner/gigType'
import { normalizePlannerTime, normalizePlannerTimes } from '../planner/format'
import { inlinePhotoIsSharp, inlinePhotoLongEdge, photoKeyFromSource, photoSizeFromDataUrl } from '../photoCache'
import { thumbnailDataUrl } from './thumbs'
import { ensureCouple, normalizeBookingTasks } from './gig'
import { canonicalPayMap } from './payKey'
import { EMPTY_ATTENDANT, stageOf, type BookingStage, type BoothAttendant, type PerformerPay, type PipelineCouple, type PipelineDetail } from './types'
import { remindersFromPayload, type PipelineReminder } from './reminders'

export { plannerLink }

const KEY_STORAGE = 'anders-pipeline-admin-key'

function readCookie(): string {
  for (const part of document.cookie.split(';')) {
    const [name, ...rest] = part.trim().split('=')
    if (name === KEY_STORAGE) return decodeURIComponent(rest.join('='))
  }
  return ''
}

function writeCookie(key: string) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${KEY_STORAGE}=${encodeURIComponent(key)}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`
}

function clearCookie() {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${KEY_STORAGE}=; Max-Age=0; Path=/; SameSite=Lax${secure}`
}

/** localStorage is the source of truth. A cookie restores it if a home-screen webview drops storage. */
export function storedAdminKey(): string {
  try {
    const saved = localStorage.getItem(KEY_STORAGE) ?? ''
    if (saved) return saved
    const fromCookie = readCookie()
    if (fromCookie) {
      localStorage.setItem(KEY_STORAGE, fromCookie)
      return fromCookie
    }
  } catch {
    return readCookie()
  }
  return ''
}

export function saveAdminKey(key: string) {
  try {
    localStorage.setItem(KEY_STORAGE, key)
  } catch {
    // The cookie below still keeps the passphrase for the next launch.
  }
  writeCookie(key)
  void navigator.storage?.persist?.()
}

export function clearAdminKey() {
  try {
    localStorage.removeItem(KEY_STORAGE)
  } catch {
    // Ignore a blocked storage API and still clear the cookie.
  }
  clearCookie()
}

export async function postAdmin(
  body: Record<string, unknown>,
  keepalive = false,
  timeoutMs?: number,
  skipCache = false,
): Promise<Record<string, unknown>> {
  const response = await fetchScript(body, { keepalive, timeoutMs, skipCache })
  const text = (await response.text()).trim()
  if (!text.startsWith('{')) throw new Error('The planner service did not answer.')
  const data = JSON.parse(text) as Record<string, unknown>
  if (data.ok === false) {
    const code = typeof data.error === 'string' && data.error.trim() ? data.error.trim() : 'server_error'
    const detail = typeof data.message === 'string' ? data.message.trim() : ''
    // Apps Script reports every uncaught exception as error "server_error" and puts the real text in message.
    throw new Error(detail || code)
  }
  return data
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : typeof value === 'number' && Number.isFinite(value) ? String(value) : ''
}

function flag(value: unknown): boolean {
  if (value === true) return true
  const raw = text(value).trim().toLowerCase()
  return raw === 'yes' || raw === 'true' || raw === 'y'
}

function objectOf(value: unknown): Record<string, unknown> {
  const record = asRecord(value)
  if (record) return record
  const raw = text(value).trim()
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as unknown
    return asRecord(parsed) ?? {}
  } catch {
    return {}
  }
}

function payOf(value: unknown): Record<string, PerformerPay> {
  const pays: Record<string, PerformerPay> = {}
  for (const [name, item] of Object.entries(objectOf(value))) {
    const record = asRecord(item)
    if (!name.trim()) continue
    pays[name] = {
      pay: text(record?.pay),
      added: flag(record?.added),
      paid: flag(record?.paid),
    }
  }
  return canonicalPayMap(pays)
}

function attendantOf(value: unknown): BoothAttendant {
  const record = objectOf(value)
  return {
    name: text(record.name),
    pay: text(record.pay),
    paid: flag(record.paid),
  }
}

function tasksOf(value: unknown): Record<string, boolean> {
  const tasks: Record<string, boolean> = {}
  for (const [name, item] of Object.entries(objectOf(value))) {
    if (name.trim()) tasks[name] = flag(item)
  }
  return normalizeBookingTasks(tasks)
}

function servicesOf(value: unknown): PipelineCouple['services'] {
  const record = asRecord(value)
  return {
    live: record?.live === true,
    dj: record?.dj === true,
    photobooth: record?.photobooth === true,
  }
}

function coupleOf(value: unknown): PipelineCouple | null {
  const record = asRecord(value)
  if (!record || typeof record.token !== 'string' || !record.token) return null
  return ensureCouple({
    token: record.token,
    names: text(record.names),
    date: text(record.date),
    venue: text(record.venue),
    venueAddress: text(record.venueAddress),
    eventType: text(record.eventType),
    startTime: normalizePlannerTime(text(record.startTime)),
    length: text(record.length),
    guestCount: text(record.guestCount),
    services: servicesOf(record.services),
    team: text(record.team),
    privateNotes: text(record.privateNotes),
    bookingStatus: text(record.bookingStatus),
    genderNeutral: record.genderNeutral === true,
    knownVenue: record.knownVenue !== false,
    photo: text(record.photo),
    photoKey: typeof record.photoKey === 'string' ? record.photoKey.trim() : undefined,
    fields: fieldsOf(record.fields),
    gigType: gigTypeOf(text(record.gigType) || text(record.eventType)),
    moreInfo: text(record.moreInfo),
    leadSource: text(record.leadSource),
    referredBy: text(record.referredBy),
    brochureOpened: text(record.brochureOpened),
    tip: text(record.tip),
    lockDays: text(record.lockDays),
    contractLink: text(record.contractLink),
    dateBooked: text(record.dateBooked),
    clientEmail: text(record.clientEmail),
    clientPhone: text(record.clientPhone),
    totalFee: text(record.totalFee),
    totalPaid: flag(record.totalPaid),
    retainer: text(record.retainer),
    retainerPaid: flag(record.retainerPaid),
    balance: text(record.balance),
    balancePaid: flag(record.balancePaid),
    balanceDueDate: text(record.balanceDueDate),
    teamPay: payOf(record.teamPay),
    boothStart: text(record.boothStart),
    boothEnd: text(record.boothEnd),
    attendant: { ...EMPTY_ATTENDANT, ...attendantOf(record.attendant) },
    pskPaid: flag(record.pskPaid),
    bookingTasks: tasksOf(record.bookingTasks),
    lastUpdated: text(record.lastUpdated),
    updatedBy: record.updatedBy === 'Anders' || record.updatedBy === 'couple' ? record.updatedBy : '',
    slug: text(record.slug),
    lastSections: text(record.lastSections),
    lockOverride: record.lockOverride === 'Unlocked' ? 'Unlocked' : '',
    partnerName: text(record.partnerName),
    clientFullName: text(record.clientFullName),
    partnerFullName: text(record.partnerFullName),
    stageDate: text(record.stageDate),
    archiveReason: text(record.archiveReason),
  })
}

function fieldsOf(value: unknown): Record<string, string> | undefined {
  if (value == null) return undefined
  const record = asRecord(value)
  if (!record) return undefined
  const fields: Record<string, string> = {}
  for (const [name, item] of Object.entries(record)) {
    if (typeof item === 'string') fields[name] = item
  }
  return normalizePlannerTimes(fields)
}

function listFromAdminPayload(data: Record<string, unknown>): { couples: PipelineCouple[]; leadSources: string[] } {
  const couples = Array.isArray(data.couples) ? data.couples : []
  const parsed = couples.flatMap((item) => {
    const couple = coupleOf(item)
    // List payloads are not a photo source. Cache or legacy rows can carry a tiny Drive thumb.
    return couple ? [{ ...couple, photo: '' }] : []
  })
  const leadSources = Array.isArray(data.leadSources)
    ? data.leadSources.flatMap((item) => (typeof item === 'string' && item.trim() ? [item.trim()] : []))
    : []
  return { couples: parsed, leadSources }
}

export async function adminList(key: string): Promise<{ couples: PipelineCouple[]; leadSources: string[] }> {
  const data = await postAdmin({ action: 'adminList', key }, false, LIST_TIMEOUT_MS)
  return listFromAdminPayload(data)
}

/** Re-read the list from Apps Script so a stale Postgres mirror cannot pin Pipeline cards. */
export async function adminListFromScript(key: string): Promise<{ couples: PipelineCouple[]; leadSources: string[] }> {
  const data = await postAdmin({ action: 'adminList', key }, false, LIST_TIMEOUT_MS, true)
  return listFromAdminPayload(data)
}

export const PHOTO_BATCH = 8

export interface AdminPhotoBatch {
  photos: Record<string, string>
  photoKeys: Record<string, string>
}

function photoKeysOf(value: unknown): Record<string, string> {
  const record = asRecord(value) ?? {}
  const keys: Record<string, string> = {}
  for (const [token, item] of Object.entries(record)) {
    if (!token) continue
    keys[token] = text(item).trim()
  }
  return keys
}

export async function loadCouplePhoto(token: string): Promise<{ photo: string; photoKey: string }> {
  try {
    const data = await postAdmin({ action: 'loadPhoto', c: token })
    const photo = asRecord(data.photo)
    const dataUrl = text(photo?.dataUrl)
    return {
      photo: dataUrl.startsWith('data:image') ? dataUrl : '',
      photoKey: text(data.photoKey).trim(),
    }
  } catch {
    return { photo: '', photoKey: '' }
  }
}

async function sharperPhoto(token: string, photo: string): Promise<string> {
  const sized = photo.startsWith('data:image') ? await thumbnailDataUrl(photo) : photo
  if (!sized.startsWith('data:image')) return sized
  if (inlinePhotoIsSharp(sized)) return sized
  // Only spend a second Drive read when the batch thumb is known to be a tiny Drive fallback.
  if (!photoSizeFromDataUrl(sized)) return sized
  const full = await loadCouplePhoto(token)
  if (full.photo && inlinePhotoLongEdge(full.photo) > inlinePhotoLongEdge(sized)) {
    return full.photo.startsWith('data:image') ? await thumbnailDataUrl(full.photo) : full.photo
  }
  return sized
}

async function photosOf(value: unknown): Promise<Record<string, string>> {
  const record = asRecord(value) ?? {}
  const photos: Record<string, string> = {}
  for (const [token, item] of Object.entries(record)) {
    const photo = text(item)
    if (!token || !photo) continue
    photos[token] = await sharperPhoto(token, photo)
  }
  return photos
}

function authFailure(reason: unknown): boolean {
  return reason instanceof Error && (reason.message === 'unauthorized' || reason.message === 'forbidden')
}

/** Load pipeline thumbnails after the list is already on screen. Failed batches keep earlier photos. */
export async function adminPhotos(
  key: string,
  tokens: string[],
  onBatch?: (batch: AdminPhotoBatch) => void | Promise<void>,
): Promise<AdminPhotoBatch> {
  const photos: Record<string, string> = {}
  const photoKeys: Record<string, string> = {}
  for (let index = 0; index < tokens.length; index += PHOTO_BATCH) {
    const chunk = tokens.slice(index, index + PHOTO_BATCH)
    if (!chunk.length) continue
    try {
      const data = await postAdmin({ action: 'adminPhotos', key, tokens: chunk })
      const batch: AdminPhotoBatch = {
        photos: await photosOf(data.photos),
        photoKeys: photoKeysOf(data.photoKeys),
      }
      Object.assign(photos, batch.photos)
      Object.assign(photoKeys, batch.photoKeys)
      await onBatch?.(batch)
    } catch (reason) {
      if (authFailure(reason)) throw reason
      /* Keep photos from earlier batches if this request fails or times out. */
    }
  }
  return { photos, photoKeys }
}

export async function adminCouple(key: string, token: string): Promise<PipelineDetail> {
  const data = await postAdmin({ action: 'adminCouple', key, token })
  const couple = coupleOf(data.couple)
  if (!couple) throw new Error('missing_couple')
  const fields: Record<string, string> = {}
  const raw = asRecord(data.fields) ?? {}
  for (const [name, value] of Object.entries(raw)) {
    if (typeof value === 'string') fields[name] = value
  }
  // Cache adminCouple drops photoKey. Fall back to the planner Couple photo URL, then the card already on screen.
  const photoKey = couple.photoKey || photoKeyFromSource(fields['Couple photo']) || couple.photoKey
  return { ...couple, photo: '', photoKey, fields: normalizePlannerTimes(fields) }
}

export interface NewCoupleInput {
  names: string
  date: string
  venue: string
  venueAddress: string
  eventType: string
  gigType: GigType
  moreInfo: string
  leadSource: string
  startTime: string
  length: string
  guestCount: string
  team: string
  bookingStatus: BookingStage
  live: boolean
  dj: boolean
  photobooth: boolean
  knownVenue: boolean
  genderNeutral: boolean
  partnerName?: string
  clientFullName?: string
  partnerFullName?: string
  clientEmail?: string
  archiveReason?: string
}

export interface NotebookPatch {
  bookingStatus?: BookingStage
  partnerName?: string
  clientFullName?: string
  partnerFullName?: string
  archiveReason?: string
  team?: string
  privateNotes?: string
  services?: { live?: boolean; dj?: boolean; photobooth?: boolean }
  date?: string
  venue?: string
  venueAddress?: string
  guestCount?: string
  lockOverride?: '' | 'Unlocked'
  names?: string
  moreInfo?: string
  leadSource?: string
  gigType?: GigType
  startTime?: string
  length?: string
  lockDays?: string
  contractLink?: string
  dateBooked?: string
  clientEmail?: string
  clientPhone?: string
  totalFee?: string
  totalPaid?: boolean
  retainer?: string
  retainerPaid?: boolean
  balance?: string
  balancePaid?: boolean
  teamPay?: Record<string, PerformerPay>
  boothStart?: string
  boothEnd?: string
  attendant?: BoothAttendant
  pskPaid?: boolean
  bookingTasks?: Record<string, boolean>
  plannerFields?: Record<string, string>
  /** Values last loaded from the sheet, for the fields in this save. Older scripts ignore it. */
  base?: Record<string, unknown>
}

export async function adminAddCouple(key: string, couple: NewCoupleInput): Promise<{ token: string; link: string }> {
  const data = await postAdmin({ action: 'adminAddCouple', key, couple })
  const token = text(data.token)
  // Always hand couples the direct apex planner URL.
  const link = token ? plannerLink(token) : text(data.link)
  if (!token) throw new Error('missing_token')
  return { token, link }
}

export async function adminSetStatus(
  key: string,
  token: string,
  patch: NotebookPatch,
  keepalive = false,
): Promise<{ conflict: boolean; fields: string[]; current: Record<string, unknown> }> {
  const data = await postAdmin({ action: 'adminSetStatus', key, token, ...patch }, keepalive)
  if (data.conflict !== true) return { conflict: false, fields: [], current: {} }
  const fields = Array.isArray(data.fields) ? data.fields.flatMap((item) => (typeof item === 'string' ? [item] : [])) : []
  return { conflict: true, fields, current: asRecord(data.current) ?? {} }
}

export async function adminDeleteCouple(key: string, token: string): Promise<void> {
  await postAdmin({ action: 'adminDeleteCouple', key, token })
}

export async function makeClientDoc(
  key: string,
  token: string,
  kind: 'info sheet' | 'cheat sheet',
  folder = '',
): Promise<{ url: string; title: string; folder: string; replaced: boolean }> {
  const data = await postAdmin({ action: 'makeClientDoc', key, token, kind, folder })
  const url = text(data.url)
  if (!url) throw new Error('The document did not open.')
  return {
    url,
    title: text(data.title) || kind,
    folder: text(data.folder),
    replaced: data.replaced === true,
  }
}

export function sortCouples(couples: PipelineCouple[], order: 'asc' | 'desc' = 'asc'): PipelineCouple[] {
  return couples.slice().sort((left, right) => {
    if (!left.date && !right.date) return left.names.localeCompare(right.names)
    if (!left.date) return 1
    if (!right.date) return -1
    const byDate = left.date.localeCompare(right.date)
    return (order === 'desc' ? -byDate : byDate) || left.names.localeCompare(right.names)
  })
}

export function matchesStages(couple: PipelineCouple, stage: BookingStage): boolean {
  return stageOf(couple.bookingStatus) === stage
}

export async function adminReminders(key: string): Promise<{ today: string; reminders: PipelineReminder[] }> {
  const data = await postAdmin({ action: 'adminReminders', key }, false, LIST_TIMEOUT_MS, true)
  return remindersFromPayload(data)
}

export async function adminReminderDone(key: string, id: string, date: string): Promise<void> {
  await postAdmin({ action: 'adminReminderDone', key, id, date }, false, LIST_TIMEOUT_MS, true)
}
