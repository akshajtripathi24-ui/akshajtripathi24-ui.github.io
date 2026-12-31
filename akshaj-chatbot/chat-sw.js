// Akshaj Chatbot's service worker: turns on all the processor's cores, and keeps a copy of the page for when you're offline.
// (The model itself is saved separately, in the browser's "transformers-cache".)
const CACHE = "akshaj-chatbot-v2";
const LIBRARY = "https://cdn.jsdelivr.net/npm/";   // exact versions, so a saved copy is never out of date
const NEEDS_HEADERS = /\/(chat\.html|[a-z]+-worker\.js)$/;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("akshaj-chatbot-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())));

function withHeaders(res, path) {
  if (!NEEDS_HEADERS.test(path) || !res.ok) return res;
  const headers = new Headers(res.headers);
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("Cross-Origin-Embedder-Policy", "require-corp");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method === "GET" && url.href.startsWith(LIBRARY)) {
    e.respondWith((async () => {
      const hit = await caches.match(url.href);
      if (hit) return hit;
      const res = await fetch(url.href, { mode: "cors", credentials: "omit" });
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(url.href, copy))); }
      return res;
    })());
    return;
  }
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(e.request);
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
      return withHeaders(res, url.pathname);
    } catch (err) {
      const hit = await caches.match(e.request, { ignoreSearch: true });
      if (!hit) throw err;
      return withHeaders(hit, url.pathname);
    }
  })());
});

// Clicking a timer's or reminder's notification opens the chat.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((all) => { const c = all.find((x) => new URL(x.url).pathname.endsWith("/chat.html")); return c ? c.focus() : self.clients.openWindow("chat.html"); }));
});
