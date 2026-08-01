// 자비스 PWA 서비스워커 — 설치 가능성 + 기본 오프라인 폴백
const CACHE = "jarvis-v1";
const PRECACHE = ["/jarvis", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // API 호출(스트리밍)은 캐시하지 않고 항상 네트워크로
  if (request.method !== "GET" || request.url.includes("/api/")) return;

  // 페이지 이동: 네트워크 우선, 실패 시 캐시된 셸로 폴백
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/jarvis").then((r) => r || Response.error())),
    );
    return;
  }

  // 그 외 정적 자원: 캐시 우선, 없으면 네트워크(받아오면 캐시)
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((res) => {
          if (res.ok && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        }),
    ),
  );
});
