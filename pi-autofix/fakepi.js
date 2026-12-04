/* A pretend Pi for the Pi AutoFix demo on the project page.
 *
 * The real index.html (in app/) talks to a Raspberry Pi with fetch("/api/..."). This file answers those
 * requests in the browser instead. It replays jobs recorded by running the real server.py (runs.js):
 * the job loop, the sandbox, the test output, the planted bugs and the scores are all real. Only the
 * AI's answers were written in advance, because there's no AI model on this page.
 *
 * The API parts are ports of server.py: api_start, api_config, api_lessons(_post), lessons_to_use and
 * learn_from, with the same checks and the same messages.
 */
(function () {
  "use strict";
  const RUNS = typeof window !== "undefined" ? window.AUTOFIX_RUNS : null;
  const MAX_LESSONS_IN_PROMPT = 5;
  const MODELS = ["qwen2.5-coder:3b", "qwen2.5-coder:7b"];

  // Seconds each step takes here. On a real laptop, each AI answer takes 30-60 s with the 3B model,
  // and each planted bug is a separate sandbox run of about 1 s on a Pi 4.
  const T = {queued: 0.7, ai: 4, examples: 3, testing: 1.8, bug: 0.3};

  const clone = o => JSON.parse(JSON.stringify(o));
  const pad = n => String(n).padStart(2, "0");
  const stamp = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const newId = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}-` +
    Math.floor(Math.random() * 65536).toString(16).padStart(4, "0");
  const norm = s => String(s == null ? "" : s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const sleep = s => new Promise(r => setTimeout(r, s * 1000));
  const PRIVATE = ["prompt", "system", "reply"];     // recorded for the project page; the real API doesn't send them

  function publicAttempt(a) {
    const out = clone(a);
    PRIVATE.forEach(k => delete out[k]);
    if (out.strength) delete out.strength.bugs;
    return out;
  }

  class FakePi {
    constructor(runs) {
      this.runs = runs;
      this.L = runs.lessons_text;                  // kind -> {icon, text}
      this.config = Object.assign(clone(runs.config), {ollama_url: "http://192.168.1.150:11434"});
      this.sandbox = clone(runs.sandbox);
      this.lessons = clone(runs.lessons_final);    // what the 5 recorded jobs taught it
      this.jobs = {};
      this.viewing = null;
      this.speed = 1;                               // the page's tests turn this up
      const t = Date.now();
      runs.scenarios.forEach((s, i) => {           // the recorded jobs are already in the History, finished
        const d = new Date(t - (runs.scenarios.length - i) * 6 * 60000 - 120000);
        const j = clone(s.job);
        j.id = newId(d); j.created = stamp(d); j.scenario = s.id;
        j.attempts = j.attempts.map(publicAttempt);
        this.jobs[j.id] = j;
      });
    }

    scenario(id) { return this.runs.scenarios.find(s => s.id === id); }
    busy() { const j = Object.values(this.jobs).find(j => j.status === "queued" || j.status === "running"); return j ? j.id : null; }

    // ---------- GET ----------
    status() {
      let ai;
      if (!this.config.ollama_url) ai = {ok: false, models: [], error: "Set your laptop's Ollama address in ⚙️ Settings first."};
      else {
        ai = {ok: true, models: MODELS.slice(), error: null};
        if (!MODELS.includes(this.config.model))
          ai.error = `The laptop doesn't have ${this.config.model}. On the laptop run: ollama pull ${this.config.model}`;
      }
      return {ai, config: clone(this.config), sandbox: clone(this.sandbox), busy: this.busy()};
    }

    jobList() {
      return Object.values(this.jobs).sort((a, b) => a.created < b.created ? 1 : a.created > b.created ? -1 : 0)
        .map(j => ({id: j.id, mode: j.mode, title: j.title, status: j.status, created: j.created, message: j.message,
          attempts: j.attempts.length}));
    }

    job(id) {
      const j = this.jobs[id];
      if (!j) return null;
      if (this.viewing !== id) { this.viewing = id; notify("view", {scenario: j.scenario, live: j.status === "queued" || j.status === "running", lessons_used: (j.lessons_used || []).slice()}); }
      const out = clone(j);
      delete out.scenario;
      out.server_now = Date.now() / 1000;
      return out;
    }

    lessonsToUse() {
      if (this.config.use_lessons === false) return [];
      return Object.keys(this.lessons).filter(k => (this.lessons[k].count || 0) > 0)
        .sort((a, b) => this.lessons[b].count - this.lessons[a].count).slice(0, MAX_LESSONS_IN_PROMPT);
    }

    lessonsGet() {
      const inUse = this.lessonsToUse();
      const L = this.L;
      const items = Object.keys(this.lessons).filter(k => L[k] && (this.lessons[k].count || 0) > 0)
        .map(k => Object.assign({kind: k, icon: L[k].icon, text: L[k].text}, this.lessons[k]))
        .sort((a, b) => b.count - a.count);
      items.forEach(x => { x.in_use = inUse.includes(x.kind); });
      return {enabled: this.config.use_lessons !== false, lessons: items, max_in_prompt: MAX_LESSONS_IN_PROMPT};
    }

    // ---------- POST ----------
    lessonsPost(body) {
      const action = body.action;
      if (action === "forget" && Object.prototype.hasOwnProperty.call(this.lessons, body.kind)) delete this.lessons[body.kind];
      else if (action === "forget_all") this.lessons = {};
      else if (action === "enable") this.config.use_lessons = !!body.enabled;
      else return [400, {error: "Unknown action"}];
      return [200, this.lessonsGet()];
    }

    setConfig(body) {
      const has = k => Object.prototype.hasOwnProperty.call(body, k);   // like body.get(k, default)
      let url = pyStr(has("ollama_url") ? body.ollama_url : this.config.ollama_url).trim();
      if (url && !/^(https?:\/\/)?[\w.-]+(:\d{1,5})?\/?$/.test(url))
        return [400, {error: "That doesn't look like an address. Example: 192.168.1.150:11434"}];
      const model = pyStr(has("model") ? body.model : this.config.model).trim();
      const attempts = toInt(has("max_attempts") ? body.max_attempts : this.config.max_attempts);
      if (attempts === null) return [400, {error: "Max attempts must be a number"}];
      if (attempts < 1 || attempts > 10) return [400, {error: "Max attempts must be between 1 and 10"}];
      const strength = toInt(has("min_strength") ? body.min_strength : this.config.min_strength);
      if (strength === null) return [400, {error: "Test strength goal must be a number"}];
      if (strength < 0 || strength > 100) return [400, {error: "Test strength goal must be between 0 and 100"}];
      if (url && !url.startsWith("http")) url = "http://" + url;
      if (url && !/:\d+\/?$/.test(url)) url = url.replace(/\/+$/, "") + ":11434";
      Object.assign(this.config, {ollama_url: url, model: model || this.runs.config.model, max_attempts: attempts, min_strength: strength});
      return [200, {ok: true, config: clone(this.config)}];
    }

    start(body) {
      const mode = body.mode;
      const task = String(body.task == null ? "" : body.task).slice(0, 4000);
      const code = String(body.code == null ? "" : body.code).slice(0, 20000);
      const examples = String(body.examples == null ? "" : body.examples).slice(0, 3000);
      if (mode !== "build" && mode !== "fix") return [400, {error: "Unknown mode"}];
      if (mode === "build" && task.trim().length < 5) return [400, {error: "Describe what you want the program to do."}];
      if (mode === "fix" && !code.trim()) return [400, {error: "Paste the code you want fixed."}];
      if (this.busy()) return [409, {error: "Already working on something. Wait for it to finish, or stop it."}];
      // From here on, the demo can only replay what was recorded
      if (!this.config.ollama_url) return [400, {error: "Set your laptop's Ollama address in ⚙️ Settings first."}];
      const d = this.runs.config;
      if (+this.config.max_attempts !== d.max_attempts || +this.config.min_strength !== d.min_strength)
        return [400, {error: `The recorded runs used the default settings (${d.max_attempts} attempts, ${d.min_strength}% test strength goal). Set them back in ⚙️ Settings to replay one.`}];
      const m = this.match(mode, task, code, examples);
      if (m.error) return [400, {error: m.error}];
      const rec = this.scenario(m.id).job;
      const now = new Date();
      const job = {id: newId(now), mode: rec.mode, task: rec.task, code: rec.code, examples: rec.examples,
        title: rec.title, status: "queued", created: stamp(now), attempts: [], message: "", scenario: m.id};
      this.jobs[job.id] = job;
      notify("queued", {scenario: m.id});
      this.replay(job, rec);
      return [200, {id: job.id}];
    }

    match(mode, task, code, examples) {
      const t = norm(task), ex = norm(examples);
      const only = "This pretend Pi can only replay its recorded runs. Pick one beside this window, " +
        "or ask for something with Roman numerals, a to-do list or a password.";
      const noEx = "That recorded run had no 📝 examples. Clear the examples box, or try the to-do list with examples.";
      if (mode === "fix") {
        if (!/def\s+biggest\s*\(/.test(code)) return {error: "This pretend Pi can only replay its recorded runs. For 🐞 Fix my code, " +
          "use the biggest() code: pick \"Fix my code\" beside this window."};
        return ex ? {error: noEx} : {id: "cheat"};
      }
      if (/\broman\b/.test(t)) return ex ? {error: noEx} : {id: "roman"};
      if (/\bpassword/.test(t)) return ex ? {error: noEx} : {id: "password"};
      if (/\bto ?do\b/.test(t)) {
        if (!ex) return {id: "todo-noex"};
        if (ex === norm(this.scenario("todo").job.examples)) return {id: "todo"};
        return {error: "This pretend Pi only has the to-do list recorded with its own 3 examples. Pick " +
          "\"To-do list + your examples\" beside this window to fill them in."};
      }
      return {error: only};
    }

    cancel(id) {
      const j = this.jobs[id];
      if (!j) return [404, {error: "Not found"}];
      j.cancel = true;
      return [200, {ok: true, note: "It will stop after the AI finishes its current answer."}];
    }

    // ---------- the replay: run_job, step by step, with the recorded results ----------
    async replay(job, rec) {
      await sleep(T.queued / this.speed);
      job.status = "running";
      job.lessons_used = this.lessonsToUse();
      notify("start", {scenario: job.scenario, lessons_used: job.lessons_used.slice()});
      for (let i = 0; i < rec.attempts.length; i++) {
        const ra = rec.attempts[i];
        if (job.cancel) { job.status = "cancelled"; job.message = "Stopped by you."; break; }
        const a = {n: ra.n, kind: ra.kind, phase: "ai", started: Date.now() / 1000, model: this.config.model};
        job.attempts.push(a);
        notify("ai", {scenario: job.scenario, i});
        let t0 = Date.now();
        await sleep(T.ai * (ra.kind === "write" ? 1 : 0.85) / this.speed);
        a.ai_seconds = Math.round((Date.now() - t0) / 1000);
        a.explanation = ra.explanation;
        const lateNote = ra.note && /didn't get any stronger/.test(ra.note);
        if (ra.note && !lateNote) a.note = ra.note;
        if (ra.tests_changed) a.tests_changed = true;
        notify("answered", {scenario: job.scenario, i});
        if (ra.examples_made !== undefined) {         // your examples become locked tests (made once)
          a.phase = "examples";
          notify("examples", {scenario: job.scenario, i});
          t0 = Date.now();
          await sleep(T.examples / this.speed);
          a.examples_seconds = Math.round((Date.now() - t0) / 1000);
          a.examples_made = ra.examples_made;
          if (ra.examples_made) { job.example_tests = ra.example_tests; job.examples_broken = false; }
        }
        Object.assign(a, {solution: ra.solution, tests: ra.tests, example_tests: ra.example_tests, phase: "testing", test_count: ra.test_count});
        notify("testing", {scenario: job.scenario, i});
        await sleep(T.testing / this.speed);
        Object.assign(a, {passed: ra.passed, ran: ra.ran, failures: ra.failures, errors: ra.errors, examples: ra.examples,
          demo: ra.demo, test_output: ra.test_output});
        if (!a.passed) {
          a.phase = "done";
          notify("result", {scenario: job.scenario, i});
          continue;
        }
        if (ra.strength) {
          a.phase = "strength";
          const total = ra.strength.total;
          for (let b = 1; b <= total; b++) {
            a.strength_progress = [b, total];
            notify("bug", {scenario: job.scenario, i, bug: b - 1});
            await sleep(T.bug / this.speed);
          }
          a.strength = {total, caught: ra.strength.caught, score: ra.strength.score, survived: clone(ra.strength.survived)};
          delete a.strength_progress;
        }
        a.phase = "done";
        if (lateNote) a.note = ra.note;
        notify("result", {scenario: job.scenario, i});
      }
      if (job.status === "running") { job.status = rec.status; job.message = rec.message; }
      job.finished = stamp(new Date());
      job.learned = this.learnFrom(job);
      if (job.attempts.some(a => a.tests_changed)) job.tests_changed = true;
      notify("done", {scenario: job.scenario, status: job.status, learned: job.learned.slice()});
    }

    learnFrom(job) {                                   // a port of learn_from
      const kinds = [...new Set(job.attempts.filter(a => a.strength).flatMap(a => a.strength.survived.map(b => b.kind))
        .filter(k => this.L[k]))].sort();
      const now = stamp(new Date());
      for (const k of kinds) {
        const e = this.lessons[k] || (this.lessons[k] = {count: 0, used: 0});
        e.count += 1; e.last = now;
      }
      const tested = job.attempts.some(a => a.strength);
      for (const k of job.lessons_used || []) {
        const e = this.lessons[k] || (this.lessons[k] = {count: 0, used: 0});
        e.used = (e.used || 0) + 1;
        if (tested && !kinds.includes(k)) e.helped = (e.helped || 0) + 1;
      }
      return kinds;
    }

    handle(method, path, body, contentType) {
      if (method === "GET") {
        if (path === "/api/status") return [200, this.status()];
        if (path === "/api/lessons") return [200, this.lessonsGet()];
        if (path === "/api/jobs") return [200, this.jobList()];
        const m = path.match(/^\/api\/jobs\/([\w-]+)$/);
        if (m) { const j = this.job(m[1]); return j ? [200, j] : [404, {error: "Not found"}]; }
        return [404, "Not found"];
      }
      if (!String(contentType || "").startsWith("application/json")) return [415, {error: "Expected JSON"}];
      let data;
      try { data = JSON.parse(body || "{}"); } catch (e) { return [400, {error: "Bad request"}]; }
      if (!data || typeof data !== "object" || Array.isArray(data)) return [400, {error: "Bad request"}];
      if (path === "/api/jobs") return this.start(data);
      if (path === "/api/config") return this.setConfig(data);
      if (path === "/api/lessons") return this.lessonsPost(data);
      const m = path.match(/^\/api\/jobs\/([\w-]+)\/cancel$/);
      if (m && this.jobs[m[1]]) return this.cancel(m[1]);
      return [404, "Not found"];
    }
  }

  function toInt(v) {                                  // like Python's int(): "5" and 5 work, "5.5", "abc" and None don't
    if (typeof v === "boolean") return v ? 1 : 0;
    if (typeof v === "number") return Number.isFinite(v) ? Math.trunc(v) : null;
    if (typeof v !== "string") return null;
    const s = v.trim();
    return /^[+-]?\d+(_\d+)*$/.test(s) ? parseInt(s.replace(/_/g, ""), 10) : null;
  }

  function pyStr(v) {                                  // like Python's str() for what JSON can carry
    if (v === null) return "None";
    if (v === true) return "True";
    if (v === false) return "False";
    if (typeof v === "number" && Number.isInteger(v) && !Object.is(v, -0)) return String(v);
    return typeof v === "string" ? v : JSON.stringify(v);
  }

  // The project page listens to these to show what's happening behind the scenes
  function notify(type, detail) {
    try {
      const host = window.parent !== window && window.parent.autofixDemo;
      if (host && host.event) host.event(type, detail);
    } catch (e) { /* the page isn't there: standalone */ }
  }

  function install(win) {
    const pi = new FakePi(RUNS);
    win.fakePi = pi;
    const realFetch = win.fetch.bind(win);
    win.fetch = async function (input, init) {
      init = init || {};
      const url = new URL(typeof input === "string" ? input : input.url, win.location.href);
      if (url.origin !== win.location.origin || !url.pathname.startsWith("/api/")) return realFetch(input, init);
      const method = (init.method || "GET").toUpperCase();
      const headers = new Headers(init.headers || {});
      await sleep((30 + Math.random() * 70) / 1000);
      const [code, obj] = pi.handle(method, url.pathname, init.body, headers.get("Content-Type"));
      const text = typeof obj === "string" ? obj : JSON.stringify(obj);
      return new Response(text, {status: code, headers: {"Content-Type": typeof obj === "string" ? "text/plain" : "application/json"}});
    };
    const inPage = win.parent !== win;
    let saved = null;
    try { saved = win.localStorage.getItem("theme"); } catch (e) { /* private mode */ }
    if (inPage && !saved) win.document.documentElement.dataset.theme = "dark";
    if (!inPage) {
      win.addEventListener("DOMContentLoaded", () => {
        const bar = win.document.createElement("div");
        bar.setAttribute("role", "note");
        bar.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:50;padding:9px 16px;background:#111827;color:#e5e7eb;" +
          "font:13px/1.45 system-ui,sans-serif;text-align:center;border-top:1px solid #374151";
        bar.innerHTML = "Demo: a pretend Pi replays runs recorded from the real Pi AutoFix. Ask for Roman numerals, a to-do list or a password. " +
          '<a href="../#try" style="color:#93c5fd">← Back to the project page</a>';
        win.document.body.appendChild(bar);
        win.document.body.style.paddingBottom = "48px";
      });
    }
  }

  if (typeof module !== "undefined" && module.exports) module.exports = {FakePi, toInt, pyStr, norm};
  else install(window);
})();
