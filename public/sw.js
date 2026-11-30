const CACHE_NAME = 'cadence-app-v1.0';
const APP_SHELL = ['./', './index.html', './manifest.json', './icon.svg'];

function extractAssetsFromHtml(htmlText) {
  const found = new Set();
  const regex = /(?:src|href)=["'](\.?\/assets\/[^"']+)["']/g;
  let match;
  while ((match = regex.exec(htmlText)) !== null) {
    const raw = match[1];
    found.add(raw.startsWith('./') ? raw : `.${raw}`);
  }
  return Array.from(found);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        await Promise.all(
          APP_SHELL.map((url) =>
            fetch(url, { cache: 'reload' })
              .then((res) => (res.ok ? cache.put(url, res) : null))
              .catch(() => cache.add(url).catch(() => null))
          )
        );
        try {
          const indexRes = await cache.match('./index.html');
          if (indexRes) {
            const html = await indexRes.clone().text();
            const assets = extractAssetsFromHtml(html);
            await Promise.all(
              assets.map((u) =>
                fetch(u, { cache: 'reload' })
                  .then((res) => (res.ok ? cache.put(u, res) : null))
                  .catch(() => null)
              )
            );
          }
        } catch {
          // Ignore
        }
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html') || caches.match('./'))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(request, copy));
        }
        return res;
      });
    })
  );
});
