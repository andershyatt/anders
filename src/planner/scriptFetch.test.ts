import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SCRIPT_TIMEOUT_MS, ScriptTimeoutError, fetchScript, isScriptTimeout } from './scriptFetch.ts'

test('script timeout is about 15 seconds', () => {
  assert.equal(SCRIPT_TIMEOUT_MS, 15_000)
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
