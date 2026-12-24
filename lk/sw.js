// LK Mobile - service worker (24/12): co mang LUON lay ban moi nhat, mat mang moi mo ban da cat. Du lieu ban hang do Firestore tu giu, khong cat o day.
const KHO = 'lk-app-v1';
const GOC = ['/lk/', '/lk/logic.js', '/lk/fb-lk.js', '/lk/jsbarcode.min.js', '/lk/manifest.json', '/lk/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(KHO).then(c => Promise.all(GOC.map(u => fetch(u, { cache: 'no-store' }).then(r => r.ok ? c.put(u, r) : null).catch(() => null)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lk-app-') && k !== KHO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return;
  const u = new URL(q.url); if (u.origin !== location.origin) return;
  const p = u.pathname === '/lk/index.html' ? '/lk/' : u.pathname; if (!GOC.includes(p)) return;
  e.respondWith(fetch(q.mode === 'navigate' ? q.url : q, { cache: 'no-store' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(KHO).then(k => k.put(p, c)).catch(() => {}); } return r; })
    .catch(() => caches.match(p).then(r => r || Response.error())));
});
