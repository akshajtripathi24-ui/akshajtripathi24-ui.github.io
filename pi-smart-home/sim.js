// Pi Smart Home simulator: the house's brain (home.py), rebuilt in the browser.
// Same LCD messages, the same secret code and lockouts, and the same alarm steps, with shorter delays for the demo.
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const CODE = ["up", "up", "down", "down", "left", "right"];
  const ARROW = { up: "^", down: "v", left: "<", right: ">" };
  const PAGES = ["home", "weather", "air", "trash", "game"];
  const EXIT_DELAY = 6000, ENTRY_DELAY = 8000, LOCKOUTS = [10, 30, 60], GREET_EVERY = 60000, OUTFITS = 10;

  // ---------- the LCD ----------
  function makeLcd(el) {
    el.innerHTML = "";
    const cells = [];
    for (let r = 0; r < 2; r++) {
      const row = document.createElement("div"); row.className = "row";
      for (let c = 0; c < 16; c++) { const s = document.createElement("span"); row.appendChild(s); cells.push(s); }
      el.appendChild(row);
    }
    let last = "";
    return (l1, l2) => {
      const text = (l1 || "").padEnd(16).slice(0, 16) + (l2 || "").padEnd(16).slice(0, 16);
      if (text === last) return;
      last = text;
      [...text].forEach((ch, i) => { cells[i].textContent = ch === " " ? "" : ch; });
      el.setAttribute("aria-label", "LCD: " + (l1 || "").trim() + " / " + (l2 || "").trim());
    };
  }

  // ---------- the hero's little LCD: real screens, one after another ----------
  const heroEl = $("heroLcd");
  if (heroEl) {
    const show = makeLcd(heroEl);
    const screens = [["Disarmed  21:07", "Door unlocked"], ["Temp 21.5C 71F", "Humidity 45%"], ["Air: good", "Light 79% day"],
      ["Arming in 12s", "Door locked"], ["Motion! Code  3s", "Cam: stranger"], ["!! INTRUDER !!", "Enter code"], ["Welcome home!", "Akshaj"]];
    let i = 0;
    show(...screens[0]);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => show(...screens[++i % screens.length]), 2200);
  }

  const simEl = $("sim");
  if (!simEl) return;
  const lcd = makeLcd($("simLcd"));

  // ---------- sounds (off until you turn them on) ----------
  let audio = null, sirenOsc = null, soundOn = false;
  function beep(freq, secs) {
    if (!soundOn) return;
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = "square"; o.frequency.value = freq; g.gain.value = 0.04;
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + secs);
  }
  function siren(on, t) {
    if (!soundOn || !on) { if (sirenOsc) { sirenOsc.stop(); sirenOsc = null; } return; }
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (!sirenOsc) {
      sirenOsc = audio.createOscillator(); const g = audio.createGain(); g.gain.value = 0.03;
      sirenOsc.type = "sawtooth"; sirenOsc.connect(g).connect(audio.destination); sirenOsc.start();
    }
    sirenOsc.frequency.value = 600 + 1000 * (0.5 - 0.5 * Math.cos((t / 1000) * Math.PI)); // sweeps 600-1600 Hz
  }

  // ---------- the house ----------
  const S = {
    mode: "disarmed", until: 0, door: "unlocked", lid: false, lidCloseAt: 0, trash: 6, best: 42, page: 0,
    menu: "menu", typed: [], typedAt: 0, wrong: 0, lockedUntil: 0, flash: null, dark: false, sees: "stranger",
    walk: null, face: null, faceAt: 0, game: null, events: [], greetedAt: -1e9, wearing: 1, outfits: [],
  };
  const now = () => performance.now();
  const clock = () => new Date().toTimeString().slice(0, 5);
  function log(text) {
    S.events.unshift([clock(), text]);
    S.events.length = Math.min(S.events.length, 6);
    $("events").innerHTML = S.events.map(([t, x]) => `<li><b>${t}</b>${x}</li>`).join("");
  }

  function arm(by) {
    if (S.mode !== "disarmed") return;
    S.mode = "leaving"; S.until = now() + EXIT_DELAY; S.door = "locked"; S.lid = false; S.greetedAt = -1e9;
    log(`Armed by ${by}. ${EXIT_DELAY / 1000} s to leave. Door locked.`); beep(1200, 0.1);
  }
  function disarm(by, unlock) {
    if (S.mode === "disarmed") return;
    S.mode = "disarmed"; S.face = null; S.walk = null;
    if (unlock) S.door = "unlocked";
    log(`Disarmed by ${by}.` + (unlock ? " Door unlocked." : "")); beep(900, 0.12);
  }
  function codeEntered(typed) {
    const t = now();
    if (t < S.lockedUntil) { beep(200, 0.4); return "locked"; }
    if (typed.join() === CODE.join()) {
      S.wrong = 0;
      if (S.mode === "disarmed") { arm("the joystick"); return "armed"; }
      disarm("the joystick code", true); return "disarmed";
    }
    S.wrong++; beep(200, 0.4); log("Wrong code.");
    if (S.wrong % 3 === 0) {
      const wait = LOCKOUTS[Math.min(S.wrong / 3 - 1, LOCKOUTS.length - 1)];
      S.lockedUntil = t + wait * 1000; log(`${S.wrong} wrong codes: locked for ${wait} s.`);
    }
    return "wrong";
  }

  // ---------- the joystick ----------
  function move(d) {
    beep(2200, 0.015);
    if (S.menu === "code") { if (S.typed.length < 8) S.typed.push(d); S.typedAt = now(); }
    else if (S.menu === "game") { if (d === "up") S.game.row = 0; if (d === "down") S.game.row = 1; }
    else if (d === "left" || d === "right") S.page = (S.page + (d === "right" ? 1 : PAGES.length - 1)) % PAGES.length;
  }
  function press() {
    beep(1800, 0.03);
    if (S.menu === "code") {
      const result = S.typed.length ? codeEntered(S.typed) : "cancelled";
      S.menu = "menu"; S.typed = []; S.flash = [result, now() + 2000];
    } else if (S.menu === "game") { S.menu = "menu"; S.game = null; }
    else if (PAGES[S.page] === "game" && S.mode === "disarmed") { S.menu = "game"; S.game = { row: 1, rocks: [], step: 0, score: 0, over: 0 }; }
    else { S.menu = "code"; S.typed = []; S.typedAt = now(); }
  }

  // ---------- Robo Dodge ----------
  function game(t) {
    const g = S.game;
    if (g.over) {
      if (t > g.over) { S.menu = "menu"; S.game = null; return ["Robo Dodge  best", "Press! " + S.best]; }
      return ["GAME OVER", `Score ${g.score} best ${S.best}`];
    }
    g.step++;
    const speed = Math.max(1, 3 - Math.floor(g.score / 15));      // (it gets faster as you score)
    if (g.step % speed === 0) {
      g.rocks = g.rocks.map(([c, r]) => [c - 1, r]).filter(([c]) => c >= 0);
      g.score++;
      if (Math.random() < 0.45 && !g.rocks.some(([c]) => c >= 13)) g.rocks.push([15, Math.random() < 0.5 ? 0 : 1]);
    }
    if (g.rocks.some(([c, r]) => c === 1 && r === g.row)) {
      g.over = t + 3000; S.best = Math.max(S.best, g.score); beep(300, 0.15); beep(200, 0.3);
      return ["GAME OVER", "Score " + g.score];
    }
    const rows = [Array(16).fill(" "), Array(16).fill(" ")];
    g.rocks.forEach(([c, r]) => (rows[r][c] = "#"));
    rows[g.row][1] = "R";
    return [rows[0].join(""), rows[1].join("")];
  }

  // ---------- 10 times a second ----------
  function tick() {
    const t = now();
    // someone walking up to the door (and away again)
    let distance = 150;
    if (S.walk) {
      const k = (t - S.walk.start) / 1000;
      distance = k < 4 ? 250 - 55 * k : k < 9 ? 30 : k < 12 ? 30 + 73 * (k - 9) : 250;
      if (k > 12) S.walk = null;
    }
    if (S.lid && t > S.lidCloseAt) { S.lid = false; }
    if (S.mode === "leaving" && t >= S.until) { S.mode = "armed"; log("Armed. The PIR is watching."); beep(1500, 0.08); }
    if (S.mode === "armed" && S.walk && t - S.walk.start > 600) {   // every motion is checked
      S.mode = "checking"; S.until = t + ENTRY_DELAY; S.face = null; S.faceAt = t + 2200;
      log("Motion! The camera is looking for a safe face.");
    }
    // it looks again while it has no face to go by, so turning round to face the camera still works (not after a stranger's face)
    if ((S.mode === "checking" || S.mode === "alarm") && (!S.face || S.face === "no face" || S.face === "a body it doesn't know") && t >= S.faceAt) {
      // a body counts only in an outfit it has seen Akshaj's face in (on the real Pi: his last 10 outfits, each for 30 days)
      const was = S.face;
      S.face = S.sees === "safe" ? "safe face" : S.sees === "stranger" ? "stranger" : S.sees === "back" ? (S.outfits.includes(S.wearing) ? "safe body" : "a body it doesn't know") : "no face";
      S.faceAt = t + 2200;
      if (S.face === "safe face" || S.face === "safe body") {
        const stopped = S.mode === "alarm";
        S.mode = "armed"; S.walk = null;
        if (S.face === "safe face") {
          const isNew = !S.outfits.includes(S.wearing);
          if (isNew) S.outfits = [S.wearing, ...S.outfits].slice(0, OUTFITS);
          log(`Safe face: Akshaj. ${stopped ? "The alarm stopped" : "No alarm"}: still armed, door still locked.${isNew ? " It also learned this outfit." : ""}`);
        } else log(`Safe body: Akshaj from behind (an outfit it has seen him in, in 2 photos). ${stopped ? "The alarm stopped" : "No alarm"}: still armed.`);
        if (t - S.greetedAt > GREET_EVERY) { S.greetedAt = t; S.flash = ["welcome", t + 4000]; beep(900, 0.12); }
      } else if (S.face !== was) log(`Camera: ${S.face === "stranger" ? "a stranger" : S.face === "no face" ? "no face" : "someone from behind, in clothes it hasn't seen Akshaj's face in"}. ${S.face === "stranger" ? "Type the code!" : "Type the code, or face the camera."}`);
    }
    if (S.mode === "checking" && t >= S.until) {
      S.mode = "alarm"; log("ALARM! Siren, floodlight, and 📱 a phone alert.");
    }
    if (S.menu === "code" && t - S.typedAt > 12000) { S.menu = "menu"; S.typed = []; }

    // the LCD (the same messages as home.py)
    let lines;
    if (S.flash && t < S.flash[1]) {
      lines = { armed: ["Code OK", "Arming..."], disarmed: ["Code OK", "Door unlocked"], wrong: ["Wrong code", "Try again"],
        locked: ["Too many tries", "Wait a bit"], cancelled: ["Cancelled", ""], welcome: ["Welcome home!", "Akshaj"] }[S.flash[0]];
    } else if (S.mode === "alarm") lines = ["!! INTRUDER !!", Math.floor(t / 1000) % 2 ? "Enter code" : "Alarm on"];
    else if (S.menu === "code") {
      const wait = Math.ceil((S.lockedUntil - t) / 1000);
      lines = ["Enter code:", wait > 0 ? "Locked " + wait + "s" : S.typed.map((d) => ARROW[d]).join("") + "_"];
    } else if (S.mode === "checking") {
      lines = ["Motion! Code " + String(Math.max(0, Math.ceil((S.until - t) / 1000))).padStart(2) + "s", "Cam: " + (S.face === "safe face" ? "safe face" : S.face || "looking...")];
    } else if (S.mode === "leaving") lines = ["Arming in " + Math.max(0, Math.ceil((S.until - t) / 1000)) + "s", "Door locked"];
    else if (S.menu === "game") lines = game(t);
    else {
      const p = PAGES[S.page];
      const light = S.dark ? 9 : 79;
      lines = p === "home" ? [(S.mode[0].toUpperCase() + S.mode.slice(1)).padEnd(10) + clock(),
        "Door " + S.door]
        : p === "weather" ? ["Temp 21.5C 71F", "Humidity 45%"]
        : p === "air" ? ["Air: good", `Light ${light}% ${S.dark ? "dark" : "day"}`]
        : p === "trash" ? ["Trash can", `Opened ${S.trash} today`]
        : ["Robo Dodge  best", "Press! " + S.best];
    }
    lcd(lines[0], lines[1]);

    // the outputs
    const blink = Math.floor(t / 400) % 2 === 0;
    const green = S.mode === "armed";
    const red = S.mode === "alarm" || (S.mode === "checking" && blink);
    const night = S.dark;
    const flood = S.mode === "alarm" || (S.mode === "checking" && S.dark);
    let rgb = "#ffb46b";                                              // your light, at 60%
    if (S.mode === "alarm") rgb = blink ? "#ff2a2a" : "#300000";
    else if (S.mode === "checking") rgb = distance < 50 ? "#ff2a2a" : distance < 120 ? "#ffb000" : "#2aff6a";
    else if (S.mode === "armed" || S.mode === "leaving") rgb = "#1d3cff";
    const sirenOn = S.mode === "alarm";
    siren(sirenOn, t);
    const led = (on, color) => `<span class="led" style="${on ? `background:${color};box-shadow:0 0 10px ${color};border-color:${color}` : ""}"></span>`;
    $("outs").innerHTML = [
      ["Green LED", led(green, "#4ade80") + (green ? "on" : "off")], ["Red LED", led(red, "#fb7185") + (S.mode === "checking" ? "blinking" : red ? "on" : "off")],
      ["Night light", led(night, "#f5f5f5") + (night ? "on" : "off")], ["Floodlight", led(flood, "#ffffff") + (flood ? "ON" : "off")],
      ["RGB light", led(true, rgb) + (S.mode === "alarm" ? "flashing" : S.mode === "checking" ? "how close" : S.mode === "disarmed" ? "your color" : "dim blue")],
      ["Buzzer", sirenOn ? "🔊 siren" : "quiet"], ["Trash lid", S.lid ? "open" : "closed"], ["Door", S.door === "locked" ? "🔒 locked" : "🔓 unlocked"],
      ["Trash today", String(S.trash)],
    ].map(([k, v]) => `<div class="out"><small>${k}</small>${v}</div>`).join("");
    $("dist").textContent = Math.round(distance) + " cm";
    $("radar").style.left = Math.min(98, distance / 2.5) + "%";
    const st = $("simState");
    st.textContent = S.mode === "leaving" ? "ARMING" : S.mode === "checking" ? "MOTION!" : S.mode.toUpperCase();
    st.className = "state " + S.mode;
    $("simTimer").textContent = S.mode === "leaving" || S.mode === "checking" ? Math.max(0, Math.ceil((S.until - t) / 1000)) + " s" : "";
  }

  // ---------- buttons and keys ----------
  simEl.addEventListener("click", (e) => {
    const dir = e.target.closest("[data-dir]"); if (dir) return move(dir.dataset.dir);
    if (e.target.closest("[data-press]")) return press();
    const sees = e.target.closest("[data-sees]");
    if (sees) { S.sees = sees.dataset.sees; simEl.querySelectorAll("[data-sees]").forEach((b) => b.setAttribute("aria-pressed", String(b === sees))); return; }
    const act = e.target.closest("[data-act]"); if (!act) return;
    const a = act.dataset.act;
    if (a === "arm") arm("the website");
    if (a === "disarm") disarm("the website", false);
    if (a === "unlock") { S.door = "unlocked"; log("Door unlocked from the website."); }
    if (a === "clothes") { S.wearing++; log(`👕 Akshaj changed into new clothes (outfit ${S.wearing}). From behind, it won't know him until it sees his face in them.`); }
    if (a === "dark") { S.dark = !S.dark; log(S.dark ? "It got dark: the night light turned on." : "Daytime: the night light turned off."); }
    if (a === "hand") {
      if (S.mode === "disarmed" || S.mode === "leaving") { if (!S.lid) S.trash++; S.lid = true; S.lidCloseAt = now() + 5000; log("✋ A hand! The trash lid opened."); beep(1000, 0.05); }
      else log("Armed: the ultrasonic sensor is watching the door instead.");
    }
    if (a === "person") {
      S.walk = { start: now() };
      if (S.mode === "disarmed") log("🚶 Someone walked up (the alarm is off, so nothing happens).");
      else if (S.mode === "leaving") log("🚶 Still leaving: motion doesn't count yet.");
    }
  });
  $("soundBtn").addEventListener("click", (e) => {
    soundOn = !soundOn;
    e.currentTarget.setAttribute("aria-pressed", String(soundOn));
    e.currentTarget.textContent = soundOn ? "🔊 Sound on" : "🔇 Sound off";
    if (soundOn) beep(1500, 0.06); else siren(false);
  });
  simEl.addEventListener("keydown", (e) => {
    if (e.target.closest("button") && (e.key === "Enter" || e.key === " ")) return;   // (let buttons work normally)
    const d = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key];
    if (d) { e.preventDefault(); move(d); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(); }
  });
  log("Smart home started (simulator).");
  tick();
  setInterval(tick, 100);
})();
