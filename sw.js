// Service worker: keeps the app available offline (gym, sports hall).
// Bump VERSION on every release so phones pick up the new files.
const VERSION = 'pg-my0mirnf';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Pages: network first so updates arrive, but with bad signal the saved copy opens after 3 seconds
  if (req.mode === 'navigate') {
    const net = fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(VERSION).then((c) => c.put('./index.html', copy))); }
      return res;
    });
    const saved = () => caches.match('./index.html');
    const slow = new Promise((ok) => setTimeout(ok, 3000)).then(saved).then((hit) => hit || net);
    e.respondWith(Promise.race([net, slow]).catch(() => saved()));
    return;
  }
  // Own files and Google Fonts: cache first, refresh in the background
  if (url.origin === location.origin || url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(
      caches.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    );
  }
});
