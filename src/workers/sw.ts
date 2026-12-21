// Service worker: makes the app installable and fully usable offline.
// - Install: precache every file of this build (the list is injected by scripts/build.ts).
// - Pages: network first, falling back to the cached app shell.
// - Everything else: cache first; the build's file names change when their content does.
// Designs themselves live in IndexedDB, not here.
// Type-checked with tsconfig.sw.json, which uses the WebWorker library instead of the DOM.
const sw = globalThis as unknown as ServiceWorkerGlobalScope;

declare const PRECACHE: string[];
declare const BUILD_ID: string;

const CACHE = `brodera-${BUILD_ID}`;

sw.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(PRECACHE))
      .then(() => sw.skipWaiting()),
  );
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => sw.clients.claim()),
  );
});

async function page(req: Request): Promise<Response> {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    // Every route is the same single-page app, so the fresh copy updates the shell.
    if (res.ok) await cache.put('/', res.clone());
    return res;
  } catch (err) {
    const cached = await cache.match('/');
    if (cached) return cached;
    throw err;
  }
}

async function asset(req: Request): Promise<Response> {
  const cached = await caches.match(req, { ignoreSearch: true });
  if (cached) return cached;
  const res = await fetch(req);
  if (res.ok) await (await caches.open(CACHE)).put(req, res.clone());
  return res;
}

sw.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== sw.location.origin) return;
  event.respondWith(req.mode === 'navigate' ? page(req) : asset(req));
});
