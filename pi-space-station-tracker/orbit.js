// The math behind the orbit lab. Most of it is ported line by line from the real tracker (server.py and places.py):
// the Sun's position, Earth's shadow, look angles, brightness, star ratings and the country finder.
// The one big difference: the real tracker uses each spacecraft's real orbit (a TLE) with SGP4.
// This uses a model orbit: a perfect circle at the right height and tilt, so it isn't where they really are right now.
(function (root) {
  "use strict";
  const R = 6371.0, REQ = 6378.137, MU = 398600.4418, J2 = 1.08263e-3;
  const D = Math.PI / 180;

  const CRAFT = {
    iss: { name: "ISS", full: "International Space Station", inc: 51.64, alt: 420, mag: -1.3, icon: "🛰️" },
    tiangong: { name: "Tiangong", full: "Tiangong (China's space station)", inc: 41.47, alt: 385, mag: 0.3, icon: "🚀" },
    hubble: { name: "Hubble", full: "Hubble Space Telescope", inc: 28.47, alt: 515, mag: 2.2, icon: "🔭" },
  };

  const jd = (t) => t / 86400000 + 2440587.5;
  const gmst = (j) => ((280.46061837 + 360.98564736629 * (j - 2451545)) % 360 + 360) % 360;
  function eciToEcef(v, j) {
    const th = gmst(j) * D, c = Math.cos(th), s = Math.sin(th);
    return [c * v[0] + s * v[1], -s * v[0] + c * v[1], v[2]];
  }
  function latlon(v) {
    const r = Math.hypot(v[0], v[1], v[2]);
    return { lat: Math.asin(v[2] / r) / D, lon: Math.atan2(v[1], v[0]) / D, r };
  }
  function toEcef(lat, lon, h) {
    const la = lat * D, lo = lon * D, r = R + (h || 0);
    return [r * Math.cos(la) * Math.cos(lo), r * Math.cos(la) * Math.sin(lo), r * Math.sin(la)];
  }

  // ---------- the model orbit ----------
  function Orbit(key, t0, raan0, u0) {
    const c = CRAFT[key];
    this.key = key; this.c = c; this.t0 = t0;
    this.a = R + c.alt;
    this.n = Math.sqrt(MU / this.a ** 3);                                        // radians a second
    this.period = 2 * Math.PI / this.n;                                          // seconds (about 92.8 minutes for the ISS)
    this.speed = Math.sqrt(MU / this.a) * 3600;                                  // km/h (about 27,600)
    this.raanDot = -1.5 * this.n * J2 * (REQ / this.a) ** 2 * Math.cos(c.inc * D); // Earth's bulge slowly turns the orbit
    this.raan0 = raan0 || 0; this.u0 = u0 || 0;
  }
  Orbit.prototype.eci = function (t) {
    const dt = (t - this.t0) / 1000, i = this.c.inc * D;
    const u = this.u0 + this.n * dt, O = this.raan0 + this.raanDot * dt;
    const cu = Math.cos(u), su = Math.sin(u), cO = Math.cos(O), sO = Math.sin(O);
    return [this.a * (cO * cu - sO * su * Math.cos(i)), this.a * (sO * cu + cO * su * Math.cos(i)), this.a * su * Math.sin(i)];
  };
  Orbit.prototype.where = function (t) {
    const e = this.eci(t), j = jd(t), f = eciToEcef(e, j), ll = latlon(f);
    return { eci: e, ecef: f, lat: ll.lat, lon: ll.lon, alt: ll.r - R, lit: sunlit(e, j) };
  };

  // ---------- from server.py ----------
  function sunDir(j) {
    const n = j - 2451545.0;
    const L = (280.460 + 0.9856474 * n) % 360;
    const g = ((357.528 + 0.9856003 * n) % 360) * D;
    const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * D;
    const eps = (23.439 - 0.0000004 * n) * D;
    return [Math.cos(lam), Math.cos(eps) * Math.sin(lam), Math.sin(eps) * Math.sin(lam)];
  }
  function sunElevation(lat, lon, j) {
    const s = eciToEcef(sunDir(j), j), la = lat * D, lo = lon * D;
    const up = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
    return Math.asin(Math.max(-1, Math.min(1, up[0] * s[0] + up[1] * s[1] + up[2] * s[2]))) / D;
  }
  function subsolar(j) { return latlon(eciToEcef(sunDir(j), j)); }
  // Earth's shadow is a cylinder behind the Earth
  function sunlit(r, j) {
    const s = sunDir(j), along = r[0] * s[0] + r[1] * s[1] + r[2] * s[2];
    if (along > 0) return true;
    return Math.sqrt(Math.max(0, r[0] ** 2 + r[1] ** 2 + r[2] ** 2 - along * along)) > REQ;
  }
  function look(lat, lon, obs, sat) {
    const dx = sat[0] - obs[0], dy = sat[1] - obs[1], dz = sat[2] - obs[2], la = lat * D, lo = lon * D;
    const east = -Math.sin(lo) * dx + Math.cos(lo) * dy;
    const north = -Math.sin(la) * Math.cos(lo) * dx - Math.sin(la) * Math.sin(lo) * dy + Math.cos(la) * dz;
    const up = Math.cos(la) * Math.cos(lo) * dx + Math.cos(la) * Math.sin(lo) * dy + Math.sin(la) * dz;
    const rng = Math.hypot(east, north, up);
    return { az: ((Math.atan2(east, north) / D) % 360 + 360) % 360, el: Math.asin(up / rng) / D, rng };
  }
  const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  const compass = (az) => COMPASS[Math.floor(((az + 11.25) % 360) / 22.5)];
  // how bright it looks (smaller is brighter; Venus is about -4)
  function magnitude(std, satEcef, obsEcef, j, el) {
    const sun = eciToEcef(sunDir(j), j);
    const to = [obsEcef[0] - satEcef[0], obsEcef[1] - satEcef[1], obsEcef[2] - satEcef[2]];
    const rng = Math.hypot(...to);
    const phase = Math.acos(Math.max(-1, Math.min(1, (sun[0] * to[0] + sun[1] * to[1] + sun[2] * to[2]) / rng)));
    const lit = Math.sin(phase) + (Math.PI - phase) * Math.cos(phase);
    if (lit <= 1e-4) return 9;
    const h = Math.max(el, 0.5);
    const airmass = 1 / (Math.sin(h * D) + 0.50572 * Math.pow(h + 6.07995, -1.6364));
    return std + 5 * Math.log10(rng / 1000) - 2.5 * Math.log10(lit) + 0.2 * (airmass - 1);
  }
  function brightnessWords(m) {
    if (m <= -3) return "Super bright, like Venus";
    if (m <= -1.5) return "Very bright, brighter than any star";
    if (m <= 0.5) return "Bright, like the brightest stars";
    if (m <= 2.5) return "Like an ordinary star";
    return "Faint, you need a dark sky";
  }
  function rate(p) {
    if (!p.visible) return 0;
    const m = p.mag, h = p.visMaxEl, mins = (p.visEnd - p.visStart) / 60000;
    let s = 1;
    s += m <= -3 ? 2 : m <= -1.5 ? 1.5 : m <= 0.5 ? 1 : m <= 2.5 ? 0.5 : 0;
    s += h >= 60 ? 1.5 : h >= 40 ? 1.1 : h >= 25 ? 0.7 : h >= 15 ? 0.3 : 0;
    s += mins >= 4 ? 0.5 : mins >= 2 ? 0.25 : 0;
    return Math.max(1, Math.min(5, Math.floor(s + 0.5)));
  }
  const heightWords = (el) => el >= 70 ? "almost straight up" : el >= 40 ? "high in the sky" : el >= 20 ? "halfway up" : "low, near the horizon";

  // ---------- passes: check every 20 seconds, then zoom in to the second ----------
  function predict(orbit, town, from, days, minEl) {
    minEl = minEl == null ? 10 : minEl;
    const obs = toEcef(town.lat, town.lon, 0), out = [];
    const elAt = (t) => look(town.lat, town.lon, obs, orbit.where(t).ecef).el;
    const edge = (a, b, rising) => {           // the exact second it crosses the lowest height
      for (let k = 0; k < 16; k++) { const m = (a + b) / 2; if ((elAt(m) >= minEl) === rising) b = m; else a = m; }
      return b;
    };
    const end = from + days * 86400000;
    let t = from, prevUp = elAt(t) >= minEl;
    let start = prevUp ? from : null;
    for (t = from + 20000; t <= end; t += 20000) {
      const up = elAt(t) >= minEl;
      if (up && !prevUp) start = edge(t - 20000, t, true);
      if (!up && prevUp && start != null) out.push(detail(orbit, town, obs, start, edge(t - 20000, t, false)));
      prevUp = up;
    }
    return out;
  }
  function detail(orbit, town, obs, rise, set) {
    const track = [];
    let maxEl = -90, maxT = rise;
    for (let t = rise; t <= set + 1; t += 5000) {
      const w = orbit.where(t), j = jd(t), a = look(town.lat, town.lon, obs, w.ecef);
      const dark = sunElevation(town.lat, town.lon, j) <= -6;
      const vis = w.lit && dark;
      track.push({ t, az: a.az, el: a.el, vis, lit: w.lit, dark, mag: vis ? magnitude(orbit.c.mag, w.ecef, obs, j, a.el) : null });
      if (a.el > maxEl) { maxEl = a.el; maxT = t; }
    }
    const seen = track.filter((p) => p.vis);
    const p = { rise, set, maxEl, maxT, track, visible: seen.length > 0, startDir: compass(track[0].az), endDir: compass(track[track.length - 1].az) };
    if (p.visible) {
      const top = seen.reduce((a, b) => (b.el > a.el ? b : a));
      p.visStart = seen[0].t; p.visEnd = seen[seen.length - 1].t; p.visMaxEl = top.el;
      p.visStartDir = compass(seen[0].az); p.visEndDir = compass(seen[seen.length - 1].az);
      p.mag = Math.min(...seen.map((x) => x.mag));
      p.stars = rate(p);
    } else {
      p.why = track.every((x) => !x.dark) ? "daylight" : track.every((x) => !x.lit) ? "in Earth's shadow" : "daylight or in Earth's shadow";
    }
    return p;
  }
  // the crew's next sunrise or sunset: step until it enters or leaves Earth's shadow, then zoom in
  function nextSunChange(orbit, t) {
    const lit0 = orbit.where(t).lit;
    for (let a = t; a < t + 2 * 3600000; a += 20000) {
      const b = a + 20000;
      if (orbit.where(b).lit !== lit0) {
        let lo = a, hi = b;
        for (let k = 0; k < 15; k++) { const m = (lo + hi) / 2; if (orbit.where(m).lit === lit0) lo = m; else hi = m; }
        return { t: hi, sunrise: !lit0 };
      }
    }
    return null;
  }

  // ---------- from places.py: which country or ocean is it over? ----------
  function inside(lon, lat, rings) {
    let ins = false;
    rings.forEach((r) => {
      const n = r.length / 2;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const xi = r[2 * i], yi = r[2 * i + 1], xj = r[2 * j], yj = r[2 * j + 1];
        if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) ins = !ins;
      }
    });
    return ins;
  }
  const SEAS = [
    ["Mediterranean Sea", 30, 46, -6, 36], ["Black Sea", 40.5, 47, 27, 42], ["Caspian Sea", 36.5, 47.5, 46.5, 55],
    ["Red Sea", 12, 30, 32, 44], ["Persian Gulf", 23, 30.5, 47.5, 57], ["Baltic Sea", 53, 66, 10, 30.5],
    ["North Sea", 51, 61, -4, 9], ["Gulf of Mexico", 18, 31, -98, -81], ["Caribbean Sea", 9, 22, -88, -60],
    ["Hudson Bay", 51, 66, -95, -75], ["Bay of Bengal", 5, 23, 80, 95], ["Arabian Sea", 0, 26, 50, 78],
    ["South China Sea", 0, 25, 99, 121], ["Sea of Japan", 33, 52, 127, 142], ["Tasman Sea", -47, -28, 147, 172],
  ];
  function ocean(lat, lon) {
    if (lat <= -60) return "Southern Ocean";
    if (lat >= 66) return "Arctic Ocean";
    for (const [name, s, n, w, e] of SEAS) if (s <= lat && lat <= n && w <= lon && lon <= e) return name;
    if ((lon >= 20 && lon < 100 && lat < 30) || (lon >= 100 && lon < 147 && lat < -10)) return "Indian Ocean";
    const west = lat < 8 ? -70 : lat < 20 ? -84 : -100;
    if ((west <= lon && lon < 20) || (lat >= 30 && west <= lon && lon < 40)) return "Atlantic Ocean";
    return "Pacific Ocean";
  }
  function placeName(lat, lon, countries) {
    for (const c of countries || []) {
      const x = c.w && lon < 0 ? lon + 360 : lon;          // Russia and Fiji are stored as 0..360
      const [w, s, e, n] = c.b;
      if (w <= x && x <= e && s <= lat && lat <= n && inside(x, lat, c.r)) return { name: c.n, water: false };
    }
    return { name: ocean(lat, lon), water: true };
  }

  const api = { CRAFT, R, jd, Orbit, sunDir, sunElevation, subsolar, sunlit, look, toEcef, compass, magnitude, brightnessWords, rate,
    heightWords, predict, nextSunChange, placeName, ocean };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Orbit = api;
})(this);
