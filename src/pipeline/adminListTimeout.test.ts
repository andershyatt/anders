import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { CACHE_API_URL } from '../planner/config.ts'
import { CACHE_MUTATION_TIMEOUT_MS, LIST_TIMEOUT_MS, SCRIPT_TIMEOUT_MS, isScriptTimeout } from '../planner/scriptFetch.ts'
import { adminDeleteCouple, adminList } from './api.ts'

function urlOf(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.href
  return input.url
}

function hangUntilAbort(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (urlOf(input).startsWith(CACHE_API_URL)) {
    return Promise.reject(new TypeError('Failed to fetch'))
  }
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

test('adminList waits for the longer list timeout', async () => {
  const original = globalThis.fetch
  mock.timers.enable({ apis: ['setTimeout'] })
  globalThis.fetch = hangUntilAbort as typeof fetch
  try {
    let settled: unknown
    const pending = adminList('secret').then(
      () => {
        settled = 'resolved'
      },
      (reason: unknown) => {
        settled = reason
      },
    )
    await flushMicrotasks()
    mock.timers.tick(SCRIPT_TIMEOUT_MS)
    await flushMicrotasks()
    assert.equal(settled, undefined)
    mock.timers.tick(LIST_TIMEOUT_MS - SCRIPT_TIMEOUT_MS)
    await pending
    assert.equal(isScriptTimeout(settled), true)
  } finally {
    mock.timers.reset()
    globalThis.fetch = original
  }
})

test('pipeline mutations wait for the cache mutation timeout and do not fall back', async () => {
  const original = globalThis.fetch
  mock.timers.enable({ apis: ['setTimeout'] })
  const urls: string[] = []
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    urls.push(urlOf(input))
    return new Promise((_resolve, reject) => {
      const signal = init?.signal
      if (!signal) return
      if (signal.aborted) {
        reject(new DOMException('Aborted', 'AbortError'))
        return
      }
      signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
    })
  }) as typeof fetch
  try {
    let settled: unknown
    const pending = adminDeleteCouple('secret', 'tok-1').then(
      () => {
        settled = 'resolved'
      },
      (reason: unknown) => {
        settled = reason
      },
    )
    await flushMicrotasks()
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
