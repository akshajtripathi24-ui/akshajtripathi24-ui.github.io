// Checks the simulator (../sim.js) against the real sketches running in harness.cpp.
// Usage: node parity.js DIR_WITH_HARNESSES     (build them first, see README.md)
// The harnesses are named h_<sketch name>, e.g. h_automatic_trash_can.
const { execFileSync } = require("child_process");
const path = require("path");
const S = require("../sim.js");
const dir = process.argv[2];
let pass = 0, fail = 0;
const ok = (c, name, extra = "") => { if (c) pass++; else { fail++; console.log("FAIL", name, extra); } };

// ---------- the scenarios: [fromMs, cm | null (nothing) | "unplugged"] ----------
const scenarios = [
  ["nothing there", 3000, [[0, null]]],
  ["a quick wave at 3 cm", 12000, [[0, null], [2000, 3], [2600, null]]],
  ["a hand held at 4 cm for 10 s", 15000, [[0, null], [1000, 4], [11000, null]]],
  ["near the 5 cm line", 16000, [[0, 5.2], [500, 5.1], [1000, 5.06], [1500, 5.05], [9000, 5.0], [9500, null]]],
  ["very close (1 cm reads as 0)", 9000, [[0, 2], [7000, 1], [8000, null]]],
  ["sensor unplugged", 5000, [[0, "unplugged"]]],
  ["unplugged, then plugged back in", 12000, [[0, null], [1500, "unplugged"], [4000, 3], [9000, null]]],
  ["far away", 3000, [[0, 30], [1000, 200], [2000, 400]]],
  ["a hand there at power-on", 12000, [[0, 3], [3000, null]]],
];
// plus 25 random ones (the same every time)
let seed = 7;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
for (let i = 0; i < 25; i++) {
  const segs = []; let t = 0;
  while (t < 20000) {
    const r = rnd();
    segs.push([Math.round(t), r < .12 ? "unplugged" : r < .4 ? null : Math.round((1 + rnd() * 9) * 100) / 100]);
    t += 100 + rnd() * 4000;
  }
  scenarios.push([`random ${i + 1}`, 20000, segs]);
}

const arg = ([from, v]) => `${from}:${v === null ? "none" : v}`;
let calls = 0;
for (const prog of Object.values(S.PROGRAMS)) {
  for (const [name, until, segs] of scenarios) {
    const real = execFileSync(path.join(dir, "h_" + prog.file), [String(until), ...segs.map(arg)], { encoding: "utf8", maxBuffer: 1 << 26 }).trim().split("\n");
    const sim = S.run(prog.id, segs, until).events.map((e) => e.join(" "));
    calls += real.length;
    let i = 0; while (i < real.length && real[i] === sim[i]) i++;
    ok(real.length === sim.length && i === real.length, `${prog.id}: ${name}`, `first difference at call ${i}: real "${real[i]}" / sim "${sim[i]}"`);
  }
}

// ---------- what the sketches should do ----------
const writes = (u) => u.events.filter((e) => e[2] === "write").map((e) => ({ t: e[0] / 1000, line: e[1], angle: e[3] }));
// times the lid opens for a hand (not counting the original's write(150) at power-on)
const opens = (u) => writes(u).filter((w, i, a) => w.t > 0 && w.angle === 150 && (i === 0 || a[i - 1].angle !== 150));
const changes = (u) => writes(u).filter((w, i, a) => i === 0 || a[i - 1].angle !== w.angle);
{
  const u = S.run("original", [[0, null]], 1000), w = writes(u);
  ok(w[0].line === 18 && w[0].angle === 150 && w[0].t === 0, "original: line 18 says 150° (open) at power-on");
  ok(w[1].line === 44 && w[1].angle === 0 && w[1].t === 38.512, "original: the loop says 0° 38.5 ms later", JSON.stringify(w[1]));
  const f = writes(S.run("fixed", [[0, null]], 1000));
  ok(f.every((x) => x.angle === 0), "fixed: never says open with nobody there");
  const un = changes(S.run("original", [[0, "unplugged"]], 3000));
  ok(un[0].angle === 150 && un[1].angle === 0 && un[1].t === 1000.012, "original, sensor unplugged: open for a whole second at power-on", JSON.stringify(un));
}
{
  const u = S.run("original", [[0, null], [2000, 3], [2600, null]], 12000), c = changes(u);
  ok(opens(u).length === 1, "wave: the lid opens once");
  const o = c.find((x) => x.t > 0 && x.angle === 150), cl = c.find((x) => x.angle === 0 && x.t > o.t);
  ok(Math.abs(cl.t - o.t - 5000) < 1e-9, "wave: it closes exactly 5 s after opening", `${o.t} → ${cl.t}`);
}
{
  const u = S.run("original", [[0, null], [1000, 4], [11000, null]], 15000), o = opens(u);
  ok(o.length === 2, "original, hand held 10 s: closes on the hand at 5 s, then opens again", JSON.stringify(changes(u)));
  ok(Math.abs(o[1].t - o[0].t - 6100) < 1, "…6.1 s after the first open (5 s open, 1 s pause, 0.1 s)", `${o[0].t} → ${o[1].t}`);
  const g = S.run("upgrade", [[0, null], [1000, 4], [11000, null]], 18000), gc = changes(g).filter((x) => x.t > 0);
  ok(opens(g).length === 1 && gc.length === 2, "upgrade: stays open the whole time the hand is there", JSON.stringify(gc));
  const shut = gc[1].t;
  ok(shut > 16000 && shut < 16200, "upgrade: closes just over 5 s after the hand is gone", String(shut));
}
{
  const at = (d) => opens(S.run("fixed", [[0, d]], 300)).length;
  ok(at(5.05) === 1 && at(5.06) === 0, "the line is between 5.05 and 5.06 cm (the Uno rounds down)");
  ok(at(2) === 1 && at(4.9) === 1 && at(1) === 0, "2–5 cm opens, 1 cm reads as 0 cm and doesn't");
  ok(S.toCm(S.echoFor(4)) === 3, "a hand at 4.0 cm reads as 3 cm");
  ok(S.echoFor(5) === 291 && S.toCm(291) === 4, "5.0 cm: 291 µs → 4 cm");
  ok(S.toCm(S.NO_ECHO) === 646, "nothing there: 38000 µs → 646 cm");
  ok(S.pulseUs(150) === 2090 && S.pulseUs(0) === 544, "servo pulses: 150° = 2090 µs, 0° = 544 µs");
}
{
  // the servo arm: the original twitches at power-on when nothing is there
  const tr = S.armTrace(S.run("original", [[0, null]], 400), 400), peak = Math.max(...tr.map((x) => x[1]));
  ok(peak > 20 && peak < 30, "original: the arm twitches about 24° at power-on", String(peak));
  const fx = S.armTrace(S.run("fixed", [[0, null]], 400), 400);
  ok(fx.every((x) => x[1] === 0), "fixed: the arm doesn't move");
}
console.log(`${pass} passed, ${fail} failed (${calls} real Arduino calls compared)`);
process.exit(fail ? 1 : 0);
