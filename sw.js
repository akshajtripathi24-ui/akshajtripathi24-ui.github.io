// The Akshaj Tech app's offline helper (a "service worker").
// It always tries the internet first, so the app is never out of date. It also saves a copy of each page and file
// from this site, so the app still opens with the last copy when there's no internet.
const CACHE = "akshaj-tech-v1";
const START = ["/", "/index.html", "/projects.json", "/manifest.webmanifest", "/assets/akshaj-tech-logo-192.png",
               "/assets/akshaj-tech-logo-512.png", "/assets/akshaj-tech-banner.jpg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(START)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {   // remove copies saved by older versions of this file (never other pages' caches, like the chatbot's model)
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("akshaj-tech-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;   // other websites: the browser handles them
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then((hit) => hit || (req.mode === "navigate" ? caches.match("/") : Response.error())))
  );
});
