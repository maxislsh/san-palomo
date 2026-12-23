// Игра без сети: сначала берём свежие файлы, а если сети нет, то последние сохранённые
const C = 'palomo-18';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('palomo-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith('http')) return; const own = new URL(r.url).origin === location.origin;
  const net = () => fetch(own ? new Request(r.url, { cache: 'no-cache' }) : r).then(a => { if (a.ok || a.type === 'opaque') { const b = a.clone(); e.waitUntil(caches.open(C).then(c => c.put(r, b))); } return a; });
  e.respondWith(own ? net().catch(() => caches.match(r, { ignoreSearch: true, ignoreVary: true })) : caches.open(C).then(c => c.match(r, { ignoreVary: true })).then(a => a || net()));
});
