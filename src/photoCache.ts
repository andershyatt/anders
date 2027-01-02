/** Shared on-device couple photo cache for Pipeline and Planner. IndexedDB avoids localStorage's ~5 MB cap. */

export const PHOTO_CACHE_VERSION = 2
/**
 * Drive's default thumbnail is about 160px. Anything under this edge is treated as that fallback.
 * A 501px original (Alana & Aidan) is a real photo and must be kept.
 */
export const TINY_DRIVE_FALLBACK_EDGE = 320
/** @deprecated Use TINY_DRIVE_FALLBACK_EDGE. Kept so older tests and comments still resolve. */
export const MIN_SHARP_PHOTO_EDGE = TINY_DRIVE_FALLBACK_EDGE

export interface CachedCouplePhoto {
  token: string
  photoKey: string
  dataUrl: string
  /** Absent on records written before the sharpness check. */
  v?: number
  width?: number
  height?: number
}

export interface PhotoSize {
  width: number
  height: number
}

export type PhotoSizeInspector = (dataUrl: string) => Promise<PhotoSize | null> | PhotoSize | null

const DB_NAME = 'anders-couple-photos'
const STORE = 'photos'
const VERSION = 1

const memory = new Map<string, CachedCouplePhoto>()

let inspectPhotoSize: PhotoSizeInspector = defaultInspectPhotoSize

/** Drive file id when the sheet stores a Drive URL; otherwise the trimmed source string. */
export function photoKeyFromSource(source: string | undefined): string {
  const raw = (source ?? '').trim()
  if (!raw) return ''
  const match = /\/d\/([\w-]{10,})/.exec(raw) || /[?&]id=([\w-]{10,})/.exec(raw)
  return match?.[1] ?? raw
}

export function couplePhotoKey(couple: { photoKey?: string; fields?: Record<string, string> }): string {
  return (couple.photoKey ?? '').trim() || photoKeyFromSource(couple.fields?.['Couple photo'])
}

export function photoLongEdge(size: PhotoSize | null | undefined): number {
  if (!size) return 0
  return Math.max(size.width || 0, size.height || 0)
}

export function isTinyDriveFallbackSize(size: PhotoSize | null | undefined): boolean {
  const edge = photoLongEdge(size)
  return edge > 0 && edge < TINY_DRIVE_FALLBACK_EDGE
}

export function isSharpPhotoSize(size: PhotoSize | null | undefined): boolean {
  return photoLongEdge(size) >= TINY_DRIVE_FALLBACK_EDGE
}

/** True when a data-URL photo is a real couple photo, not Drive's tiny fallback. Unknown sizes are not treated as sharp. */
export function inlinePhotoIsSharp(photo: string | undefined): boolean {
  if (!photo || !photo.startsWith('data:image')) return false
  return isSharpPhotoSize(photoSizeFromDataUrl(photo))
}

export function inlinePhotoIsTinyFallback(photo: string | undefined): boolean {
  if (!photo || !photo.startsWith('data:image')) return false
  return isTinyDriveFallbackSize(photoSizeFromDataUrl(photo))
}

export function inlinePhotoLongEdge(photo: string | undefined): number {
  if (!photo || !photo.startsWith('data:image')) return 0
  return photoLongEdge(photoSizeFromDataUrl(photo))
}

function storedPhotoSize(cached: CachedCouplePhoto | undefined): PhotoSize | null {
  if (!cached?.width || !cached.height) return null
  return { width: cached.width, height: cached.height }
}

/** True when a cached record is tagged, keyed, and large enough to skip a network fetch. */
export function cachedPhotoIsCurrent(cached: CachedCouplePhoto | undefined, photoKey: string): boolean {
  if (!cached?.dataUrl || !photoKey) return false
  if (!cached.photoKey || cached.photoKey !== photoKey) return false
  if (cached.v !== PHOTO_CACHE_VERSION) return false
  const size = storedPhotoSize(cached)
  if (size && !isSharpPhotoSize(size)) return false
  if (!size) return false
  return true
}

export function cachedPhotoMatches(cached: CachedCouplePhoto | undefined, photoKey: string): boolean {
  return cachedPhotoIsCurrent(cached, photoKey)
}

/** True when the list payload named a photo key, including an explicit empty key for no photo. */
export function couplePhotoKeyKnown(couple: { photoKey?: string; fields?: Record<string, string> }): boolean {
  return couple.photoKey !== undefined || Boolean(couple.fields?.['Couple photo']?.trim())
}

/** Tokens whose photo is missing, stale, untagged, or too small to keep. */
export function tokensNeedingPhotoFetch(
  couples: Array<{ token: string; photo?: string; photoKey?: string; fields?: Record<string, string> }>,
  cached: Record<string, CachedCouplePhoto | undefined>,
): string[] {
  return couples.flatMap((couple) => {
    if (!couple.token) return []
    const photoKey = couplePhotoKey(couple)
    if (!photoKey) {
      // Unknown/blank keys are not proof the couple has no photo. A tiny inline thumb is not enough to skip the fetch.
      if (!couplePhotoKeyKnown(couple)) return inlinePhotoIsSharp(couple.photo) ? [] : [couple.token]
      return []
    }
    if (cachedPhotoIsCurrent(cached[couple.token], photoKey)) return []
    return [couple.token]
  })
}

/**
 * Apply an IndexedDB hit to a pipeline card.
 * A blank photoKey is not treated as "no photo": that used to wipe the shared Planner cache.
 * Tiny Drive fallbacks stay hidden so a card hero never stretches a ~160px thumb.
 */
export function hydrateCouplePhoto<T extends { token: string; photo?: string; photoKey?: string; fields?: Record<string, string> }>(
  couple: T,
  cached: CachedCouplePhoto | undefined,
): T {
  const photoKey = couplePhotoKey(couple)
  const cachedPhoto = cached?.dataUrl && !inlinePhotoIsTinyFallback(cached.dataUrl) ? cached.dataUrl : ''
  if (!photoKey) {
    if (couplePhotoKeyKnown(couple) && couple.photoKey === '') {
      return { ...couple, photoKey: '', photo: '' }
    }
    if (cachedPhoto) return { ...couple, photo: cachedPhoto, photoKey: couple.photoKey || cached?.photoKey }
    return couple
  }
  if (cachedPhoto && (!cached?.photoKey || cached.photoKey === photoKey)) {
    return { ...couple, photoKey, photo: cachedPhoto }
  }
  if (cached?.photoKey && cached.photoKey !== photoKey) return { ...couple, photoKey, photo: '' }
  return { ...couple, photoKey }
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined'
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'token' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('photo cache unavailable'))
  })
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('photo cache request failed'))
  })
}

function recordFromStored(token: string, stored: unknown): CachedCouplePhoto | null {
  if (!stored || typeof stored !== 'object') return null
  const record = stored as CachedCouplePhoto
  if (typeof record.dataUrl !== 'string' || !record.dataUrl.startsWith('data:image')) return null
  const next: CachedCouplePhoto = {
    token,
    photoKey: String(record.photoKey ?? ''),
    dataUrl: record.dataUrl,
  }
  if (typeof record.v === 'number') next.v = record.v
  if (typeof record.width === 'number' && record.width > 0) next.width = record.width
  if (typeof record.height === 'number' && record.height > 0) next.height = record.height
  return next
}

export async function readCachedPhoto(token: string, photoKey?: string): Promise<CachedCouplePhoto | null> {
  if (!token) return null
  const cached = memory.get(token) ?? (await readStoredPhoto(token))
  if (!cached?.dataUrl) return null
  if (photoKey && cached.photoKey && cached.photoKey !== photoKey) return null
  memory.set(token, cached)
  return cached
}

async function readStoredPhoto(token: string): Promise<CachedCouplePhoto | null> {
  if (!hasIndexedDb()) return memory.get(token) ?? null
  try {
    const db = await openDb()
    const stored = await requestToPromise(db.transaction(STORE, 'readonly').objectStore(STORE).get(token))
    db.close()
    return recordFromStored(token, stored)
  } catch {
    return memory.get(token) ?? null
  }
}

export async function readCachedPhotos(tokens: string[]): Promise<Record<string, CachedCouplePhoto>> {
  const out: Record<string, CachedCouplePhoto> = {}
  await Promise.all(
    tokens.map(async (token) => {
      const cached = await readCachedPhoto(token)
      if (cached) out[token] = cached
    }),
  )
  return out
}

async function persistPhoto(record: CachedCouplePhoto): Promise<void> {
  memory.set(record.token, record)
  if (!hasIndexedDb()) return
  try {
    const db = await openDb()
    await requestToPromise(db.transaction(STORE, 'readwrite').objectStore(STORE).put(record))
    db.close()
  } catch {
    /* The in-memory copy still helps this session. */
  }
}

function existingIsSharp(cached: CachedCouplePhoto | null | undefined, photoKey: string): boolean {
  if (!cached?.dataUrl) return false
  if (photoKey && cached.photoKey && cached.photoKey !== photoKey) return false
  return isSharpPhotoSize(storedPhotoSize(cached))
}

/**
 * Store a sharp couple photo. Tiny Drive fallbacks stay out of IndexedDB so the next visit retries.
 * Returns the record that should be shown: a newly stored sharp photo, or a sharper copy already cached.
 */
export async function writeCachedPhoto(
  token: string,
  photoKey: string,
  dataUrl: string,
): Promise<CachedCouplePhoto | null> {
  if (!token || !dataUrl.startsWith('data:image')) return null
  const key = photoKey.trim()
  const existing = memory.get(token) ?? (await readStoredPhoto(token))
  const size = await inspectPhotoSize(dataUrl)
  const incomingSharp = isSharpPhotoSize(size)

  if (!incomingSharp) {
    if (existingIsSharp(existing, key) && existing) return existing
    return existing && existing.dataUrl && (!key || !existing.photoKey || existing.photoKey === key) ? existing : null
  }

  if (existingIsSharp(existing, key) && existing && photoLongEdge(storedPhotoSize(existing)) > photoLongEdge(size)) {
    return existing
  }

  const record: CachedCouplePhoto = {
    token,
    photoKey: key,
    dataUrl,
    v: PHOTO_CACHE_VERSION,
    width: size?.width,
    height: size?.height,
  }
  await persistPhoto(record)
  return record
}

export async function deleteCachedPhoto(token: string): Promise<void> {
  if (!token) return
  memory.delete(token)
  if (!hasIndexedDb()) return
  try {
    const db = await openDb()
    await requestToPromise(db.transaction(STORE, 'readwrite').objectStore(STORE).delete(token))
    db.close()
  } catch {
    /* Ignore a blocked cache. */
  }
}

/** Test hook: Node has no Image/createImageBitmap, so unit tests inject sizes. Pass null to restore. */
export function setPhotoSizeInspector(inspector: PhotoSizeInspector | null): void {
  inspectPhotoSize = inspector ?? defaultInspectPhotoSize
}

/** Test hook: drop the in-memory map between cases. */
export function resetPhotoCacheMemory(): void {
  memory.clear()
}

async function defaultInspectPhotoSize(dataUrl: string): Promise<PhotoSize | null> {
  const parsed = photoSizeFromDataUrl(dataUrl)
  if (parsed) return parsed
  if (typeof createImageBitmap === 'function') {
    try {
      const blob = await (await fetch(dataUrl)).blob()
      const bitmap = await createImageBitmap(blob)
      const size = { width: bitmap.width, height: bitmap.height }
      bitmap.close()
      if (size.width > 0 && size.height > 0) return size
    } catch {
      /* Fall through to Image, then give up rather than caching an unknown size. */
    }
  }
  if (typeof Image === 'function') {
    return await new Promise((resolve) => {
      const image = new Image()
      image.onload = () => {
        const width = image.naturalWidth
        const height = image.naturalHeight
        resolve(width > 0 && height > 0 ? { width, height } : null)
      }
      image.onerror = () => resolve(null)
      image.src = dataUrl
    })
  }
  return null
}

export function photoSizeFromDataUrl(dataUrl: string): PhotoSize | null {
  const bytes = dataUrlBytes(dataUrl)
  if (!bytes || bytes.length < 10) return null
  return pngSize(bytes) ?? gifSize(bytes) ?? jpegSize(bytes) ?? webpSize(bytes)
}

function dataUrlBytes(dataUrl: string): Uint8Array | null {
  const comma = dataUrl.indexOf(',')
  if (comma < 0 || !dataUrl.startsWith('data:')) return null
  const meta = dataUrl.slice(0, comma)
  const payload = dataUrl.slice(comma + 1)
  try {
    if (/;base64/i.test(meta)) return decodeBase64(payload)
    return new TextEncoder().encode(decodeURIComponent(payload))
  } catch {
    return null
  }
}

function decodeBase64(payload: string): Uint8Array | null {
  const cleaned = payload.replace(/\s+/g, '')
  if (!cleaned) return null
  const nodeBuffer = (globalThis as { Buffer?: { from(data: string, encoding: string): Uint8Array } }).Buffer
  if (nodeBuffer) return Uint8Array.from(nodeBuffer.from(cleaned, 'base64'))
  if (typeof atob !== 'function') return null
  const binary = atob(cleaned)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function pngSize(bytes: Uint8Array): PhotoSize | null {
  if (bytes.length < 24) return null
  if (bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) return null
  return { width: readU32(bytes, 16), height: readU32(bytes, 20) }
}

function gifSize(bytes: Uint8Array): PhotoSize | null {
  if (bytes.length < 10) return null
  if (bytes[0] !== 0x47 || bytes[1] !== 0x49 || bytes[2] !== 0x46) return null
  return { width: bytes[6]! | (bytes[7]! << 8), height: bytes[8]! | (bytes[9]! << 8) }
}

function jpegSize(bytes: Uint8Array): PhotoSize | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null
  let offset = 2
  while (offset + 8 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1
      continue
    }
    const marker = bytes[offset + 1]!
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2
      continue
    }
    const length = (bytes[offset + 2]! << 8) | bytes[offset + 3]!
    if (length < 2) return null
    const sof =
      marker === 0xc0 ||
      marker === 0xc1 ||
      marker === 0xc2 ||
      marker === 0xc3 ||
      marker === 0xc5 ||
      marker === 0xc6 ||
      marker === 0xc7 ||
      marker === 0xc9 ||
      marker === 0xca ||
      marker === 0xcb ||
      marker === 0xcd ||
      marker === 0xce ||
      marker === 0xcf
    if (sof) {
      return {
        height: (bytes[offset + 5]! << 8) | bytes[offset + 6]!,
        width: (bytes[offset + 7]! << 8) | bytes[offset + 8]!,
      }
    }
    offset += 2 + length
  }
  return null
}

function webpSize(bytes: Uint8Array): PhotoSize | null {
  if (bytes.length < 30) return null
  if (bytes[0] !== 0x52 || bytes[1] !== 0x49 || bytes[2] !== 0x46 || bytes[3] !== 0x46) return null
  if (bytes[8] !== 0x57 || bytes[9] !== 0x45 || bytes[10] !== 0x42 || bytes[11] !== 0x50) return null
  const chunk = String.fromCharCode(bytes[12]!, bytes[13]!, bytes[14]!, bytes[15]!)
  if (chunk === 'VP8X' && bytes.length >= 30) {
    const width = 1 + (bytes[24]! | (bytes[25]! << 8) | (bytes[26]! << 16))
    const height = 1 + (bytes[27]! | (bytes[28]! << 8) | (bytes[29]! << 16))
    return { width, height }
  }
  if (chunk === 'VP8 ' && bytes.length >= 30) {
    return { width: bytes[26]! | ((bytes[27]! & 0x3f) << 8), height: bytes[28]! | ((bytes[29]! & 0x3f) << 8) }
  }
  if (chunk === 'VP8L' && bytes.length >= 25) {
    const bits = bytes[21]! | (bytes[22]! << 8) | (bytes[23]! << 16) | (bytes[24]! << 24)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  return null
}

function readU32(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset]! << 24) | (bytes[offset + 1]! << 16) | (bytes[offset + 2]! << 8) | bytes[offset + 3]!) >>> 0
}
