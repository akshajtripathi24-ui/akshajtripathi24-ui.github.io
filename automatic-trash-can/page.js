// The trash can page: the hero, the simulator, the bug chart, the code views and the wiring.
(function () {
  "use strict";
  const S = window.TrashSim, CODE = window.TRASH_CODE;
  const $ = (id) => document.getElementById(id);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const GH = "https://github.com/akshajtripathi24-ui/akshajtripathi24-ui.github.io";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const setText = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  const setHTML = (e, s) => { if (e._h !== s) { e.innerHTML = s; e._h = s; } };
  const f32 = Math.fround;
  const secs = (us) => (us / 1e6).toFixed(3) + " s";

  // ---------------------------------------------------------------- code views
  const TOKENS = /(\/\/.*$)|(#include\s*<[^>]*>)|(\b(?:void|int|long|unsigned|const|if|else|return)\b)|(\b(?:Servo|HIGH|LOW|OUTPUT|INPUT)\b)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*(?=\())/g;
  function hl(line) {
    let out = "", last = 0;
    line.replace(TOKENS, (m, c, inc, k, ty, n, f, i) => {
      out += esc(line.slice(last, i)) + `<span class="${c ? "c" : inc ? "s" : k ? "k" : ty ? "ty" : n ? "n" : "f"}">${esc(m)}</span>`;
      last = i + m.length;
      return m;
    });
    return out + esc(line.slice(last));
  }
  const LINES = {};
  const srcLines = (id) => LINES[id] || (LINES[id] = CODE[id].replace(/\n$/, "").split("\n"));
  function renderCode(ol, id) {
    ol.innerHTML = srcLines(id).map((ln, i) => `<li data-n="${i + 1}"><span class="ln">${i + 1}</span><code>${hl(ln) || " "}</code></li>`).join("");
    if (id !== "upgrade") ol.children[17].classList.add(id === "original" ? "bugline" : "fixline");
  }
  // scroll a code box so a line shows, without moving the page
  function showLine(box, li, center) {
    if (!li) return;
    const top = li.offsetTop, h = li.offsetHeight, v = box.scrollTop, H = box.clientHeight;
    if (center || top < v + 6 || top + h > v + H - 6) box.scrollTop = Math.max(0, top - H / 2 + h / 2);
  }

  // ---------------------------------------------------------------- the picture (a side view)
  const X0 = 334, PX = 8.4, BEAM = 251, AWAY = 31;   // sensor face, pixels per cm, beam height, "nothing there"
  const hx = (d) => X0 + Math.min(d, AWAY + 0.6) * PX;
  function Scene(host, opt) {
    const p = opt.id;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 640 380"); svg.setAttribute("aria-hidden", "true");
    let grid = "";
    for (let x = 0; x <= 640; x += 40) grid += `<line x1="${x}" y1="0" x2="${x}" y2="380"/>`;
    for (let y = 0; y <= 380; y += 40) grid += `<line x1="0" y1="${y}" x2="640" y2="${y}"/>`;
    let ruler = "";
    for (let c = 0; c <= 30; c += 5) ruler += `<line x1="${X0 + c * PX}" y1="340" x2="${X0 + c * PX}" y2="349" stroke="#2b5d85" stroke-width="2"/><text x="${X0 + c * PX}" y="364" text-anchor="middle">${c}</text>`;
    svg.innerHTML = `
      <defs>
        <pattern id="${p}-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#fb7185" stroke-width="2" opacity=".55"/></pattern>
        <linearGradient id="${p}-card" x1="0" x2="1"><stop offset="0" stop-color="#b8875a"/><stop offset="1" stop-color="#946639"/></linearGradient>
        <linearGradient id="${p}-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f7"/><stop offset="1" stop-color="#8b9bb0"/></linearGradient>
      </defs>
      <g stroke="#0c1a2e">${grid}</g>
      <line x1="0" y1="340" x2="640" y2="340" stroke="#1d4a6b" stroke-width="2"/>
      <path d="M314 276 V334 H98" fill="none" stroke="#22c55e" stroke-width="2.5" class="swire"/>
      <path d="M114 242 V326 H98" fill="none" stroke="#fb923c" stroke-width="2.5"/>
      <rect x="14" y="310" width="84" height="30" rx="4" fill="#0e7490" stroke="#67e8f9"/>
      <text x="56" y="330" text-anchor="middle" font-size="12" font-weight="800" fill="#ecfeff">UNO</text>
      <rect x="${X0}" y="214" width="${5.05 * PX}" height="74" fill="rgba(74,222,128,.13)" stroke="#4ade80" stroke-dasharray="3 3" stroke-opacity=".7"/>
      <rect x="${X0}" y="214" width="${2 * PX}" height="74" fill="url(#${p}-hatch)"/>
      <text x="${X0 + 2.5 * PX}" y="208" text-anchor="middle" font-size="10" font-weight="800" fill="#4ade80" letter-spacing="1">OPENS</text>
      <g font-size="11" fill="#5d7a99" font-weight="600">${ruler}<text x="${X0 + 30 * PX + 14}" y="364">cm</text></g>
      <circle cx="176" cy="192" r="7" fill="#e2e8f0"/><circle cx="196" cy="193" r="6" fill="#cbd5e1"/><circle cx="244" cy="192" r="7" fill="#e5e7eb"/>
      <rect x="130" y="196" width="180" height="144" fill="url(#${p}-card)" stroke="#6b4a2b" stroke-width="2"/>
      <path d="M130 206 H310 M134 318 H306" stroke="#6b4a2b" stroke-opacity=".45" stroke-width="2"/>
      <rect x="196" y="236" width="48" height="48" rx="8" fill="none" stroke="#6b4a2b" stroke-opacity=".5" stroke-width="2.5"/>
      <path d="M210 248 h20 M213 248 l2 26 h10 l2 -26 M216 244 h8" fill="none" stroke="#6b4a2b" stroke-opacity=".55" stroke-width="2.5"/>
      <rect x="100" y="198" width="28" height="44" rx="3" fill="#2563eb" stroke="#93c5fd"/>
      <g class="horn"><rect x="111" y="210" width="6" height="22" rx="3" fill="#f8fafc"/><circle cx="114" cy="210" r="5" fill="#f8fafc" stroke="#94a3b8"/></g>
      <text class="slbl" x="94" y="226" text-anchor="end" font-size="14" font-weight="800" fill="#22d3ee">0°</text>
      <text x="94" y="242" text-anchor="end" font-size="9" font-weight="700" fill="#5d7a99">SERVO</text>
      <g class="lid"><rect x="124" y="184" width="192" height="12" rx="3" fill="#c39566" stroke="#6b4a2b" stroke-width="2"/><rect x="292" y="179" width="18" height="6" rx="2" fill="#7a5230"/></g>
      <rect x="310" y="226" width="8" height="50" fill="#1d4ed8" stroke="#93c5fd"/>
      <rect x="318" y="232" width="16" height="16" rx="2" fill="url(#${p}-steel)" stroke="#64748b"/>
      <rect x="318" y="254" width="16" height="16" rx="2" fill="url(#${p}-steel)" stroke="#64748b"/>
      <text x="322" y="221" text-anchor="middle" font-size="10" font-weight="800" fill="#93c5fd">HC-SR04</text>
      <g class="unplug" style="display:none"><circle cx="314" cy="306" r="11" fill="#1a0610" stroke="#fb7185" stroke-width="2"/><path d="M309 301 l10 10 M319 301 l-10 10" stroke="#fb7185" stroke-width="3"/><text x="298" y="310" text-anchor="end" font-size="12" font-weight="800" fill="#fb7185">unplugged</text></g>
      <g class="ping"></g>
      <g class="dim"><line x1="${X0}" y1="302" x2="${X0}" y2="302" stroke="#e2e8f0" stroke-width="1.5"/><line class="t1" x1="${X0}" y1="296" x2="${X0}" y2="308" stroke="#e2e8f0"/><line class="t2" x1="${X0}" y1="296" x2="${X0}" y2="308" stroke="#e2e8f0"/><text y="324" text-anchor="middle" font-size="13" font-weight="800" fill="#e2e8f0"></text></g>
      <g class="hand"><rect x="-8" y="-34" width="58" height="68" fill="transparent"/><text x="-5" y="16" font-size="44">✋</text></g>`;
    svg.style.fontFamily = "JetBrains Mono, ui-monospace, monospace";
    host.appendChild(svg);
    const q = (s) => svg.querySelector(s);
    const lid = q(".lid"), horn = q(".horn"), slbl = q(".slbl"), hand = q(".hand"), dim = q(".dim"), ping = q(".ping"), unplug = q(".unplug"), swire = q(".swire");
    const dline = dim.children[0], t2 = dim.querySelector(".t2"), dtext = dim.querySelector("text");
    const arcs = [0, 1, 2].map(() => { const a = document.createElementNS(NS, "path"); a.setAttribute("fill", "none"); a.setAttribute("stroke-width", "2.5"); ping.appendChild(a); return a; });
    if (opt.drag) {
      hand.classList.add("grab");
      let drag = false;
      const toCm = (e) => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const v = pt.matrixTransform(svg.getScreenCTM().inverse()); return (v.x - X0) / PX; };
      svg.addEventListener("pointerdown", (e) => { const d = toCm(e); if (d < 0) return; drag = true; svg.setPointerCapture(e.pointerId); opt.drag(d); e.preventDefault(); });
      svg.addEventListener("pointermove", (e) => { if (drag) opt.drag(toCm(e)); });
      svg.addEventListener("pointerup", () => { drag = false; });
      svg.addEventListener("pointercancel", () => { drag = false; });
    }
    let last = {};
    this.update = (st) => {
      const lidDeg = st.servo * 0.6;
      if (last.servo !== st.servo) {
        lid.setAttribute("transform", `rotate(${-lidDeg} 130 196)`);
        horn.setAttribute("transform", `rotate(${-st.servo} 114 210)`);
        setText(slbl, Math.round(st.servo) + "°");
      }
      if (last.d !== st.d) {
        const away = st.d === null, x = away ? hx(AWAY + 0.6) : hx(st.d);
        hand.setAttribute("transform", `translate(${x} ${BEAM})`);
        hand.style.opacity = away ? ".35" : "1";
        dim.style.display = away ? "none" : "";
        if (!away) {
          dline.setAttribute("x2", x); t2.setAttribute("x1", x); t2.setAttribute("x2", x);
          dtext.setAttribute("x", (X0 + x) / 2); dtext.textContent = st.d.toFixed(1) + " cm";
        }
      }
      if (last.unplugged !== st.unplugged) {
        unplug.style.display = st.unplugged ? "" : "none";
        swire.setAttribute("stroke-dasharray", st.unplugged ? "6 5" : "");
        swire.setAttribute("stroke", st.unplugged ? "#fb7185" : "#22c55e");
      }
      // the sound: out to the hand, then the echo back
      const pg = st.ping;
      arcs.forEach((a, k) => {
        if (!pg) { a.setAttribute("d", ""); return; }
        const far = pg.d === null ? 32 * PX : Math.max(4, pg.d * PX - 4);
        let x, back = false, op = 1;
        if (pg.d === null) { x = X0 + pg.q * far - k * 9; op = 1 - pg.q; }
        else if (pg.q < 0.5) x = X0 + pg.q * 2 * far - k * 9;
        else { back = true; x = X0 + (1 - (pg.q - 0.5) * 2) * far + k * 9; }
        if (x < X0 + 1) { a.setAttribute("d", ""); return; }
        a.setAttribute("d", back ? `M${x} ${BEAM - 13} q -8 13 0 26` : `M${x} ${BEAM - 13} q 8 13 0 26`);
        a.setAttribute("stroke", back ? "#4ade80" : "#22d3ee");
        a.setAttribute("opacity", String(Math.max(0, op * (1 - k * 0.28))));
      });
      last = { servo: st.servo, d: st.d, unplugged: st.unplugged };
    };
  }
  // A ping lasts about half a second on screen, whatever the speed (the real one takes under 40 ms).
  const PING_MS = 520;
  const pingState = (pg, t) => (pg && t - pg.t0 < PING_MS ? { d: pg.d, q: (t - pg.t0) / PING_MS } : null);

  // run something only while it's on screen
  function whenVisible(elm, start, stop) {
    if (!("IntersectionObserver" in window)) { start(); return; }
    new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? start() : stop()))).observe(elm);
  }

  // ---------------------------------------------------------------- the hero: the fixed code, with a hand that comes and goes
  (function hero() {
    const scene = new Scene($("heroScene"), { id: "h" }), chip = $("heroChip");
    if (reduce) { scene.update({ servo: 150, d: 3, unplugged: false }); chip.textContent = "✋ 3 cm → OPEN 150°"; chip.classList.add("open"); return; }
    const PERIOD = 11000;
    const handAt = (t) => {
      const ms = (t / 1000) % PERIOD;
      if (ms < 1200) return null;
      if (ms < 2000) return 24 - (ms - 1200) / 800 * 21;
      if (ms < 2700) return 3;
      if (ms < 3500) return 3 + (ms - 2700) / 800 * 21;
      return null;
    };
    const uno = new S.Uno("fixed", handAt, { record: false }), arm = new S.Arm(0);
    let now = 0, last = 0, raf = 0, pg = null;
    function tick(ts) {
      const dt = last ? Math.min(100, ts - last) : 0; last = ts;
      const from = now; now += dt * 1000;
      while (uno.next <= now) { const s = uno.step(); if (s.call === "pulseIn" && (!pg || ts - pg.t0 > PING_MS)) pg = { t0: ts, d: s.d === null ? null : s.d }; }
      for (let t = from; t < now; t += 5000) arm.move(uno.targetAt(Math.min(now, t + 5000), true), Math.min(5000, now - t) / 1000);
      const d = handAt(now);
      scene.update({ servo: arm.angle, d: d === null || d > AWAY ? null : Math.round(d * 2) / 2, unplugged: false, ping: pingState(pg, ts) });
      const c = uno.cur, target = uno.lastAngle;
      let txt = "CLOSED · WATCHING", open = false;
      if (c && c.call === "delay" && c.ms === 5000) { txt = `OPEN · CLOSING IN ${Math.max(0, (c.end - now) / 1e6).toFixed(1)} s`; open = true; }
      else if (c && c.call === "delay" && c.ms === 1000) txt = "PAUSE · THEN LOOK AGAIN";
      else if (target === 150) { txt = `✋ ${d === null ? "" : Math.round(d) + " cm "}→ OPEN 150°`; open = true; }
      else if (arm.angle > 1) txt = "CLOSING";
      setText(chip, txt); chip.classList.toggle("open", open);
      raf = requestAnimationFrame(tick);
    }
    whenVisible($("heroScene"), () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }, () => { cancelAnimationFrame(raf); raf = 0; });
  })();

  // ---------------------------------------------------------------- the simulator
  const NOTES = {
    original: "<b>⚠ Line 18</b> tells the lid to open at power-on. Watch it at 1⁄20×, or unplug the sensor.",
    fixed: "Only line 18 changed: the lid starts closed.",
    upgrade: "No delay(5000): it keeps looking, and closes 5 s after your hand is gone. Hold your hand there!",
  };
  const sim = { prog: "original", speed: 1, paused: false, unplug: false, hand: null, wave: -1, now: 0, started: false };
  const ui = { box: $("simBox"), ol: $("simCode"), state: $("sState"), clock: $("sClock"), opens: $("sOpens"), echo: $("oEcho"), math: $("oMath"),
    test: $("oTest"), servo: $("oServo"), events: $("events"), now: $("nowRun"), slider: $("hand"), handVal: $("handVal") };
  const live = document.createElement("p"); live.className = "sr"; live.setAttribute("aria-live", "polite"); $("sim").appendChild(live);
  const scene = new Scene($("simScene"), { id: "s", drag: (d) => setHand(d) });
  const handNow = (t) => (sim.unplug ? "unplugged" : t < sim.wave ? 3 : sim.hand);
  const handShown = () => (sim.now < sim.wave ? 3 : sim.hand);

  function setHand(d) {
    d = Math.max(2, Math.min(AWAY, Math.round(d * 2) / 2));
    sim.hand = d >= AWAY ? null : d; sim.wave = -1;
    ui.slider.value = String(d);
  }
  ui.slider.addEventListener("input", () => setHand(+ui.slider.value));
  document.querySelectorAll("[data-hand]").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.hand;
    if (k === "wave") { setHand(AWAY); sim.wave = sim.now + 700000; }
    else setHand(k === "hold" ? 4 : AWAY);
    if (sim.paused) togglePause();
  }));
  $("unplug").addEventListener("change", (e) => { sim.unplug = e.target.checked; });

  function powerOn() {
    sim.uno = new S.Uno(sim.prog, handNow, { record: false });
    sim.arm = new S.Arm(0); sim.now = 0; sim.opens = 0; sim.log = []; sim.pg = null; sim.started = false;
    sim.echo = sim.calc = sim.test = sim.wr = null; sim.lastSeen = 0; sim.prevAngle = null; sim.prevHand = false; sim.prevUnplugged = false; sim.line = 0;
    renderCode(ui.ol, sim.prog);
    log("power on: setup() runs once");
    run(); draw(performance.now());
  }
  function log(msg) {
    sim.log.unshift(`<li><b>${secs(sim.now === undefined ? 0 : sim.uno.t)}</b>${msg}</li>`);
    sim.log.length = Math.min(sim.log.length, 5);
    ui.events.innerHTML = sim.log.join("");
  }
  // what to show about each statement as it runs
  function seen(s) {
    if (s.call === "pulseIn") {
      sim.echo = s;
      if (s.unplugged && !sim.prevUnplugged) log(`line ${s.line}: no echo… pulseIn() waits 1 s, then gives 0`);
      sim.prevUnplugged = !!s.unplugged;
      if (!s.unplugged && (!sim.pg || performance.now() - sim.pg.t0 > PING_MS)) sim.pg = { t0: performance.now(), d: s.d };
    }
    if (s.cm !== undefined) sim.calc = s;
    if (s.dist2 !== undefined) {
      sim.test = s;
      if (s.test && !sim.prevHand) log(`line ${s.line}: dist2 = ${s.dist2} → a hand!`);
      sim.prevHand = s.test;
    }
    if (s.call === "millis" && s.line === 41) sim.lastSeen = s.value;
    if (s.call === "write") {
      sim.wr = s;
      if (s.angle !== sim.prevAngle) {
        const setup = !sim.started;
        if (s.angle === 150 && setup) log(`line ${s.line}: write(150) at power-on → <span style="color:#fb7185">OPEN?!</span>`);
        else if (s.angle === 150) { sim.opens++; log(`line ${s.line}: write(150) → the lid opens`); }
        else if (setup) log(`line ${s.line}: write(0) → it starts closed ✓`);
        else log(`line ${s.line}: write(0) → the lid closes`);
        sim.prevAngle = s.angle;
      }
    }
    if (s.loopStart) sim.started = true;
  }
  function run() { for (let n = 0; sim.uno.next <= sim.now && n < 20000; n++) seen(sim.uno.step()); }
  function moveArm(from, to) {
    for (let t = from; t < to; t += 5000) { const dt = Math.min(5000, to - t); sim.arm.move(sim.uno.targetAt(t + dt, true), dt / 1000); }
  }
  function stateOf() {
    const c = sim.uno.cur, target = sim.uno.lastAngle, a = sim.arm.angle;
    if (!sim.started) return ["POWERING ON", "boot"];
    if (c && c.call === "pulseIn" && c.unplugged) return ["NO ECHO · WAITING", "warn"];
    if (c && c.call === "delay" && c.ms === 5000) return [`OPEN · CLOSING IN ${((c.end - sim.now) / 1e6).toFixed(1)} s`, "open"];
    if (c && c.call === "delay" && c.ms === 1000) return [`PAUSE · LOOKING AGAIN IN ${((c.end - sim.now) / 1e6).toFixed(1)} s`, "pause"];
    if (target === 150 && a < 149) return ["OPENING", "moving"];
    if (target === 0 && a > 1) return ["CLOSING", "moving"];
    if (target === 150) {
      if (sim.prog === "upgrade") {
        if (sim.test && sim.test.test) return ["OPEN · YOUR HAND IS THERE", "open"];
        return [`OPEN · CLOSING IN ${Math.max(0, 5 - (sim.now / 1000 - sim.lastSeen) / 1000).toFixed(1)} s`, "open"];
      }
      return ["OPEN", "open"];
    }
    return ["CLOSED · WATCHING", ""];
  }
  function draw(ts) {
    const u = sim.uno, c = u.cur;
    scene.update({ servo: sim.arm.angle, d: handShown(), unplugged: sim.unplug, ping: pingState(sim.pg, ts) });
    const [st, cls] = stateOf();
    setText(ui.state, st); ui.state.className = "state " + cls;
    const cat = st.split(" ·")[0];
    if (live._c !== cat) { live._c = cat; live.textContent = "The lid: " + cat.toLowerCase(); }
    setText(ui.clock, secs(sim.now)); setText(ui.opens, String(sim.opens));
    setText(ui.handVal, sim.now < sim.wave ? "3.0 cm (wave)" : sim.hand === null ? "away" : sim.hand.toFixed(1) + " cm");
    const e = sim.echo;
    setHTML(ui.echo, !e ? "…" : e.unplugged ? `<span class="bad">no echo: gave up after 1 s → 0</span>` : `${e.value.toLocaleString("en-US")} µs${e.d === null ? " (nothing there)" : ""}`);
    const m = sim.calc;
    setHTML(ui.math, !m ? "…" : `${m.duration.toLocaleString("en-US")} × 0.034 ÷ 2 = ${f32(f32(f32(m.duration) * f32(0.034)) / 2).toFixed(3)} → <b>${m.cm} cm</b>`);
    const tt = sim.test;
    setHTML(ui.test, !tt ? "…" : `dist2 = ${tt.dist2} → ${tt.test ? '<span class="yes">true: a hand!</span>' : `<span class="no">false${tt.dist2 === 0 ? " (0 = no reading)" : ""}</span>`}`);
    const w = sim.wr;
    setHTML(ui.servo, !w ? "…" : `write(${w.angle}) → ${S.pulseUs(w.angle)} µs pulses · arm at ${Math.round(sim.arm.angle)}°`);
    // the running line
    if (c && c.line !== sim.line) {
      const old = ui.ol.querySelector(".cur"); if (old) old.classList.remove("cur");
      const li = ui.ol.children[c.line - 1]; if (li) { li.classList.add("cur"); showLine(ui.box, li); }
      sim.line = c.line;
    }
    if (c) {
      const src = (srcLines(sim.prog)[c.line - 1] || "").trim().replace(/\s*\/\/.*$/, "");
      const left = c.dur > 1000 ? ` · ${((c.end - sim.now) / 1e6).toFixed(c.dur >= 1e6 ? 1 : 3)} s left` : "";
      setHTML(ui.now, `<b>▶ line ${c.line}</b> ${esc(src)}${left}`);
    }
  }
  let raf = 0, lastTs = 0, onScreen = false;
  function tick(ts) {
    const dt = lastTs ? Math.min(100, ts - lastTs) : 0; lastTs = ts;
    if (!sim.paused) { const from = sim.now; sim.now += dt * 1000 * sim.speed; run(); moveArm(from, sim.now); }
    draw(ts);
    raf = onScreen ? requestAnimationFrame(tick) : 0;
  }
  function start() { onScreen = true; if (!sim.uno) powerOn(); if (!raf) { lastTs = 0; raf = requestAnimationFrame(tick); } }
  whenVisible($("sim"), start, () => { onScreen = false; });

  function setProg(id) {
    sim.prog = id;
    document.querySelectorAll("#progBtns [data-prog]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.prog === id)));
    $("pNote").innerHTML = NOTES[id];
    powerOn();
  }
  function setSpeed(v) {
    sim.speed = v;
    document.querySelectorAll("#speedBtns [data-speed]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.speed === v)));
  }
  function togglePause() {
    sim.paused = !sim.paused;
    const b = $("pauseBtn"); b.textContent = sim.paused ? "▶ Run" : "⏸ Pause"; b.setAttribute("aria-pressed", String(sim.paused));
    $("stepBtn").disabled = !sim.paused;
  }
  document.querySelectorAll("#progBtns [data-prog]").forEach((b) => b.addEventListener("click", () => setProg(b.dataset.prog)));
  document.querySelectorAll("#speedBtns [data-speed]").forEach((b) => b.addEventListener("click", () => setSpeed(+b.dataset.speed)));
  $("powerBtn").addEventListener("click", powerOn);
  $("pauseBtn").addEventListener("click", togglePause);
  $("stepBtn").addEventListener("click", () => {
    const from = sim.now; sim.now = Math.max(sim.now, sim.uno.next); moveArm(from, sim.now);
    seen(sim.uno.step()); draw(performance.now());
  });
  $("pNote").innerHTML = NOTES.original;
  renderCode(ui.ol, "original");

  // from the bug section
  const goSim = () => { $("try").scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); };
  $("slowBug").addEventListener("click", () => { $("unplug").checked = sim.unplug = false; setHand(AWAY); setSpeed(0.05); if (sim.paused) togglePause(); setProg("original"); goSim(); });
  $("unplugBug").addEventListener("click", () => { $("unplug").checked = sim.unplug = true; setHand(AWAY); setSpeed(1); if (sim.paused) togglePause(); setProg("original"); goSim(); });

  // ---------------------------------------------------------------- the bug chart
  function chart(mode) {
    const until = mode === "none" ? 200 : 1400, seg = [[0, mode === "none" ? null : "unplugged"]];
    const uo = S.run("original", seg, until + 50), uf = S.run("fixed", seg, until + 50);
    const o = S.armTrace(uo, until, 1), f = S.armTrace(uf, until, 1);
    const W = 600, H = 270, x0 = 50, x1 = 584, y0 = 20, y1 = 222;
    const X = (ms) => x0 + (ms / until) * (x1 - x0), Y = (deg) => y1 - (deg / 160) * (y1 - y0);
    const path = (tr) => "M" + tr.map(([ms, a]) => `${X(ms).toFixed(1)} ${Y(a).toFixed(1)}`).join(" L");
    let g = "";
    for (const d of [0, 50, 100, 150]) g += `<line x1="${x0}" y1="${Y(d)}" x2="${x1}" y2="${Y(d)}" stroke="#123049"/><text x="${x0 - 8}" y="${Y(d) + 4}" text-anchor="end">${d}°</text>`;
    const stepMs = mode === "none" ? 40 : 200;
    for (let ms = 0; ms <= until; ms += stepMs) g += `<text x="${X(ms)}" y="${y1 + 18}" text-anchor="middle">${ms}</text>`;
    const close = uo.events.find((e) => e[2] === "write" && e[3] === 0), closeMs = close[0] / 1000;
    const peak = Math.max(...o.map((p) => p[1])), peakAt = o.find((p) => p[1] === peak)[0];
    const right = X(closeMs) < (x0 + x1) / 2, big = peak >= 149;
    g += `<line x1="${X(closeMs)}" y1="${big ? y0 : y0 + 16}" x2="${X(closeMs)}" y2="${y1}" stroke="#fb7185" stroke-dasharray="4 4" opacity=".7"/>`;
    // Wide open (sensor unplugged): the labels go above and under the flat top, so they don't sit on each other.
    const loopY = big ? Y(peak) + 40 : y0 + 30;
    g += `<text x="${X(closeMs) + (right ? 6 : -6)}" y="${loopY}" fill="#fecdd3" text-anchor="${right ? "start" : "end"}">loop() says 0° at ${closeMs.toFixed(1)} ms</text>`;
    g += big ? `<text x="${X(peakAt) + 10}" y="${Y(peak) + 22}" fill="#fecdd3">line 18 says 150° at 0 ms</text>`
      : `<text x="${X(0) + 6}" y="${y0 + 10}" fill="#fecdd3">line 18 says 150° at 0 ms</text>`;
    g += `<path d="${path(f)}" fill="none" stroke="#4ade80" stroke-width="3"/>`;
    g += `<path d="${path(o)}" fill="none" stroke="#fb7185" stroke-width="3" stroke-linejoin="round"/>`;
    const topEnd = o.filter((p) => p[1] === peak).pop()[0];
    g += `<circle cx="${X(peakAt)}" cy="${Y(peak)}" r="4.5" fill="#fb7185"/>` + (big
      ? `<text x="${(X(peakAt) + X(topEnd)) / 2}" y="${Y(peak) - 9}" fill="#fb7185" font-weight="800" text-anchor="middle">150°: wide open</text>`
      : `<text x="${X(peakAt) + 9}" y="${Y(peak) - 8}" fill="#fb7185" font-weight="800">+${Math.round(peak)}°: a twitch</text>`);
    g += `<text x="${(x0 + x1) / 2}" y="${H - 6}" text-anchor="middle">milliseconds after power-on</text>`;
    $("chart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${mode === "none" ? `Nothing in front: the original's arm twitches to about ${Math.round(peak)}° and back within ${Math.round(closeMs * 2)} ms. The fixed one stays at 0°.` : "Sensor unplugged: the original's arm goes all the way to 150° and stays there for a second. The fixed one stays at 0°."}" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" fill="#8aa3bd">${g}</svg>`;
  }
  document.querySelectorAll("#chartBtns [data-chart]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("#chartBtns [data-chart]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    chart(b.dataset.chart);
  }));
  chart("none");

  // ---------------------------------------------------------------- the code section
  const COMMON = [
    [[1, 9], "The parts", "Line 1 loads the Servo library and line 4 makes the servo. Then the pins: Trig on 5, Echo on 6, the servo on 3."],
  ];
  const DIST = (a) => [[a, a + 8], "getDistance(): how far?", "Trig goes LOW for 2 µs, then HIGH for 10 µs: that's the ping. pulseIn() times how long Echo stays HIGH, which is the sound going there and back. × 0.034 turns µs into cm, and ÷ 2 because it went there and back."];
  const WALK = {
    original: COMMON.concat([
      [[11, 19], "setup(): once, at power-on", "Trig is an OUTPUT (it sends the ping) and Echo an INPUT (it hears the echo). Line 17 connects the servo, and line 18 sets where the lid starts. ⚠ Here it's 150°, which is open: the bug."],
      DIST(22),
      [[32, 34], "loop(): over and over", "Measure the distance, about 10 times a second."],
      [[37, 37], "A hand?", "More than 0 (0 means no reading) and less than 5 cm."],
      [[38, 42], "Open, wait, close", "150° opens the lid, delay(5000) keeps it open 5 seconds, write(0) closes it, then a 1 second pause."],
      [[43, 45], "Nothing there", "Keep the lid at 0°: closed."],
      [[47, 47], "A short wait", "0.1 s, then loop() starts again."],
    ]),
    upgrade: COMMON.concat([
      [[11, 12], "A memory", "lastSeen remembers when the sensor last saw a hand, in milliseconds since power-on."],
      [[14, 22], "setup()", "The same as the fixed version: the lid starts at 0°, closed."],
      DIST(25),
      [[35, 37], "loop(): measure", "The same as before, about 10 times a second."],
      [[39, 41], "A hand? Open, and remember when", "If a hand is closer than 5 cm: open to 150°, and save millis() in lastSeen. No delay(5000), so it keeps looking."],
      [[42, 44], "Close 5 s after the hand is gone", "millis() − lastSeen is how long since it last saw your hand. Over 5000 ms: close."],
      [[46, 46], "A short wait", "0.1 s, then again. The lid stays open as long as your hand is there."],
    ]),
  };
  WALK.fixed = WALK.original.map((w) => (w[0][0] === 11 ? [w[0], w[1], "Trig is an OUTPUT (it sends the ping) and Echo an INPUT (it hears the echo). Line 17 connects the servo, and line 18 starts the lid at 0°: closed. ✓ The fix."] : w));
  document.querySelectorAll("[data-code]").forEach((panel) => {
    const id = panel.dataset.code, file = S.PROGRAMS[id].file;
    panel.innerHTML = `<div class="tools"><button class="btn small" type="button" data-copy>📋 Copy the code</button>
      <a class="btn small" href="code/${file}/${file}.ino" download>⬇ ${file}.ino</a>
      <a class="btn small" href="${GH}/blob/main/automatic-trash-can/code/${file}/${file}.ino" target="_blank" rel="noopener">GitHub ↗</a></div>
      <div class="codewrap"><div class="codebox"><ol class="codev" aria-label="${file}.ino"></ol></div>
      <ul class="walk">${WALK[id].map(([[a, b], t, d], i) => `<li><button type="button" aria-pressed="false" data-i="${i}"><b><span>${a === b ? a : a + "–" + b}</span>${esc(t)}</b><p>${esc(d)}</p></button></li>`).join("")}</ul></div>`;
    const ol = panel.querySelector("ol"), box = panel.querySelector(".codebox");
    renderCode(ol, id);
    panel.querySelectorAll(".walk button").forEach((btn) => btn.addEventListener("click", () => {
      const on = btn.getAttribute("aria-pressed") !== "true";
      panel.querySelectorAll(".walk button").forEach((x) => x.setAttribute("aria-pressed", "false"));
      [...ol.children].forEach((li) => li.classList.remove("hl"));
      if (!on) return;
      btn.setAttribute("aria-pressed", "true");
      const [[a, b]] = WALK[id][+btn.dataset.i];
      for (let n = a; n <= b; n++) ol.children[n - 1].classList.add("hl");
      showLine(box, ol.children[a - 1], true);
    }));
    const copy = panel.querySelector("[data-copy]");
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(CODE[id]); copy.textContent = "✓ Copied"; } catch (e) { copy.textContent = "Select it below"; }
      setTimeout(() => (copy.textContent = "📋 Copy the code"), 1600);
    });
  });

  // ---------------------------------------------------------------- wiring: tap a wire to follow it
  (function wiring() {
    const box = $("wsvg"), btns = [...document.querySelectorAll("#conns [data-w]")];
    let cur = null;
    const pick = (id) => {
      cur = id && id !== cur ? id : null;
      box.classList.toggle("focus", !!cur);
      box.querySelectorAll(".w").forEach((g) => g.classList.toggle("on", g.dataset.w === cur));
      btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.w === cur)));
    };
    btns.forEach((b) => b.addEventListener("click", () => pick(b.dataset.w)));
    fetch("images/wiring.svg").then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then((txt) => {
      box.innerHTML = txt.replace(/^<\?xml[^>]*>\s*/, "");
      box.querySelectorAll(".w").forEach((g) => g.addEventListener("click", () => pick(g.dataset.w)));
    }).catch(() => { /* the picture is still there, just not clickable */ });
  })();
})();
