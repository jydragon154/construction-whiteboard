// 離線快取：先回快取（離線可用），同時在背景更新。
// 發佈新版時請把 CACHE 版本號加一。
// 快取名稱以 wb- 開頭；同網域還有艾山監造查驗（ai-），更新時只清除自己的舊快取。
const PREFIX = 'wb-';
const CACHE = PREFIX + 'v10';
const ASSETS = [
  './',
  'index.html',
  'css/app.css',
  'js/app.js',
  'js/addr.js',
  'js/api.js',
  'js/config.js',
  'js/db.js',
  'js/render.js',
  'js/sync.js',
  'js/util.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))
    ))
  );
  self.clients.claim();
});

// 只處理本 App 網址範圍內的請求
const SCOPE = new URL(self.registration.scope).pathname;
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(SCOPE)) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const key = req.mode === 'navigate' ? 'index.html' : req;
      const cached = await cache.match(key, { ignoreSearch: true });
      const network = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(key, res.clone());
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
