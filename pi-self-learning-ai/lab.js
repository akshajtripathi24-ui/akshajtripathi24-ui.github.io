// The live demos on the Self-Learning AI page: the hero's self-quiz, the brain you can train, and the collapse lab.
(function () {
  "use strict";
  const S = window.SelfLearn;
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pct = (x) => Math.round(x * 100) + "%";
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // ---------- the hero's self-quiz (real questions from the Pi's three courses) ----------
  const HERO = [
    ["47 + 38 = 85", 1], ["7 × 8 = 54", 0, "56 → 📒"], ["3x + 5 = 20 → x = 5", 1], ["d/dx 4x³ = 12x²", 1], ["702 − 389 = 313", 1],
    ["2.5 + 1.7 = 4.2", 1], ["38.6 − 12.9 = 25.6", 0, "25.7 → 📒"], ["x² − 5x + 6 = 0 → 2, 3", 1], ["∫ 6x² dx = 2x³ + C", 1], ["7 × 8 = 56", 1, "📒 fixed"],
  ];
  const hq = $("heroQuiz");
  let hi = 0;
  function heroLine() {
    const [q, ok, note] = HERO[hi++ % HERO.length];
    const li = el("li");
    li.append(el("span", null, q + " "), el("span", ok ? "ok" : "no", ok ? "✅" : "❌"));
    if (note) li.append(el("span", "fix", " " + note));
    hq.append(li);
    while (hq.children.length > 3) hq.firstChild.remove();
  }
  heroLine(); heroLine(); heroLine();
  if (!reduced) setInterval(heroLine, 1500);

  // ---------- the brain you can train ----------
  let st, running = false, fast = false, timer = 0, feed = [], verdictLocked = false;
  const newSeed = () => 1 + Math.floor(Math.random() * 1e9);
  function fresh() {
    const checker = st ? st.checker : true;
    st = new S.Student({ seed: newSeed() }); st.checker = checker;
    feed = []; verdictLocked = false;
  }

  function line(f) {
    const li = el("li");
    li.append(el("span", null, S.show(f.q) + " = " + f.mine));
    if (st.checker) {
      li.append(el("span", f.right ? "ok" : "no", f.right ? "✅" : "❌"));
      if (!f.right) li.append(el("span", "fix", "really " + f.real));
    } else {
      li.append(el("span", "ok", "✅"));
      li.append(el("span", "fix", f.right ? "(it marked itself)" : "(it marked itself) really " + f.real));
    }
    li.append(el("span", "why", f.why));
    return li;
  }

  function drawChart() {
    const svg = $("labChart"), W = svg.clientWidth || 600, Hh = 170, pad = 8;
    svg.setAttribute("viewBox", `0 0 ${W} ${Hh}`);
    const maxR = Math.max(400, st.round);
    const x = (r) => pad + (W - 2 * pad) * r / maxR, y = (s) => Hh - pad - (Hh - 2 * pad) * s;
    let g = `<line x1="0" x2="${W}" y1="${y(0.97)}" y2="${y(0.97)}" stroke="#4ade80" stroke-dasharray="6 6" stroke-width="1.5" opacity=".7" vector-effect="non-scaling-stroke"/>`;
    g += `<text x="${pad + 4}" y="${y(0.97) + 15}" fill="#4ade80" font-size="11" font-family="JetBrains Mono, monospace">97% to move up</text>`;
    st.tests.filter((t) => t.up).forEach((t) => {
      g += `<line x1="${x(t.round)}" x2="${x(t.round)}" y1="0" y2="${Hh}" stroke="#818cf8" stroke-width="1" opacity=".6" vector-effect="non-scaling-stroke"/>`;
      g += `<text x="${x(t.round) - 4}" y="${Hh - 8}" fill="#a5b4fc" font-size="11" text-anchor="end" font-family="JetBrains Mono, monospace">${st.mastered && t === st.tests[st.tests.length - 1] ? "🎓" : "L" + (t.level + 2)}</text>`;
    });
    if (st.tests.length) {
      const pts = [[0, 0], ...st.tests.map((t) => [t.round, t.score])];
      g += `<polyline fill="none" stroke="#22d3ee" stroke-width="2.5" vector-effect="non-scaling-stroke" points="${pts.map(([r, s]) => x(r) + "," + y(s)).join(" ")}"/>`;
      const own = st.tests.filter((t) => t.own !== t.score);
      if (own.length) g += `<polyline fill="none" stroke="#fbbf24" stroke-width="2" stroke-dasharray="4 4" vector-effect="non-scaling-stroke" points="${own.map((t) => x(t.round) + "," + y(t.own)).join(" ")}"/>`;
    } else {
      g += `<text x="${W / 2}" y="${Hh / 2}" fill="#8aa3bd" font-size="13" text-anchor="middle" font-family="JetBrains Mono, monospace">Test scores will appear here</text>`;
    }
    svg.innerHTML = g;
  }

  function render() {
    const L = S.LEVELS[st.level];
    $("labLevel").innerHTML = "";
    $("labLevel").append(st.mastered ? "COURSE COMPLETE 🎓" : `LEVEL ${st.level + 1} OF ${S.LEVELS.length}`,
      el("small", null, st.mastered ? "Adding and subtracting 1-digit numbers, mastered" : L.name + (L.ex === "both" ? ", both kinds" : ", like " + L.ex)));
    $("labRound").textContent = st.round.toLocaleString();
    $("labQs").textContent = st.answered.toLocaleString();
    $("labScore").textContent = st.lastTest ? pct(st.lastTest.score) : "–";
    $("thinksBox").hidden = st.checker; $("goalBox").hidden = !st.checker;
    $("labThinks").textContent = "100%";
    // the feed
    const ul = $("labFeed");
    ul.replaceChildren(...(feed.length ? feed.slice(-5).reverse().map(line) : [el("li", "fix", running ? "Writing its first quiz…" : "Waiting to start…")]));
    // weak spots
    const seen = new Set(); for (let l = 0; l <= st.level; l++) S.allQuestions(l).forEach((q) => seen.add(S.kindOf(q)));
    $("labKinds").replaceChildren(...S.KINDS.map((k, i) => {
      const row = el("div", "bar"), tr = el("div", "tr"), fill = el("i", st.skill[i] < 0.6 && seen.has(i) ? "low" : "");
      fill.style.width = (seen.has(i) ? st.skill[i] * 100 : 0) + "%";
      tr.append(fill); row.append(el("span", null, k), tr, el("span", null, seen.has(i) ? pct(st.skill[i]) : "later"));
      return row;
    }));
    // notebook
    const nb = [...st.notebook.values()];
    $("labNbCount").textContent = nb.length + (nb.length === 1 ? " question" : " questions");
    $("labNbCount2").textContent = st.checker ? "✅ = right, ❌ = wrong" : "no checker: it marks itself";
    $("labNb").replaceChildren(...(nb.length ? nb.slice(0, 14).map((q) => el("span", null, S.show(q))) :
      [el("em", null, st.checker ? (st.round ? "Empty: no mistakes waiting" : "Empty") : "Empty: with no checker, it never thinks it's wrong")]));
    if (nb.length > 14) $("labNb").append(el("em", null, "+" + (nb.length - 14) + " more"));
    drawChart();
  }

  function verdict(text, kind) {
    const v = $("labVerdict"); v.textContent = text; v.className = "verdict" + (kind ? " " + kind : "");
  }

  function onTest(t) {
    if (!st.checker) {
      if (st.round >= 150) verdict(`❌ No checker: it marks every answer right, so it "learns" its own wrong answers. It thinks it's scoring 100%, but its real score is ${pct(t.score)}. This is why the Pi's AI needs a checker.`, "bad");
      else verdict(`It thinks it's scoring 100%. The real test says ${pct(t.score)}. Keep watching…`);
      return;
    }
    if (st.mastered && t.up) {
      verdict(`🎓 Course complete after ${st.round} rounds (${st.answered.toLocaleString()} questions): ${pct(t.score)} on the final test. It went from random numbers to adding and subtracting, all by itself. Now press ↺ New brain, switch the checker OFF, and start again.`, "good");
      stop(); verdictLocked = true;
    } else if (t.up) {
      verdict(`⬆️ Level ${t.level + 2}! It scored ${pct(t.score)} on a test of every level ${t.level + 1} question. Now: ${S.LEVELS[t.level + 1].name.toLowerCase()}. A fifth of each quiz still reviews level 1, so it doesn't forget.`, "good");
    } else if (!verdictLocked) {
      verdict(`Test after round ${t.round}: ${pct(t.score)}. It needs 97% to move up. Watch its weak spots: it practices the red ones more.`);
    }
  }

  function step() {
    const n = fast ? 10 : 1;
    for (let i = 0; i < n && running; i++) {
      const r = st.step(0.01);
      feed.push(...r.feed.slice(0, fast ? 5 : 3));
      if (feed.length > 40) feed = feed.slice(-20);
      if (r.test) onTest(r.test);
      if (!st.checker && st.round >= 1500) { stop(); verdict(`❌ 1,500 rounds with no checker, and its real score is still ${pct(st.lastTest.score)}. It never improves, because it can't tell right from wrong. Switch the checker ON to watch it learn.`, "bad"); }
    }
    render();
    if (running) timer = fast ? requestAnimationFrame(step) : setTimeout(step, 150);
  }
  function start() {
    if (st.mastered) { fresh(); }
    running = true; $("labGo").textContent = "⏸ Pause";
    if (!st.round) verdict(st.checker ? "It's guessing at first. Watch the weak spots and the notebook fill up, then the test score climb." : "Checker OFF: it will mark its own answers. Watch what it thinks it scores, and what it really scores.");
    step();
  }
  function stop() { running = false; clearTimeout(timer); cancelAnimationFrame(timer); $("labGo").textContent = st && st.round ? "▶ Keep going" : "▶ Start"; }

  $("labGo").addEventListener("click", () => (running ? stop() : start()));
  $("labSpeed").addEventListener("click", () => {
    fast = !fast; const b = $("labSpeed");
    b.setAttribute("aria-pressed", String(fast)); b.textContent = fast ? "🐇 Fast speed" : "🐢 Watching speed";
    if (running) { clearTimeout(timer); cancelAnimationFrame(timer); step(); }
  });
  $("labReset").addEventListener("click", () => {
    stop(); fresh(); render(); $("labGo").textContent = "▶ Start";
    verdict(st.checker ? "A brand-new brain: random numbers again. Press ▶ Start." : "A brand-new brain, with the checker OFF. Press ▶ Start and compare what it thinks with what it really scores.");
  });
  $("labChecker").addEventListener("click", () => {
    st.checker = !st.checker; const b = $("labChecker");
    b.setAttribute("aria-pressed", String(st.checker)); b.querySelector("span").textContent = st.checker ? "Checker ON" : "Checker OFF";
    verdictLocked = false;
    if (!st.checker) { st.notebook.clear(); verdict(st.round ? "Checker OFF. From now on it marks its own answers, and learns whatever it answered. Can it still improve?" : "Checker OFF. Press ▶ Start: it will mark its own answers.", "bad"); }
    else verdict("Checker ON: a calculator marks every answer again.");
    render();
  });

  // ask it a question
  ["askA", "askB"].forEach((id) => { for (let i = 0; i <= 9; i++) $(id).append(new Option(String(i), String(i))); });
  $("askA").value = "7"; $("askB").value = "5";
  $("askGo").addEventListener("click", () => {
    const q = { a: +$("askA").value, b: +$("askB").value, op: +$("askOp").value }, out = $("askOut");
    if (q.op === 1 && q.a < q.b) { out.replaceChildren(el("p", "say", `It only practices taking a smaller number from a bigger one, like 9 − 4, so it never learned ${S.show(q)}. (The Pi's AI says the same kind of thing.)`)); return; }
    const t = st.brain.think(q), real = S.truth(q);
    const top = [...t.probs].map((p, k) => [k, p]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const say = el("p", "say");
    say.append(`${S.show(q)} = ${t.answer} `, el("span", t.answer === real ? "ok" : "no", t.answer === real ? "✅ right" : `❌ (really ${real})`));
    const rows = top.map(([k, p]) => {
      const g = el("div", "g"), tr = el("div", "tr"), f = el("i"); f.style.width = Math.max(1, p * 100) + "%"; tr.append(f);
      g.append(el("span", null, "says " + k), tr, el("span", null, pct(p))); return g;
    });
    out.replaceChildren(say, el("p", "fix", "How sure it is (its top 3 guesses):"), ...rows);
  });

  // ---------- the collapse lab ----------
  const runs = {};
  let colBusy = false;
  function drawCol(mode, rows) {
    const svg = $("colChart"), W = svg.clientWidth || 600, Hh = 170, pad = 10;
    svg.setAttribute("viewBox", `0 0 ${W} ${Hh}`);
    const all = Object.values(runs).flat().map((r) => r.words);
    const top = Math.max(400, ...all, 1);
    const x = (r) => pad + (W - 2 * pad) * r / 10, y = (v) => Hh - pad - (Hh - 2 * pad) * v / top;
    let g = "";
    [100, 200, 300].filter((v) => v < top).forEach((v) => {
      g += `<line x1="0" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#123049" stroke-width="1" vector-effect="non-scaling-stroke"/><text x="${W - 4}" y="${y(v) - 3}" text-anchor="end" fill="#557089" font-size="10" font-family="JetBrains Mono, monospace">${v}</text>`;
    });
    Object.entries(runs).forEach(([m, rs]) => {
      const c = m === "keep" ? "#4ade80" : "#fb7185";
      g += `<polyline fill="none" stroke="${c}" stroke-width="2.5" vector-effect="non-scaling-stroke" points="${rs.map((r) => x(r.round) + "," + y(r.words)).join(" ")}"/>`;
      const last = rs[rs.length - 1];
      g += `<circle cx="${x(last.round)}" cy="${y(last.words)}" r="4" fill="${c}"/>`;
    });
    if (!Object.keys(runs).length) g += `<text x="${W / 2}" y="${Hh / 2}" fill="#8aa3bd" font-size="13" text-anchor="middle" font-family="JetBrains Mono, monospace">Different words per round will appear here</text>`;
    svg.innerHTML = g;
  }
  drawCol();
  $("colTemp").addEventListener("input", (e) => ($("colTempOut").textContent = (+e.target.value).toFixed(1)));
  $("colKeep").addEventListener("click", () => {
    const b = $("colKeep"), on = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(on)); b.querySelector("span").textContent = "Keep the real facts: " + (on ? "ON" : "OFF");
  });
  $("colGo").addEventListener("click", () => {
    if (colBusy) return;
    colBusy = true; $("colGo").disabled = true; $("colGo").textContent = "Running…";
    const keep = $("colKeep").getAttribute("aria-pressed") === "true", temp = +$("colTemp").value;
    const mode = keep ? "keep" : "own";
    const it = S.collapse(S.FACTS, { rounds: 10, temp, keepFacts: keep, seed: newSeed() });
    const rows = []; runs[mode] = rows;
    $("colRows").replaceChildren();
    const next = () => {
      const { value: r, done } = it.next();
      if (done) {
        colBusy = false; $("colGo").disabled = false; $("colGo").textContent = "▶ Run 10 rounds";
        const a = rows[0], b = rows[rows.length - 1], v = $("colVerdict");
        if (keep) { v.className = "verdict good"; v.textContent = `✅ With the real facts kept, it stayed healthy: ${a.words} different words in round 0, ${b.words} in round 10, and ${pct(b.unique)} of its sentences were different.`; }
        else { v.className = "verdict bad"; v.textContent = `📉 Collapse: ${a.words} different words in round 0, only ${b.words} by round 10. Different sentences fell from ${pct(a.unique)} to ${pct(b.unique)}, and the real facts surprise it more and more (${a.surprise.toFixed(2)} → ${b.surprise.toFixed(2)}). Now turn on "keep the real facts" and run it again.`; }
        return;
      }
      rows.push(r);
      const tr = el("tr", "now");
      [...$("colRows").children].forEach((x) => x.classList.remove("now"));
      tr.append(el("td", null, String(r.round)), el("td", null, String(r.words)), el("td", null, pct(r.unique)), el("td", null, r.surprise.toFixed(2)));
      $("colRows").append(tr); $("colRows").closest(".tablewrap").scrollTop = 1e6;
      $("colSaysTitle").textContent = `What it writes in round ${r.round}` + (r.round === 0 ? " (learned from the real facts)" : keep ? " (its writing + the facts)" : " (learned only from round " + (r.round - 1) + ")");
      $("colSays").replaceChildren(...r.sentences.slice(0, 4).map((s) => el("li", null, s)));
      drawCol();
      setTimeout(next, reduced ? 0 : 550);
    };
    next();
  });

  fresh(); render();
  let rt = 0;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { drawChart(); drawCol(); }, 150); });
})();
