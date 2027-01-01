// Спершу мережа, а якщо в залі нема інтернету, то збережена копія.
const C = 'kark-3';
const FILES = ['./', 'css/fonts.css', 'css/app.css', 'js/main.js', 'js/ui.js', 'js/tg.js', 'js/store.js', 'js/program.js', 'js/gym.js', 'js/gear.js', 'js/library.js', 'js/past.js', 'js/learn.js', 'js/life.js', 'js/ai.js', 'example.json',
  ...['watch', 'caw', 'record', 'sleep'].map(n => `crow/${n}-head.svg`), ...['golos', 'tektur'].flatMap(n => ['latin', 'cyrillic', 'cyrillic-ext'].map(s => `fonts/${n}-${s}.woff2`))];
const SDK = 'https://telegram.org/js/telegram-web-app.js';

self.addEventListener('install', e => e.waitUntil(caches.open(C).then(async c => {
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await fetch(SDK, { mode: 'no-cors' }).then(r => c.put(SDK, r)).catch(() => {});
}).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('kark-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), own = u.origin === location.origin && u.href.startsWith(self.registration.scope);
  if (e.request.method !== 'GET' || !(own || u.href.startsWith(SDK))) return;
  e.respondWith((async () => {
    const c = await caches.open(C), old = () => c.match(e.request, { ignoreSearch: true });
    const net = fetch(own ? new Request(e.request, { cache: 'no-cache' }) : e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; });
    net.catch(() => {});
    const slow = new Promise(ok => setTimeout(ok, 3000)).then(old);
    try { return await Promise.race([net, slow.then(r => r || net)]); } catch { return await old() || Response.error(); }
  })());
});
