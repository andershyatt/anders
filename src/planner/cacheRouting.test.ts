import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { CACHE_API_URL, SCRIPT_URL } from './config.ts'
import {
  CACHE_MUTATION_TIMEOUT_MS,
  CACHE_READ_TIMEOUT_MS,
  LIST_TIMEOUT_MS,
  LOAD_TIMEOUT_MS,
  SCRIPT_TIMEOUT_MS,
  fetchScript,
  isScriptTimeout,
  requestAction,
} from './scriptFetch.ts'

function urlOf(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.href
  return input.url
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function htmlResponse(status = 200): Response {
  return new Response('<!doctype html><html><body>Sign in</body></html>', {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}

function hangUntilAbort(_input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return new Promise((_resolve, reject) => {
    const signal = init?.signal
    if (!signal) return
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
  })
}

async function flushMicrotasks() {
  await Promise.resolve()
  await Promise.resolve()
}

test('planner saves without an action are treated as save mutations', () => {
  assert.equal(requestAction({ c: 'tok', fields: { Names: 'A' } }), 'save')
  assert.equal(requestAction({ action: 'load', c: 'tok' }), 'load')
})

test('cache read timeout is 6 seconds', () => {
  assert.equal(CACHE_READ_TIMEOUT_MS, 6_000)
  assert.equal(CACHE_MUTATION_TIMEOUT_MS, 25_000)
})

test('cache-first read hit returns the cache JSON and skips Apps Script', async () => {
  const original = globalThis.fetch
  const urls: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    urls.push(urlOf(input))
    assert.equal(init?.method, 'POST')
    assert.equal((init?.headers as Record<string, string>)['Content-Type'], 'text/plain;charset=utf-8')
    return jsonResponse({ ok: true, couples: [{ token: 'tok-1' }] })
  }) as typeof fetch

  try {
    const response = await fetchScript({ action: 'adminList', key: 'secret' }, { timeoutMs: LIST_TIMEOUT_MS })
    const data = (await response.json()) as { ok: boolean; couples: Array<{ token: string }> }
    assert.equal(response.status, 200)
    assert.equal(data.ok, true)
    assert.equal(data.couples[0]?.token, 'tok-1')
    assert.deepEqual(urls, [CACHE_API_URL])
  } finally {
    globalThis.fetch = original
  }
})

test('GET load reads from the cache first', async () => {
  const original = globalThis.fetch
  const calls: Array<{ url: string; method: string }> = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: urlOf(input), method: String(init?.method ?? 'GET') })
    return jsonResponse({ ok: true, couple: { names: 'Ada' } })
  }) as typeof fetch

  try {
    const response = await fetchScript({ action: 'load', c: 'tok-1' }, { method: 'GET', timeoutMs: LOAD_TIMEOUT_MS })
    const data = (await response.json()) as { ok: boolean }
    assert.equal(data.ok, true)
    assert.equal(calls.length, 1)
    assert.equal(calls[0]?.method, 'GET')
    assert.equal(calls[0]?.url.startsWith(`${CACHE_API_URL}?`), true)
    assert.equal(calls[0]?.url.includes('action=load'), true)
    assert.equal(calls[0]?.url.includes('c=tok-1'), true)
  } finally {
    globalThis.fetch = original
  }
})

test('unauthorized cache JSON is returned and is not treated as an outage', async () => {
  const original = globalThis.fetch
  const urls: string[] = []
  const warnings: unknown[][] = []
  const originalWarn = console.warn
  console.warn = (...args: unknown[]) => {
    warnings.push(args)
  }
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    urls.push(urlOf(input))
    return jsonResponse({ ok: false, error: 'unauthorized' })
  }) as typeof fetch

  try {
    const response = await fetchScript({ action: 'adminCouple', key: 'bad', token: 'tok-1' })
    const data = (await response.json()) as { ok: boolean; error: string }
    assert.equal(data.ok, false)
    assert.equal(data.error, 'unauthorized')
    assert.deepEqual(urls, [CACHE_API_URL])
    assert.equal(warnings.length, 0)
  } finally {
    console.warn = originalWarn
    globalThis.fetch = original
  }
})

async function assertReadFallsBack(
  cacheImpl: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
  action: Record<string, unknown>,
) {
  const original = globalThis.fetch
  const urls: string[] = []
  const warnings: unknown[][] = []
  const originalWarn = console.warn
  console.warn = (...args: unknown[]) => {
    warnings.push(args)
  }
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = urlOf(input)
    urls.push(url)
    if (url.startsWith(CACHE_API_URL)) return cacheImpl(input, init)
    return jsonResponse({ ok: true, source: 'script' })
  }) as typeof fetch

  try {
    const response = await fetchScript(action)
    const data = (await response.json()) as { ok: boolean; source: string }
    assert.equal(data.source, 'script')
    assert.equal(urls[0]?.startsWith(CACHE_API_URL), true)
    assert.equal(urls[1], SCRIPT_URL)
    assert.equal(warnings.length > 0, true)
  } finally {
    console.warn = originalWarn
    globalThis.fetch = original
  }
}

test('read falls back to Apps Script on a cache network error', async () => {
  await assertReadFallsBack(async () => {
    throw new TypeError('Failed to fetch')
  }, { action: 'leadSources' })
})

test('read falls back to Apps Script on HTTP 500', async () => {
  await assertReadFallsBack(async () => jsonResponse({ ok: false, error: 'server_error' }, 500), {
    action: 'plannersBatch',
    key: 'secret',
    planners: [],
  })
})

test('read falls back to Apps Script on an HTML redirect', async () => {
  await assertReadFallsBack(async () => htmlResponse(200), { action: 'load', c: 'tok-1' })
})

test('read falls back to Apps Script after the 6-second cache timeout', async () => {
  const original = globalThis.fetch
  mock.timers.enable({ apis: ['setTimeout'] })
  const urls: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = urlOf(input)
    urls.push(url)
    if (url.startsWith(CACHE_API_URL)) return hangUntilAbort(input, init)
    return jsonResponse({ ok: true, source: 'script' })
  }) as typeof fetch

  try {
    let settled: unknown
    const pending = fetchScript({ action: 'adminList', key: 'secret' }, { timeoutMs: LIST_TIMEOUT_MS }).then(
      (response) => {
        settled = response
        return response
      },
      (reason: unknown) => {
        settled = reason
        throw reason
      },
    )
    mock.timers.tick(CACHE_READ_TIMEOUT_MS - 1)
    await flushMicrotasks()
    assert.equal(settled, undefined)
    mock.timers.tick(1)
    const response = await pending
    const data = (await response.json()) as { source: string }
    assert.equal(data.source, 'script')
    assert.equal(urls[0]?.startsWith(CACHE_API_URL), true)
    assert.equal(urls[1], SCRIPT_URL)
  } finally {
    mock.timers.reset()
    globalThis.fetch = original
  }
})

test('cache-aware mutations post to the cache and skip Apps Script on success', async () => {
  const original = globalThis.fetch
  const urls: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    urls.push(urlOf(input))
    const body = JSON.parse(String(init?.body ?? '{}')) as { action?: string; fields?: unknown }
    if (body.fields) return jsonResponse({ ok: true, lastUpdated: 'now' })
    return jsonResponse({ ok: true })
  }) as typeof fetch

  try {
    const save = await fetchScript({ c: 'tok-1', fields: { Names: 'Ada' } })
    const status = await fetchScript({ action: 'adminSetStatus', key: 'secret', token: 'tok-1' })
    const added = await fetchScript({ action: 'adminAddCouple', key: 'secret', couple: {} })
    const deleted = await fetchScript({ action: 'adminDeleteCouple', key: 'secret', token: 'tok-1' })
    assert.equal((await save.json() as { ok: boolean }).ok, true)
    assert.equal((await status.json() as { ok: boolean }).ok, true)
    assert.equal((await added.json() as { ok: boolean }).ok, true)
    assert.equal((await deleted.json() as { ok: boolean }).ok, true)
    assert.deepEqual(urls, [CACHE_API_URL, CACHE_API_URL, CACHE_API_URL, CACHE_API_URL])
  } finally {
    globalThis.fetch = original
  }
})

test('mutation falls back to Apps Script on HTTP 401 from a private cache app', async () => {
  const original = globalThis.fetch
  const urls: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = urlOf(input)
    urls.push(url)
    if (url.startsWith(CACHE_API_URL)) return jsonResponse({ error: 'sign_in_required' }, 401)
    return jsonResponse({ ok: true, source: 'script' })
  }) as typeof fetch

  try {
    const response = await fetchScript({ action: 'adminSetStatus', key: 'secret', token: 'tok-1' })
    const data = (await response.json()) as { source: string }
    assert.equal(data.source, 'script')
    assert.deepEqual(urls, [CACHE_API_URL, SCRIPT_URL])
  } finally {
    globalThis.fetch = original
  }
})

test('mutation falls back to Apps Script on an HTML private-app redirect', async () => {
  const original = globalThis.fetch
  const urls: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = urlOf(input)
    urls.push(url)
    if (url.startsWith(CACHE_API_URL)) return htmlResponse(200)
    return jsonResponse({ ok: true, source: 'script' })
  }) as typeof fetch

  try {
    const response = await fetchScript({ c: 'tok-1', fields: { Names: 'Ada' } })
    const data = (await response.json()) as { source: string }
    assert.equal(data.source, 'script')
    assert.deepEqual(urls, [CACHE_API_URL, SCRIPT_URL])
  } finally {
    globalThis.fetch = original
  }
})

test('mutation does not fall back after a cache network error', async () => {
  const original = globalThis.fetch
  const urls: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    urls.push(urlOf(input))
    throw new TypeError('Failed to fetch')
  }) as typeof fetch

  try {
    await assert.rejects(() => fetchScript({ action: 'adminSetStatus', key: 'secret', token: 'tok-1' }), TypeError)
    assert.deepEqual(urls, [CACHE_API_URL])
  } finally {
    globalThis.fetch = original
  }
})

test('mutation does not fall back after HTTP 504 from the cache proxy', async () => {
  const original = globalThis.fetch
  const urls: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = urlOf(input)
    urls.push(url)
    if (url.startsWith(CACHE_API_URL)) return jsonResponse({ ok: false, error: 'server_error' }, 504)
    return jsonResponse({ ok: true, source: 'script' })
  }) as typeof fetch

  try {
    const response = await fetchScript({ action: 'adminSetStatus', key: 'secret', token: 'tok-1' })
    assert.equal(response.status, 504)
    assert.deepEqual(urls, [CACHE_API_URL])
  } finally {
    globalThis.fetch = original
  }
})

test('mutation does not fall back after a cache timeout', async () => {
  const original = globalThis.fetch
  mock.timers.enable({ apis: ['setTimeout'] })
  const urls: string[] = []
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    urls.push(urlOf(input))
    return hangUntilAbort(input, init)
  }) as typeof fetch

  try {
    let settled: unknown
    const pending = fetchScript({ action: 'adminDeleteCouple', key: 'secret', token: 'tok-1' }).then(
      () => {
        settled = 'resolved'
      },
      (reason: unknown) => {
        settled = reason
      },
    )
    mock.timers.tick(CACHE_MUTATION_TIMEOUT_MS - 1)
    await flushMicrotasks()
    assert.equal(settled, undefined)
    mock.timers.tick(1)
    await pending
    assert.equal(isScriptTimeout(settled), true)
    assert.deepEqual(urls, [CACHE_API_URL])
  } finally {
    mock.timers.reset()
    globalThis.fetch = original
  }
})

test('skipCache reads adminList from Apps Script even when the cache would answer', async () => {
  const original = globalThis.fetch
  const urls: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    urls.push(urlOf(input))
    return jsonResponse({ ok: true, couples: [] })
  }) as typeof fetch

  try {
    await fetchScript({ action: 'adminList', key: 'secret' }, { timeoutMs: LIST_TIMEOUT_MS, skipCache: true })
    assert.deepEqual(urls, [SCRIPT_URL])
  } finally {
    globalThis.fetch = original
  }
})

test('direct Apps Script actions skip the cache', async () => {
  const original = globalThis.fetch
  const urls: string[] = []
  const actions = [
    'stripeCheckout',
    'stripeConfirm',
    'payment',
    'makeClientDoc',
    'uploadPhoto',
    'uploadFloorPlan',
    'uploadTimeline',
    'loadPhoto',
    'adminPhotos',
    'adminReminders',
    'adminReminderDone',
    'searchVenues',
    'searchSongs',
    'importPlaylist',
    'publicPlaylist',
    'brochurePrefill',
    'brochureOpened',
    'brochureSelection',
    'contactInquiry',
    'resolveSlug',
  ]
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    urls.push(urlOf(input))
    return jsonResponse({ ok: true })
  }) as typeof fetch

  try {
    for (const action of actions) {
      await fetchScript({ action, c: 'tok-1' })
    }
    assert.equal(urls.length, actions.length)
    assert.equal(urls.every((url) => url === SCRIPT_URL), true)
  } finally {
    globalThis.fetch = original
  }
})

test('cache mutation timeout is longer than the Apps Script default', () => {
  assert.equal(CACHE_MUTATION_TIMEOUT_MS > SCRIPT_TIMEOUT_MS, true)
})
