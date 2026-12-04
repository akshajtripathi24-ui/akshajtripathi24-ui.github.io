// The Stock Tracker project page: the hero notification, the phone and controls next to the live demo,
// and the smart-search explainer (the tracker's search with its working shown).
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const S = window.SmartSearchJS;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // the same place the demo's pretend Pi keeps what the search learned, so both share it
  const memStore = {
    load() { try { return JSON.parse(localStorage.getItem("akshajtech:stocks:memory")); } catch (e) { return null; } },
    save(v) { try { localStorage.setItem("akshajtech:stocks:memory", JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };

  // ---------------------------------------------------------------- hero: example notifications
  const heroMsgs = [["TSLA price alert", "TSLA rose above $430.00 (now $430.52)"], ["NVDA price alert", "NVDA is up 5.2% today at $189.40"],
    ["AAPL price alert", "AAPL fell below $250.00 (now $249.81)"]];
  let hi = 0;
  if (!reduced && $("heroNotif")) setInterval(() => {
    const n = $("heroNotif");
    n.classList.add("out");
    setTimeout(() => { hi = (hi + 1) % heroMsgs.length; $("hnT").textContent = heroMsgs[hi][0]; $("hnM").textContent = heroMsgs[hi][1]; n.classList.remove("out"); }, 380);
  }, 4200);

  // ---------------------------------------------------------------- the demo: phone + controls
  const frame = $("app");
  let pi = null;
  function addNotif(n) {
    const list = $("phList");
    list.querySelector(".empty")?.remove();
    const li = document.createElement("li");
    li.className = "new" + (n.tags === "white_check_mark" ? " test" : "");
    const b = document.createElement("b"); b.textContent = n.title;
    const t = document.createElement("small"); t.textContent = "now";
    li.append(b, document.createTextNode(n.message), t);
    list.prepend(li);
    [...list.children].slice(4).forEach((x) => x.remove());
    [...list.children].slice(1).forEach((x) => { const s = x.querySelector("small"); if (s && s.textContent === "now") s.textContent = "earlier"; });
    const ph = $("phone"); ph.classList.remove("buzz"); void ph.offsetWidth; if (!reduced) ph.classList.add("buzz");
    const toast = document.createElement("div");                  // and a pop-up over the website, so you see it straight away
    toast.className = n.tags === "white_check_mark" ? "test" : "";
    const tb = document.createElement("b"); tb.textContent = n.title;
    const ts = document.createElement("small"); ts.textContent = "ntfy · now";
    toast.append(ts, tb, document.createTextNode(n.message));
    $("toasts").prepend(toast);
    [...$("toasts").children].slice(3).forEach((x) => x.remove());
    setTimeout(() => { toast.classList.add("out"); setTimeout(() => toast.remove(), 450); }, 7000);
    return true;
  }
  window.stockDemo = { notify: addNotif };            // the pretend Pi in the frame calls this instead of ntfy.sh

  function hook() {
    try {
      const w = frame.contentWindow;
      if (!w || !w.fakePi) return false;
      pi = w.fakePi;
      $("phTopic").textContent = pi.alerts.topic;
      document.querySelectorAll("[data-mood]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mood === pi.mood)));
      return true;
    } catch (e) { return false; }
  }
  if (frame) {
    frame.addEventListener("load", hook);
    hook();
    setInterval(() => { if (pi) { const c = pi.clock(); $("phTime").textContent = pad(c.getHours()) + ":" + pad(c.getMinutes()); } }, 1000);
  }
  const appWin = () => { if (!pi && !hook()) return null; return frame.contentWindow; };
  const showFrame = () => { const r = frame.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * 0.6) frame.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" }); };

  document.querySelectorAll("[data-mood]").forEach((b) => b.addEventListener("click", () => {
    if (!appWin()) return;
    pi.setMood(b.dataset.mood);
    document.querySelectorAll("[data-mood]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  }));
  document.querySelectorAll("[data-type]").forEach((b) => b.addEventListener("click", () => {
    const w = appWin(); if (!w) return;
    const box = w.document.getElementById("search");
    box.value = b.dataset.type;
    box.dispatchEvent(new w.Event("input", { bubbles: true }));
    box.focus({ preventScroll: true });
    showFrame();
  }));
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => {
    const w = appWin(); if (!w) return;
    w.location.hash = b.dataset.go;
    showFrame();
  }));
  $("resetDemo")?.addEventListener("click", () => {
    const w = appWin(); if (!w) return;
    pi.forgetSearches(); pi.resetAlerts(); pi.setMood("calm");
    document.querySelectorAll("[data-mood]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.mood === "calm")));
    $("phList").innerHTML = '<li class="empty">Alerts you add will pop up here, like on a real phone.</li>';
    if (w.location.hash === "#market" || !w.location.hash) w.dispatchEvent(new w.HashChangeEvent("hashchange")); else w.location.hash = "#market";
    runSearch();
  });

  // ---------------------------------------------------------------- the smart search explainer
  const bySymbol = {}, profiles = {};
  for (const c of window.STOCK_COMPANIES) {
    bySymbol[c.symbol] = { symbol: c.symbol, name: c.name, cap: c.cap, price: null, "1d": null };
    if (c.ceo) profiles[c.symbol] = { ceo: c.ceo };
  }
  const memory = new S.Memory(memStore);
  const ctx = { bySymbol, profiles, memory, smart: new S.SmartSearch(memory) };
  const input = $("ssQ"), list = $("ssList"), whyBox = $("ssWhy");
  let results = [], reasons = new Map(), selected = null, lastQ = "";

  const KIND = { ticker: "its ticker", word: "a word of its name", name: "its whole name", ceo: "its CEO's name" };
  const HOW = { learned: "⭐ learned", ticker: "ticker", "ticker start": "ticker", name: "name", CEO: "CEO", guess: "typo?" };
  const sizeTxt = (cap) => { const b = cap / 1e9; return b >= 1000 ? "$" + (b / 1000).toFixed(1) + "T" : b >= 1 ? "$" + Math.round(b) + "B" : "$" + Math.round(b * 1000) + "M"; };
  const num = (x) => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(2);
  const words = (arr) => arr.map((w) => `<span class="w">${esc(w)}</span>`).join(" ");
  const totalCost = (r) => (r.words ? r.cost : r.cost + (r.aliasCost || 0));

  function letters(typed, meant) {
    const steps = S.typoSteps(typed, meant);
    const label = { near: (s) => `next key · +0.5`, wrong: (s) => `not ${s.meant} · +1`, twice: () => "twice · +0.5", extra: () => "extra · +1",
      once: () => "double · +0.5", missed: () => "missing · +1", swap: () => "swapped · +0.6" };
    return `<div class="letters" aria-label="${esc(typed)} compared with ${esc(meant)}">` + steps.map((s) => {
      if (s.kind === "same") return `<span class="same">${esc(s.typed)}</span>`;
      const shown = s.kind === "once" || s.kind === "missed" ? `<s style="opacity:.6">${esc(s.meant)}</s>` : esc(s.typed);
      return `<span class="bad">${shown}<i>${label[s.kind](s)}</i></span>`;
    }).join("") + "</div>";
  }
  function keyboard(pairs) {          // highlight the keys you hit (yellow) and the ones you meant (green)
    const typed = new Set(pairs.map((p) => p[0])), meant = new Set(pairs.map((p) => p[1]));
    return '<div class="kb" aria-hidden="true">' + S.ROWS.map((row, r) => `<div style="padding-left:${[0, 0, 7, 21][r]}px">` +
      [...row].map((c) => `<span class="${meant.has(c) ? "m" : typed.has(c) ? "t" : ""}">${c}</span>`).join("") + "</div>").join("") + "</div>";
  }
  function keyPairs(typed, meant) { return S.typoSteps(typed, meant).filter((s) => s.kind === "near" || s.kind === "wrong").map((s) => [s.typed, s.meant]); }

  function explain(r) {
    const q = lastQ, cq = S.cleanQuery(q), out = [];
    const typedWords = S.nameWords(q).join(" ");
    const alias = Object.prototype.hasOwnProperty.call(S.ALIASES, typedWords) ? S.ALIASES[typedWords] : null;
    out.push(`<div class="stp"><h4>1 · Clean up</h4><p>You typed <code>${esc(q)}</code> → ${cq ? words(cq[0]) : "<i>nothing left after dropping words like “the” and “inc”</i>"}</p>` +
      (alias ? `<p><code>${esc(typedWords)}</code> is a brand: it also searches for <span class="w">${esc(alias)}</span></p>` : "") + "</div>");
    const picks = memory.picked(q);
    const stock = bySymbol[r.symbol];
    const size = 0.35 * Math.log(stock.cap / 1e9 + 1), learned = 1.5 * Math.log(1 + (picks[r.symbol] || 0));
    if (!r.fuzzy) {
      let how = "";
      if (r.how === "learned") how = `⭐ You picked <b>${esc(r.symbol)}</b> after typing this before (${picks[r.symbol]}×), so it goes first. It stays on the Pi, in <code>search_memory.json</code>.`;
      else if (r.how === "ticker") how = `Its ticker is exactly <code>${esc(r.symbol)}</code>.`;
      else if (r.how === "ticker start") how = `Its ticker <code>${esc(r.symbol)}</code> starts with <code>${esc(q.toUpperCase())}</code>.`;
      else if (r.how === "CEO") how = `Its CEO is <b>${esc(r.ceo)}</b>, and your words are in that name.`;
      else {
        const lv = [q].concat(alias ? [alias] : []).map((x) => S.nameMatch(S.cleanQuery(x), stock.name)).filter((x) => x !== null);
        const level = Math.min(...lv);
        how = `${["It's the whole name", "The name starts with it", "It's inside the name"][level]}: ${words(S.cleanName(stock.name)[0])}`;
      }
      out.push(`<div class="stp"><h4>Found straight away</h4><p>${how}</p><p>No spelling guesses needed${results.some((x) => x.fuzzy) ? " for this one" : ""}.</p></div>`);
      out.push(`<div class="stp"><h4>Its place in the list</h4><p>Matches like this go biggest first, and ones you picked before go to the very top.</p>
        <p class="formula">size ${num(size)} = 0.35 × ln(1 + ${esc(sizeTxt(stock.cap).replace("$", ""))} in $B)${learned ? ` · picked ${num(learned)}` : ""}</p></div>`);
      return out.join("");
    }
    const why = reasons.get(r.symbol);
    let pairs = [];
    if (why.words) {
      out.push(`<div class="stp"><h4>2 · Close spellings, word by word</h4>` + why.words.map((p) => p.cost === 0
        ? `<p><span class="w">${esc(p.word)}</span> ${p.start ? "is the start of" : "matches"} <span class="w">${esc(p.key)}</span></p>`
        : `<p><span class="w">${esc(p.word)}</span> is spelled like <span class="w">${esc(p.key)}</span></p>${letters(p.word, p.key)}`).join("") +
        `<p>Typo cost <b>${why.cost}</b>: every word is close to a word of ${esc(stock.name.split(" ").slice(0, 3).join(" "))}${r.ceo ? " or its CEO" : ""}.</p></div>`);
      why.words.forEach((p) => { if (p.cost) pairs = pairs.concat(keyPairs(p.word, p.key)); });
    } else if (why.alias) {
      out.push(`<div class="stp"><h4>2 · A close spelling</h4><p><code>${esc(typedWords)}</code> is spelled like the brand <span class="w">${esc(why.alias)}</span>, which belongs to <b>${esc(S.ALIASES[why.alias])}</b>.</p>${letters(typedWords, why.alias)}
        <p>Typo cost <b>${why.aliasCost}</b>${why.cost ? ` + ${why.cost}` : ""} · up to ${S.allowed(why.alias.length)} is allowed for a ${why.alias.length}-letter word.</p></div>`);
      pairs = keyPairs(typedWords, why.alias);
    } else {
      const ceoJoined = S.nameWords((profiles[r.symbol] || {}).ceo).filter((w) => w.length >= 3 && !["mr", "ms", "mrs", "dr", "jr"].includes(w)).join("");
      const whole = (why.kind === "ceo" && why.key === ceoJoined && why.key.length > why.text.length - 3 && !S.nameWords((profiles[r.symbol] || {}).ceo).includes(why.key))
        ? "its CEO's name, written without spaces" : why.kind === "name" ? "its whole name, written without spaces" : KIND[why.kind];
      out.push(`<div class="stp"><h4>2 · A close spelling</h4><p><code>${esc(why.text)}</code> is spelled like <span class="w">${esc(why.key)}</span>, ${whole}.</p>${letters(why.text, why.key)}
        <p>Typo cost <b>${why.cost}</b> · up to ${S.allowed(why.key.length)} is allowed for a ${why.key.length}-letter word.</p></div>`);
      pairs = keyPairs(why.text, why.key);
    }
    if (pairs.length) out.push(`<div class="stp"><h4>Which keys?</h4>` + pairs.map(([t, m]) => S.neighbors(t, m)
      ? `<p><b>${esc(t)}</b> instead of <b>${esc(m)}</b>: the keys are next to each other, a common slip, so it costs only 0.5.</p>`
      : `<p><b>${esc(t)}</b> instead of <b>${esc(m)}</b>: not next to each other, so it costs a full 1.</p>`).join("") + keyboard(pairs) + "</div>");
    const guesses = results.filter((x) => x.fuzzy);
    const rows = guesses.map((g) => {
      const w = reasons.get(g.symbol), c = totalCost(w), st = bySymbol[g.symbol];
      const sz = 0.35 * Math.log(st.cap / 1e9 + 1), pk = 1.5 * Math.log(1 + (picks[g.symbol] || 0));
      return `<tr class="${g.symbol === r.symbol ? "on" : ""}"><td>${esc(g.symbol)}</td><td class="neg">${num(-2.5 * c)}</td><td class="pos">${num(sz)}</td><td>${pk ? num(pk) : "0"}</td><td><b>${num(-2.5 * c + sz + pk)}</b></td></tr>`;
    }).join("");
    out.push(`<div class="stp"><h4>3 · The noisy channel</h4><p>How likely the typo is, times how likely you wanted the stock. As logs, × becomes +:</p>
      <table class="score"><thead><tr><th>Stock</th><th>Typo</th><th>Size</th><th>Picked</th><th>Score</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="formula">score = −2.5 × typo + 0.35 × ln(1 + size in $B) + 1.5 × ln(1 + picks)</p></div>`);
    return out.join("");
  }

  function render() {
    if (!results.length) {
      list.innerHTML = `<li class="empty">${lastQ.trim() ? "No matches. Spelling guesses start at 3 letters." : "Type something above."}</li>`;
      whyBox.innerHTML = '<p style="color:var(--muted)">Results show up on the left. Click one to see how the search found it.</p>';
      return;
    }
    if (!results.some((r) => r.symbol === selected)) selected = results[0].symbol;
    const firstGuess = results.findIndex((r) => r.fuzzy);
    list.innerHTML = results.map((r, i) => `${i === firstGuess ? `<li class="guess" role="presentation">${i ? "OR DID YOU MEAN…" : "DID YOU MEAN…"}</li>` : ""}
      <li class="res" role="option" tabindex="0" aria-selected="${r.symbol === selected}" data-sym="${esc(r.symbol)}">
        <div><span class="sym">${esc(r.symbol)}</span><span class="nm">${esc(r.name)}</span>${r.ceo ? `<span class="sub">CEO: ${esc(r.ceo)}</span>` : ""}${r.learned ? '<span class="sub">⭐ You picked this before</span>' : ""}</div>
        <div><span class="how ${r.fuzzy ? "guess" : r.learned ? "learned" : ""}">${HOW[r.how]}</span><button class="pick" type="button" data-pick="${esc(r.symbol)}" title="Pick this one: the search learns from it" aria-label="Pick ${esc(r.symbol)}">✓</button></div>
      </li>`).join("");
    list.setAttribute("role", "listbox"); list.setAttribute("aria-label", "Search results");
    whyBox.innerHTML = explain(results.find((r) => r.symbol === selected));
  }

  function runSearch() {
    lastQ = input.value;
    reasons = new Map();
    results = S.apiSearch(lastQ, ctx, reasons);
    render();
    const n = (memStore.load() || []).length;
    $("ssMem").textContent = n ? `It has learned from ${n} search${n === 1 ? "" : "es"} on this device.` : "It hasn't learned anything yet. Press ✓ next to a result to pick it.";
  }
  let timer;
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(runSearch, 120); });
  $("ssChips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { input.value = b.textContent; selected = null; runSearch(); } });
  list.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-pick]");
    if (pick) { memory.learn(lastQ, pick.dataset.pick); selected = pick.dataset.pick; runSearch(); return; }
    const row = e.target.closest(".res");
    if (row) { selected = row.dataset.sym; render(); }
  });
  list.addEventListener("keydown", (e) => {
    const row = e.target.closest(".res");
    if (row && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); selected = row.dataset.sym; render(); list.querySelector(`[data-sym="${CSS.escape(selected)}"]`)?.focus(); }
  });
  $("ssForget").addEventListener("click", () => { memory.forget(); runSearch(); });
  window.addEventListener("storage", (e) => { if (e.key === "akshajtech:stocks:memory") runSearch(); });   // picked something in the demo
  runSearch();
})();
