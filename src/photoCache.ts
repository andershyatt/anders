/** Shared on-device couple photo cache for Pipeline and Planner. IndexedDB avoids localStorage's ~5 MB cap. */

export interface CachedCouplePhoto {
  token: string
  photoKey: string
  dataUrl: string
}

const DB_NAME = 'anders-couple-photos'
const STORE = 'photos'
const VERSION = 1

const memory = new Map<string, CachedCouplePhoto>()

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

export function cachedPhotoMatches(cached: CachedCouplePhoto | undefined, photoKey: string): boolean {
  return Boolean(cached?.dataUrl && photoKey && cached.photoKey === photoKey)
}

/** Tokens whose photo is missing or no longer matches the sheet key. */
export function tokensNeedingPhotoFetch(
  couples: Array<{ token: string; photo?: string; photoKey?: string; fields?: Record<string, string> }>,
  cached: Record<string, CachedCouplePhoto | undefined>,
): string[] {
  return couples.flatMap((couple) => {
    if (!couple.token) return []
    const photoKey = couplePhotoKey(couple)
    const knownSource = Boolean(photoKey || couple.photoKey !== undefined || couple.fields)
    if (!knownSource) return couple.photo?.startsWith('data:image') ? [] : [couple.token]
    if (!photoKey) return []
    if (cachedPhotoMatches(cached[couple.token], photoKey)) return []
    if (couple.photo?.startsWith('data:image') && (!couple.photoKey || couple.photoKey === photoKey)) return []
    return [couple.token]
  })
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
    if (!stored || typeof stored !== 'object') return null
    const record = stored as CachedCouplePhoto
    if (typeof record.dataUrl !== 'string' || !record.dataUrl.startsWith('data:image')) return null
    return { token, photoKey: String(record.photoKey ?? ''), dataUrl: record.dataUrl }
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

export async function writeCachedPhoto(token: string, photoKey: string, dataUrl: string): Promise<void> {
  if (!token || !dataUrl.startsWith('data:image')) return
  const record: CachedCouplePhoto = { token, photoKey: photoKey.trim(), dataUrl }
  memory.set(token, record)
  if (!hasIndexedDb()) return
  try {
    const db = await openDb()
    await requestToPromise(db.transaction(STORE, 'readwrite').objectStore(STORE).put(record))
    db.close()
  } catch {
    /* The in-memory copy still helps this session. */
  }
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
