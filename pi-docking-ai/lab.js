// The Docking AI page: the hero pilot, the training lab (evolution in a background worker) and racing the AI.
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const D = Dock, C = D.C;
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const RESULT = { docked: "✅ DOCKED!", bumped: "💥 Hit the port too hard (or crooked)", crashed: "💥 Crashed into the station", lost: "💫 Lost in space", timeout: "⏱️ Out of time" };
  const SHORT = { docked: "✅ Docked", bumped: "💥 Too hard", crashed: "💥 Crashed", lost: "💫 Lost", timeout: "⏱️ Out of time" };
  const SENSES = ["Left/right of port", "Below the port", "Sideways speed", "Up/down speed", "Tilt (sin)", "Tilt (cos)", "Spin", "Fuel"];
  const CONTROLS = ["Main thrusters", "Side thrusters", "Turn thrusters"];
  const fromPath = (p, level, t) => ({ x: p[0], y: p[1], a: p[2], vx: p[3], vy: p[4], w: p[5], f: p[6], sd: p[7], r: p[8], fuel: p[9], level, t });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  const rnd = D.rng((Date.now() >>> 0) || 7);

  // ---------------------------------------------------------------- sound effects (made with code, no sound files)
  const Sound = {
    ctx: null, on: false,
    start() {
      if (this.ctx) return;
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      const c = this.ctx, buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;     // white noise: the sound of gas rushing out
      this.noise = buf;
      this.master = c.createGain(); this.master.gain.value = 0.35; this.master.connect(c.destination);
      const loop = (type, freq, q) => { const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
        const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const gn = c.createGain(); gn.gain.value = 0;
        src.connect(f); f.connect(gn); gn.connect(this.master); src.start(); return gn; };
      this.hiss = loop("bandpass", 2200, 0.8); this.rumble = loop("lowpass", 180, 1);
    },
    thrust(main, small) { if (!this.ctx || !this.on) return; const t = this.ctx.currentTime;
      this.rumble.gain.setTargetAtTime(Math.min(1, main) * 0.9, t, 0.05); this.hiss.gain.setTargetAtTime(Math.min(1, small) * 0.25, t, 0.04); },
    quiet() { if (this.ctx) { const t = this.ctx.currentTime; this.rumble.gain.setTargetAtTime(0, t, 0.05); this.hiss.gain.setTargetAtTime(0, t, 0.05); } },
    tone(freq, len, type, vol, slide) {
      if (!this.ctx || !this.on) return;
      const c = this.ctx, t = c.currentTime, o = c.createOscillator(), gn = c.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
      gn.gain.setValueAtTime(vol || 0.3, t); gn.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(gn); gn.connect(this.master); o.start(t); o.stop(t + len + 0.05);
    },
    burst(len, freq, vol) {
      if (!this.ctx || !this.on) return;
      const c = this.ctx, t = c.currentTime, src = c.createBufferSource(), f = c.createBiquadFilter(), gn = c.createGain();
      src.buffer = this.noise; f.type = "lowpass"; f.frequency.value = freq; gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.001, t + len);
      src.connect(f); f.connect(gn); gn.connect(this.master); src.start(t); src.stop(t + len + 0.05);
    },
    beep() { this.tone(1046, 0.09, "square", 0.12); },
    chime() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, "triangle", 0.25), i * 120)); },
    ending(result) {
      this.quiet();
      if (result === "docked") { this.tone(90, 0.35, "sine", 0.6, 45); this.burst(0.08, 3000, 0.25); setTimeout(() => this.tone(140, 0.2, "triangle", 0.3, 70), 180); }
      else if (result === "crashed") { this.burst(0.7, 900, 0.8); this.tone(60, 0.6, "sawtooth", 0.25, 30); }
      else if (result === "bumped") { this.tone(110, 0.25, "square", 0.25, 55); this.burst(0.15, 1500, 0.4); }
    },
  };
  $("sound").onclick = () => {
    Sound.on = !Sound.on;
    if (Sound.on) { Sound.start(); if (Sound.ctx) Sound.ctx.resume(); Sound.beep(); } else Sound.quiet();
    $("sound").textContent = Sound.on ? "🔊 Sound on" : "🔇 Sound off"; $("sound").setAttribute("aria-pressed", Sound.on);
  };
  let camOn = store.get("dk-cam") !== "0";
  const showCam = () => { $("cam").textContent = camOn ? "🎥 Docking camera: on" : "🎥 Docking camera: off"; $("cam").setAttribute("aria-pressed", camOn); };
  $("cam").onclick = () => { camOn = !camOn; store.set("dk-cam", camOn ? "1" : "0"); showCam(); };
  showCam();

  // visible on screen? (no drawing when you can't see it)
  const seen = new Map();
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => seen.set(e.target, e.isIntersecting))) : null;
  const watchVis = (el) => { seen.set(el, !io); if (io) io.observe(el); };
  const visible = (el) => seen.get(el) && !document.hidden;

  // ---------------------------------------------------------------- the pre-trained pilots (trained with this same code)
  let CH = null;
  const champFor = (level) => {      // the pilot that mastered this level (or the nearest one)
    if (!CH) return null;
    for (let d = 0; d < 7; d++) for (const L of [level + d, level - d]) if (CH.levels[L]) return { w: CH.levels[L].w, H: CH.hidden, from: L };
    return null;
  };

  // ---------------------------------------------------------------- hero: a pilot that taught itself
  const heroCv = $("heroCv"), hero = DockScene(heroCv, (w) => w * 0.78);
  watchVis(heroCv);
  let heroRun = null, heroFrame = 0, heroEnd = 0, heroFx = 0, heroLevel = 4;
  function heroNext() {
    const c = champFor(heroLevel);
    if (!c) return;
    for (let i = 0; i < 40; i++) {
      const start = D.randomStart(heroLevel, rnd), f = D.fly(c.w, c.H, start, true);
      if (f.result === "docked" || i === 39) { heroRun = Object.assign(f, { level: heroLevel }); break; }
    }
    heroFrame = reduced ? heroRun.path.length - 1 : 0; heroEnd = 0; heroFx = 0; hero.clearParts();
    const p = heroRun.path[Math.floor(heroFrame)]; hero.aim([[p[0], p[1]]], true);
    $("heroLvl").textContent = "Level " + (heroLevel + 1) + ": " + C.levels[heroLevel].name;
  }
  function heroDraw(dt, time) {
    if (!heroRun || !visible(heroCv)) return;
    const n = heroRun.path.length, spd = 4, dtSim = dt / 1000 * spd;
    if (!reduced) heroFrame = Math.min(n - 1, heroFrame + dt / (C.dt * 1000) * spd);
    const i = Math.floor(heroFrame), s = fromPath(heroRun.path[i], heroRun.level, (i + 1) * C.dt), done = i >= n - 1;
    hero.aim([[s.x, s.y]]);
    hero.begin(dt);
    hero.scene(time, done && heroRun.result === "docked", s);
    hero.trail(heroRun.path.slice(0, i + 1), "rgba(34,211,238,.3)");
    if (!done) hero.exhaust(s, s.f, s.sd, s.r, dtSim);
    hero.parts(done ? dt / 1000 : dtSim);
    hero.capsule(s);
    if (done && !heroFx) heroFx = performance.now();
    if (done && heroRun.result === "docked") hero.capture(heroFx);
    hero.hud(["AI PILOT · LEVEL " + (heroRun.level + 1)], s, done ? RESULT[heroRun.result] : "");
    hero.end();
    if (done && !reduced) { heroEnd += dt; if (heroEnd > 3000) { heroLevel = [4, 3, 5, 2][(Math.floor(time) + 1) % 4]; heroNext(); } }
  }

  // ---------------------------------------------------------------- the lab: watch it learn
  const stageCv = $("stage"), stage = DockScene(stageCv, (w) => Math.max(300, Math.min(560, w * 0.56)));
  watchVis(stageCv);
  let mode = "watch", replay = null, frame = 0, playing = true, endAt = 0, endFx = false, latest = null, waitNext = 0;
  let worker = null, running = false, started = false, st = { gen: 0, level: 0, streak: 0, mastered: false, firstDock: null, attempts: 0, levelUps: [], hidden: 12, population: 60 };
  let hist = [], masters = {}, chartDirty = false, runs = [], runNo = 0, gps = 5;
  const settings = () => ({ hidden: +$("xHid").value, population: +$("xPop").value, amount: +$("xAmt").value, rate: 0.15, strict: $("xStrict").checked });

  function startTraining() {
    if (!worker) {
      try { worker = new Worker("worker.js"); } catch (e) { $("lvlNote").textContent = "❌ Your browser can't run the trainer here."; return; }
      worker.onmessage = onWorker;
      worker.postMessage({ type: "speed", gps });
    }
    const s = settings();
    hist = []; masters = {}; replay = null; latest = null; chartDirty = true; started = true; running = true;
    $("feed").innerHTML = ""; stage.clearParts();
    runs.forEach((r) => { r.current = false; });
    runs.unshift({ n: ++runNo, s, firstDock: null, level: 0, gens: 0, current: true, mastered: false });
    if (runs.length > 8) runs.pop();
    worker.postMessage({ type: "start", opts: Object.assign({ seed: (Math.random() * 4294967295) >>> 0 }, s) });
    showRun();
  }
  function showRun() {
    $("run").textContent = running ? "⏸️ Pause training" : st.mastered ? "🏆 Mastered!" : started ? "▶️ Resume training" : "▶️ Start training";
    $("run").disabled = st.mastered;
    $("trainState").textContent = st.mastered ? "🏆 Every level mastered" : running ? "● Training" : started ? "⏸ Paused" : "Ready";
    $("trainState").className = "pill" + (running ? "" : " off");
  }
  $("run").onclick = () => {
    if (!started) { startTraining(); return; }
    running = !running; worker.postMessage({ type: "run", on: running }); showRun();
  };
  $("restart").onclick = () => { startTraining(); $("stage").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" }); };
  document.querySelectorAll("#gpsBtns button").forEach((b) => b.addEventListener("click", () => {
    gps = +b.dataset.gps;
    document.querySelectorAll("#gpsBtns button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    if (worker) worker.postMessage({ type: "speed", gps });
  }));
  document.addEventListener("visibilitychange", () => { if (worker && running) worker.postMessage({ type: "run", on: !document.hidden }); });

  function onWorker(e) {
    const m = e.data;
    if (m.type === "reset") { st = m.state; renderStats(); return; }
    if (m.type !== "gens") return;
    st = m.state;
    const run = runs.find((r) => r.current);
    m.batch.forEach((b) => {
      hist.push([b.gen, b.best, b.avg, b.level, b.champDocked]);
      if (b.master) masters[b.master[0]] = b.master[1];
      b.milestones.forEach((t) => addFeed(b.gen, t));
      latest = b;
    });
    if (hist.length > 4000) hist = hist.filter((_, i) => i % 2 === 0 || i > hist.length - 200);
    if (run) { run.firstDock = st.firstDock; run.level = st.level; run.gens = st.gen; run.mastered = st.mastered; }
    if (st.mastered && running) { running = false; addFeed(st.gen, "🏆 It can fly every level. Race it below!"); }
    chartDirty = true;
    renderStats(); showRun(); renderRuns();
    if (!replay) nextReplay();
  }
  function addFeed(gen, text) {
    const li = document.createElement("li");
    const big = /First docking|Mastered/.test(text);
    if (big) { li.className = "big"; Sound.chime(); }
    li.innerHTML = "<span>Gen " + fmt(gen) + "</span>";
    li.appendChild(document.createTextNode((big ? "🎉 " : "") + text));
    $("feed").prepend(li);
    while ($("feed").children.length > 30) $("feed").lastChild.remove();
  }
  function renderStats() {
    $("gen").textContent = fmt(st.gen);
    $("lvlNum").textContent = (st.level + 1) + " of " + C.levels.length;
    $("lvlName").textContent = C.levels[st.level].name;
    $("lvlBar").innerHTML = C.levels.map((L, i) => `<span class="${i < st.level || st.mastered ? "done" : i === st.level ? "now" : ""}" title="Level ${i + 1}: ${L.name}"></span>`).join("");
    $("lvlNote").textContent = st.mastered ? "🏆 It mastered every level." : st.streak ? `Perfect generations in a row: ${st.streak} of 3 to level up` : "It moves up a level after 3 perfect generations in a row";
    const last = hist[hist.length - 1];
    $("best").textContent = last ? last[1].toFixed(1) : "–";
    $("champ").textContent = last ? last[4] + " of " + D.TRIES : "–";
    $("first").textContent = st.firstDock ? "Gen " + fmt(st.firstDock) : "Not yet";
    $("tries").textContent = fmt(st.attempts);
    $("bsize").textContent = D.size(st.hidden) + " numbers (" + st.hidden + " neurons)";
  }
  function renderRuns() {
    $("runs").innerHTML = runs.map((r) => `<tr class="${r.current ? "cur" : ""}"><td>${r.n}</td><td>${r.s.hidden}</td><td>${r.s.population}</td><td>${r.s.amount}</td><td>${r.s.strict ? "Only perfect" : "Breadcrumbs"}</td>` +
      `<td>${r.firstDock ? "gen " + fmt(r.firstDock) : "–"}</td><td>${r.mastered ? "🏆 all 7" : r.level + 1}</td><td>${fmt(r.gens)}</td></tr>`).join("");
  }

  function nextReplay() {
    if (!latest) return;
    const b = latest, H = st.hidden, f = D.fly(b.champion, H, b.start, true);
    replay = Object.assign(f, { gen: b.gen, level: b.level, w: b.champion, H });
    frame = 0; playing = true; endFx = false; waitNext = 0; stage.clearParts();
    stage.aim([[replay.path[0][0], replay.path[0][1]]], true);
    drawBrain(replay.w, H);
  }
  function watchFrame(dt, time) {
    stage.begin(dt);
    if (!replay) {
      stage.scene(time, false, null);
      stage.message(started ? "Generation 1 is getting ready…" : "Press ▶️ Start training to begin.");
      stage.end(); return;
    }
    const n = replay.path.length, spd = +$("replaySpd").value, dtSim = playing ? dt / 1000 * spd : 0;
    if (playing) frame = Math.min(n - 1, frame + dt / (C.dt * 1000) * spd);
    const i = Math.floor(frame), s = fromPath(replay.path[i], replay.level, (i + 1) * C.dt), done = i >= n - 1;
    stage.aim([[s.x, s.y]]);
    stage.scene(time, done && replay.result === "docked", s);
    stage.trail(replay.path.slice(0, i + 1), "rgba(34,211,238,.3)");
    if (playing && !done) stage.exhaust(s, s.f, s.sd, s.r, dtSim);
    stage.parts(Math.max(dtSim, done ? dt / 1000 : 0));
    stage.capsule(s);
    if (done && replay.result === "docked") stage.capture(endAt);
    stage.hud([`GEN ${fmt(replay.gen)} CHAMPION · LEVEL ${replay.level + 1}`], s, done ? RESULT[replay.result] : "", { cam: camOn });
    if (camOn) stage.dockCam(s);
    stage.end();
    updateBrain(s);
    if (playing && !done) Sound.thrust(Math.max(0, s.f), Math.abs(s.sd) + Math.abs(s.r) + Math.max(0, -s.f)); else Sound.quiet();
    if (done && !endFx) {
      endFx = true; endAt = performance.now(); Sound.ending(replay.result);
      if (replay.result === "crashed" || replay.result === "bumped") { const [nx, ny] = D.nose(s); stage.sparks(nx, ny, replay.result === "crashed" ? 60 : 25); stage.shake(replay.result === "crashed" ? 0.6 : 0.3); }
    }
    if (done) { waitNext += dt; if (waitNext > 2200) nextReplay(); }   // then the newest champion
  }
  $("replayAgain").onclick = () => { if (replay) { frame = 0; playing = true; endFx = false; waitNext = 0; stage.clearParts(); } };

  // ---------------------------------------------------------------- the brain picture
  let brainW = null, brainH = 12;
  function drawBrain(w, Hn) {
    brainW = w; brainH = Hn;
    const Wd = 640, Ht = Math.max(300, Hn * 24 + 30), xi = 175, xh = 345, xo = 480;
    const yi = (i) => 20 + i * (Ht - 40) / (C.inputs - 1), yh = (j) => 20 + j * (Ht - 40) / Math.max(1, Hn - 1), yo = (o) => Ht / 2 + (o - 1) * 60;
    let s = `<svg viewBox="0 0 ${Wd} ${Ht}" role="img" aria-label="The champion's neural network: 8 senses, ${Hn} hidden neurons and 3 thrusters">`;
    const line = (x1, y1, x2, y2, wt, id) => `<line id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${wt > 0 ? "#3b9cf0" : "#e8743a"}" stroke-width="${Math.min(4, 0.3 + Math.abs(wt) * 1.2).toFixed(2)}" stroke-opacity="0.25"/>`;
    let k = 0;
    for (let j = 0; j < Hn; j++) { for (let i = 0; i < C.inputs; i++) s += line(xi, yi(i), xh, yh(j), w[k + i], `l1_${j}_${i}`); k += C.inputs + 1; }
    for (let o = 0; o < C.outputs; o++) { for (let j = 0; j < Hn; j++) s += line(xh, yh(j), xo, yo(o), w[k + j], `l2_${o}_${j}`); k += Hn + 1; }
    for (let i = 0; i < C.inputs; i++) s += `<text x="${xi - 12}" y="${yi(i) + 5}" text-anchor="end">${SENSES[i]}</text><circle id="ni${i}" cx="${xi}" cy="${yi(i)}" r="7" fill="#1e293b" stroke="#334155"/>`;
    for (let j = 0; j < Hn; j++) s += `<circle id="nh${j}" cx="${xh}" cy="${yh(j)}" r="7" fill="#1e293b" stroke="#334155"/>`;
    for (let o = 0; o < C.outputs; o++) s += `<circle id="no${o}" cx="${xo}" cy="${yo(o)}" r="9" fill="#1e293b" stroke="#334155"/><text x="${xo + 16}" y="${yo(o) - 2}">${CONTROLS[o]}</text><text id="nv${o}" class="v" x="${xo + 16}" y="${yo(o) + 17}">off</text>`;
    $("brain").innerHTML = s + "</svg>";
  }
  const glow = (v) => { const a = Math.min(1, Math.abs(v)); return v >= 0 ? `rgba(59,156,240,${0.15 + a * 0.85})` : `rgba(232,116,58,${0.15 + a * 0.85})`; };
  let brainTick = 0;
  function updateBrain(s) {
    if (!brainW || (brainTick++ & 1) || !visible($("brain"))) return;
    const inp = D.senses(s), { hid, out } = D.think(brainW, brainH, inp), at = (id) => document.getElementById(id);
    inp.forEach((v, i) => { const e = at("ni" + i); if (e) e.setAttribute("fill", glow(v)); });
    hid.forEach((v, j) => { const e = at("nh" + j); if (e) e.setAttribute("fill", glow(v)); });
    out.forEach((v, o) => { const e = at("no" + o); if (e) e.setAttribute("fill", glow(v)); const t = at("nv" + o); if (t) t.textContent = Math.abs(v) < 0.05 ? "off" : (v > 0 ? "+" : "") + Math.round(v * 100) + "%"; });
    let k = 0;
    for (let j = 0; j < brainH; j++) { for (let i = 0; i < C.inputs; i++) { const e = at(`l1_${j}_${i}`); if (e) e.setAttribute("stroke-opacity", Math.min(0.9, 0.08 + Math.abs(brainW[k + i] * inp[i]) * 0.5).toFixed(2)); } k += C.inputs + 1; }
    for (let o = 0; o < C.outputs; o++) { for (let j = 0; j < brainH; j++) { const e = at(`l2_${o}_${j}`); if (e) e.setAttribute("stroke-opacity", Math.min(0.9, 0.08 + Math.abs(brainW[k + j] * hid[j]) * 0.4).toFixed(2)); } k += brainH + 1; }
  }
  watchVis($("brain"));

  // ---------------------------------------------------------------- the score chart
  function drawChart() {
    chartDirty = false;
    const svg = $("chart"), W = Math.max(280, svg.clientWidth || 600), H = 230, L = 34, R = 10, T = 12, B = 26;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    if (!hist.length) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" class="ax">The scores show up here once it starts training.</text>`; return; }
    const g0 = hist[0][0], g1 = Math.max(g0 + 10, hist[hist.length - 1][0]), yMax = 140;
    const X = (gen) => L + (gen - g0) / (g1 - g0) * (W - L - R), Y = (v) => T + (1 - Math.min(v, yMax) / yMax) * (H - T - B);
    let s = "";
    [0, 35, 70, 100, 130].forEach((v) => { s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="grid${v === 100 ? " dock" : ""}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" class="ax">${v}</text>`; });
    s += `<text x="${W - R - 4}" y="${Y(100) - 5}" text-anchor="end" class="ax good">docked ↑</text>`;
    st.levelUps.forEach(([gen, lv]) => { const x = X(gen); s += `<line x1="${x}" x2="${x}" y1="${T}" y2="${H - B}" class="lvl"/><text x="${x + 3}" y="${T + 10}" class="ax">L${lv + 1}</text>`; });
    const every = Math.max(1, Math.ceil(hist.length / (W - L - R)));
    const pts = (k) => hist.filter((_, i) => i % every === 0 || i === hist.length - 1).map((h) => X(h[0]).toFixed(1) + "," + Y(h[k]).toFixed(1)).join(" ");
    s += `<polyline points="${pts(2)}" class="avg"/><polyline points="${pts(1)}" class="bestl"/>`;
    s += `<text x="${L}" y="${H - 6}" class="ax">Gen ${fmt(g0)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end" class="ax">Gen ${fmt(g1)}</text>`;
    svg.innerHTML = s;
  }
  setInterval(() => { if (chartDirty && visible($("chart"))) drawChart(); }, 300);
  watchVis($("chart"));
  window.addEventListener("resize", () => { chartDirty = true; hero.resize(); stage.resize(); });

  // ---------------------------------------------------------------- 🎮 race the AI
  let race = null, beepAt = 0;
  const keys = new Set();
  const KEYMAP = { ArrowUp: "fwd", ArrowDown: "rev", ArrowLeft: "turnL", ArrowRight: "turnR", a: "side-", A: "side-", d: "side+", D: "side+" };
  window.addEventListener("keydown", (e) => {
    if (mode !== "race" || !KEYMAP[e.key] || (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))) return;
    keys.add(KEYMAP[e.key]); if (race && !race.result) e.preventDefault();
  });
  window.addEventListener("keyup", (e) => { if (KEYMAP[e.key]) keys.delete(KEYMAP[e.key]); });
  window.addEventListener("blur", () => keys.clear());
  document.querySelectorAll("#pad button").forEach((b) => {
    b.addEventListener("pointerdown", (e) => { keys.add(b.dataset.k); b.classList.add("held"); e.preventDefault(); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, () => { keys.delete(b.dataset.k); b.classList.remove("held"); }));
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  });
  $("raceLevel").innerHTML = C.levels.map((L, i) => `<option value="${i}">Level ${i + 1}: ${L.name}</option>`).join("");
  $("raceLevel").value = "1";
  $("raceGo").onclick = () => {
    const level = +$("raceLevel").value, mine = masters[level];
    const ai = mine ? { w: mine, H: st.hidden, who: "your AI from the lab" } : champFor(level) && Object.assign(champFor(level), { who: "a pre-trained AI" });
    if (!ai) { $("raceResult").textContent = "The AI pilots are still loading…"; return; }
    const start = D.randomStart(level, rnd), f = D.fly(ai.w, ai.H, start, true);
    const me = Object.assign({}, start, { fuel: 100, t: 0 }), [nx, ny] = D.nose(me);
    race = { level, ai: f, who: ai.who, me, steps: 0, acc: 0, result: null, trail: [], d0: Math.max(1, Math.hypot(nx, ny)), dmin: Math.hypot(nx, ny), fired: [0, 0, 0], endAt: 0 };
    stage.clearParts(); stage.aim([[me.x, me.y]], true); keys.clear();
    $("raceResult").innerHTML = `Go! You're racing <b>${ai.who}</b>. Dock before it does. 🚀`;
    if (document.activeElement) document.activeElement.blur();
  };
  function raceFrame(dt, time) {
    stage.begin(dt);
    if (!race) { stage.scene(time, false, null); stage.message("Pick a level and press 🚀 Start race."); stage.end(); return; }
    const r = race, ai = r.ai.path, sim = dt / 1000 * +$("raceSpd").value;
    if (!r.result) {
      r.acc += sim;
      while (r.acc >= C.dt && !r.result) {
        r.acc -= C.dt;
        const f = (keys.has("fwd") ? 1 : 0) - (keys.has("rev") ? 1 : 0), sd = (keys.has("side+") ? 1 : 0) - (keys.has("side-") ? 1 : 0), tr = (keys.has("turnL") ? 1 : 0) - (keys.has("turnR") ? 1 : 0);
        r.fired = D.step(r.me, f, sd, tr); r.steps++;
        const [nx, ny] = D.nose(r.me); r.dmin = Math.min(r.dmin, Math.hypot(nx, ny));
        r.trail.push([r.me.x, r.me.y]);
        r.result = D.check(r.me);
      }
      if (r.result) finishRace();
    }
    const ai_i = Math.min(ai.length - 1, Math.max(0, r.steps - 1)), aiS = fromPath(ai[ai_i], r.level, (ai_i + 1) * C.dt);
    stage.aim([[r.me.x, r.me.y], [aiS.x, aiS.y]]);
    stage.scene(time, r.result === "docked" || (ai_i >= ai.length - 1 && r.ai.result === "docked"), r.me);
    stage.trail(ai.slice(0, ai_i + 1), "rgba(103,232,249,.22)"); stage.trail(r.trail, "rgba(255,255,255,.35)");
    if (!r.result) stage.exhaust(r.me, r.fired[0], r.fired[1], r.fired[2], sim);
    stage.parts(Math.max(sim, dt / 1000));
    stage.capsule(aiS, { ghost: true, alpha: 0.5 });
    stage.capsule(r.me);
    if (r.result === "docked") stage.capture(r.endAt);
    const aiDone = ai_i >= ai.length - 1 ? "  (AI: " + SHORT[r.ai.result] + ")" : "";
    stage.hud(["YOU vs AI" + aiDone, `LEVEL ${r.level + 1}: ${C.levels[r.level].name}`], r.me, r.result ? (r.youWin ? "🏆 You beat the AI!" : RESULT[r.result]) : "", { cam: camOn });
    if (camOn) stage.dockCam(r.me);
    stage.end();
    if (!r.result) {
      Sound.thrust(Math.max(0, r.fired[0]), Math.abs(r.fired[1]) + Math.abs(r.fired[2]) + Math.max(0, -r.fired[0]));
      const [nx, ny] = D.nose(r.me), L = D.lim(r.me);     // a warning beep: close to the port and coming in too fast
      if (Math.hypot(nx, ny) < 8 && r.me.vy > L.speed * 1.3 && performance.now() - beepAt > 400) { beepAt = performance.now(); Sound.beep(); }
    }
  }
  function finishRace() {
    const r = race, you = D.finalScore(r.me, r.result, r.d0, r.dmin);
    r.you = you; r.youWin = you > r.ai.score; r.endAt = performance.now();
    Sound.ending(r.result);
    if (r.result === "crashed" || r.result === "bumped") { const [nx, ny] = D.nose(r.me); stage.sparks(nx, ny, r.result === "crashed" ? 60 : 25); stage.shake(r.result === "crashed" ? 0.6 : 0.3); }
    const key = "dk-best-" + r.level, prev = +(store.get(key) || 0), pb = you > prev;
    if (pb) store.set(key, you.toFixed(1));
    $("raceResult").innerHTML = `<b>You:</b> ${RESULT[r.result]} · score <b>${you.toFixed(1)}</b> · ${r.me.t.toFixed(1)} s · ${Math.round(r.me.fuel)}% fuel left<br>` +
      `<b>AI:</b> ${RESULT[r.ai.result]} · score <b>${r.ai.score.toFixed(1)}</b> · ${r.ai.time.toFixed(1)} s<br>` +
      (r.youWin ? "🏆 <b>You win!</b> Try a harder level?" : Math.abs(you - r.ai.score) < 0.05 ? "A tie!" : "🤖 <b>The AI wins.</b> Try again!") +
      (pb ? ` <span class="pb">⭐ New personal best on level ${r.level + 1}!</span>` : prev ? ` <span class="muted">Your best on this level: ${prev.toFixed(1)}</span>` : "");
  }

  // ---------------------------------------------------------------- modes and the animation loop
  function setMode(m) {
    mode = m; keys.clear(); Sound.quiet(); stage.clearParts();
    document.querySelectorAll("#modeBtns button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === m));
    $("watchBar").hidden = m !== "watch"; $("raceBar").hidden = m !== "race";
    $("pad").hidden = !(m === "race" && matchMedia("(pointer: coarse)").matches);
  }
  document.querySelectorAll("#modeBtns button").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  $("raceLink").addEventListener("click", () => setMode("race"));

  let lastT = 0, clock = 0;
  function loop(t) {
    const dt = Math.min(100, lastT ? t - lastT : 16); lastT = t; clock += dt / 1000;
    heroDraw(dt, clock);
    if (visible(stageCv)) (mode === "watch" ? watchFrame : raceFrame)(dt, clock);
    else Sound.quiet();
    requestAnimationFrame(loop);
  }

  // start training the first time the lab comes into view
  if (io) new IntersectionObserver((es, obs) => { if (es.some((e) => e.isIntersecting)) { obs.disconnect(); if (!started) startTraining(); } }, { threshold: 0.3 }).observe(stageCv);
  renderStats(); renderRuns(); drawChart(); showRun(); setMode("watch");
  fetch("champs.json").then((r) => r.json()).then((d) => { CH = d; heroNext(); }).catch(() => {});
  requestAnimationFrame(loop);
})();
