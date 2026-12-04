/* The trash can's Arduino Uno, in JavaScript.
   It runs the sketches one statement at a time, with the same timing as tools/harness.cpp,
   which runs the real C++ on a computer. tools/parity.js checks that both make exactly the
   same calls, on the same lines, at the same microsecond. */
(function (root) {
  "use strict";
  const TRIG = 5, ECHO = 6, SERVO_PIN = 3, HIGH = 1, LOW = 0, OUTPUT = 1, INPUT = 0;
  const LEAD = 500;         // µs from the trigger until the echo pin goes HIGH (8 pulses of 40 kHz first)
  const NO_ECHO = 38000;    // µs the echo pin stays HIGH when nothing is in range
  const TIMEOUT = 1000000;  // µs: pulseIn() gives up after 1 second and returns 0
  const FRAME = 20000;      // µs: the Servo library sends the servo a pulse every 20 ms
  const SERVO_SPEED = 0.6;  // degrees per ms: an SG90 turns 60° in about 0.1 s
  const f32 = Math.fround;

  // How long the echo pin stays HIGH for a hand d cm away. Sound: 343 m/s = 0.0343 cm per µs, there and back.
  const echoFor = (d) => (d === null ? NO_ECHO : Math.floor(2 * d * 10000 / 343));
  // The sketch's math, the way an Uno does it: 32-bit floats, then cut off to a whole number.
  const toCm = (duration) => Math.trunc(f32(f32(f32(duration) * f32(0.034)) / 2));
  // Servo.write(angle) sends a pulse this many µs long: map(angle, 0, 180, 544, 2400)
  const pulseUs = (a) => Math.trunc(a * (2400 - 544) / 180) + 544;

  // ---------- the sketches, statement by statement (the numbers are the lines in the .ino files) ----------
  function* getDistance(io, L) {           // L = the line of the first digitalWrite
    yield io.digitalWrite(L, TRIG, LOW);
    yield io.delayMicroseconds(L + 1, 2);
    yield io.digitalWrite(L + 2, TRIG, HIGH);
    yield io.delayMicroseconds(L + 3, 10);
    yield io.digitalWrite(L + 4, TRIG, LOW);
    const p = io.pulseIn(L + 5, ECHO, HIGH);
    yield p;
    const cm = toCm(p.value);
    yield io.line(L + 6, { duration: p.value, cm });
    return cm;
  }

  // The original and the fix are the same 48 lines. Only line 18 changes: write(150) → write(0).
  function* original(io, startAngle) {
    yield io.line(11, { setup: true });
    yield io.pinMode(13, TRIG, OUTPUT);
    yield io.pinMode(14, ECHO, INPUT);
    yield io.attach(17, SERVO_PIN);
    yield io.write(18, startAngle);
    for (;;) {
      yield io.line(32, { loopStart: true });
      yield io.line(34);
      const dist2 = yield* getDistance(io, 23);
      const hand = dist2 > 0 && dist2 < 5;
      yield io.line(37, { test: hand, dist2 });
      if (hand) {
        yield io.write(38, 150);
        yield io.delay(39, 5000);
        yield io.write(41, 0);
        yield io.delay(42, 1000);
      } else {
        yield io.write(44, 0);
      }
      yield io.delay(47, 100);
    }
  }

  function* upgrade(io) {
    let lastSeen = 0;
    yield io.line(14, { setup: true });
    yield io.pinMode(16, TRIG, OUTPUT);
    yield io.pinMode(17, ECHO, INPUT);
    yield io.attach(20, SERVO_PIN);
    yield io.write(21, 0);
    for (;;) {
      yield io.line(35, { loopStart: true });
      yield io.line(37);
      const dist2 = yield* getDistance(io, 26);
      const hand = dist2 > 0 && dist2 < 5;
      yield io.line(39, { test: hand, dist2 });
      if (hand) {
        yield io.write(40, 150);
        const m = io.millis(41);
        yield m;
        lastSeen = m.value;
      } else {
        const m = io.millis(42);
        const gone = (m.value - lastSeen) >>> 0;          // unsigned long math, like the Uno
        m.test = gone > 5000; m.gone = gone;
        yield m;
        if (m.test) yield io.write(43, 0);
      }
      yield io.delay(46, 100);
    }
  }

  const PROGRAMS = {
    original: { id: "original", file: "automatic_trash_can_original", lines: 48, run: (io) => original(io, 150) },
    fixed: { id: "fixed", file: "automatic_trash_can", lines: 48, run: (io) => original(io, 0) },
    upgrade: { id: "upgrade", file: "automatic_trash_can_upgrade", lines: 47, run: upgrade },
  };

  // ---------- the pretend Uno ----------
  // hand(t) says what is in front of the sensor at time t (µs): a distance in cm, null for nothing, or "unplugged".
  class Uno {
    constructor(prog, hand, opts = {}) {
      this.prog = typeof prog === "string" ? PROGRAMS[prog] : prog;
      this.hand = hand; this.record = opts.record !== false;
      this.t = 0; this.next = 0; this.cur = null;
      this.events = [];          // every Arduino call: [t, line, call, a, b] (the same as harness.cpp prints)
      this.attachedAt = null;
      this.writes = [];          // servo commands, only when the angle changes: {t, angle}
      this.lastAngle = null;
      this.gen = this.prog.run(this);
    }
    // Run the next statement. this.t is when it starts, this.next when it ends.
    step() {
      this.t = this.next;
      const s = this.gen.next().value;
      s.t = this.t; s.end = this.t + s.dur;
      this.next = s.end; this.cur = s;
      return s;
    }
    // Run every statement that starts by time t. Afterwards, this.cur is the one still running at t.
    runUntil(t) { for (let n = 0; this.next <= t && n < 200000; n++) this.step(); }

    ev(line, call, a, b, dur, extra) {
      if (this.record) this.events.push([this.t, line, call, a, b]);
      return Object.assign({ line, call, kind: "call", dur }, extra);
    }
    line(line, extra) { return Object.assign({ line, kind: "line", dur: 0 }, extra); }
    pinMode(line, p, m) { return this.ev(line, "pinMode", p, m, 0); }
    digitalWrite(line, p, v) { return this.ev(line, "digitalWrite", p, v, 0); }
    delayMicroseconds(line, us) { return this.ev(line, "delayMicroseconds", us, 0, us); }
    delay(line, ms) { return this.ev(line, "delay", ms, 0, ms * 1000, { ms }); }
    millis(line) { const v = Math.floor(this.t / 1000); return this.ev(line, "millis", v, 0, 0, { value: v }); }
    pulseIn(line, pin) {
      const d = this.hand(this.t);
      if (d === "unplugged") return this.ev(line, "pulseIn", pin, 0, TIMEOUT, { value: 0, unplugged: true });
      const v = echoFor(d);
      return this.ev(line, "pulseIn", pin, v, LEAD + v, { value: v, d });
    }
    attach(line, pin) { this.attachedAt = this.t; return this.ev(line, "attach", pin, 0, 0); }
    write(line, a) {
      a = Math.max(0, Math.min(180, a));
      if (a !== this.lastAngle) { this.writes.push({ t: this.t, angle: a }); this.lastAngle = a; }
      return this.ev(line, "write", a, pulseUs(a), 0, { angle: a });
    }
    // The angle the servo is being told to go to at time t. A new write() reaches it at the start of the next 20 ms pulse.
    // trim = forget commands that no longer matter (the live simulator runs for a long time).
    targetAt(t, trim) {
      if (this.attachedAt === null || t < this.attachedAt) return null;
      const frame = this.attachedAt + Math.floor((t - this.attachedAt) / FRAME) * FRAME;
      const w = this.writes;
      if (trim) while (w.length > 1 && w[1].t <= frame) w.shift();
      let a = 90;                                           // after attach(), before any write(): 1500 µs = 90°
      for (const x of w) { if (x.t <= frame) a = x.angle; else break; }
      return a;
    }
  }

  // The servo's arm: it turns toward the angle it's told at about 600° a second.
  class Arm {
    constructor(angle = 0) { this.angle = angle; }
    move(target, ms) {
      if (target === null) return this.angle;
      const step = SERVO_SPEED * ms, d = target - this.angle;
      this.angle = Math.abs(d) <= step ? target : this.angle + Math.sign(d) * step;
      return this.angle;
    }
  }

  // ---------- running without a screen (for the charts and the tests) ----------
  // scen: [[fromMs, cm | null | "unplugged"], ...]  The last row that has started wins.
  const scenario = (scen) => (t) => { let d = null; for (const [from, v] of scen) if (t >= from * 1000) d = v; return d; };
  function run(prog, scen, untilMs) {
    const uno = new Uno(prog, scenario(scen));
    for (let n = 0; n < 2000000; n++) { const s = uno.step(); if (s.loopStart && uno.t >= untilMs * 1000) break; }
    return uno;
  }
  // The arm's angle every `stepMs` from 0 to untilMs, starting at `start` degrees.
  function armTrace(uno, untilMs, stepMs = 1, start = 0) {
    const arm = new Arm(start), out = [];
    for (let ms = 0; ms <= untilMs; ms += stepMs) { out.push([ms, arm.angle]); arm.move(uno.targetAt(ms * 1000), stepMs); }
    return out;
  }

  const api = { PROGRAMS, Uno, Arm, run, scenario, armTrace, echoFor, toCm, pulseUs, LEAD, NO_ECHO, TIMEOUT, FRAME, SERVO_SPEED };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.TrashSim = api;
})(typeof window !== "undefined" ? window : globalThis);
