// 앱 화면을 저장해 두어 인터넷이 약할 때도 열리게 한다. 날씨·환율 같은 외부 데이터는 캐시하지 않는다.
const CACHE = "nl-trip-v13";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// 정상 응답만 저장한다 (리다이렉트·오류 응답을 저장하면 iOS Safari가 화면을 못 띄운다)
const keep = (req, r) => { if (r && r.ok && r.type === "basic" && !r.redirected) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; };

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    // 화면 자체는 브라우저 요청을 그대로 보낸다 (iOS Safari 새로고침 호환). 오프라인이면 저장해 둔 화면.
    e.respondWith(fetch(req).then((r) => keep(req, r)).catch(() => caches.match("index.html").then((r) => r || caches.match("./"))));
    return;
  }
  // 나머지 파일은 새 버전을 먼저 받고, 안 되면 저장해 둔 것을 쓴다
  e.respondWith(fetch(req, { cache: "no-cache" }).then((r) => keep(req, r)).catch(() => caches.match(req)));
});
