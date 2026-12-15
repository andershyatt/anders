/* App shell for /pipeline/ and /planner/ only. The worker script is registered
   from those folders, so the marketing site is never controlled. */
const CACHE = 'ahm-shell-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

function appPath(pathname) {
  return (
    pathname === '/pipeline' ||
    pathname.startsWith('/pipeline/') ||
    pathname === '/planner' ||
    pathname.startsWith('/planner/') ||
    pathname.startsWith('/assets/')
  )
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (!appPath(url.pathname)) return

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request))
    return
  }
  event.respondWith(asset(request))
})

async function networkFirst(request) {
  const cache = await caches.open(CACHE)
  try {
    const fresh = await fetch(request)
    if (fresh.ok) await cache.put(request, fresh.clone())
    return fresh
  } catch {
    const cached = (await cache.match(request)) || (await cache.match(request, { ignoreSearch: true }))
    if (cached) return cached
    const fallback = request.url.includes('/planner') ? '/planner/' : '/pipeline/'
    return (await cache.match(fallback)) || Response.error()
  }
}

async function asset(request) {
  const cache = await caches.open(CACHE)
  const cached = await cache.match(request)
  const update = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone())
      return response
    })
    .catch(() => cached)
  return cached || update
}
