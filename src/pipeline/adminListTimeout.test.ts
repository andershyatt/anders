import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { LIST_TIMEOUT_MS, SCRIPT_TIMEOUT_MS, isScriptTimeout } from '../planner/scriptFetch.ts'
import { adminDeleteCouple, adminList } from './api.ts'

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

test('pipeline mutations still use the shorter default timeout', async () => {
  const original = globalThis.fetch
  mock.timers.enable({ apis: ['setTimeout'] })
  globalThis.fetch = hangUntilAbort as typeof fetch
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
    mock.timers.tick(SCRIPT_TIMEOUT_MS - 1)
    await flushMicrotasks()
    assert.equal(settled, undefined)
    mock.timers.tick(1)
    await pending
    assert.equal(isScriptTimeout(settled), true)
  } finally {
    mock.timers.reset()
    globalThis.fetch = original
  }
})
