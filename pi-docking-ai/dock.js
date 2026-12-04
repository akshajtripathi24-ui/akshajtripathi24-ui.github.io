// The Docking AI's brain, physics and evolution, ported from the real project (sim.py, brain.py and trainer.py)
// so it can learn right here in your browser. No web page code in here: the trainer runs it in a background worker.
(function (root) {
  "use strict";

  // ---------- the game (sim.py) ----------
  const C = {
    dt: 0.2, max_time: 120, forward: 0.25, reverse: 0.6, side: 0.12, turn: 0.5, fuel_rate: 0.8, nose: 2.0, lost: 250,
    inputs: 8, outputs: 3,
    game_limits: { speed: 0.4, offset: 0.5, side_speed: 0.25, angle: 8.0, spin: 0.1 },
    real_limits: { speed: 0.1, offset: 0.2, side_speed: 0.1, angle: 4.0, spin: 0.05 },
    station: [[-3, 0, 3, 12], [-45, 9, 45, 12]],
    panels: [[-45, 4, -25, 17], [25, 4, 45, 17]],
  };
  C.levels = [
    { name: "Final approach", dist: [5, 10], side: 0.3, angle: 4, drift: 0, spin: 0 },
    { name: "Straight in", dist: [15, 25], side: 2, angle: 10, drift: 0, spin: 0 },
    { name: "A bit off to the side", dist: [25, 45], side: 10, angle: 30, drift: 0.2, spin: 0.02 },
    { name: "Drifting and tilted", dist: [40, 70], side: 25, angle: 90, drift: 0.5, spin: 0.05 },
    { name: "Spinning from far away", dist: [60, 100], side: 45, angle: 180, drift: 1.0, spin: 0.2 },
    { name: "Real astronaut rules", dist: [60, 100], side: 45, angle: 180, drift: 1.0, spin: 0.2, limits: C.real_limits, time: 180 },
    { name: "Around the station", around: true, angle: 180, drift: 1.0, spin: 0.2, limits: C.real_limits, time: 300 },
  ];

  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  const uniform = (r, a, b) => a + (b - a) * r();
  function gauss(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
  const D = Math.PI / 180;

  function randomStart(level, r) {
    const L = C.levels[level];
    let x, y;
    if (L.around) {
      for (;;) {
        const d = uniform(r, 60, 120), b = uniform(r, 0, 2 * Math.PI);
        x = d * Math.cos(b); y = 6 + d * Math.sin(b);
        if (!C.station.concat(C.panels).some(([x1, y1, x2, y2]) => x1 - 8 <= x && x <= x2 + 8 && y1 - 8 <= y && y <= y2 + 8)) break;
      }
    } else { x = uniform(r, -L.side, L.side); y = -uniform(r, L.dist[0], L.dist[1]); }
    return { x, y, vx: uniform(r, -L.drift, L.drift), vy: uniform(r, -L.drift, L.drift), a: uniform(r, -L.angle, L.angle) * D, w: uniform(r, -L.spin, L.spin), level };
  }
  const nose = (s) => [s.x - C.nose * Math.sin(s.a), s.y + C.nose * Math.cos(s.a)];
  const lim = (s) => C.levels[s.level].limits || C.game_limits;
  const tilt = (s) => ((s.a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  const insideStation = (px, py) => C.station.some(([x1, y1, x2, y2]) => x1 <= px && px <= x2 && y1 <= py && py <= y2);
  const maxTime = (s) => C.levels[s.level].time || C.max_time;
  const senses = (s) => { const [nx, ny] = nose(s); return [nx / 50, ny / 50, s.vx / 2, s.vy / 2, Math.sin(s.a), Math.cos(s.a), s.w, s.fuel / 100]; };
  // move the capsule one step (in space, nothing slows you down: you have to brake)
  function step(s, f, sd, r) {
    if (s.fuel <= 0) f = sd = r = 0;
    const cl = (v) => Math.max(-1, Math.min(1, v));
    f = cl(f); sd = cl(sd); r = cl(r);
    const push = f * C.forward * (f < 0 ? C.reverse : 1), ca = Math.cos(s.a), sa = Math.sin(s.a);
    const ax = -sa * push + ca * sd * C.side, ay = ca * push + sa * sd * C.side;
    s.w += r * C.turn * C.dt; s.a += s.w * C.dt;
    s.vx += ax * C.dt; s.vy += ay * C.dt; s.x += s.vx * C.dt; s.y += s.vy * C.dt;
    s.fuel = Math.max(0, s.fuel - (Math.abs(f) + 0.5 * Math.abs(sd) + 0.3 * Math.abs(r)) * C.fuel_rate * C.dt);
    s.t += C.dt;
    return [f, sd, r];
  }
  function contactScores(s) {
    const [nx] = nose(s), L = lim(s);
    return [[Math.max(0, s.vy), L.speed], [Math.abs(nx), L.offset], [Math.abs(s.vx), L.side_speed], [Math.abs(tilt(s)), L.angle * D], [Math.abs(s.w), L.spin]]
      .map(([v, l]) => Math.min(1, l / Math.max(v, 1e-9)));
  }
  function contactQuality(s) { const q = contactScores(s); return 0.5 * q.reduce((a, b) => a + b) / q.length + 0.5 * Math.min(...q); }
  function check(s) {
    const [nx, ny] = nose(s);
    if (ny >= 0 && Math.abs(nx) <= 3 && ny < 1) return Math.min(...contactScores(s)) >= 1 ? "docked" : "bumped";
    if (insideStation(nx, ny) || insideStation(s.x, s.y)) return "crashed";
    if (Math.hypot(s.x, s.y) > C.lost) return "lost";
    if (s.t >= maxTime(s)) return "timeout";
    return null;
  }
  // the score is the "trail of breadcrumbs" evolution follows
  function finalScore(s, result, d0, dmin) {
    const [nx, ny] = nose(s), dist = Math.hypot(nx, ny), speed = Math.hypot(s.vx, s.vy);
    if (result === "docked") return 100 + 20 * s.fuel / 100 + 10 * (1 - s.t / maxTime(s));
    if (result === "bumped") return 70 + 25 * contactQuality(s);
    const sc = 30 * (1 - Math.min(1, dmin / d0)) + 30 * Math.exp(-dist / 8) / (1 + 3 * speed) + 5 * Math.exp(-dist / 8) * Math.max(0, Math.cos(s.a));
    return result === "crashed" || result === "lost" ? sc * 0.5 : sc;
  }

  // ---------- the brain (brain.py): 8 senses → hidden neurons → 3 thrusters ----------
  const size = (H) => (C.inputs + 1) * H + (H + 1) * C.outputs;
  function think(w, H, inp) {
    let k = 0; const hid = new Array(H), out = new Array(C.outputs);
    for (let j = 0; j < H; j++) { let t = w[k + C.inputs]; for (let i = 0; i < C.inputs; i++) t += w[k + i] * inp[i]; hid[j] = Math.tanh(t); k += C.inputs + 1; }
    for (let o = 0; o < C.outputs; o++) { let t = w[k + H]; for (let i = 0; i < H; i++) t += w[k + i] * hid[i]; out[o] = Math.tanh(t); k += H + 1; }
    return { hid, out };
  }
  const randomBrain = (H, r) => Array.from({ length: size(H) }, () => gauss(r) * 0.5);
  function child(mom, dad, rate, amount, r) {
    const w = dad ? mom.map((a, i) => (r() < 0.5 ? a : dad[i])) : mom;
    return w.map((x) => (r() < rate ? x + gauss(r) * amount : x));
  }

  // one docking attempt
  function fly(w, H, start, record) {
    const s = Object.assign({}, start, { fuel: 100, t: 0 });
    let [nx, ny] = nose(s);
    const d0 = Math.max(1, Math.hypot(nx, ny));
    let dmin = d0, result = null;
    const path = record ? [[s.x, s.y, s.a, s.vx, s.vy, s.w, 0, 0, 0, s.fuel]] : null;
    while (result === null) {
      const o = think(w, H, senses(s)).out, fired = step(s, o[0], o[1], o[2]);
      [nx, ny] = nose(s); dmin = Math.min(dmin, Math.hypot(nx, ny));
      if (record) path.push([s.x, s.y, s.a, s.vx, s.vy, s.w, fired[0], fired[1], fired[2], s.fuel]);
      result = check(s);
    }
    return { score: finalScore(s, result, d0, dmin), result, time: s.t, fuel: s.fuel, path };
  }

  // ---------- evolution (trainer.py) ----------
  const TRIES = 4;
  function Evolution(opts) {
    opts = opts || {};
    this.r = rng(opts.seed || ((Math.random() * 4294967295) >>> 0));
    this.H = opts.hidden || 12; this.popSize = opts.population || 60;
    this.rate = opts.rate == null ? 0.15 : opts.rate; this.amount = opts.amount == null ? 0.3 : opts.amount;
    this.strict = !!opts.strict;   // experiment: points only for a perfect docking (no trail of breadcrumbs)
    this.pop = Array.from({ length: this.popSize }, () => randomBrain(this.H, this.r));
    this.gen = 0; this.level = 0; this.streak = 0; this.mastered = false; this.attempts = 0;
    this.firstDock = null; this.levelUps = []; this.history = []; this.masters = {};
  }
  Evolution.prototype.generation = function () {
    const level = this.level, starts = [];
    for (let i = 0; i < TRIES; i++) starts.push(randomStart(level, this.r));
    const results = this.pop.map((w) => {
      let total = 0, docked = 0;
      starts.forEach((st) => { const f = fly(w, this.H, st, false); total += this.strict && f.result !== "docked" ? 0 : f.score; docked += f.result === "docked" ? 1 : 0; });
      return [total / TRIES, docked];
    });
    const order = results.map((_, i) => i).sort((a, b) => results[b][0] - results[a][0]);
    const [best, champDocked] = results[order[0]];
    const avg = results.reduce((a, x) => a + x[0], 0) / results.length;
    const allDocked = results.reduce((a, x) => a + x[1], 0);
    const champion = this.pop[order[0]].slice();
    // survivors (the elite) and the children of the top third
    const ranked = order.map((i) => this.pop[i]);
    const elite = Math.max(2, Math.floor(ranked.length / 10)), parents = ranked.slice(0, Math.max(4, Math.floor(ranked.length / 3)));
    const pick = () => { const a = Math.floor(this.r() * parents.length), b = Math.floor(this.r() * parents.length), c = Math.floor(this.r() * parents.length); return Math.min(a, b, c); };
    const next = ranked.slice(0, elite);
    while (next.length < ranked.length) {
      const mom = parents[pick()], dad = this.r() < 0.5 ? parents[pick()] : null;
      next.push(child(mom, dad, this.rate, this.amount, this.r));
    }
    this.pop = next; this.gen++; this.attempts += results.length * TRIES;
    const pct = 100 * allDocked / (results.length * TRIES);
    this.history.push([this.gen, level, best, avg, champDocked, pct]);
    const milestones = [];
    if (this.gen === 1) milestones.push("Generation 1: no idea what it's doing");
    if (allDocked && this.firstDock === null) { this.firstDock = this.gen; milestones.push("First docking ever!"); }
    this.streak = champDocked === TRIES ? this.streak + 1 : 0;
    if (this.streak >= 3) {
      this.streak = 0;
      this.masters[level] = champion;
      if (level < C.levels.length - 1) { this.level = level + 1; this.levelUps.push([this.gen, level + 1]); milestones.push("Mastered level " + (level + 1) + ": " + C.levels[level].name); }
      else if (!this.mastered) { this.mastered = true; milestones.push("Mastered every level!"); }
    }
    return { gen: this.gen, level, best, avg, champDocked, pct, champion, start: starts[0], milestones };
  };

  const api = { C, TRIES, rng, randomStart, nose, tilt, lim, step, check, senses, think, fly, size, Evolution, finalScore, contactScores };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Dock = api;
})(this);
