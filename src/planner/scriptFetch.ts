import { PLANNER_API_URL } from './config.ts'

/** Apps Script reads should fail over to the cached copy instead of hanging. */
export const SCRIPT_TIMEOUT_MS = 15_000
/** Pipeline list loads can wait out a slow Google Sheets read. */
export const LIST_TIMEOUT_MS = 40_000
/** Planner loads can also wait out a slow Sheets read. */
export const LOAD_TIMEOUT_MS = 40_000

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

/**
 * POST JSON to the Apps Script web app with a hard timeout.
 * Keepalive flushes skip the timer so a background save is not aborted mid-unload.
 */
export async function fetchScript(
  body: unknown,
  options: { keepalive?: boolean; timeoutMs?: number; signal?: AbortSignal } = {},
): Promise<Response> {
  const keepalive = options.keepalive === true
  const timeoutMs = options.timeoutMs ?? SCRIPT_TIMEOUT_MS
  const controller = new AbortController()
  const upstream = options.signal
  const onUpstreamAbort = () => controller.abort()
  if (upstream) {
    if (upstream.aborted) controller.abort()
    else upstream.addEventListener('abort', onUpstreamAbort)
  }

  let timer: ReturnType<typeof setTimeout> | 0 = 0
  let timedOut = false
  if (!keepalive && timeoutMs > 0) {
    timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)
  }

  try {
    return await fetch(PLANNER_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      keepalive,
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
