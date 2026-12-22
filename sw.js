const V = 'plantslife-app-3';
const FILES = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'fonts/figtree.woff2', 'fonts/yeseva-one.woff2', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['app', 'backdrop', 'blades', 'care', 'engine', 'hemp', 'species', 'species-altre', 'stage', 'store'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('plantslife-app') && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
// Prima la rete, così gli aggiornamenti arrivano subito; la copia locale serve senza connessione.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(V).then((c) => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
self.addEventListener('periodicsync', (e) => { if (e.tag === 'cure') e.waitUntil(remind()); });
async function remind() {
  const r = await caches.match('./cure.json'); if (!r) return;
  const { list } = await r.json(), now = Date.now(), due = list.filter((t) => t.at <= now);
  if (due.length) await self.registration.showNotification('Le tue piante ti cercano', { body: due.slice(0, 5).map((t) => t.text).join('\n'), icon: 'icons/icon-192.png', tag: 'cure' });
}
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow('./#cure')))); });
