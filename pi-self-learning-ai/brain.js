// The thinking parts of the two live demos (no web page code in here, so it can be tested on its own).
// 1. A tiny neural network that teaches itself to add and subtract by writing its own quizzes.
// 2. A tiny letter-by-letter writer for the model-collapse experiment.
(function (root) {
  "use strict";

  // ---------- random numbers you can repeat (so a test gives the same result every time) ----------
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function gauss(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }

  // ---------- part 1: the self-taught math brain ----------
  // Its brain: 22 inputs (which first digit, which second digit, + or −) → 48 hidden → 19 outputs (answers 0 to 18).
  const IN = 22, H = 48, OUT = 19;
  const LEVELS = [
    { name: "Adding 1-digit numbers", ex: "7 + 5", ops: [0] },
    { name: "Subtracting 1-digit numbers", ex: "9 − 4", ops: [1] },
    { name: "Adding and subtracting", ex: "both", ops: [0, 1] },
  ];
  const KINDS = ["+ no carry", "+ with a carry", "− answer 0–4", "− answer 5–9"];
  const kindOf = (q) => q.op === 0 ? (q.a + q.b >= 10 ? 1 : 0) : (q.a - q.b >= 5 ? 3 : 2);
  const truth = (q) => q.op === 0 ? q.a + q.b : q.a - q.b;          // the checker: a real calculator
  const show = (q) => q.a + (q.op === 0 ? " + " : " − ") + q.b;
  const key = (q) => q.a + "," + q.op + "," + q.b;

  // every question a level can ask (subtracting only takes a smaller number from a bigger one)
  function allQuestions(level) {
    const out = [];
    LEVELS[level].ops.forEach((op) => {
      for (let a = 0; a <= 9; a++) for (let b = 0; b <= 9; b++) if (op === 0 || a >= b) out.push({ a, b, op });
    });
    return out;
  }

  function Brain(seed) {
    this.r = rng(seed || 7);
    this.size = IN * H + H + H * OUT + OUT;                        // 2,035 numbers
    this.p = new Float64Array(this.size);
    this.m = new Float64Array(this.size); this.v = new Float64Array(this.size); this.t = 0;
    const w2 = IN * H + H;
    for (let i = 0; i < IN * H; i++) this.p[i] = gauss(this.r) * 0.5;
    for (let i = w2; i < w2 + H * OUT; i++) this.p[i] = gauss(this.r) / Math.sqrt(H);
    this.o = { b1: IN * H, w2, b2: w2 + H * OUT };
  }
  Brain.prototype.think = function (q) {
    const p = this.p, o = this.o, h = new Float64Array(H), z = new Float64Array(OUT);
    const r1 = q.a * H, r2 = (10 + q.b) * H, r3 = (20 + q.op) * H;
    for (let j = 0; j < H; j++) h[j] = Math.tanh(p[r1 + j] + p[r2 + j] + p[r3 + j] + p[o.b1 + j]);
    let mx = -Infinity;
    for (let k = 0; k < OUT; k++) {
      let s = p[o.b2 + k];
      for (let j = 0; j < H; j++) s += h[j] * p[o.w2 + j * OUT + k];
      z[k] = s; if (s > mx) mx = s;
    }
    let sum = 0;
    for (let k = 0; k < OUT; k++) { z[k] = Math.exp(z[k] - mx); sum += z[k]; }
    for (let k = 0; k < OUT; k++) z[k] /= sum;
    let best = 0;
    for (let k = 1; k < OUT; k++) if (z[k] > z[best]) best = k;
    return { h, probs: z, answer: best };
  };
  // learn from a batch: nudge every number a little toward the "right" answers (backpropagation + Adam)
  Brain.prototype.learn = function (batch, lr) {
    const p = this.p, o = this.o, g = new Float64Array(this.size);
    batch.forEach(({ q, label }) => {
      const { h, probs } = this.think(q);
      const dz = probs.slice(); dz[label] -= 1;
      const dh = new Float64Array(H);
      for (let j = 0; j < H; j++) {
        let s = 0;
        for (let k = 0; k < OUT; k++) { g[o.w2 + j * OUT + k] += h[j] * dz[k]; s += p[o.w2 + j * OUT + k] * dz[k]; }
        dh[j] = s * (1 - h[j] * h[j]);
      }
      for (let k = 0; k < OUT; k++) g[o.b2 + k] += dz[k];
      const r1 = q.a * H, r2 = (10 + q.b) * H, r3 = (20 + q.op) * H;
      for (let j = 0; j < H; j++) { g[r1 + j] += dh[j]; g[r2 + j] += dh[j]; g[r3 + j] += dh[j]; g[o.b1 + j] += dh[j]; }
    });
    this.t++;
    const n = batch.length, b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, this.t), c2 = 1 - Math.pow(b2, this.t);
    for (let i = 0; i < this.size; i++) {
      const gi = g[i] / n;
      this.m[i] = b1 * this.m[i] + (1 - b1) * gi;
      this.v[i] = b2 * this.v[i] + (1 - b2) * gi * gi;
      p[i] -= lr * (this.m[i] / c1) / (Math.sqrt(this.v[i] / c2) + 1e-8);
    }
  };

  // The whole self-teaching loop, like selfmath.py: write a quiz, answer it, check it, learn, test.
  function Student(opts) {
    opts = opts || {};
    this.seed = opts.seed || 7;
    this.r = rng(this.seed * 31 + 5);
    this.brain = new Brain(this.seed);
    this.level = 0; this.round = 0; this.answered = 0; this.mastered = false;
    this.checker = true; this.review = true;
    this.skill = KINDS.map(() => 0);            // how good it is at each kind of question (0 to 1)
    this.notebook = new Map();                    // its mistakes: key → question
    this.tests = [];                              // { round, level, score, own }
    this.lastTest = null; this.testEvery = opts.testEvery || 25;
  }
  Student.prototype.pick = function (pool) { return pool[Math.floor(this.r() * pool.length)]; };
  // 1. write a quiz: mostly its weak spots, some random, some review of earlier levels, plus old mistakes
  Student.prototype.writeQuiz = function (n) {
    const here = allQuestions(this.level), quiz = [];
    const kinds = [...new Set(here.map(kindOf))];
    const weight = kinds.map((k) => 1.05 - this.skill[k]);
    const total = weight.reduce((a, b) => a + b, 0);
    for (let i = 0; i < n; i++) {
      const roll = this.r();
      if (this.review && this.level > 0 && roll < 0.2) {           // a fifth review earlier levels
        quiz.push({ q: this.pick(allQuestions(this.r() < 0.5 || this.level < 2 ? 0 : 1)), why: "review" });
      } else if (roll < 0.45) {                                     // a quarter are random
        quiz.push({ q: this.pick(here), why: "random" });
      } else {                                                      // the rest: its weak spots
        let x = this.r() * total, k = kinds[0];
        for (let j = 0; j < kinds.length; j++) { x -= weight[j]; if (x <= 0) { k = kinds[j]; break; } }
        quiz.push({ q: this.pick(here.filter((q) => kindOf(q) === k)), why: "weak spot" });
      }
    }
    [...this.notebook.values()].slice(0, 8).forEach((q) => quiz.push({ q, why: "notebook" }));
    return quiz;
  };
  // one round: returns what happened, for the live feed
  Student.prototype.step = function (lr) {
    const quiz = this.writeQuiz(24), batch = [], feed = [];
    quiz.forEach(({ q, why }) => {
      const mine = this.brain.think(q).answer, real = truth(q);
      const right = mine === real;
      // 2. check it. Without the checker, it can only trust itself: every answer "looks" right.
      const marked = this.checker ? right : true;
      const k = kindOf(q);
      this.skill[k] = this.skill[k] * 0.97 + (right ? 0.03 : 0);
      if (this.checker) { if (right) this.notebook.delete(key(q)); else this.notebook.set(key(q), q); }
      batch.push({ q, label: this.checker ? real : mine });          // 3. learn from what it believes is right
      feed.push({ q, mine, real, right, marked, why });
    });
    this.brain.learn(batch, lr || 0.01);
    this.round++; this.answered += quiz.length;
    let test = null;
    if (this.round % this.testEvery === 0) test = this.test();
    return { feed, test };
  };
  // 4. a test it doesn't learn from: every question in its level, marked by a real calculator
  Student.prototype.score = function (level) {
    const qs = allQuestions(level);
    return qs.filter((q) => this.brain.think(q).answer === truth(q)).length / qs.length;
  };
  Student.prototype.test = function () {
    const score = this.score(this.level);
    const t = { round: this.round, level: this.level, score, own: this.checker ? score : 1, up: false };
    if (!this.mastered && score >= 0.97) {
      if (this.level < LEVELS.length - 1) { this.level++; t.up = true; } else { this.mastered = true; t.up = true; }
    }
    this.tests.push(t); this.lastTest = t;
    return t;
  };

  // ---------- part 2: the model-collapse experiment ----------
  // A letter-by-letter writer: it guesses each next letter from the 3 letters before it.
  const ORDER = 3, START = "^".repeat(ORDER), END = "\n";
  function Writer(lines) {
    this.c = new Map();
    lines.forEach((line) => {
      const s = START + line + END;
      for (let i = ORDER; i < s.length; i++) {
        const ctx = s.slice(i - ORDER, i);
        let m = this.c.get(ctx); if (!m) this.c.set(ctx, (m = new Map()));
        m.set(s[i], (m.get(s[i]) || 0) + 1);
      }
    });
  }
  Writer.prototype.write = function (r, temp) {
    let ctx = START, out = "";
    for (let n = 0; n < 90; n++) {
      const m = this.c.get(ctx);
      if (!m) break;
      let total = 0; const ws = [];
      m.forEach((cnt, ch) => { const w = Math.pow(cnt, 1 / temp); ws.push([ch, w]); total += w; });
      let x = r() * total, ch = ws[ws.length - 1][0];
      for (const [c, w] of ws) { x -= w; if (x <= 0) { ch = c; break; } }
      if (ch === END) break;
      out += ch; ctx = (ctx + ch).slice(-ORDER);
    }
    return out.trim();
  };
  // how surprised it is by the real facts: the average "surprise" per letter (lower = it still knows them)
  Writer.prototype.surprise = function (lines, alphabet) {
    let total = 0, n = 0;
    lines.forEach((line) => {
      const s = START + line + END;
      for (let i = ORDER; i < s.length; i++) {
        const m = this.c.get(s.slice(i - ORDER, i));
        let cnt = 0, sum = 0;
        if (m) { cnt = m.get(s[i]) || 0; m.forEach((v) => (sum += v)); }
        total -= Math.log((cnt + 0.1) / (sum + 0.1 * alphabet)); n++;
      }
    });
    return total / n;
  };
  function measure(sentences) {
    const words = new Set();
    sentences.forEach((s) => s.split(/[^a-z']+/).forEach((w) => w && words.add(w)));
    return { words: words.size, unique: new Set(sentences).size / sentences.length };
  }
  // run the whole experiment, one round at a time (a generator, so the page can draw each round)
  function* collapse(facts, opts) {
    const r = rng(opts.seed || 11), alphabet = new Set(facts.join("\n") + END).size;
    let lessons = facts;
    for (let round = 0; round <= opts.rounds; round++) {
      const w = new Writer(lessons);
      const out = [];
      for (let i = 0; i < 150; i++) { const s = w.write(r, opts.temp); if (s) out.push(s); }
      const m = measure(out);
      yield { round, sentences: out, words: m.words, unique: m.unique, surprise: w.surprise(facts, alphabet) };
      lessons = opts.keepFacts ? out.concat(facts) : out;
    }
  }

  const api = { rng, Brain, Student, LEVELS, KINDS, kindOf, truth, show, allQuestions, Writer, collapse, measure, H };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SelfLearn = api;
})(this);
