const CACHE = 'compass-shell-v1';
const ROOT = new URL('./', self.location.href);
const staticFiles = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const assetsPath = new URL('assets/', ROOT).pathname;

async function cacheShell(response) {
  const html = await response.clone().text();
  const assets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map(([, path]) => new URL(path, ROOT))
    .filter(url => url.origin === ROOT.origin && url.pathname.startsWith(assetsPath));
  const files = [...assets, ...staticFiles.map(path => new URL(path, ROOT))];
  const cache = await caches.open(CACHE);
  const present = await Promise.all(files.map(url => cache.match(url)));
  await cache.addAll(files.filter((url, index) => !present[index]));
  await cache.put(ROOT.href, response);
}

self.addEventListener('install', event => {
  event.waitUntil(fetch(ROOT.href, { cache: 'reload' }).then(response => {
    if (!response.ok) throw new Error('Compass app shell is unavailable');
    return cacheShell(response);
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== ROOT.origin) return;
  if (request.mode === 'navigate' && url.pathname === ROOT.pathname) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if (response.ok && !url.search) {
          try { await cacheShell(response.clone()); } catch { /* The last complete shell remains cached. */ }
        }
        return response;
      } catch {
        return await cache.match(ROOT.href) || Response.error();
      }
    })());
  } else if (url.pathname.startsWith(assetsPath) ||
    staticFiles.some(path => url.pathname === new URL(path, ROOT).pathname)) {
    event.respondWith(caches.open(CACHE).then(async cache => await cache.match(request) || fetch(request)));
  }
});
