/* K-스낵게임즈 Service Worker
 * 의도적으로 최소 기능만 수행합니다.
 * - 페이지 이동(navigate) 요청: 항상 네트워크 우선, 오프라인일 때만 /offline.html 표시
 * - 그 외 요청(게임 에셋, API, 분석 스크립트)은 전혀 가로채지 않음 → 게임 동작/배포에 영향 없음
 */
const CACHE = 'ksnack-shell-v1';
// cleanUrls 설정으로 /offline.html 은 /offline 으로 리다이렉트되므로, 리다이렉트 없는 경로를 캐시합니다.
const OFFLINE_URL = '/offline';
const PRECACHE = [OFFLINE_URL, '/icons/icon-192.png', '/icons/logo-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.mode !== 'navigate') return;
  event.respondWith(
    fetch(req).catch(() => caches.match(OFFLINE_URL).then((res) => res || Response.error()))
  );
});
