// オフラインでもホーム画面アイコンから開けるようにするための最小キャッシュ
// 書名API(openBD/Google Books)はオンライン時のみ。アプリ本体の表示・計算・積算はオフラインでも動く。
const CACHE_NAME = 'book-price-calc-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
  '/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // 外部API(書名照会)はキャッシュ対象外。素通しして、失敗してもアプリ側で処理する。
  if (url.origin !== self.location.origin) {
    return;
  }

  // アプリ本体はキャッシュ優先 → オフラインでも開ける
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => caches.match('/index.html'));
    })
  );
});
