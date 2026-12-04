// Runs evolution in the background so the page stays smooth (like the trainer process on the Pi).
importScripts("dock.js");
let ev = null, running = false, gps = 5, timer = null, last = 0;

function tick() {
  timer = null;
  if (!running || !ev) return;
  const now = Date.now(), batch = [];
  // as fast as possible: up to ~150 ms of work per message; otherwise one generation every 1/gps seconds
  const until = gps >= 1000 ? now + 150 : now;
  do {
    const r = ev.generation(), item = { gen: r.gen, level: r.level, best: r.best, avg: r.avg, champDocked: r.champDocked, pct: r.pct,
      milestones: r.milestones, champion: r.champion, start: r.start };
    if (ev.masters[r.level] === r.champion || r.milestones.some((m) => m.startsWith("Mastered"))) item.master = [r.level, ev.masters[r.level]];
    batch.push(item);
  } while (Date.now() < until && !ev.mastered);
  last = now;
  postMessage({ type: "gens", batch, state: { gen: ev.gen, level: ev.level, streak: ev.streak, mastered: ev.mastered, firstDock: ev.firstDock,
    attempts: ev.attempts, levelUps: ev.levelUps, hidden: ev.H, population: ev.popSize } });
  if (ev.mastered) running = false;   // every level mastered: rest
  if (running) timer = setTimeout(tick, gps >= 1000 ? 0 : Math.max(0, 1000 / gps - (Date.now() - now)));
}

onmessage = (e) => {
  const m = e.data;
  if (m.type === "start") {
    ev = new Dock.Evolution(m.opts); running = true;
    postMessage({ type: "reset", state: { gen: 0, level: 0, streak: 0, mastered: false, firstDock: null, attempts: 0, levelUps: [], hidden: ev.H, population: ev.popSize } });
    if (timer) clearTimeout(timer);
    tick();
  } else if (m.type === "run") {
    running = m.on;
    if (running && !timer) tick();
  } else if (m.type === "speed") {
    gps = m.gps;
    if (timer) { clearTimeout(timer); timer = null; }
    if (running) tick();
  }
};
