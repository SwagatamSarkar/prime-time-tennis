// The service worker (offline play). vite.config.js fills in the file list and a hash of their contents at build time and writes dist/sw.js.
// The page itself comes from the network when there is one (so a new release shows at once), everything else from the cache.
// Other games share this origin on GitHub Pages: only caches named tennis-* are ever touched.
const CACHE = 'tennis-__HASH__';
const FILES = __FILES__;
const WAIT_MS = 4000;                                   // a network that answers nothing: use the saved page

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('tennis-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const saved = (what) => caches.open(CACHE).then((c) => c.match(what, { ignoreVary: true }));
  if (req.mode === 'navigate') {
    const late = new Promise((_, no) => setTimeout(no, WAIT_MS));
    e.respondWith(Promise.race([fetch(req), late]).catch(() => saved('./index.html').then((hit) => hit || fetch(req))));
    return;
  }
  e.respondWith(saved(req).then((hit) => hit || fetch(req)));
});
