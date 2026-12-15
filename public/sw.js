/* Retired site-wide worker. Unregister so only /pipeline/ and /planner/ stay controlled. */
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.registration.unregister())
})
