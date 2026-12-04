// A JavaScript copy of the tracker's smart search: smartsearch.py, plus api_search() from server.py.
// Same rules, same numbers, so the demo on this page finds the same stocks the Pi would.
// (Checked against the Python version with the same company list: see the build log.)
(function (root) {
  "use strict";

  // ------------------------------------------------------------ cleaning names
  const FILLER = new Set(["the", "inc", "incorporated", "corp", "corporation", "co", "company", "ltd", "limited", "plc", "llc", "lp",
    "common", "stock", "class", "shares", "ordinary", "depositary", "ads", "adr", "sa", "nv", "ag", "se"]);
  const ALIASES = { google: "alphabet", youtube: "alphabet", facebook: "meta platforms", instagram: "meta platforms",
    whatsapp: "meta platforms", snapchat: "snap" };       // brand names -> the company that owns them
  const nameCache = new Map();

  function nameWords(text) {
    const t = String(text || "").toLowerCase().split("&").join(" and ").split("'").join("").split("’").join("");
    return t.replace(/[^a-z0-9]+/g, " ").split(" ").filter((w) => w && !FILLER.has(w));
  }

  function cleanName(name) {        // [words, the words joined together, just the letters]
    if (!nameCache.has(name)) {
      const words = nameWords(name);
      nameCache.set(name, [words, words.join(""), String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "")]);
    }
    return nameCache.get(name);
  }

  function cleanQuery(query) {
    let q = nameWords(query);
    if (q.length > 1) { const long = q.filter((w) => w.length > 1); if (long.length) q = long; }   // a lone "a" from "Class A"
    return q.length ? [q, q.join("")] : null;
  }

  const sameList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

  // 0 = the whole name, 1 = the start of the name, 2 = somewhere in the name, null = no match
  function nameMatch(cq, name) {
    if (!cq) return null;
    const [q, qj] = cq;
    const [words, joined, letters] = cleanName(name);
    if (sameList(q, words) || qj === joined) return 0;
    if (joined.startsWith(qj) || letters.startsWith(qj)) return 1;
    if (q.every((x) => words.some((w) => w.startsWith(x))) || joined.includes(qj) || letters.includes(qj)) return 2;
    return null;
  }

  // ------------------------------------------------------------ 1. the typo model
  const ROWS = ["1234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm"];
  const KEY_POS = {};
  ROWS.forEach((row, r) => [...row].forEach((c, i) => { KEY_POS[c] = [r, i + [0, 0, 0.25, 0.75][r]]; }));

  function neighbors(a, b) {
    if (!(a in KEY_POS) || !(b in KEY_POS)) return false;
    const [r1, c1] = KEY_POS[a], [r2, c2] = KEY_POS[b];
    return Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1.0;
  }

  // The table of smallest costs. d[i][j] = cost of typing typed[0..i) when you meant meant[0..j).
  function costTable(typed, meant) {
    const n = typed.length, m = meant.length;
    const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = 1; i <= n; i++) d[i][0] = d[i - 1][0] + (i > 1 && typed[i - 1] === typed[i - 2] ? 0.5 : 1);
    for (let j = 1; j <= m; j++) d[0][j] = d[0][j - 1] + (j > 1 && meant[j - 1] === meant[j - 2] ? 0.5 : 1);
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        const a = typed[i - 1], b = meant[j - 1];
        const extra = i > 1 && a === typed[i - 2] ? 0.5 : 1;            // typed a letter one time too many
        const missed = j > 1 && b === meant[j - 2] ? 0.5 : 1;           // missed one of a double letter
        const swap = a === b ? 0 : (neighbors(a, b) ? 0.5 : 1);        // pressed a different key
        let best = Math.min(d[i - 1][j] + extra, d[i][j - 1] + missed, d[i - 1][j - 1] + swap);
        if (i > 1 && j > 1 && a === meant[j - 2] && typed[i - 2] === b && a !== b) best = Math.min(best, d[i - 2][j - 2] + 0.6);   // two letters swapped
        d[i][j] = best;
      }
    }
    return d;
  }
  const typoCost = (typed, meant) => costTable(typed, meant)[typed.length][meant.length];

  // The same sum, step by step, for showing on the page: which mistake cost what.
  function typoSteps(typed, meant) {
    const d = costTable(typed, meant), out = [];
    const eq = (x, y) => Math.abs(x - y) < 1e-9;
    let i = typed.length, j = meant.length;
    while (i > 0 || j > 0) {
      const a = typed[i - 1], b = meant[j - 1];
      if (i > 0 && j > 0) {
        const swap = a === b ? 0 : (neighbors(a, b) ? 0.5 : 1);
        if (eq(d[i][j], d[i - 1][j - 1] + swap)) {
          out.push({ kind: a === b ? "same" : swap === 0.5 ? "near" : "wrong", typed: a, meant: b, cost: swap }); i--; j--; continue;
        }
        if (i > 1 && j > 1 && a === meant[j - 2] && typed[i - 2] === b && a !== b && eq(d[i][j], d[i - 2][j - 2] + 0.6)) {
          out.push({ kind: "swap", typed: typed[i - 2] + a, meant: b + a, cost: 0.6 }); i -= 2; j -= 2; continue;
        }
      }
      if (i > 0) {
        const extra = i > 1 && a === typed[i - 2] ? 0.5 : 1;
        if (eq(d[i][j], d[i - 1][j] + extra)) { out.push({ kind: extra === 0.5 ? "twice" : "extra", typed: a, meant: "", cost: extra }); i--; continue; }
      }
      const missed = j > 1 && b === meant[j - 2] ? 0.5 : 1;
      out.push({ kind: missed === 0.5 ? "once" : "missed", typed: "", meant: b, cost: missed }); j--;
    }
    return out.reverse();
  }

  const allowed = (length) => (length <= 2 ? 0 : length <= 4 ? 1 : length <= 7 ? 2 : 3);

  function trigrams(word) {
    const w = "^" + word + "$", out = new Set();
    for (let i = 0; i < w.length - 2; i++) out.add(w.slice(i, i + 3));
    return out;
  }

  function deletes(word) {          // the trick from the SymSpell spell checker
    const out = new Set([word]);
    for (let i = 0; i < word.length; i++) out.add(word.slice(0, i) + word.slice(i + 1));
    return out;
  }

  // ------------------------------------------------------------ 2. the popularity model (and what it learned)
  // Kept as a list of [search, {symbol: times picked}], oldest first, like the Python dict.
  class Memory {
    constructor(store, size = 1000) { this.store = store || null; this.size = size; this.picks = (this.store && this.store.load()) || []; }
    static key(typed) { return nameWords(typed).join(" ") || String(typed || "").trim().toLowerCase(); }
    learn(typed, symbol) {
      const k = Memory.key(typed);
      if (!k || k.length > 60) return;
      if (this.store) this.picks = this.store.load() || this.picks;   // another tab may have learned something
      const at = this.picks.findIndex((p) => p[0] === k);
      const row = at >= 0 ? this.picks.splice(at, 1)[0][1] : {};      // (re)insert, so the newest searches are kept
      row[symbol] = (row[symbol] || 0) + 1;
      this.picks.push([k, row]);
      while (this.picks.length > this.size) this.picks.shift();
      if (this.store) this.store.save(this.picks);
    }
    picked(typed) {
      if (this.store) this.picks = this.store.load() || this.picks;
      const hit = this.picks.find((p) => p[0] === Memory.key(typed));
      return hit ? Object.assign({}, hit[1]) : {};
    }
    forget() { this.picks = []; if (this.store) this.store.save(this.picks); }
  }

  const popularity = (stock, picks) => 0.35 * Math.log((stock.cap || 0) / 1e9 + 1) + 1.5 * Math.log(1 + (picks[stock.symbol] || 0));

  // ------------------------------------------------------------ putting it together
  const pushTo = (map, k, v) => { if (!map.has(k)) map.set(k, []); map.get(k).push(v); };

  class SmartSearch {
    constructor(memory) { this.memory = memory; this.index = null; }

    build(stocks, profiles) {
      const keys = new Map();                                        // word -> [[symbol, kind]]
      for (const s of stocks) {
        const sym = s.symbol;
        const entries = [[sym.toLowerCase(), "ticker"]];
        const [words, joined] = cleanName(s.name);
        for (const w of new Set(words)) if (w.length >= 3) entries.push([w, "word"]);
        entries.push([joined, "name"]);
        const ceo = (profiles[sym] || {}).ceo;
        if (ceo) {
          const cw = nameWords(ceo).filter((w) => w.length >= 3 && !["mr", "ms", "mrs", "dr", "jr"].includes(w));
          cw.forEach((w) => entries.push([w, "ceo"]));
          entries.push([cw.join(""), "ceo"]);
        }
        for (const [k, kind] of entries) if (k) pushTo(keys, k, [sym, kind]);
      }
      const grams = new Map(), short = new Map();
      for (const k of keys.keys()) {
        for (const g of trigrams(k)) pushTo(grams, g, k);
        if (k.length <= 8) for (const d of deletes(k)) pushTo(short, d, k);
      }
      return { keys, grams, short, count: stocks.length };
    }

    getIndex(stocks, profiles) {
      if (!this.index || this.index.count !== stocks.length) this.index = this.build(stocks, profiles);
      return this.index;
    }

    // Words in the index spelled like `word`, with their typo cost (0 = spelled exactly the same)
    closest(idx, word, limit = 60) {
      const counts = new Map();
      for (const g of trigrams(word)) for (const k of idx.grams.get(g) || []) counts.set(k, (counts.get(k) || 0) + 1);
      if (word.length <= 8) for (const d of deletes(word)) for (const k of idx.short.get(d) || []) counts.set(k, (counts.get(k) || 0) + 100);
      const best = [...counts.keys()].filter((k) => Math.abs(k.length - word.length) <= 3)
        .sort((a, b) => counts.get(b) - counts.get(a)).slice(0, limit);
      const out = new Map();
      for (const k of best) { const cost = typoCost(word, k); if (cost <= allowed(k.length)) out.set(k, cost); }
      return out;
    }

    closestAlias(typed) {
      const out = new Map();
      for (const alias of Object.keys(ALIASES)) {
        const cost = alias === typed ? 0 : typoCost(typed, alias);
        if (cost <= allowed(alias.length)) out.set(alias, cost);
      }
      return out;
    }

    // The stocks you most likely meant, best first. `why` (optional, a Map) collects the reason for each one.
    guesses(typed, bySymbol, profiles, skip = new Set(), limit = 8, why = null) {
      const stocks = Object.values(bySymbol);
      if (!stocks.length) return [];
      const idx = this.getIndex(stocks, profiles);
      const picks = this.memory.picked(typed);
      const cq = cleanQuery(typed);
      const raw = String(typed || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const tries = [];                                               // [text to look up, extra cost, the brand it came from]
      if (cq) {
        tries.push([cq[1], 0, null]);
        for (const [alias, cost] of this.closestAlias(cq[0].join(" "))) if (ALIASES[alias]) tries.push([nameWords(ALIASES[alias]).join(""), cost, alias]);
      }
      if (raw && (!cq || raw !== cq[1])) tries.push([raw, 0, null]);  // tickers like "BRK/B" or "AT&T"
      const found = new Map();                                        // symbol -> smallest typo cost
      const note = (sym, cost, reason) => {
        if (!skip.has(sym) && sym in bySymbol && cost < (found.has(sym) ? found.get(sym) : 99)) {
          found.set(sym, cost);
          if (why) why.set(sym, reason);
        }
      };
      for (const [text, extra, alias] of tries) {                     // the whole thing: a ticker, a name or a CEO
        if (text.length < 3) continue;
        for (const [k, cost] of this.closest(idx, text)) {
          for (const [sym, kind] of idx.keys.get(k)) note(sym, cost + extra, { text, key: k, kind, cost, alias, aliasCost: extra });
        }
      }
      if (cq && cq[0].length > 1) {                                   // several words: each must be close to a word of the name
        const perWord = cq[0].map((w) => (w.length >= 3 ? this.closest(idx, w) : new Map([[w, 0]])));
        const candidates = new Set();
        for (const close of perWord) for (const k of close.keys()) for (const [sym, kind] of idx.keys.get(k) || []) if (kind === "word" || kind === "ceo") candidates.add(sym);
        for (const sym of candidates) {
          if (!(sym in bySymbol)) continue;
          const have = new Set([...cleanName(bySymbol[sym].name)[0], ...nameWords((profiles[sym] || {}).ceo)]);
          const costs = [], parts = [];
          cq[0].forEach((w, i) => {
            const c = [];
            let pick = null;
            for (const [k2, cost] of perWord[i]) if (have.has(k2)) { c.push(cost); if (!pick || cost < pick.cost) pick = { word: w, key: k2, cost }; }
            const hs = [...have].find((h) => h.startsWith(w));
            if (hs !== undefined) { c.push(0); if (!pick || pick.cost > 0) pick = { word: w, key: hs, cost: 0, start: hs !== w }; }
            costs.push(c.length ? Math.min(...c) : null);
            parts.push(pick);
          });
          if (!costs.includes(null)) note(sym, costs.reduce((a, b) => a + b, 0), { words: parts, cost: costs.reduce((a, b) => a + b, 0) });
        }
      }
      // the noisy channel: typo model x popularity model (as logs, so x becomes +)
      const score = (sym) => -2.5 * found.get(sym) + popularity(bySymbol[sym], picks);
      const ranked = [...found.keys()].sort((a, b) => score(b) - score(a));
      return ranked.slice(0, limit).map((sym) => bySymbol[sym]);
    }
  }

  // ------------------------------------------------------------ server.py's api_search(), the part that runs first
  function apiSearch(q, ctx, why = null) {
    const { bySymbol, profiles, memory, smart } = ctx;
    q = String(q || "").trim();
    if (!q) return [];
    const up = q.toUpperCase(), low = q.toLowerCase();
    const allrows = Object.values(bySymbol);
    const picked = memory.picked(q);
    const rank = (s) => -popularity(s, picked);                 // bigger companies, and ones you picked before, first
    const byRank = (a, b) => rank(a) - rank(b);
    const learned = Object.keys(picked).filter((s) => s in bySymbol).map((s) => bySymbol[s]).sort(byRank).slice(0, 3);
    const seen = new Set(learned.map((s) => s.symbol));
    const exact = allrows.filter((s) => s.symbol === up && !seen.has(s.symbol));
    exact.forEach((s) => seen.add(s.symbol));
    const starts = allrows.filter((s) => s.symbol.startsWith(up) && !seen.has(s.symbol)).sort(byRank).slice(0, 5);
    starts.forEach((s) => seen.add(s.symbol));
    const typed = nameWords(q).join(" ");
    const alias = Object.prototype.hasOwnProperty.call(ALIASES, typed) ? ALIASES[typed] : null;
    const queries = [q].concat(alias ? [alias] : []).map(cleanQuery);
    const scored = [];
    for (const s of allrows) {
      if (seen.has(s.symbol)) continue;
      const m = queries.map((x) => nameMatch(x, s.name)).filter((x) => x !== null);
      if (m.length) scored.push([Math.min(...m), s]);
    }
    const names = scored.sort((a, b) => a[0] - b[0] || rank(a[1]) - rank(b[1])).map((x) => x[1]);
    names.forEach((s) => seen.add(s.symbol));
    let people = [];
    if (low.length >= 3) {
      const cq = cleanQuery(q);                                    // "tim cook" finds "Mr. Timothy D. Cook"
      people = allrows.filter((s) => {
        const ceo = (profiles[s.symbol] || {}).ceo;
        return !seen.has(s.symbol) && ceo && (ceo.toLowerCase().includes(low) || nameMatch(cq, ceo) !== null);
      }).sort(byRank);
    }
    const picks = [...learned, ...exact, ...starts, ...names.slice(0, 10), ...people.slice(0, 5)];
    let guesses = [];
    if (picks.length < 5 && q.length >= 3) guesses = smart.guesses(q, bySymbol, profiles, new Set(picks.map((s) => s.symbol)), 8, why);
    const isGuess = new Set(guesses.map((s) => s.symbol)), isLearned = new Set(learned.map((s) => s.symbol));
    const how = (s) => isLearned.has(s.symbol) ? "learned" : exact.includes(s) ? "ticker" : starts.includes(s) ? "ticker start"
      : names.includes(s) ? "name" : people.includes(s) ? "CEO" : "guess";
    return [...picks, ...guesses].slice(0, 15).map((s) => ({
      symbol: s.symbol, name: s.name, price: s.price, "1d": s["1d"], ceo: (profiles[s.symbol] || {}).ceo || null,
      fuzzy: isGuess.has(s.symbol), learned: isLearned.has(s.symbol), how: how(s),
    }));
  }

  const api = { FILLER, ALIASES, nameWords, cleanName, cleanQuery, nameMatch, neighbors, typoCost, typoSteps, allowed, trigrams, deletes,
    Memory, popularity, SmartSearch, apiSearch, KEY_POS, ROWS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SmartSearchJS = api;
})(typeof window !== "undefined" ? window : globalThis);
