/* Pi AutoFix project page: the hero, the "behind the scenes" panel for the demo, the test strength lab and the
   sandbox console. All the numbers come from runs.js and lab.js, recorded from the real server.py. */
(function () {
  "use strict";
  const R = window.AUTOFIX_RUNS, LAB = window.AUTOFIX_LAB, L = R.lessons_text;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const codeHTML = t => esc(t).replace(/`([^`]+)`/g, "<code>$1</code>");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scen = id => R.scenarios.find(s => s.id === id);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + "s"}`;
  const pyRound = x => { const r = Math.round(x); return Math.abs(x % 1) === 0.5 && r % 2 ? r - 1 : r; };   // Python's round()
  const scoreColor = s => s >= 70 ? "var(--good)" : s >= 40 ? "var(--warn)" : "var(--bad)";              // same as the app

  // ---------- hero: the recorded Roman numerals run, one step at a time ----------
  (function hero() {
    const j = scen("roman").job, a1 = j.attempts[0], a2 = j.attempts[1], st = a2.strength;
    const steps = [
      ["bad", "✗", "Attempt 1", `${a1.failures + a1.errors} of ${a1.ran} tests failed`, 'roman_to_int("IV") gave 6, not 4'],
      ["good", "✓", "Attempt 2 · fix", `All ${a2.ran} tests passed`, "The error went back to the AI, and it fixed the code"],
      ["dna", "🧬", "Test strength", `${st.score}%: caught ${st.caught} of ${st.total} planted bugs`, "so the tests really check the code"],
      ["good", "🧠", "Lessons", `Learned ${plural(j.learned.length, "lesson")} for next time`, "from the kinds of bugs the tests missed"],
    ];
    const box = $("#hStat");
    if (!box || reduce) return;
    let i = 0;
    setInterval(() => {
      box.classList.add("out");
      setTimeout(() => {
        i = (i + 1) % steps.length;
        const [cls, ic, s, b, t] = steps[i];
        box.className = "hstat out " + cls;
        $("#hsI").textContent = ic; $("#hsS").textContent = s; $("#hsB").textContent = b; $("#hsT").textContent = t;
        requestAnimationFrame(() => box.classList.remove("out"));
      }, 350);
    }, 3400);
  })();

  // ---------- try it: the recorded runs and what happens behind the scenes ----------
  const frame = $("#app"), runsBox = $("#runs"), say = $("#say"), msgs = $("#msgs"), strip = $("#bugStrip"), bugNow = $("#bugNow");
  const ICON = {roman: "🏛️", "todo-noex": "📋", todo: "📝", cheat: "🐞", password: "🔑"};
  let live = false, cur = null, pending = null;

  R.scenarios.forEach(s => {
    const j = s.job, last = [...j.attempts].reverse().find(a => a.strength);
    const b = document.createElement("button");
    b.className = "run"; b.dataset.run = s.id; b.type = "button";
    b.innerHTML = `<span class="ic">${ICON[s.id] || "✨"}</span><b>${esc(s.name)}</b><span>${esc(s.blurb)}</span>` +
      `<small>${plural(j.attempts.length, "attempt")}${last ? ` · ${last.strength.score}% test strength` : ""}${s.id === "todo-noex" ? " · and still wrong" : ""}</small>`;
    b.onclick = () => startRun(s.id);
    runsBox.appendChild(b);
  });

  function appDoc() { try { return frame.contentDocument; } catch (e) { return null; } }
  function startRun(id) {
    const d = appDoc();
    if (!d || !d.querySelector("#startBtn") || !frame.contentWindow.fakePi) { pending = id; frame.loading = "eager"; return; }
    const rec = scen(id).job;
    d.querySelector(`#modeTabs [data-mode="${rec.mode}"]`).click();
    if (rec.mode === "build") d.querySelector("#task").value = rec.task;
    else { d.querySelector("#code").value = rec.code; d.querySelector("#goal").value = rec.task; }
    d.querySelector("#userExamples").value = rec.examples || "";
    d.querySelector("#startBtn").click();
    $("#appWin").scrollIntoView({behavior: reduce ? "auto" : "smooth", block: "start"});
    setTimeout(() => {                                   // scroll the app itself down to the job
      const card = d.querySelector("#jobCard");
      if (card && !card.classList.contains("hidden")) frame.contentWindow.scrollTo({top: card.offsetTop - 64, behavior: reduce ? "auto" : "smooth"});
    }, 500);
  }
  frame.addEventListener("load", () => { if (pending) { const id = pending; pending = null; setTimeout(() => startRun(id), 150); } });

  const nodes = {ai: $("#nAI"), pi: $("#nPi"), box: $("#nBox")};
  function stage(on, wire1, wire2) {                    // laptop -- w1 -- Pi -- w2 -- sandbox
    Object.keys(nodes).forEach(k => nodes[k].classList.toggle("on", k === on));
    $("#w1").className = "wire " + (wire1 || "");
    $("#w2").className = "wire " + (wire2 || "");
  }
  function setRuns() {
    runsBox.querySelectorAll(".run").forEach(b => { b.disabled = live; b.classList.toggle("on", b.dataset.run === cur); });
  }
  function addMsg(back, title, text, isNew) {
    if (msgs.querySelector(".empty")) msgs.innerHTML = "";
    const d = document.createElement("details");
    d.className = "msg" + (back ? " back" : "") + (isNew ? " new" : "");
    d.innerHTML = `<summary><span class="dir">${back ? "AI → Pi" : "Pi → AI"}</span><span class="what">${esc(title)}</span></summary><pre>${esc(text)}</pre>`;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
  }
  function systemPrompt(kinds) {                         // server.py's system_prompt(kinds)
    if (!kinds || !kinds.length) return R.system_prompt;
    return R.system_prompt + "\n\nLessons from earlier tasks, where tests missed real bugs. Follow them when writing test_solution.py:\n" +
      kinds.map(k => "- " + L[k].text).join("\n");
  }
  const KIND = {write: "write the code and tests", fix: "fix the code", strengthen: "make the tests stronger"};
  const bugText = b => `line ${b.line}: ${b.before} → ${b.after}`;
  function drawStrip(bugs, upTo, now) {
    strip.hidden = false;
    strip.style.gridTemplateColumns = `repeat(${bugs.length}, minmax(0, 1fr))`;
    strip.innerHTML = bugs.map((b, k) => `<i class="${k < upTo ? (b.caught ? "c" : "m") : ""}${k === now ? " now" : ""}" title="${esc(bugText(b))}"></i>`).join("");
  }
  function resultText(a, j) {
    if (!a.passed) {
      if (a.ran > 0 && a.failures + a.errors === 0 && a.demo && !a.demo.ok)
        return `✓ All ${a.ran} tests passed, but ✗ the demo crashed. The crash goes back to the AI like any other error.`;
      let t = `✗ ${a.failures + a.errors} of ${a.ran} tests failed`;
      if (a.examples) t += ` (📝 ${a.examples.passed} of ${a.examples.ran} of your examples passed)`;
      return t + ". The exact error output goes back to the AI.";
    }
    let t = `✓ All ${a.ran} tests passed` + (a.examples ? `, including ${a.examples.passed} from your examples` : "") + (a.demo ? ", and the demo ran." : ".");
    const st = a.strength;
    if (st) {
      t += ` 🧬 Test strength ${st.score}%: caught ${st.caught} of ${st.total} planted bugs.`;
      const n = j.attempts.indexOf(a) + 1 < j.attempts.length;
      t += st.score < R.config.min_strength ? (n ? ` Below the ${R.config.min_strength}% goal, so the missed bugs go back to the AI.` : "")
        : ` That's over the ${R.config.min_strength}% goal, so it's done.`;
    }
    return t;
  }
  function showRecorded(id, lessonsUsed) {                           // a finished job, opened from the app's History
    const s = scen(id), j = s.job;
    cur = id; setRuns();
    stage(null);
    msgs.innerHTML = "";
    addMsg(false, "The rules, sent with every request", systemPrompt(lessonsUsed || j.lessons_used), false);
    j.attempts.forEach((a, i) => {
      addMsg(false, `Attempt ${a.n}: ${KIND[a.kind]}`, a.prompt, false);
      addMsg(true, `Attempt ${a.n}: the AI's answer`, a.reply, false);
      if (i === 0 && j.examples_prompt) {
        addMsg(false, "Turn your examples into test_examples.py", j.examples_prompt, false);
        addMsg(true, "test_examples.py (locked from now on)", j.examples_reply, false);
      }
    });
    msgs.scrollTop = 0;
    const last = [...j.attempts].reverse().find(a => a.strength);
    if (last) { drawStrip(last.strength.bugs, last.strength.bugs.length, -1); bugNow.textContent = `The last 🧬 check: ${last.strength.caught} of ${last.strength.total} planted bugs caught. Hover a square to see the bug.`; }
    else { strip.hidden = true; bugNow.textContent = ""; }
    say.textContent = `The recorded "${s.name}" run: ${plural(j.attempts.length, "attempt")}. ${j.message} Below is every message the Pi and the AI sent each other.`;
  }

  window.autofixDemo = {
    event(type, d) {
      if (type === "view") { if (!live && !d.live && d.scenario) showRecorded(d.scenario, d.lessons_used); return; }
      const s = scen(d.scenario);
      if (!s) return;
      const j = s.job, a = d.i !== undefined ? j.attempts[d.i] : null;
      if (type === "queued") {
        live = true; cur = d.scenario; setRuns();
        msgs.innerHTML = '<p class="empty">Waiting for the first message…</p>'; strip.hidden = true; bugNow.textContent = "";
        stage("pi");
        say.textContent = `Starting the "${s.name}" run…`;
      } else if (type === "start") {
        live = true; cur = d.scenario; setRuns();
        msgs.innerHTML = ""; strip.hidden = true; bugNow.textContent = "";
        addMsg(false, "The rules, sent with every request", systemPrompt(d.lessons_used), true);
        stage("pi");
        say.textContent = `The Pi picked up the job.${d.lessons_used.length ? ` It adds ${plural(d.lessons_used.length, "lesson")} learned from earlier jobs to the AI's rules.` : ""}`;
      } else if (type === "ai") {
        stage("ai", "left");
        const prev = d.i > 0 ? j.attempts[d.i - 1] : null;
        if (a.kind === "write") say.textContent = `Attempt ${a.n}: the Pi asks the AI on the laptop to write solution.py and test_solution.py.`;
        else if (a.kind === "fix") say.textContent = `Attempt ${a.n}: ${prev && prev.demo && !prev.demo.ok ? "the demo crashed" : "the tests failed"}, so the Pi sends the code, the tests and the exact error output back to the AI.`;
        else say.textContent = `Attempt ${a.n}: the tests pass, but they missed ${prev.strength.total - prev.strength.caught} of ${prev.strength.total} planted bugs. The Pi lists them and asks for tests that catch them. The code is locked.`;
        addMsg(false, `Attempt ${a.n}: ${KIND[a.kind]}`, a.prompt, true);
      } else if (type === "answered") {
        stage("pi", "right");
        say.textContent = "The AI answered. The Pi pulls out the two files." + (a.note && !/stronger/.test(a.note) ? " " + a.note : "");
        addMsg(true, `Attempt ${a.n}: the AI's answer`, a.reply, true);
      } else if (type === "examples") {
        stage("ai", "left");
        say.textContent = "Now the AI turns your examples into test_examples.py. Once made, they're locked: the AI can never change them.";
        addMsg(false, "Turn your examples into test_examples.py", j.examples_prompt, true);
      } else if (type === "testing") {
        if (d.i === 0 && j.examples_reply) addMsg(true, "test_examples.py (locked from now on)", j.examples_reply, true);
        stage("box", "", "right");
        strip.hidden = true; bugNow.textContent = "";
        say.textContent = "The Pi runs python -m unittest and the demo in the sandbox: as the autofix user, no internet, 20 seconds, 512 MB.";
      } else if (type === "bug") {
        stage("box", "", "right");
        const bugs = a.strength.bugs, b = bugs[d.bug];
        drawStrip(bugs, d.bug, d.bug);
        say.textContent = `🧬 Planting bug ${d.bug + 1} of ${bugs.length}, then running all the tests on that copy. A good test fails.`;
        bugNow.textContent = bugText(b);
      } else if (type === "result") {
        stage("pi", "", "left");
        if (a.strength) { drawStrip(a.strength.bugs, a.strength.bugs.length, -1); bugNow.textContent = `Green: caught. Red: missed. Hover a square to see the bug.`; }
        say.textContent = `Attempt ${a.n}: ${resultText(a, j)}`;
      } else if (type === "done") {
        live = false; setRuns(); stage(null);
        const learned = (d.learned || []).map(k => L[k].icon + " " + k).join(", ");
        say.textContent = (d.status === "cancelled" ? "Stopped by you." : j.message) + (learned ? ` 🧠 Lessons for next time: ${learned}.` : "");
      }
    },
  };

  // ---------- test strength lab ----------
  const tabs = $("#labTabs"), tList = $("#tList"), bList = $("#bList"), cView = $("#cView");
  let prog = LAB[0], on = new Set(), sel = 0;
  LAB.forEach((p, k) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = p.title; b.setAttribute("aria-pressed", k === 0 ? "true" : "false");
    b.onclick = () => { tabs.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false")); choose(p); };
    tabs.appendChild(b);
  });
  document.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => {
    const w = b.dataset.pick;
    on = new Set(w === "all" ? prog.tests.map(t => t.name) : w === "start" ? prog.tests.filter(t => t.start).map(t => t.name) : []);
    renderTests(); render();
  });
  function choose(p) {
    prog = p; sel = 0;
    on = new Set(p.tests.filter(t => t.start).map(t => t.name));
    renderTests(); render();
  }
  function renderTests() {
    tList.innerHTML = prog.tests.map(t => {
      const alone = prog.bugs.filter(b => b.caughtBy.includes(t.name)).length;
      return `<label><input type="checkbox" value="${esc(t.name)}" ${on.has(t.name) ? "checked" : ""}>` +
        `<span class="tn">${esc(t.name)}${t.start ? "<em>the AI's</em>" : ""}<span class="k">catches ${alone}</span></span><pre>${esc(t.code)}</pre></label>`;
    }).join("");
    $("#tCount").textContent = `(${prog.tests.length})`;
  }
  tList.addEventListener("change", e => {
    if (e.target.type !== "checkbox") return;
    if (e.target.checked) on.add(e.target.value); else on.delete(e.target.value);
    render();
  });
  function render() {
    const bugs = prog.bugs, caughtBy = b => b.caughtBy.filter(n => on.has(n));
    const caught = bugs.filter(b => caughtBy(b).length).length;
    const score = bugs.length ? pyRound(100 * caught / bugs.length) : 0;
    $("#sPct").textContent = score + "%"; $("#sPct").style.color = scoreColor(score);
    $("#sTxt").textContent = on.size ? `the tests caught ${caught} of ${bugs.length} planted bugs` + (score >= 70 ? ": strong enough" : ": below the 70% goal, so AutoFix would ask for stronger tests")
      : "no tests, so every planted bug gets through";
    $("#sBar").style.width = score + "%"; $("#sBar").style.background = scoreColor(score);
    bList.innerHTML = bugs.map((b, k) => {
      const by = caughtBy(b), ok = by.length > 0;
      const others = b.caughtBy.filter(n => !on.has(n));
      const note = ok ? `caught by ${by.join(", ")}` : others.length ? `missed · ${others[0]}${others.length > 1 ? ` (+${others.length - 1})` : ""} would catch it` : "missed · no test here catches it";
      return `<li class="${ok ? "c" : "m"}" data-k="${k}" aria-selected="${k === sel}" tabindex="0" role="option">` +
        `<span class="st ${ok ? "ok" : "no"}">${ok ? "✓" : "✗"}</span><span class="ln">line ${b.line}</span>` +
        `<span class="ch">${L[b.kind] ? L[b.kind].icon + " " : ""}<s>${esc(b.before)}</s> → <ins>${esc(b.after)}</ins></span><span class="by">${esc(note)}</span></li>`;
    }).join("");
    drawCode();
    const missed = bugs.filter(b => !caughtBy(b).length), kinds = [...new Set(missed.map(b => b.kind))];
    $("#lLearn").innerHTML = kinds.length ? kinds.map(k => `<div><span>${L[k].icon}</span><span>${codeHTML(L[k].text)} <small style="color:var(--muted)">(${plural(missed.filter(b => b.kind === k).length, "bug")} missed)</small></span></div>`).join("")
      : '<p class="empty">Nothing to learn: these tests caught every planted bug. 🎉</p>';
  }
  function drawCode() {
    const b = prog.bugs[sel], lines = prog.solution.replace(/\n$/, "").split("\n");
    $("#cWhat").textContent = b ? `· bug ${sel + 1} of ${prog.bugs.length}, line ${b.line}` : "";
    cView.innerHTML = lines.map((ln, k) => {
      if (!b || k + 1 !== b.line) return `<div data-n="${k + 1}">${esc(ln)}</div>`;
      const at = ln.indexOf(b.before);
      if (at < 0) return `<div class="hit" data-n="${k + 1}">${esc(ln)}</div><div class="bug" data-n="">    ${esc(b.before)}  →  ${esc(b.after)}</div>`;
      return `<div class="hit" data-n="${k + 1}">${esc(ln.slice(0, at))}<mark>${esc(b.before)}</mark>${esc(ln.slice(at + b.before.length))}</div>` +
        `<div class="bug" data-n="">${esc(ln.slice(0, at))}<mark>${esc(b.after)}</mark>${esc(ln.slice(at + b.before.length))}</div>`;
    }).join("");
    const hit = cView.querySelector(".hit");
    if (hit) cView.scrollTop = Math.max(0, hit.offsetTop - cView.clientHeight / 2);
  }
  function pickBug(li) { if (!li) return; sel = +li.dataset.k; bList.querySelectorAll("li").forEach(x => x.setAttribute("aria-selected", x === li ? "true" : "false")); drawCode(); }
  bList.addEventListener("click", e => pickBug(e.target.closest("li")));
  bList.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickBug(e.target.closest("li")); } });
  choose(LAB[0]);

  // ---------- sandbox attacks ----------
  const ATK = {
    internet: ["🌐", "Blocked: unshare -rn gave the code its own empty network, so it couldn't even look up example.com."],
    read: ["🔓", "Blocked: the code runs as the autofix user, and your home folder is private (chmod 700)."],
    delete: ["🗑️", "Blocked, for the same reason. notes.txt is still there."],
    memory: ["🧠", "Blocked: the 512 MB memory limit said no, straight away."],
    loop: ["♾️", "Stopped: the 15-second CPU limit killed it. The 20-second timer is the backup."],
    input: ["⌨️", "Stopped: nobody can type in the sandbox, so input() fails at once instead of waiting forever."],
  };
  const aList = $("#aList"), aOut = $("#aOut"), aRun = $("#aRun");
  let atk = R.attacks[0], timer = null;
  R.attacks.forEach((x, k) => {
    const b = document.createElement("button");
    b.type = "button"; b.dataset.a = x.id; b.setAttribute("aria-pressed", k === 0 ? "true" : "false");
    b.innerHTML = `<span>${(ATK[x.id] || ["💥"])[0]}</span><div>${esc(x.title)}<small>${esc(x.what)}</small></div>`;
    b.onclick = () => { aList.querySelectorAll("button").forEach(y => y.setAttribute("aria-pressed", y === b ? "true" : "false")); showAtk(x); };
    aList.appendChild(b);
  });
  function showAtk(x) {
    clearInterval(timer); aRun.disabled = false;
    atk = x;
    $("#aCode").textContent = x.code;
    aOut.innerHTML = '<span class="cmd">Press ▶ Run to see what happened.</span>';
  }
  aRun.onclick = () => {
    const x = atk, cmd = `$ sudo -n -u autofix timeout -s KILL 20 unshare -rn python3 -B -E -s attack.py`;
    aRun.disabled = true;
    aOut.innerHTML = `<span class="cmd">${esc(cmd)}</span>\n<span id="aT">running…</span>`;
    const finish = () => {
      clearInterval(timer);
      const code = x.code_exit < 0 ? `killed by signal ${-x.code_exit} after ${x.seconds.toFixed(1)} s` : `exit code ${x.code_exit} after ${x.seconds.toFixed(1)} s`;
      aOut.innerHTML = `<span class="cmd">${esc(cmd)}</span>\n` + (x.output ? `<span class="err">${esc(x.output)}</span>\n` : '<span class="cmd">(no output)</span>\n') +
        `<span class="cmd">${esc(code)}</span>\n\n<span class="ver">✓ ${esc((ATK[x.id] || ["", "Blocked."])[1])}</span>`;
      aRun.disabled = false;
      const btn = aList.querySelector(`[data-a="${x.id}"]`); if (btn) btn.classList.add("done");
    };
    if (x.seconds > 2 && !reduce) {                    // the endless loop: count up to the real time, 5× faster
      const t0 = performance.now();
      timer = setInterval(() => {
        const s = Math.min(x.seconds, (performance.now() - t0) / 1000 * 5);
        const el = $("#aT"); if (el) el.textContent = `running… ${s.toFixed(1)} s (shown 5× faster)`;
        if (s >= x.seconds) finish();
      }, 50);
    } else setTimeout(finish, reduce ? 0 : 600);
  };
  showAtk(atk);

  // ---------- how it works ----------
  $("#rulesText").textContent = R.system_prompt;
  const MISSED = {and_or: "<code>or</code> → <code>and</code> in a check", boundary: "<code>&lt;</code> → <code>&lt;=</code>",
    equality: "<code>==</code> → <code>!=</code>, <code>in</code> → <code>not in</code>", math: "<code>+</code> → <code>-</code>, <code>*</code> → <code>/</code>",
    counters: "<code>+=</code> → <code>-=</code>", returns: "<code>return x</code> → <code>return None</code>",
    branches: "<code>if x:</code> → <code>if not x:</code>", numbers: "a number changed by 1", flags: "<code>True</code> → <code>False</code>"};
  $("#lessonRows").innerHTML = Object.keys(L).map(k => `<tr><td>${MISSED[k] || esc(k)}</td><td>${L[k].icon} ${codeHTML(L[k].text)}</td></tr>`).join("");
})();
