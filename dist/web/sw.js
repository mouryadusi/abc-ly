// Offline support. All of the app's own files are saved when it is first opened.
// - A built release (dist/, version = fingerprint of its files) serves saved files first. A new release is saved
//   completely before it takes over, which happens once every tab of the old one is closed, so files never mix.
// - Running from the repository (version "dev") asks the network first so edits show at once.
// Nothing is ever sent anywhere, and requests to other sites are not touched (the app makes none).
/* global PRECACHE */
importScripts('precache.js');
const DEV = PRECACHE.version === 'dev';
const CACHE = `abcly-${PRECACHE.version}`;
const here = new URL('./', self.location.href);
const FILES = new Set(PRECACHE.files.map(f => new URL(f, here).href));
const SHELL = new URL('index.html', here).href;

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  // "reload" skips the browser's HTTP cache, so a new release never saves old files. All or nothing.
  await cache.addAll([...FILES].map(url => new Request(url, { cache: 'reload' })));
  if (DEV) await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('abcly-') && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url); url.search = ''; url.hash = '';
  const key = req.mode === 'navigate' && url.href === here.href ? SHELL : url.href;
  if (!FILES.has(key)) return; // anything else goes to the network as usual
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = await cache.match(key);
    if (saved && !DEV) return saved;
    try {
      const fresh = await fetch(req);
      if (fresh.ok) { if (DEV) await cache.put(key, fresh.clone()); return fresh; }
      return saved || fresh;
    } catch (err) {
      if (saved) return saved;
      throw err;
    }
  })());
});
