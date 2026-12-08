// Makes the Akshaj Tech app page (Base44 app "Akshaj Tech", https://akshajtech.base44.app)
// from this site's index.html: adds the manifest, home-screen icon, theme color, an "add to home screen" bar,
// and loads projects.json live from this site (falling back to the copy saved in the app).
// Run it in the Base44 app's sandbox: node make-app-page.js <site index.html> public/index.html
const fs = require("fs");
const [src, out] = process.argv.slice(2);
let html = fs.readFileSync(src, "utf8");

function swap(find, repl) {
  if (html.split(find).length !== 2) throw new Error("patch point not found exactly once: " + find.slice(0, 60));
  html = html.replace(find, repl);
}

// 1. App bits in <head>: manifest, icons, theme color, home-screen title.
swap('<meta name="viewport" content="width=device-width, initial-scale=1">', `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/akshaj-tech-icon-180.png">
<meta name="theme-color" content="#02050c">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="Akshaj Tech">
<link rel="canonical" href="https://akshajtripathi24-ui.github.io/">`);

// 2. The "add to home screen" bar's look.
swap("</style>", `
/* ---------- install bar (app only) ---------- */
.install { position: fixed; left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom)); z-index: 40; max-width: 560px; margin: 0 auto;
  display: flex; align-items: center; gap: 10px; padding: 10px 10px 10px 14px; border-radius: 12px; border: 1px solid var(--line2);
  background: #0a1830; box-shadow: 0 0 26px rgba(34, 211, 238, .18); font-size: 14px; }
.install span:nth-child(2) { flex: 1; min-width: 0; }
.install .btn { flex: none; }
.install-x { flex: none; width: 36px; height: 36px; border: 0; border-radius: 8px; background: none; color: var(--muted); font-size: 22px; line-height: 1; cursor: pointer; }
.install-x:hover { color: var(--text); background: var(--card); }
body.has-install { padding-bottom: 96px; }
</style>`);

// 3. Load the projects live from the website, so the app is always up to date.
//    If the website can't be reached, use the copy saved in the app.
swap(`fetch("projects.json", { cache: "no-cache" })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })`, `const getJSON = (url) => fetch(url, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
getJSON("https://akshajtripathi24-ui.github.io/projects.json")
  .catch(() => getJSON("projects.json"))`);

// 4. The bar itself, and the code that shows it only where installing works.
swap("</body>", `<div id="install" class="install hidden" role="region" aria-label="Install the app">
  <span aria-hidden="true">📲</span>
  <span id="installText">Put the Akshaj Tech app on your home screen.</span>
  <button id="installBtn" class="btn hidden" type="button">Install</button>
  <button id="installX" class="install-x" type="button" aria-label="Close">×</button>
</div>
<script>
(() => {
  const bar = document.getElementById("install"), btn = document.getElementById("installBtn"), txt = document.getElementById("installText");
  const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  let closed = false;
  try { closed = localStorage.getItem("akshajtech-install-closed") === "1"; } catch (e) {}
  if (installed || closed) return;
  const show = () => { bar.classList.remove("hidden"); document.body.classList.add("has-install"); };
  const hide = () => { bar.classList.add("hidden"); document.body.classList.remove("has-install"); };
  let ask = null;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e; btn.classList.remove("hidden"); show(); });
  addEventListener("appinstalled", hide);
  btn.addEventListener("click", async () => { if (!ask) return; ask.prompt(); try { await ask.userChoice; } catch (e) {} ask = null; hide(); });
  document.getElementById("installX").addEventListener("click", () => {
    hide();
    try { localStorage.setItem("akshajtech-install-closed", "1"); } catch (e) {}
  });
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) { txt.textContent = "Get the app: tap Share, then \\u201cAdd to Home Screen\\u201d."; show(); }
})();
</script>
</body>`);

// 5. The site's own images (banner, logo) live on the site, so point to them there.
if (!/(src|href)="assets\//.test(html)) throw new Error("no site images found to point at the site");
html = html.replace(/(src|href)="assets\//g, '$1="https://akshajtripathi24-ui.github.io/assets/');

fs.writeFileSync(out, html);
console.log("patched", src, "->", out, html.length, "bytes");
