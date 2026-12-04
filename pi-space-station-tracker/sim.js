// The orbit simulator on the Space Station Tracker page: the map, the live stats, the passes and the sky chart.
(function () {
  "use strict";
  const O = window.Orbit;
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const D = Math.PI / 180;

  // the hero's stars (and no moving station if you've asked for less motion)
  const sg = $("starsG");
  for (let i = 0; i < 70; i++) {
    const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    c.setAttribute("cx", (i * 137.5) % 400); c.setAttribute("cy", (i * 89.3 + (i % 7) * 31) % 400);
    c.setAttribute("r", i % 9 === 0 ? 1.4 : 0.7); c.setAttribute("opacity", 0.3 + (i % 5) * 0.12); sg.appendChild(c);
  }
  if (reduced) sg.ownerSVGElement.pauseAnimations();

  const TOWNS = [
    { name: "London", lat: 51.51, lon: -0.13, tz: "Europe/London" },
    { name: "New York", lat: 40.71, lon: -74.01, tz: "America/New_York" },
    { name: "Toronto", lat: 43.65, lon: -79.38, tz: "America/Toronto" },
    { name: "Los Angeles", lat: 34.05, lon: -118.24, tz: "America/Los_Angeles" },
    { name: "São Paulo", lat: -23.55, lon: -46.63, tz: "America/Sao_Paulo" },
    { name: "Cape Town", lat: -33.92, lon: 18.42, tz: "Africa/Johannesburg" },
    { name: "Mumbai", lat: 19.08, lon: 72.88, tz: "Asia/Kolkata" },
    { name: "Tokyo", lat: 35.68, lon: 139.69, tz: "Asia/Tokyo" },
    { name: "Sydney", lat: -33.87, lon: 151.21, tz: "Australia/Sydney" },
  ];
  const st = { craft: "iss", town: TOWNS[0], speed: 60, t: Date.now(), orbit: null, passes: [], from: 0, sel: null, nextVis: null, sun: null, countries: [] };

  // ---------- helpers ----------
  const coords = (lat, lon) => `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? "N" : "S"}, ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? "E" : "W"}`;
  function fmt(t, long) {
    const tz = st.town.tz || "UTC";
    const o = { weekday: "short", hour: "numeric", minute: "2-digit", timeZone: tz };
    if (long) { o.day = "numeric"; o.month = "short"; }
    let s;
    try { s = new Intl.DateTimeFormat(undefined, o).format(t); } catch (e) { s = new Date(t).toUTCString().slice(0, 22); }
    return s + (st.town.tz ? "" : " UTC");
  }
  function rel(ms) {
    if (ms <= 0) return "now";
    const m = Math.round(ms / 60000);
    if (m < 1) return "in " + Math.max(1, Math.round(ms / 1000)) + " s";
    if (m < 60) return "in " + m + " min";
    const h = Math.floor(m / 60);
    if (h < 24) return "in " + h + " h " + (m % 60) + " min";
    return "in " + Math.floor(h / 24) + " d " + (h % 24) + " h";
  }
  const stars = (n) => "⭐".repeat(n);

  // a model orbit, placed so the chosen town gets a pass it can see within a day or so
  function makeOrbit() {
    let best = null, top = -1;
    for (let r = 0; r < 360; r += 20) {
      const o = new O.Orbit(st.craft, st.t, r * D, 0);
      const vis = O.predict(o, st.town, st.t, 1.5).filter((p) => p.visible);
      const h = vis.length ? Math.max(...vis.map((p) => p.visMaxEl)) : 0;
      if (h > top) { best = o; top = h; }
    }
    st.orbit = best; st.sun = null;
  }

  // ---------- passes ----------
  function refreshPasses(force) {
    const t = st.t, first = st.passes[0];
    if (!force && t >= st.from && t - st.from < 3 * 3600000 && !(first && t > first.set)) return false;
    st.from = t;
    st.passes = O.predict(st.orbit, st.town, t - 15 * 60000, 4).filter((p) => p.set > t);
    st.nextVis = st.passes.find((p) => p.visible && p.visEnd > t) || O.predict(st.orbit, st.town, t + 4 * 86400000, 12).find((p) => p.visible) || null;
    if (!st.sel || st.sel.set < t || !st.passes.some((p) => p.rise === st.sel.rise)) st.sel = st.nextVis && st.nextVis.rise < t + 4 * 86400000 ? st.nextVis : st.passes[0] || null;
    else st.sel = st.passes.find((p) => p.rise === st.sel.rise);
    drawList();
    return true;
  }
  function drawList() {
    const ul = $("passes");
    ul.replaceChildren(...st.passes.map((p) => {
      const li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.setAttribute("aria-pressed", String(!!st.sel && st.sel.rise === p.rise));
      const top = document.createElement("span"); top.textContent = fmt(p.rise);
      const bottom = document.createElement("span");
      if (p.visible) {
        const y = document.createElement("span"); y.className = "yes"; y.textContent = "👀 Yes ";
        bottom.append(y, stars(p.stars) + " · up to " + Math.round(p.visMaxEl) + "°");
      } else {
        bottom.className = "nope"; bottom.textContent = "No · " + p.why + " · up to " + Math.round(p.maxEl) + "°";
      }
      b.append(top, bottom);
      b.addEventListener("click", () => { st.sel = p; drawList(); drawNext(); drawSky(); });
      li.append(b); return li;
    }));
    if (!st.passes.length) { const li = document.createElement("li"); li.className = "nope"; li.textContent = "No passes in the next 4 days from here (it never gets high enough over this town)."; ul.append(li); }
  }

  // ---------- the "next time you can see it" box ----------
  function drawNext() {
    const p = st.sel, nv = st.nextVis, t = st.t;
    const picked = p && (!nv || p.rise !== nv.rise);
    $("nextLbl").textContent = picked ? "The pass you picked" : "Next time you can see it";
    const say = $("nextSay");
    if (!p) { $("nextIn").textContent = "–"; say.textContent = "No passes coming up from this town."; return; }
    $("nextIn").textContent = t >= p.rise && t <= p.set ? "Happening now!" : rel(p.rise - t);
    say.replaceChildren();
    const b = (s) => { const e = document.createElement("b"); e.textContent = s; return e; };
    if (p.visible) {
      say.append("Look ", b(p.visStartDir), " at " + fmt(p.visStart, true) + ". It climbs to ", b(Math.round(p.visMaxEl) + "°"),
        " (" + O.heightWords(p.visMaxEl) + ") and fades out in the ", b(p.visEndDir), ". ");
      const s = document.createElement("span"); s.className = "stars"; s.textContent = stars(p.stars);
      say.append(s, " " + O.brightnessWords(p.mag) + ".");
    } else {
      say.append("At " + fmt(p.rise, true) + " it rises in the ", b(p.startDir), " and climbs to " + Math.round(p.maxEl) + "°, but you can't see it: ", b(p.why), ".");
      if (nv && !picked) say.append(" Next one you can see: " + rel(nv.rise - t) + ".");
    }
  }

  // ---------- the sky chart: a compass lying on the ground ----------
  function drawSky() {
    const svg = $("sky"), c = 150, R = 132, p = st.sel;
    const xy = (az, el) => { const r = R * (90 - Math.max(0, el)) / 90; return [c + r * Math.sin(az * D), c - r * Math.cos(az * D)]; };
    let g = `<circle cx="${c}" cy="${c}" r="${R}" fill="#01040a" stroke="#1d4a6b" stroke-width="2"/>`;
    [60, 30].forEach((el) => { g += `<circle cx="${c}" cy="${c}" r="${R * (90 - el) / 90}" fill="none" stroke="#123049" stroke-dasharray="3 4"/>`; });
    g += `<text x="${c + 4}" y="${c - R * 60 / 90 + 12}" fill="#557089" font-size="10" font-family="JetBrains Mono, monospace">30°</text>`;
    g += `<text x="${c + 4}" y="${c - R * 30 / 90 + 12}" fill="#557089" font-size="10" font-family="JetBrains Mono, monospace">60°</text>`;
    [["N", 0], ["E", 90], ["S", 180], ["W", 270]].forEach(([n, az]) => {
      const [x, y] = xy(az, -8);
      g += `<text x="${x}" y="${y + 4}" fill="#22d3ee" font-size="13" font-weight="700" text-anchor="middle" font-family="JetBrains Mono, monospace">${n}</text>`;
    });
    if (p) {
      // split the path into the parts you can and can't see
      let seg = [], vis = p.track[0].vis;
      const flush = () => {
        if (seg.length > 1) g += `<polyline fill="none" points="${seg.join(" ")}" ${vis ? 'stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"' : 'stroke="#557089" stroke-width="2" stroke-dasharray="4 5"'}/>`;
      };
      p.track.forEach((pt) => {
        const q = xy(pt.az, pt.el).map((v) => v.toFixed(1)).join(",");
        if (pt.vis !== vis) { seg.push(q); flush(); seg = [q]; vis = pt.vis; } else seg.push(q);
      });
      flush();
      const s = p.visible ? p.track.find((x) => x.vis) : p.track[0];
      const [sx, sy] = xy(s.az, s.el);
      g += `<circle cx="${sx}" cy="${sy}" r="6" fill="#4ade80"/>`;
      const e = p.visible ? [...p.track].reverse().find((x) => x.vis) : p.track[p.track.length - 1];
      const prev = p.track[Math.max(0, p.track.indexOf(e) - 2)];
      const [ex, ey] = xy(e.az, e.el), [px, py] = xy(prev.az, prev.el), ang = Math.atan2(ey - py, ex - px) / D;
      g += `<path d="M0,-6 L12,0 L0,6 z" fill="${p.visible ? "#fff" : "#557089"}" transform="translate(${ex},${ey}) rotate(${ang})"/>`;
      if (st.t >= p.rise && st.t <= p.set) {
        const w = st.orbit.where(st.t), a = O.look(st.town.lat, st.town.lon, O.toEcef(st.town.lat, st.town.lon, 0), w.ecef);
        const [nx, ny] = xy(a.az, a.el);
        g += `<circle cx="${nx}" cy="${ny}" r="13" fill="#22d3ee" opacity=".25"/><text x="${nx}" y="${ny + 6}" font-size="17" text-anchor="middle">${O.CRAFT[st.craft].icon}</text>`;
      }
    }
    svg.innerHTML = g;
  }

  // ---------- the map ----------
  const cv = $("map"), ctx = cv.getContext("2d");
  let base = null, W = 0, H = 0, dpr = 1;
  const X = (lon) => (lon + 180) / 360 * W, Y = (lat) => (90 - lat) / 180 * H;
  function sizeMap() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.round(cv.clientWidth * dpr); H = Math.round(W / 2);
    if (!W) return;
    cv.width = W; cv.height = H;
    base = document.createElement("canvas"); base.width = W; base.height = H;
    const b = base.getContext("2d");
    b.fillStyle = "#04182e"; b.fillRect(0, 0, W, H);
    b.strokeStyle = "rgba(34, 211, 238, .08)"; b.lineWidth = 1;
    for (let lon = -150; lon < 180; lon += 30) { b.beginPath(); b.moveTo(X(lon), 0); b.lineTo(X(lon), H); b.stroke(); }
    for (let lat = -60; lat <= 60; lat += 30) { b.beginPath(); b.moveTo(0, Y(lat)); b.lineTo(W, Y(lat)); b.stroke(); }
    b.fillStyle = "#11324f"; b.strokeStyle = "#2a5d85"; b.lineWidth = Math.max(0.6, 0.6 * dpr);
    st.countries.forEach((c) => {
      [0, c.w ? -360 : null].forEach((shift) => {
        if (shift === null) return;
        b.beginPath();
        c.r.forEach((r) => {
          for (let i = 0; i < r.length; i += 2) { const x = X(r[i] + shift), y = Y(r[i + 1]); if (i) b.lineTo(x, y); else b.moveTo(x, y); }
          b.closePath();
        });
        b.fill("evenodd"); b.stroke();
      });
    });
  }
  function line(pts, style, dash) {
    ctx.strokeStyle = style; ctx.setLineDash(dash || []); ctx.beginPath();
    let prev = null;
    pts.forEach(([lat, lon]) => {
      const x = X(lon), y = Y(lat);
      if (!prev || Math.abs(lon - prev) > 180) ctx.moveTo(x, y); else ctx.lineTo(x, y);   // split where it crosses 180° (build log #3)
      prev = lon;
    });
    ctx.stroke(); ctx.setLineDash([]);
  }
  function drawMap(w) {
    if (!base) return;
    ctx.drawImage(base, 0, 0);
    // night: everywhere the Sun is below the horizon
    const j = O.jd(st.t), sun = O.subsolar(j), dec = sun.lat * D;
    ctx.fillStyle = "rgba(0, 3, 10, .5)";
    const step = Math.max(2, Math.round(2 * dpr));
    for (let x = 0; x < W; x += step) {
      const lon = x / W * 360 - 180;
      const lat = Math.atan(-Math.cos((lon - sun.lon) * D) / Math.tan(Math.abs(dec) < 1e-4 ? 1e-4 : dec)) / D;
      if (dec < 0) ctx.fillRect(x, 0, step, Y(lat)); else ctx.fillRect(x, Y(lat), step, H - Y(lat));
    }
    ctx.lineWidth = 2 * dpr;
    const P = st.orbit.period * 1000, back = [], ahead = [];
    for (let t = st.t - P; t <= st.t; t += 30000) { const p = st.orbit.where(t); back.push([p.lat, p.lon]); }
    for (let t = st.t; t <= st.t + P; t += 30000) { const p = st.orbit.where(t); ahead.push([p.lat, p.lon]); }
    line(back, "rgba(34, 211, 238, .55)", [6 * dpr, 6 * dpr]);
    line(ahead, "rgba(34, 211, 238, .95)");
    // the circle of everywhere that can see it above the horizon
    const lam = Math.acos(O.R / (O.R + st.orbit.c.alt)), la = w.lat * D, ring = [];
    for (let b = 0; b <= 360; b += 6) {
      const br = b * D, lat2 = Math.asin(Math.sin(la) * Math.cos(lam) + Math.cos(la) * Math.sin(lam) * Math.cos(br));
      const lon2 = w.lon * D + Math.atan2(Math.sin(br) * Math.sin(lam) * Math.cos(la), Math.cos(lam) - Math.sin(la) * Math.sin(lat2));
      ring.push([lat2 / D, ((lon2 / D + 540) % 360) - 180]);
    }
    ctx.lineWidth = 1.5 * dpr; line(ring, "rgba(251, 191, 36, .8)", [3 * dpr, 4 * dpr]);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `${16 * dpr}px serif`; ctx.fillText("☀️", X(sun.lon), Y(sun.lat));
    ctx.font = `${18 * dpr}px serif`; ctx.fillText("📍", X(st.town.lon), Y(st.town.lat) - 8 * dpr);
    const sx = X(w.lon), sy = Y(w.lat);
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 22 * dpr);
    glow.addColorStop(0, "rgba(34, 211, 238, .55)"); glow.addColorStop(1, "rgba(34, 211, 238, 0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sx, sy, 22 * dpr, 0, 7); ctx.fill();
    ctx.font = `${22 * dpr}px serif`; ctx.fillText(O.CRAFT[st.craft].icon, sx, sy);
  }

  // ---------- the "right now" box ----------
  function drawStats(w) {
    const place = O.placeName(w.lat, w.lon, st.countries);
    $("sOver").textContent = place.name;
    $("sPos").textContent = coords(w.lat, w.lon);
    $("sAlt").textContent = Math.round(w.alt) + " km";
    $("sSpeed").textContent = Math.round(st.orbit.speed).toLocaleString() + " km/h";
    $("sLit").textContent = w.lit ? "☀️ in sunlight" : "🌑 in Earth's shadow";
    if (!st.sun || st.t >= st.sun.t || st.t < st.sun.from) { st.sun = O.nextSunChange(st.orbit, st.t); if (st.sun) st.sun.from = st.t; }
    if (st.sun) { $("sCrewL").textContent = st.sun.sunrise ? "Crew's next sunrise" : "Crew's next sunset"; $("sCrew").textContent = rel(st.sun.t - st.t); }
    const obs = O.toEcef(st.town.lat, st.town.lon, 0), a = O.look(st.town.lat, st.town.lon, obs, w.ecef);
    $("sFrom").textContent = a.el > 0 ? `${Math.round(a.el)}° up in the ${O.compass(a.az)}` : `below the horizon, ${Math.round(a.rng).toLocaleString()} km away`;
    const now = $("sNow");
    if (a.el >= 10) {
      const dark = O.sunElevation(st.town.lat, st.town.lon, O.jd(st.t)) <= -6;
      if (w.lit && dark) { now.className = "now"; now.textContent = `👀 You can see it now! Look ${O.compass(a.az)}, ${Math.round(a.el)}° up.`; }
      else { now.className = "now off"; now.textContent = `It's over your town, but you can't see it: ${!dark ? "daylight" : "in Earth's shadow"}.`; }
    } else { now.className = "now off"; now.textContent = "Not over your town right now"; }
    const sp = st.speed === 0 ? "paused" : st.speed === 1 ? "real speed" : st.speed >= 3600 ? "1 hour a second" : st.speed + "× faster";
    $("clock").textContent = fmt(st.t, true) + " · " + sp;
  }

  // ---------- the loop ----------
  let last = performance.now(), lastText = 0;
  function frame(now) {
    const dt = Math.min(now - last, 250); last = now;
    st.t += dt * st.speed;
    const w = st.orbit.where(st.t);
    if (refreshPasses(false)) { drawNext(); drawSky(); }
    drawMap(w);
    if (now - lastText > 200) { drawStats(w); drawNext(); if (st.sel && st.t >= st.sel.rise - 60000 && st.t <= st.sel.set + 60000) drawSky(); lastText = now; }
    requestAnimationFrame(frame);
  }

  // ---------- controls ----------
  const townSel = $("town");
  TOWNS.forEach((t, i) => townSel.append(new Option("📍 " + t.name, String(i))));
  townSel.addEventListener("change", () => {
    const v = townSel.value;
    if (v === "spot") return;
    st.town = TOWNS[+v]; refreshPasses(true); drawNext(); drawSky();
  });
  cv.addEventListener("click", (e) => {
    const r = cv.getBoundingClientRect();
    const lon = Math.round(((e.clientX - r.left) / r.width * 360 - 180) * 100) / 100, lat = Math.round((90 - (e.clientY - r.top) / r.height * 180) * 100) / 100;
    st.town = { name: "Map spot", lat, lon, tz: null };
    let opt = townSel.querySelector("option[value=spot]");
    if (!opt) { opt = new Option("", "spot"); townSel.append(opt); }
    opt.textContent = "📍 Map spot (" + coords(lat, lon) + ")"; townSel.value = "spot";
    refreshPasses(true); drawNext(); drawSky();
  });
  const setSpeed = (s) => { st.speed = s; lastText = 0; document.querySelectorAll("[data-speed]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.speed === s))); };
  document.querySelectorAll("[data-speed]").forEach((b) => b.addEventListener("click", () => setSpeed(+b.dataset.speed)));
  document.querySelectorAll("[data-craft]").forEach((b) => b.addEventListener("click", () => {
    st.craft = b.dataset.craft;
    document.querySelectorAll("[data-craft]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    makeOrbit(); st.sel = null; refreshPasses(true); drawNext(); drawSky();
  }));
  $("watch").addEventListener("click", () => {
    const p = st.sel || st.nextVis;
    if (!p) return;
    st.sel = p; st.t = p.rise - 60000; setSpeed(10);
    st.sun = null; refreshPasses(true); drawNext(); drawSky();
  });
  // add a 10× button for watching a pass
  const ten = document.createElement("button"); ten.type = "button"; ten.dataset.speed = "10"; ten.setAttribute("aria-pressed", "false"); ten.textContent = "10×";
  ten.addEventListener("click", () => setSpeed(10));
  $("speedBtns").insertBefore(ten, $("speedBtns").querySelector('[data-speed="60"]'));

  let rt = 0;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(sizeMap, 120); });

  // start: the model orbit first, then the country borders (the same file the real tracker uses)
  makeOrbit(); refreshPasses(true); drawNext(); drawSky(); sizeMap();
  requestAnimationFrame(frame);
  fetch("world.json").then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((d) => { st.countries = d.countries || []; sizeMap(); }).catch(() => { /* the map just has no borders */ });
})();
