/**
 * GitHub Pages 404 helper for couple planner short links.
 * Loaded from /404.html with an absolute URL so a missing /MMDDYYNamesPlanner
 * path still finds this file.
 */
(function (root) {
  var SCRIPT_URL =
    'https://script.google.com/macros/s/AKfycbweDhJdOC9RAn3TFy2G9ez4W0vyaMWF4MyNoyyE3KZvxLd0M8mZD-58X9ez9PqEf45GDQ/exec'
  var CACHE_API_URL = 'https://pipeline-cache.apps.grok.bot/api/script'
  var SLUG_RE = /^\d{6}[A-Za-z]+Planner\d*$/i
  var ATTEMPTS = 3
  var TIMEOUT_MS = 12000
  var CACHE_TIMEOUT_MS = 6000
  var BACKOFF_MS = [400, 800]
  var PAGES = {
    '/': true,
    '/live-music': true,
    '/duo-angella': true,
    '/duo-ben': true,
    '/trio': true,
    '/song-list': true,
    '/dj': true,
    '/photo-booth': true,
    '/connect': true,
  }
  var ALIASES = {
    '/songlist': '/song-list/',
    '/playlist': '/song-list/',
    '/faq': '/live-music/#faq',
    '/dj-faq': '/dj/#faq',
    '/events': '/live-music/#events',
    '/home': '/',
  }
  var APP_PREFIXES = [
    '/planner',
    '/pipeline',
    '/pay',
    '/brochure',
    '/inquiry',
    '/inquiry-review',
    '/contact-form',
  ]

  function normalizePath(pathname) {
    return String(pathname || '').replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/'
  }

  function plannerSlugFromPath(pathname) {
    var slug = normalizePath(pathname).replace(/^\//, '')
    return SLUG_RE.test(slug) ? slug : ''
  }

  function isAppPath(path) {
    for (var i = 0; i < APP_PREFIXES.length; i++) {
      var prefix = APP_PREFIXES[i]
      if (path === prefix || path.indexOf(prefix + '/') === 0) return true
    }
    return false
  }

  function fallbackTarget(pathname) {
    var path = normalizePath(pathname)
    if (isAppPath(path)) return ''
    return ALIASES[path] || (PAGES[path] ? (path === '/' ? '/' : path + '/') : '/')
  }

  function sleep(ms, env) {
    if (env && typeof env.sleep === 'function') return env.sleep(ms)
    return new Promise(function (resolve) {
      setTimeout(resolve, ms)
    })
  }

  function parseLookupPayload(text) {
    var trimmed = String(text || '').trim()
    if (!trimmed) return null
    try {
      return JSON.parse(trimmed)
    } catch (err) {
      return null
    }
  }

  function classifyLookup(status, payload) {
    if (status < 200 || status >= 300) return { status: 'retry' }
    if (!payload || typeof payload !== 'object') return { status: 'retry' }
    if (payload.ok && payload.token) return { status: 'ok', token: String(payload.token) }
    if (payload.ok === false && payload.error === 'not_found') return { status: 'not_found' }
    return { status: 'retry' }
  }

  function fetchWithTimeout(url, slug, timeoutMs, env) {
    var fetchFn = (env && env.fetch) || root.fetch
    var controller = typeof AbortController === 'function' ? new AbortController() : null
    var timer = 0
    var timedOut = false
    var request = fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'resolveSlug', slug: slug }),
      signal: controller ? controller.signal : undefined,
    })
    if (!controller || !(timeoutMs > 0)) return request
    return new Promise(function (resolve, reject) {
      timer = setTimeout(function () {
        timedOut = true
        controller.abort()
      }, timeoutMs)
      request.then(
        function (response) {
          clearTimeout(timer)
          resolve(response)
        },
        function (reason) {
          clearTimeout(timer)
          reject(timedOut ? new Error('timeout') : reason)
        },
      )
    })
  }

  function lookupOnce(url, slug, timeoutMs, env) {
    return fetchWithTimeout(url, slug, timeoutMs, env).then(
      function (response) {
        return response.text().then(function (text) {
          return classifyLookup(response.status, parseLookupPayload(text))
        })
      },
      function () {
        return { status: 'retry' }
      },
    )
  }

  function resolvePlannerSlug(slug, env) {
    env = env || {}
    var cacheUrl = env.cacheUrl === undefined ? CACHE_API_URL : env.cacheUrl
    var scriptUrl = env.scriptUrl || SCRIPT_URL
    var attempts = env.attempts || ATTEMPTS
    var timeoutMs = env.timeoutMs || TIMEOUT_MS
    var cacheTimeoutMs = env.cacheTimeoutMs || CACHE_TIMEOUT_MS
    var backoff = env.backoffMs || BACKOFF_MS

    function attemptScript(index) {
      return lookupOnce(scriptUrl, slug, timeoutMs, env).then(function (result) {
        if (result.status === 'ok' || result.status === 'not_found') return result
        if (index + 1 >= attempts) return { status: 'failed' }
        var wait = backoff[index] != null ? backoff[index] : backoff[backoff.length - 1] || 400
        return sleep(wait, env).then(function () {
          return attemptScript(index + 1)
        })
      })
    }

    if (!cacheUrl) return attemptScript(0)
    return lookupOnce(cacheUrl, slug, cacheTimeoutMs, env).then(function (cached) {
      if (cached.status === 'ok') return cached
      return attemptScript(0)
    })
  }

  function showOpening(doc) {
    if (!doc || !doc.documentElement) return
    doc.documentElement.classList.add('planner-slug')
    doc.documentElement.classList.remove('planner-slug-failed')
    var opening = doc.getElementById('opening')
    var problem = doc.getElementById('problem')
    if (opening) opening.hidden = false
    if (problem) problem.hidden = true
    if (doc.title) doc.title = 'Opening your planner… · Anders Hyatt Music'
  }

  function showProblem(doc) {
    if (!doc || !doc.documentElement) return
    doc.documentElement.classList.add('planner-slug')
    doc.documentElement.classList.add('planner-slug-failed')
    var opening = doc.getElementById('opening')
    var problem = doc.getElementById('problem')
    if (opening) opening.hidden = true
    if (problem) problem.hidden = false
    if (doc.title) doc.title = "We couldn't open your planner · Anders Hyatt Music"
  }

  function start(env) {
    env = env || {}
    var loc = env.location || root.location
    var doc = env.document || root.document
    var path = normalizePath(loc.pathname)
    if (isAppPath(path)) return Promise.resolve({ status: 'ignored' })

    var slug = plannerSlugFromPath(path)
    if (!slug) {
      var target = fallbackTarget(path)
      if (target) loc.replace(target)
      return Promise.resolve({ status: 'redirect', target: target })
    }

    showOpening(doc)
    return resolvePlannerSlug(slug, env).then(function (result) {
      if (result.status === 'ok' && result.token) {
        loc.replace('/planner/?c=' + encodeURIComponent(result.token))
        return result
      }
      showProblem(doc)
      return result
    })
  }

  var api = {
    SCRIPT_URL: SCRIPT_URL,
    CACHE_API_URL: CACHE_API_URL,
    ATTEMPTS: ATTEMPTS,
    TIMEOUT_MS: TIMEOUT_MS,
    CACHE_TIMEOUT_MS: CACHE_TIMEOUT_MS,
    plannerSlugFromPath: plannerSlugFromPath,
    fallbackTarget: fallbackTarget,
    classifyLookup: classifyLookup,
    resolvePlannerSlug: resolvePlannerSlug,
    start: start,
  }

  root.PlannerSlugResolve = api
  if (typeof module === 'object' && module.exports) module.exports = api
})(typeof globalThis !== 'undefined' ? globalThis : this)
