import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const html = readFileSync(join(root, 'public/404.html'), 'utf8')
const source = readFileSync(join(root, 'public/resolve-planner-slug.js'), 'utf8')
const sandbox = { module: { exports: {} }, AbortController, DOMException, Response, setTimeout, clearTimeout }
sandbox.globalThis = sandbox
vm.createContext(sandbox)
vm.runInContext(source, sandbox)
const api = sandbox.module.exports

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function htmlResponse(status = 200) {
  return new Response('<!doctype html><html><body>Sorry, unable to open the file</body></html>', {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}

function hangUntilAbort(_input, init) {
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

function fakeDom() {
  const classes = new Set()
  const opening = { hidden: false }
  const problem = { hidden: true }
  return {
    title: 'Anders Hyatt Music',
    documentElement: {
      classList: {
        add: (name) => classes.add(name),
        remove: (name) => classes.delete(name),
        contains: (name) => classes.has(name),
      },
    },
    getElementById(id) {
      if (id === 'opening') return opening
      if (id === 'problem') return problem
      return null
    },
    opening,
    problem,
    classes,
  }
}

test('404.html loads the slug helper from an absolute path and never sends slug failures home', () => {
  assert.match(html, /src="\/resolve-planner-slug\.js"/)
  assert.match(html, /Opening your planner/)
  assert.match(html, /We couldn't open your planner right now/)
  assert.match(html, /Try again/)
  assert.match(html, /https:\/\/andershyattmusic.com\/contact-form\//)
  assert.doesNotMatch(html, /location\.replace\('\/'\)/)
  assert.doesNotMatch(html, /resolveSlug/)
})

test('planner slug paths are recognized and other missing pages keep the homepage fallback', () => {
  assert.equal(api.plannerSlugFromPath('/021327NealSaraPlanner'), '021327NealSaraPlanner')
  assert.equal(api.plannerSlugFromPath('/021327NealSaraPlanner/'), '021327NealSaraPlanner')
  assert.equal(api.plannerSlugFromPath('/not-a-planner'), '')
  assert.equal(api.fallbackTarget('/songlist'), '/song-list/')
  assert.equal(api.fallbackTarget('/missing-page'), '/')
  assert.equal(api.fallbackTarget('/planner/'), '')
})

test('a cache hit opens the planner without calling Apps Script', async () => {
  const urls = []
  const result = await api.resolvePlannerSlug('021327NealSaraPlanner', {
    cacheUrl: api.CACHE_API_URL,
    scriptUrl: api.SCRIPT_URL,
    backoffMs: [0, 0],
    fetch: async (url) => {
      urls.push(String(url))
      return jsonResponse({ ok: true, token: 'tok-cache' })
    },
  })
  assert.equal(result.status, 'ok')
  assert.equal(result.token, 'tok-cache')
  assert.deepEqual(urls, [api.CACHE_API_URL])
})

test('cache not_found still asks Apps Script, because the mirror can lag', async () => {
  const urls = []
  const result = await api.resolvePlannerSlug('021327NealSaraPlanner', {
    backoffMs: [0, 0],
    fetch: async (url) => {
      urls.push(String(url))
      if (String(url) === api.CACHE_API_URL) return jsonResponse({ ok: false, error: 'not_found' })
      return jsonResponse({ ok: true, token: 'tok-sheet' })
    },
  })
  assert.equal(result.status, 'ok')
  assert.equal(result.token, 'tok-sheet')
  assert.deepEqual(urls, [api.CACHE_API_URL, api.SCRIPT_URL])
})

test('Apps Script not_found is final and is not retried', async () => {
  let scriptCalls = 0
  const result = await api.resolvePlannerSlug('010199NobodyHerePlanner', {
    backoffMs: [0, 0],
    fetch: async (url) => {
      if (String(url) === api.CACHE_API_URL) return jsonResponse({ ok: false, error: 'not_found' })
      scriptCalls += 1
      return jsonResponse({ ok: false, error: 'not_found' })
    },
  })
  assert.equal(result.status, 'not_found')
  assert.equal(scriptCalls, 1)
})

test('HTML Apps Script error pages are retried and can still succeed', async () => {
  let scriptCalls = 0
  const result = await api.resolvePlannerSlug('021327NealSaraPlanner', {
    backoffMs: [0, 0],
    fetch: async (url) => {
      if (String(url) === api.CACHE_API_URL) throw new TypeError('Failed to fetch')
      scriptCalls += 1
      if (scriptCalls < 3) return htmlResponse(200)
      return jsonResponse({ ok: true, token: 'tok-retry' })
    },
  })
  assert.equal(result.status, 'ok')
  assert.equal(result.token, 'tok-retry')
  assert.equal(scriptCalls, 3)
})

test('non-ok HTTP, network errors, and timeouts are retried up to 3 times', async () => {
  let scriptCalls = 0
  const result = await api.resolvePlannerSlug('021327NealSaraPlanner', {
    timeoutMs: 20,
    backoffMs: [0, 0],
    fetch: async (url, init) => {
      if (String(url) === api.CACHE_API_URL) return htmlResponse(502)
      scriptCalls += 1
      if (scriptCalls === 1) return jsonResponse({ ok: false, error: 'server_error' }, 500)
      if (scriptCalls === 2) throw new TypeError('Failed to fetch')
      return hangUntilAbort(url, init)
    },
  })
  assert.equal(result.status, 'failed')
  assert.equal(scriptCalls, 3)
})

test('a slug path stays on the error page instead of going to the homepage', async () => {
  const redirects = []
  const document = fakeDom()
  const result = await api.start({
    document,
    location: {
      pathname: '/021327NealSaraPlanner',
      replace: (target) => redirects.push(target),
    },
    backoffMs: [0, 0],
    fetch: async () => jsonResponse({ ok: false, error: 'not_found' }),
  })
  assert.equal(result.status, 'not_found')
  assert.deepEqual(redirects, [])
  assert.equal(document.classes.has('planner-slug-failed'), true)
  assert.equal(document.problem.hidden, false)
})

test('a successful slug lookup goes to the planner token URL', async () => {
  const redirects = []
  const document = fakeDom()
  await api.start({
    document,
    location: {
      pathname: '/021327NealSaraPlanner',
      replace: (target) => redirects.push(target),
    },
    fetch: async (url) => {
      if (String(url) === api.CACHE_API_URL) return jsonResponse({ ok: true, token: 'tok-live' })
      throw new Error('Apps Script should not run after a cache hit')
    },
  })
  assert.deepEqual(redirects, ['/planner/?c=tok-live'])
})

test('unknown non-slug paths still go to the homepage', async () => {
  const redirects = []
  await api.start({
    document: fakeDom(),
    location: {
      pathname: '/no-such-page',
      replace: (target) => redirects.push(target),
    },
    fetch: async () => {
      throw new Error('non-slug paths should not look up a planner')
    },
  })
  assert.deepEqual(redirects, ['/'])
})
