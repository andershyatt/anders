import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  LIST_TIMEOUT_MS,
  LOAD_TIMEOUT_MS,
  SCRIPT_TIMEOUT_MS,
  ScriptTimeoutError,
  fetchScript,
  isScriptTimeout,
} from './scriptFetch.ts'

test('script timeout is about 15 seconds', () => {
  assert.equal(SCRIPT_TIMEOUT_MS, 15_000)
})

test('pipeline list and planner load timeouts are 40 seconds', () => {
  assert.equal(LIST_TIMEOUT_MS, 40_000)
  assert.equal(LOAD_TIMEOUT_MS, 40_000)
})

test('timeout errors are recognized', () => {
  assert.equal(isScriptTimeout(new ScriptTimeoutError()), true)
  assert.equal(isScriptTimeout(new DOMException('Aborted', 'AbortError')), true)
  assert.equal(isScriptTimeout(new Error('nope')), false)
})

test('fetchScript abort after the timeout', async () => {
  const original = globalThis.fetch
  globalThis.fetch = ((_input: RequestInfo | URL, init?: RequestInit) => {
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
    await assert.rejects(() => fetchScript({ action: 'load' }, { timeoutMs: 20 }), (reason: unknown) => {
      assert.equal(isScriptTimeout(reason), true)
      return true
    })
  } finally {
    globalThis.fetch = original
  }
})

test('fetchScript uses a custom timeout instead of the default', async () => {
  const original = globalThis.fetch
  const started = Date.now()
  globalThis.fetch = ((_input: RequestInfo | URL, init?: RequestInit) => {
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
    await assert.rejects(() => fetchScript({ action: 'adminList' }, { timeoutMs: 40 }), (reason: unknown) => {
      assert.equal(isScriptTimeout(reason), true)
      return true
    })
    assert.ok(Date.now() - started >= 35)
  } finally {
    globalThis.fetch = original
  }
})
