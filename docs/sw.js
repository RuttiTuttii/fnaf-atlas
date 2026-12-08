// service worker атласа: версия кэша ставится сборкой (tools/build.py)
// страница идёт из сети с запасным кэшем, всё остальное из кэша с догрузкой из сети
const VERSION = 'f7b6b00319';
const CORE = ["./", "style.css?v=f7b6b00319", "theme.css?v=f7b6b00319", "fonts.css?v=f7b6b00319", "data.js?v=f7b6b00319", "app.js?v=f7b6b00319", "fonts/Caveat-500-cyrillic.woff2", "fonts/Caveat-500-latin.woff2", "fonts/Caveat-700-cyrillic.woff2", "fonts/Caveat-700-latin.woff2", "fonts/Oswald-cyrillic.woff2", "fonts/Oswald-latin.woff2", "fonts/PTMono-400-cyrillic.woff2", "fonts/PTMono-400-latin.woff2", "fonts/PTSerif-400-cyrillic.woff2", "fonts/PTSerif-400-latin.woff2", "fonts/PTSerif-400i-cyrillic.woff2", "fonts/PTSerif-400i-latin.woff2", "fonts/PTSerif-700-cyrillic.woff2", "fonts/PTSerif-700-latin.woff2", "fonts/PixelifySans-400-cyrillic.woff2", "fonts/PixelifySans-400-latin.woff2", "fonts/PixelifySans-700-cyrillic.woff2", "fonts/PixelifySans-700-latin.woff2", "assets/paper-pink.png", "assets/paper-red.png", "assets/paper-yellow.png", "assets/static.png"];
const CACHE = 'atlas-' + VERSION;

// установка: ядро сайта кладётся в кэш мимо http-кэша браузера
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});

// активация: старые версии кэша удаляются
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('atlas-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // страница: свежая из сети, без сети из кэша
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req)
      .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./', copy)); return r; })
      .catch(() => caches.match('./')));
    return;
  }
  // файлы с версией или хэшем в имени не меняются: кэш, иначе сеть с сохранением
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});
