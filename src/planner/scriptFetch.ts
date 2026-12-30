import { CACHE_API_URL, SCRIPT_URL } from './config.ts'

export { CACHE_API_URL, SCRIPT_URL }

/** Apps Script reads should fail over to the cached copy instead of hanging. */
export const SCRIPT_TIMEOUT_MS = 15_000
/** Pipeline list loads can wait out a slow Google Sheets read. */
export const LIST_TIMEOUT_MS = 40_000
/** Planner loads can also wait out a slow Sheets read. */
export const LOAD_TIMEOUT_MS = 40_000
/** Cache reads fail fast so a down cache does not stall the page. */
export const CACHE_READ_TIMEOUT_MS = 6_000
/** Cache mutations proxy through Apps Script, so they wait longer than a plain write. */
export const CACHE_MUTATION_TIMEOUT_MS = 25_000

const CACHE_READ_ACTIONS = new Set(['adminList', 'load', 'adminCouple', 'leadSources', 'plannersBatch'])
const CACHE_MUTATION_ACTIONS = new Set(['save', 'adminSetStatus', 'adminAddCouple', 'adminDeleteCouple'])
/** Cache never accepted the mutation, so Apps Script cannot already have written. */
const MUTATION_FALLBACK_STATUSES = new Set([401, 403, 404])

export class ScriptTimeoutError extends Error {
  constructor() {
    super('The planner service timed out.')
    this.name = 'TimeoutError'
  }
}

export function isScriptTimeout(reason: unknown): boolean {
  if (!reason || typeof reason !== 'object') return false
  const error = reason as { name?: string; message?: string }
  return error.name === 'TimeoutError' || error.name === 'AbortError' || error.message === 'The planner service timed out.'
}

export interface ScriptFetchOptions {
  keepalive?: boolean
  timeoutMs?: number
  signal?: AbortSignal
  method?: 'GET' | 'POST'
  /** Skip the Postgres cache and read Google Sheets through Apps Script. */
  skipCache?: boolean
}

interface TimedFetchOptions {
  keepalive: boolean
  timeoutMs: number
  signal?: AbortSignal
  method: 'GET' | 'POST'
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

/** Planner saves post `{ c, fields }` with no action field. */
export function requestAction(body: unknown): string {
  const record = asRecord(body)
  if (!record) return ''
  if (typeof record.action === 'string' && record.action.trim()) return record.action.trim()
  if (record.fields && typeof record.fields === 'object') return 'save'
  return ''
}

function defaultScriptTimeout(action: string, timeoutMs?: number): number {
  if (typeof timeoutMs === 'number') return timeoutMs
  if (action === 'adminList') return LIST_TIMEOUT_MS
  if (action === 'load') return LOAD_TIMEOUT_MS
  return SCRIPT_TIMEOUT_MS
}

function parseJsonBody(text: string): unknown | null {
  const trimmed = text.trim()
  if (!trimmed) return null
  try {
    return JSON.parse(trimmed) as unknown
  } catch {
    return null
  }
}

function looksLikeHtml(text: string): boolean {
  const trimmed = text.trim().toLowerCase()
  return trimmed.startsWith('<!doctype html') || trimmed.startsWith('<html') || trimmed.startsWith('<head')
}

function replayResponse(response: Response, text: string): Response {
  return new Response(text, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  })
}

function isUnauthorizedPayload(value: unknown): boolean {
  const record = asRecord(value)
  return record?.ok === false && record.error === 'unauthorized'
}

function cacheReadAccepted(status: number, parsed: unknown): boolean {
  if (parsed == null) return false
  if (isUnauthorizedPayload(parsed)) return true
  return status === 200
}

function mutationShouldFallback(status: number, text: string, parsed: unknown): boolean {
  if (MUTATION_FALLBACK_STATUSES.has(status)) return true
  if (parsed == null && looksLikeHtml(text)) return true
  return false
}

function warnFallback(action: string, reason: string) {
  console.warn(`Cache ${action || 'request'} unavailable (${reason}); falling back to Apps Script.`)
}

function queryUrl(base: string, body: unknown): string {
  const record = asRecord(body)
  if (!record) return base
  const url = new URL(base)
  for (const [key, value] of Object.entries(record)) {
    if (value == null) continue
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

async function timedFetch(url: string, body: unknown, options: TimedFetchOptions): Promise<Response> {
  const controller = new AbortController()
  const upstream = options.signal
  const onUpstreamAbort = () => controller.abort()
  if (upstream) {
    if (upstream.aborted) controller.abort()
    else upstream.addEventListener('abort', onUpstreamAbort)
  }

  let timer: ReturnType<typeof setTimeout> | 0 = 0
  let timedOut = false
  if (!options.keepalive && options.timeoutMs > 0) {
    timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, options.timeoutMs)
  }

  try {
    if (options.method === 'GET') {
      return await fetch(queryUrl(url, body), {
        method: 'GET',
        keepalive: options.keepalive,
        signal: controller.signal,
      })
    }
    return await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      keepalive: options.keepalive,
      signal: controller.signal,
    })
  } catch (reason) {
    if (timedOut) throw new ScriptTimeoutError()
    throw reason
  } finally {
    if (timer) clearTimeout(timer)
    upstream?.removeEventListener('abort', onUpstreamAbort)
  }
}

async function readCacheResponse(response: Response): Promise<{ text: string; parsed: unknown | null }> {
  const text = await response.text()
  return { text, parsed: parseJsonBody(text) }
}

async function fetchCacheRead(body: unknown, options: TimedFetchOptions): Promise<Response | null> {
  const action = requestAction(body)
  try {
    const response = await timedFetch(CACHE_API_URL, body, {
      ...options,
      timeoutMs: CACHE_READ_TIMEOUT_MS,
    })
    const { text, parsed } = await readCacheResponse(response)
    if (cacheReadAccepted(response.status, parsed)) return replayResponse(response, text)
    warnFallback(action, parsed == null ? `HTTP ${response.status} non-JSON` : `HTTP ${response.status}`)
    return null
  } catch (reason) {
    if (options.signal?.aborted) throw reason
    warnFallback(action, isScriptTimeout(reason) ? 'timeout' : 'network')
    return null
  }
}

async function fetchCacheMutation(body: unknown, options: TimedFetchOptions): Promise<Response | null> {
  const action = requestAction(body)
  try {
    const response = await timedFetch(CACHE_API_URL, body, {
      ...options,
      timeoutMs: options.timeoutMs,
    })
    const { text, parsed } = await readCacheResponse(response)
    if (mutationShouldFallback(response.status, text, parsed)) {
      warnFallback(action, parsed == null ? `HTTP ${response.status} non-JSON` : `HTTP ${response.status}`)
      return null
    }
    return replayResponse(response, text)
  } catch (reason) {
    if (options.signal?.aborted) throw reason
    // Once the POST is in flight, Apps Script may already have written. Do not submit twice.
    throw reason
  }
}

/**
 * POST JSON to the planner backend with a hard timeout.
 * Cache-first reads fall back to Apps Script when the cache is down.
 * Mutations fall back only when the cache rejects the request before Apps Script can write.
 * Keepalive flushes skip the timer so a background save is not aborted mid-unload.
 */
export async function fetchScript(body: unknown, options: ScriptFetchOptions = {}): Promise<Response> {
  const keepalive = options.keepalive === true
  const method = options.method === 'GET' ? 'GET' : 'POST'
  const action = requestAction(body)
  const scriptTimeout = defaultScriptTimeout(action, options.timeoutMs)
  const timed: TimedFetchOptions = {
    keepalive,
    timeoutMs: scriptTimeout,
    signal: options.signal,
    method,
  }

  if (!options.skipCache && (CACHE_READ_ACTIONS.has(action) || (method === 'GET' && action === 'load'))) {
    const cached = await fetchCacheRead(body, timed)
    if (cached) return cached
    return timedFetch(SCRIPT_URL, body, { ...timed, method: 'POST', timeoutMs: scriptTimeout })
  }

  if (!options.skipCache && CACHE_MUTATION_ACTIONS.has(action)) {
    const mutationTimeout = options.timeoutMs ?? CACHE_MUTATION_TIMEOUT_MS
    const cached = await fetchCacheMutation(body, { ...timed, method: 'POST', timeoutMs: mutationTimeout })
    if (cached) return cached
    return timedFetch(SCRIPT_URL, body, { ...timed, method: 'POST', timeoutMs: scriptTimeout })
  }

  return timedFetch(SCRIPT_URL, body, { ...timed, method: 'POST', timeoutMs: scriptTimeout })
}
