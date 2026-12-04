// The pretend Pi for the demo: answers the website's /api/... requests inside your browser, the way server.py does
// on the real Raspberry Pi, but with PRETEND prices (made-up random walks). The search, the % changes, the screener,
// live prices and the price-alert rules are copies of server.py's code, so the real website works unchanged on top.
(function (root) {
  "use strict";
  const isNode = typeof module !== "undefined" && module.exports;
  const S = isNode ? require("./smartsearch.js") : root.SmartSearchJS;
  const COMPANIES = isNode ? require("./companies.js") : root.STOCK_COMPANIES;

  // the same settings as server.py
  const SCREENER_REFRESH = 60, LIVE_MAX = 45, LIVE_IDLE = 30, ALERT_CHECK = 10;
  const PERIOD_DAYS = { "1w": 5, "1m": 21, "6m": 126 };
  const ALERT_KINDS = ["above", "below", "move"];
  // index, name, yesterday's close (pretend), how much it swings compared to the whole list
  const INDICES = [["^GSPC", "S&P 500", 7650, 1.0], ["^NDX", "Nasdaq 100", 29100, 1.25], ["^DJI", "Dow Jones", 52600, 0.85], ["^RUT", "Russell 2000", 2770, 1.35]];
  const DAYS = 2520;                       // ten years of trading days, for the "Max" chart
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MOODS = { calm: 0, rally: 0.0007, selloff: -0.0007 };   // drift per second while the demo runs

  // ---------- small helpers ----------
  const pct = (now, then) => (now == null || !then ? null : Math.round((now / then - 1) * 10000) / 100);
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const intradayLabel = (d) => `${MONTHS[d.getMonth()]} ${pad(d.getDate())} ${hm(d)}`;
  const money = (v) => "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const hex = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("");
  function seedOf(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) {                     // mulberry32: the same pretend history every time you open the page
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function gauss(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
  function pyFloat(v) {                    // like Python's float(): numbers and number-looking text only
    if (typeof v === "number") return v;
    if (typeof v === "string" && /^\s*[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i.test(v)) return parseFloat(v);
    return NaN;
  }
  // a wiggly path from a to b in n steps (a "Brownian bridge"), for intraday charts
  function bridge(r, a, b, n, sig) {
    const w = [0];
    for (let i = 1; i <= n; i++) w.push(w[i - 1] + gauss(r) * sig);
    return w.map((x, i) => a * Math.exp(Math.log(b / a) * (i / n) + x - w[n] * (i / n)));
  }

  class FakePi {
    constructor(opts = {}) {
      this.now = opts.now || (() => Date.now());
      this.notify = opts.notify || (() => true);
      this.store = opts.store || null;     // where alerts and search memory are kept (localStorage in a browser)
      this.mood = "calm";
      const t0 = new Date(this.now());
      this.t0 = this.now();
      this.day = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate());
      this.openAt = new Date(this.day.getTime() + 9.5 * 3600e3);     // the pretend market opened at 9:30
      this.startAt = new Date(this.day.getTime() + 11 * 3600e3);     // and the demo starts at 11:00
      this.days = [];                                                // trading days before today, oldest first
      for (let d = new Date(this.day); this.days.length < DAYS;) {
        d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
        if (d.getDay() !== 0 && d.getDay() !== 6) this.days.unshift(d);
      }
      const today = rng(seedOf("market " + ymd(this.day)));
      this.marketToday = gauss(today) * 0.008;
      const sectorToday = {};
      this.stocks = {}; this.profiles = {}; this.history = {}; this.series = {}; this.truth = {}; this.meta = {};
      for (const c of COMPANIES) {
        const r = rng(seedOf(c.symbol));
        const size = c.cap > 500e9 ? 0.26 : c.cap > 50e9 ? 0.32 : c.cap > 10e9 ? 0.42 : 0.6;
        const vol = size * (0.8 + 0.45 * r()), mu = -0.05 + 0.35 * r(), beta = 0.7 + 0.7 * r();
        const sig = vol / Math.sqrt(252);
        const closes = new Float64Array(DAYS);                       // pretend history, made backwards from yesterday's close
        closes[DAYS - 1] = c.price;
        for (let i = DAYS - 1; i > 0; i--) closes[i - 1] = closes[i] / Math.exp(mu / 252 - sig * sig / 2 + sig * gauss(r));
        this.series[c.symbol] = closes;
        if (!(c.sector in sectorToday)) sectorToday[c.sector] = gauss(today) * 0.006;
        const r2 = rng(seedOf(c.symbol + ymd(this.day)));
        const move = beta * this.marketToday + sectorToday[c.sector] + gauss(r2) * sig * 0.8;
        const turnover = 0.003 + 0.012 * r();
        this.meta[c.symbol] = { sig, beta, shares: c.cap / c.price, turnover, sector: c.sector };
        this.truth[c.symbol] = c.price * (1 + move);                 // the "real" pretend price, moving every second
        this.stocks[c.symbol] = { symbol: c.symbol, name: c.name, price: null, netchange: null, "1d": null, cap: c.cap,
          volume: null, sector: c.sector, industry: null, country: c.country, ipo: null, prev: c.price };
        this.profiles[c.symbol] = c.ceo || c.hq ? { ceo: c.ceo, hq: c.hq, website: c.website } : {};
      }
      this.startPrice = Object.assign({}, this.truth);
      this.samples = [];                                             // every 5 pretend minutes: all prices, for the 1D chart
      this.status = { updated: null, updated_ts: 0, source: "pretend", crawl_done: 0, crawl_total: COMPANIES.length, profiles_ok: true };
      this.live = {}; this.liveWanted = {};
      this.liveState = { enabled: true, connected: true, subscribed: new Set(), error: null };
      this.secs = 0;
      this.refreshPrices();
      for (const c of COMPANIES) this.history[c.symbol] = this.historyRefs(c.symbol);
      this.status.crawl_done = COMPANIES.length;
      // search memory and alerts, kept between visits like the Pi's search_memory.json and alerts.json
      this.memory = new S.Memory(this.store && this.store.sub("memory"));
      this.smart = new S.SmartSearch(this.memory);
      const saved = (this.store && this.store.sub("alerts").load()) || {};
      this.alerts = { topic: saved.topic || "", rules: saved.rules || [], log: saved.log || [] };
      if (!this.alerts.topic) { this.alerts.topic = "pi-stocks-" + hex(16); this.saveAlerts(); }
    }

    // the pretend clock: 11:00 on today's date when the demo starts, then real time
    clock() { return new Date(this.startAt.getTime() + (this.now() - this.t0)); }

    // ---------- the jobs server.py runs in the background ----------
    second() {                                                      // move every pretend price a little, once a second
      this.secs++;
      const r = Math.random, drift = MOODS[this.mood] || 0, mkt = gauss(r), sec = {};
      for (const sym in this.truth) {
        const m = this.meta[sym];
        if (!(m.sector in sec)) sec[m.sector] = gauss(r);
        const s = (m.sig / Math.sqrt(23400)) * 3;                    // a bit livelier than a real market, for the demo
        this.truth[sym] *= Math.exp(drift * m.beta + s * (0.5 * mkt + 0.35 * sec[m.sector] + gauss(r)));
      }
      this.streamLive();
      if (this.secs % 300 === 0) this.samples.push({ t: this.clock(), p: Object.assign({}, this.truth) });
      if (this.secs % SCREENER_REFRESH === 0) this.refreshPrices();
      if (this.secs % ALERT_CHECK === 0) this.checkAlerts();
    }
    advance(ms) { for (let i = 0; i < Math.round(ms / 1000); i++) this.second(); }   // for tests

    refreshPrices() {                                               // "Nasdaq's screener": every stock, once a minute
      const frac = Math.min(1, (this.clock() - this.openAt) / (6.5 * 3600e3));
      for (const sym in this.stocks) {
        const s = this.stocks[sym], m = this.meta[sym], p = Math.round(this.truth[sym] * 100) / 100;
        s.price = p; s.netchange = Math.round((p - s.prev) * 100) / 100; s["1d"] = pct(p, s.prev);
        s.cap = Math.round(m.shares * p); s.volume = Math.round(m.shares * m.turnover * (0.25 + frac));
      }
      const c = this.clock();
      this.status.updated = `${ymd(c)} ${hm(c)} (pretend prices)`;
      this.status.updated_ts = this.now() / 1000;
    }

    historyRefs(sym) {                                              // server.py's history_refs(), on a 1-year window
      const all = this.series[sym], closes = Array.from(all.slice(DAYS - 252)).concat([this.stocks[sym].price]);
      const dates = this.days.slice(DAYS - 252).concat([this.day]);
      const refs = {};
      for (const [k, d] of Object.entries(PERIOD_DAYS)) if (closes.length > d) refs[k] = closes[closes.length - 1 - d];
      refs["1y"] = closes[0];
      const prevYear = closes.filter((c, i) => dates[i].getFullYear() < this.day.getFullYear());
      if (prevYear.length) refs.ytd = prevYear[prevYear.length - 1];
      refs.hi = Math.max(...closes); refs.lo = Math.min(...closes); refs.t = this.now() / 1000;
      return refs;
    }

    liveTargets() {                                                 // like live_targets(): on screen first, then alert stocks
      const now = this.now() / 1000;
      const wanted = Object.keys(this.liveWanted).filter((s) => now - this.liveWanted[s] < LIVE_IDLE)
        .sort((a, b) => this.liveWanted[b] - this.liveWanted[a]);
      const out = [];
      for (const s of wanted.concat(this.alerts.rules.map((r) => r.symbol))) if (!out.includes(s) && s in this.stocks) out.push(s);
      return out.slice(0, LIVE_MAX);
    }

    streamLive() {                                                  // "Finnhub": trades for up to 45 stocks
      this.liveState.subscribed = new Set(this.liveTargets());
      const t = this.now() / 1000;
      for (const s of this.liveState.subscribed) if (Math.random() < 0.7) this.live[s] = { p: Math.round(this.truth[s] * 100) / 100, t };
    }

    rowFor(s) {                                                     // server.py's row_for()
      const h = this.history[s.symbol] || {};
      const out = Object.assign({}, s);
      const tick = this.live[s.symbol];
      if (tick && tick.t >= this.status.updated_ts - 120) {
        out.price = tick.p; out.live = true;
        if (s.prev) { out.netchange = Math.round((tick.p - s.prev) * 10000) / 10000; out["1d"] = pct(tick.p, s.prev); }
      }
      for (const k of ["1w", "1m", "6m", "ytd", "1y"]) out[k] = pct(out.price, h[k]);
      out.ceo = (this.profiles[s.symbol] || {}).ceo || null;
      return out;
    }

    // ---------- the API (same endpoints and answers as server.py) ----------
    apiScreener(qs) {
      const g = (k, d = "") => { const v = qs.get(k); return v === null || v === "" ? d : v; };   // parse_qs drops empty values
      const num = (t) => { const v = pyFloat(String(t).replace(/[$,%]/g, "")); return isNaN(v) ? null : v; };
      const sector = g("sector"), period = g("period", "1d"), sort = g("sort", period), order = g("order", "desc");
      const mincap = num(g("mincap", "0")) || 0, maxcap = num(g("maxcap", "0")) || 0;
      const text = g("q").trim().toLowerCase(), cq = S.cleanQuery(text);
      const symbols = g("symbols").toUpperCase().split(",").filter(Boolean);
      const offset = Math.trunc(num(g("offset", "0")) || 0), limit = Math.min(Math.trunc(num(g("limit", "50")) || 50), 200);
      const pool = symbols.length ? symbols.filter((s) => s in this.stocks).map((s) => this.stocks[s]) : Object.values(this.stocks);
      let rows = [];
      for (const s of pool) {
        if (sector && s.sector !== sector) continue;
        if (mincap && (s.cap || 0) < mincap) continue;
        if (maxcap && (s.cap || 0) > maxcap) continue;
        if (text && !s.symbol.toLowerCase().includes(text) && S.nameMatch(cq, s.name) === null) continue;
        rows.push(this.rowFor(s));
      }
      const dir = order === "desc" ? -1 : 1;
      if (["symbol", "name", "sector"].includes(sort)) {
        rows.sort((a, b) => { const x = a[sort] || "", y = b[sort] || ""; return (x < y ? -1 : x > y ? 1 : 0) * dir; });
      } else {
        const have = rows.filter((r) => r[sort] != null), missing = rows.filter((r) => r[sort] == null);
        have.sort((a, b) => (a[sort] - b[sort]) * dir);
        rows = have.concat(missing);
      }
      return { total: rows.length, rows: rows.slice(offset, offset + limit) };
    }

    apiSectors() {
      const groups = {};
      for (const s of Object.values(this.stocks)) {
        if (s["1d"] == null || !s.cap) continue;
        const g = groups[s.sector] || (groups[s.sector] = [0, 0, 0]);
        g[0] += s["1d"] * s.cap; g[1] += s.cap; g[2] += 1;
      }
      return Object.entries(groups).filter(([, v]) => v[1] > 0)
        .map(([k, v]) => ({ sector: k, change: Math.round((v[0] / v[1]) * 100) / 100, cap: v[1], count: v[2] }))
        .sort((a, b) => b.change - a.change);
    }

    apiMarket() {                                                   // the four index cards
      let w = 0, total = 0;
      for (const sym in this.truth) { const c = this.stocks[sym].cap; w += (this.truth[sym] / this.stocks[sym].prev - 1) * c; total += c; }
      const avg = w / total;
      return INDICES.map(([sym, name, prev, beta]) => {
        const r = rng(seedOf(sym)), spark = [prev];
        for (let i = 0; i < 21; i++) spark.unshift(spark[0] / Math.exp(0.0004 + 0.009 * beta * gauss(r)));
        const price = prev * (1 + beta * avg);
        return { symbol: sym, name, price, change: pct(price, prev), live: true, spark: spark.concat([price]) };
      });
    }

    apiLive(qs) {
      const syms = (qs.get("symbols") || "").toUpperCase().split(",").filter(Boolean).slice(0, 200);
      const now = this.now() / 1000;
      const pool = syms.filter((s) => s in this.stocks).map((s) => this.stocks[s]);
      pool.forEach((p, i) => { this.liveWanted[p.symbol] = Math.max(this.liveWanted[p.symbol] || 0, now - i * 0.001); });
      const quotes = {};
      for (const s of pool) { const r = this.rowFor(s); quotes[s.symbol] = { p: r.price, c: r["1d"], n: r.netchange, live: r.live || false }; }
      return { connected: this.liveState.connected, enabled: this.liveState.enabled, error: this.liveState.error, quotes };
    }

    searchContext() { return { bySymbol: this.stocks, profiles: this.profiles, memory: this.memory, smart: this.smart }; }
    apiSearch(q) { return S.apiSearch(q, this.searchContext()); }
    apiSearchLearn(body) {
      const q = String(body.q ?? "").slice(0, 80), sym = String(body.symbol ?? "").toUpperCase();
      if (q.trim() && sym in this.stocks) { this.memory.learn(q, sym); return { ok: true }; }
      return { ok: false };
    }

    apiQuote(sym) {
      const s = this.stocks[sym];
      if (!s) return null;
      const out = this.rowFor(s), h = this.history[sym] || {};
      out.hi52 = h.hi; out.lo52 = h.lo;
      out.profile = this.profiles[sym] || {};
      out.profiles_ok = true;
      return out;
    }

    intraday(sym) {                                       // today's 5-minute prices so far
      const r = rng(seedOf(sym + " intraday " + ymd(this.day)));
      const s = this.stocks[sym], m = this.meta[sym];
      const gap = s.prev * Math.exp(gauss(r) * m.sig * 0.3);
      const pts = bridge(r, gap, this.startPrice[sym], 18, m.sig * 0.12).map((p, i) => [new Date(this.openAt.getTime() + i * 300e3), p]);
      for (const x of this.samples) pts.push([x.t, x.p[sym]]);
      pts.push([this.clock(), this.truth[sym]]);
      return pts;
    }

    apiChart(sym, rng_) {
      if (!(sym in this.stocks)) return null;
      const closes = this.series[sym], now = this.truth[sym];
      const daily = (n, step = 1) => {
        const idx = [];
        for (let i = DAYS - 1; i >= Math.max(0, DAYS - n); i -= step) idx.unshift(i);
        return { labels: idx.map((i) => ymd(this.days[i])).concat([ymd(this.day)]), closes: idx.map((i) => closes[i]).concat([now]) };
      };
      let d;
      if (rng_ === "1d") {
        const pts = this.intraday(sym);
        d = { labels: pts.map((p) => intradayLabel(p[0])), closes: pts.map((p) => p[1]) };
      } else if (rng_ === "5d") {
        const labels = [], vals = [], m = this.meta[sym];
        for (let k = 4; k >= 1; k--) {                              // the 4 days before today, every 30 minutes
          const i = DAYS - k, day = this.days[i], r = rng(seedOf(sym + " 5d " + ymd(day)));
          const path = bridge(r, closes[i - 1], closes[i], 13, m.sig * 0.25);
          for (let j = 1; j <= 13; j++) { labels.push(intradayLabel(new Date(day.getTime() + (9.5 + (j - 1) * 0.5) * 3600e3))); vals.push(path[j]); }
        }
        this.intraday(sym).forEach((p, i, all) => { if (i % 6 === 0 || i === all.length - 1) { labels.push(intradayLabel(p[0])); vals.push(p[1]); } });
        d = { labels, closes: vals };
      } else if (rng_ === "1m") d = daily(21);
      else if (rng_ === "6m") d = daily(125);
      else if (rng_ === "ytd") d = daily(this.days.filter((x) => x.getFullYear() === this.day.getFullYear()).length);
      else if (rng_ === "5y") d = daily(1260, 5);
      else if (rng_ === "max") d = daily(DAYS, 21);
      else d = daily(251);                                          // 1y, and anything unknown, like server.py
      return { labels: d.labels, closes: d.closes.map((c) => Math.round(c * 10000) / 10000), price: Math.round(now * 100) / 100 };
    }

    apiStatus() {
      return Object.assign({}, this.status, { stocks: Object.keys(this.stocks).length, profiles: Object.keys(this.profiles).length,
        live_enabled: this.liveState.enabled, live_connected: this.liveState.connected,
        live_streaming: this.liveState.subscribed.size, live_error: this.liveState.error });
    }

    // ---------- price alerts: server.py's check_rule(), word for word ----------
    saveAlerts() { if (this.store) this.store.sub("alerts").save(this.alerts); }
    alertQuote(sym) {
      const s = this.stocks[sym];
      if (!s || s.price == null) return null;
      const r = this.rowFor(s);
      return [r.price, r["1d"]];
    }
    checkRule(rule, price, change, today) {
      const sym = rule.symbol, value = rule.value;
      if (rule.kind === "move") {
        if (change != null && Math.abs(change) >= value && rule.fired_on !== today) {
          rule.fired_on = today;                                    // at most once a day
          return `${sym} is ${change >= 0 ? "up" : "down"} ${Math.abs(change).toFixed(1)}% today at ${money(price)}`;
        }
        return null;
      }
      const above = rule.kind === "above";
      const crossed = above ? price >= value : price <= value;
      if (crossed && (rule.armed ?? true)) {
        rule.armed = false;                                         // fire once per crossing
        return `${sym} ${above ? "rose above" : "fell below"} ${money(value)} (now ${money(price)})`;
      }
      if (!crossed && !(rule.armed ?? true)) {
        // re-arm once the price is clearly back on the other side, so small wiggles don't spam you
        if (above ? price < value * 0.995 : price > value * 1.005) rule.armed = true;
      }
      return null;
    }
    checkAlerts() {
      const c = this.clock(), today = ymd(c), fired = [];
      for (const rule of this.alerts.rules) {
        const q = this.alertQuote(rule.symbol);
        const text = q ? this.checkRule(rule, q[0], q[1], today) : null;
        if (text) fired.push([rule.symbol, text]);
      }
      for (const [sym, text] of fired) {
        const sent = this.notify({ title: `${sym} price alert`, message: text, tags: "chart_with_upwards_trend", topic: this.alerts.topic }) !== false;
        this.alerts.log = this.alerts.log.concat([{ time: `${ymd(c)} ${hm(c)}`, symbol: sym, text, sent }]).slice(-100);
      }
      this.saveAlerts();
      return fired;
    }
    apiAlertsGet(qs) {
      const sym = (qs.get("symbol") || "").toUpperCase();
      const rules = this.alerts.rules.filter((r) => !sym || r.symbol === sym).map((r) => Object.assign({}, r));
      for (const r of rules) { const q = this.alertQuote(r.symbol); r.price = q ? q[0] : null; }
      return { topic: this.alerts.topic, rules, log: this.alerts.log.slice(-30).reverse() };
    }
    apiAlertsPost(body) {
      const action = body.action;
      if (action === "test") {
        const ok = this.notify({ title: "Pi Stock Tracker", message: "Test notification - your price alerts are working!", tags: "white_check_mark", topic: this.alerts.topic }) !== false;
        return { ok, error: ok ? null : "Couldn't reach ntfy.sh - is the Pi online?" };
      }
      if (action === "delete") { this.alerts.rules = this.alerts.rules.filter((r) => r.id !== body.id); this.saveAlerts(); return { ok: true }; }
      if (action !== "add") return { ok: false, error: "Unknown action" };
      const sym = String(body.symbol ?? "").toUpperCase(), kind = body.kind;
      const value = pyFloat(body.value);
      if (isNaN(value)) return { ok: false, error: "Enter a number" };
      if (!ALERT_KINDS.includes(kind) || !(value > 0 && value < 10000000)) return { ok: false, error: "Enter a number above 0" };
      const q = this.alertQuote(sym);
      if (!q) return { ok: false, error: "Unknown stock" };
      const c = this.clock();
      const rule = { id: hex(8), symbol: sym, kind, value, created: `${ymd(c)} ${hm(c)}` };
      let note = "";
      if (kind !== "move") {
        const above = kind === "above";
        rule.armed = above ? q[0] < value : q[0] > value;
        if (!rule.armed) note = `${sym} is already ${above ? "above" : "below"} ${money(value)}. You'll get a notification the next time it ${above ? "rises above" : "falls below"} it.`;
      }
      if (this.alerts.rules.length >= 100) return { ok: false, error: "You can have up to 100 alerts" };
      this.alerts.rules.push(rule);
      this.saveAlerts();
      return { ok: true, note };
    }

    // ---------- the web server: one request in, [status, JSON] out ----------
    handle(method, path, qs, body, contentType) {
      if (method === "POST") {
        if (!String(contentType || "").startsWith("application/json")) return [415, { ok: false, error: "Expected JSON" }];
        let data;
        try { data = JSON.parse(body || "{}"); } catch (e) { return [400, { ok: false, error: "Bad request" }]; }
        const isObj = data && typeof data === "object" && !Array.isArray(data);
        if (path === "/api/alerts" && isObj) return [200, this.apiAlertsPost(data)];
        if (path === "/api/search/learn" && isObj) return [200, this.apiSearchLearn(data)];
        return [404, "Not found"];
      }
      const sym = (qs.get("symbol") || "").toUpperCase(), valid = /^[A-Z0-9.\-^/]{1,12}$/.test(sym);
      switch (path) {
        case "/api/screener": return [200, this.apiScreener(qs)];
        case "/api/sectors": return [200, this.apiSectors()];
        case "/api/market": return [200, this.apiMarket()];
        case "/api/search": return [200, this.apiSearch(qs.get("q") || "")];
        case "/api/status": return [200, this.apiStatus()];
        case "/api/live": return [200, this.apiLive(qs)];
        case "/api/alerts": return [200, this.apiAlertsGet(qs)];
        case "/api/quote": { const d = valid ? this.apiQuote(sym) : null; return d ? [200, d] : [404, { error: "Unknown stock" }]; }
        case "/api/chart": { const d = valid ? this.apiChart(sym, qs.get("range") || "1y") : null; return d ? [200, d] : [404, { error: "No chart data" }]; }
        default: return [404, "Not found"];
      }
    }

    setMood(m) { if (m in MOODS) this.mood = m; return this.mood; }
    forgetSearches() { this.memory.forget(); }
    resetAlerts() { this.alerts.rules = []; this.alerts.log = []; this.saveAlerts(); }
  }

  // ---------- in a browser: answer the website's fetch() calls ----------
  function browserStore(prefix) {
    const make = (name) => ({
      load() { try { return JSON.parse(localStorage.getItem(prefix + name)); } catch (e) { return null; } },
      save(v) { try { localStorage.setItem(prefix + name, JSON.stringify(v)); } catch (e) { /* private mode: forget on reload */ } },
    });
    return { sub: make };
  }

  function install(win) {
    const inPage = win.parent !== win;
    const host = () => { try { return inPage && win.parent.stockDemo ? win.parent.stockDemo : null; } catch (e) { return null; } };   // the project page's phone
    const pi = new FakePi({ store: browserStore("akshajtech:stocks:"), notify: (n) => (host() ? host().notify(n) : toast(win, n)) });
    const real = win.fetch.bind(win);
    win.fetch = async (input, init = {}) => {
      const url = new URL(typeof input === "string" ? input : input.url, win.location.href);
      if (url.origin !== win.location.origin || !url.pathname.startsWith("/api/")) return real(input, init);
      await new Promise((r) => setTimeout(r, 25 + Math.random() * 80));        // about as quick as a Pi on Wi-Fi
      const headers = new Headers(init.headers || {});
      const [status, obj] = pi.handle((init.method || "GET").toUpperCase(), url.pathname, url.searchParams, init.body, headers.get("Content-Type"));
      return new Response(typeof obj === "string" ? obj : JSON.stringify(obj), { status, headers: { "Content-Type": typeof obj === "string" ? "text/plain" : "application/json" } });
    };
    setInterval(() => pi.second(), 1000);
    win.fakePi = pi;
    if (!inPage) win.addEventListener("DOMContentLoaded", () => banner(win));
    else {                                   // on the project page: start dark like the page, unless you picked a theme
      try { if (!win.localStorage.getItem("theme")) win.document.documentElement.dataset.theme = "dark"; } catch (e) { /* fine either way */ }
    }
    return pi;
  }

  function banner(win) {                     // opened on its own (not inside the project page): say it's a demo
    const d = win.document, b = d.createElement("div");
    b.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:50;padding:8px 14px;background:#0b2540;color:#cfe8ff;font:13px/1.4 system-ui,sans-serif;text-align:center";
    b.innerHTML = 'Demo with <b>pretend prices</b>, running in your browser. <a style="color:#7dd3fc" href="../#try">← Back to the project page</a>';
    d.body.appendChild(b);
    d.body.style.paddingBottom = "44px";
  }
  function toast(win, n) {
    const d = win.document, t = d.createElement("div");
    t.style.cssText = "position:fixed;right:14px;top:70px;z-index:60;max-width:320px;padding:12px 14px;border-radius:14px;background:#1f2937;color:#f9fafb;box-shadow:0 12px 30px rgba(0,0,0,.4);font:13px/1.4 system-ui,sans-serif";
    const b = d.createElement("b"); b.textContent = "🔔 " + n.title;
    const p = d.createElement("div"); p.textContent = n.message;
    t.append(b, p); d.body.appendChild(t);
    setTimeout(() => t.remove(), 6000);
    return true;
  }

  if (isNode) module.exports = { FakePi };
  else { root.FakePi = FakePi; install(root); }
})(typeof window !== "undefined" ? window : globalThis);
