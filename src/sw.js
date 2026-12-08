// Keeps the game working offline. Change the version on every release, so
// the new files replace the cached ones.
const cacheName = 'pega-varetas-2.0.0'
const filesToCache = [
  './',
  './index.html',
  './script.js',
  './game.js',
  './style.css',
  './site.webmanifest',
  './icons/android-chrome-192x192.png',
  './icons/android-chrome-512x512.png',
  './icons/maskable-512x512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-16x16.png',
  './icons/favicon-32x32.png'
]

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(cacheName).then(cache => {
      // cache: 'reload' skips the browser's HTTP cache (GitHub Pages keeps
      // files for 10 minutes), so a new version never stores old files.
      return cache.addAll(filesToCache.map(url => new Request(url, { cache: 'reload' })))
    })
  )
})

// Removes the caches of earlier versions: they would otherwise keep
// answering requests with old files.
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== cacheName).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('message', event => {
  if (event.data?.action === 'skipWaiting') {
    self.skipWaiting()
  }
})

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.open(cacheName)
      .then(cache => cache.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }))
      .then(response => response || fetch(e.request))
  )
})
