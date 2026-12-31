// The chat page: puts together the model, the tools, saved chats and everything on the screen.
import * as acc from "./accounts.js";
import * as store from "./store.js";
import * as T from "./chat-tree.js";
import * as panel from "./panel.js";
import * as voice from "./voice.js";
import * as talk from "./talk.js";
import * as web from "./search.js";
import { esc, render, parse } from "./markdown.js";
import { icon, fill } from "./icons.js";
import { instant } from "./tools.js";
import { read } from "./files.js";
import * as train from "./train.js";
import * as planner from "./planner-page.js";
import { understand } from "./planner.js";
import * as skills from "./skills-page.js";
import * as K from "./skills.js";
import { build, STYLES } from "./prompt.js";
import { BROWSER_MODELS, browserEngine, laptopEngine } from "./engines.js";
const $ = (id) => document.getElementById(id), local = store.local;
const me = acc.current();
let settings = acc.settings(), chats = [], projects = [], memory = [], facts = [];
let chat = null, project = null, engine = null, busy = null, files = [], hushMic = null, editing = null;

/* ---------- small helpers ---------- */
let toasting;
const toast = (t) => { $("toast").textContent = t; $("toast").hidden = false; clearTimeout(toasting); toasting = setTimeout(() => ($("toast").hidden = true), 2600); };
const copy = async (t) => { try { await navigator.clipboard.writeText(t); toast("Copied"); } catch { toast("Your browser didn't allow copying."); } };
const ICONS = { copy: "copy", copyblock: "copy", speak: "speak", edit: "edit", branch: "branch", retry: "retry", older: "older", newer: "newer" };
const button = (act, label, extra = "") => (ICONS[act] ? `<button class="iconbtn" type="button" data-act="${act}" title="${label}" ${extra.includes("aria-label") ? "" : `aria-label="${label}"`} ${extra}>${icon(ICONS[act])}</button>` : `<button class="btn quiet" type="button" data-act="${act}" ${extra}>${label}</button>`);
const saveChat = async (c = chat) => { if (c.private) return; if (!chats.includes(c)) chats.push(c); try { await store.put("chats", c); } catch (e) { console.error(e); toast("This chat couldn't be saved. The browser may be out of space."); } };
const fresh = (more = {}) => T.newChat(store.newId(), me.id, { project: project?.id || null, style: settings.style, ...more });
function dialog(html, onSubmit) {
  const d = $("dialog"); d.innerHTML = html; d.showModal();
  d.querySelectorAll("[data-close]").forEach((b) => (b.onclick = () => d.close()));
  const f = d.querySelector("form"); if (f) f.onsubmit = async (e) => { e.preventDefault(); if ((await onSubmit?.(new FormData(f), e.submitter)) !== false) d.close(); };
  return d;
}
const askText = (title, value, done) => dialog(`<form><h2>${esc(title)}</h2><label><span class="sr">${esc(title)}</span><input name="v" maxlength="100" required value="${esc(value)}"></label><div class="row"><button class="btn primary">Save</button><button class="btn" type="button" data-close>Cancel</button></div></form>`, (f) => done(f.get("v").trim()));
const askSure = (title, text, yes, done) => dialog(`<form><h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button class="btn primary">${esc(yes)}</button><button class="btn" type="button" data-close>Cancel</button></div></form>`, done);
function menu(anchor, items) {
  const p = $("pop"), r = anchor.getBoundingClientRect();
  p.innerHTML = items.filter(Boolean).map(([label, , bad], i) => `<button role="menuitem" data-i="${i}" class="${bad ? "bad" : ""}">${esc(label)}</button>`).join(""); p.hidden = false;
  p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + "px"; p.style.top = (r.bottom + p.offsetHeight + 8 > innerHeight ? Math.max(8, r.top - p.offsetHeight - 4) : r.bottom + 4) + "px";
  p.onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) { p.hidden = true; items.filter(Boolean)[b.dataset.i][1](); } };
  p.onkeydown = (e) => { const b = [...p.children], i = b.indexOf(document.activeElement); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); b[(i + (e.key === "ArrowDown" ? 1 : -1) + b.length) % b.length].focus(); } if (e.key === "Escape") { p.hidden = true; anchor.focus(); } };
  p.firstElementChild.focus();
}
document.addEventListener("pointerdown", (e) => { if (!$("pop").contains(e.target)) $("pop").hidden = true; });

/* ---------- the sidebar ---------- */
const item = (id, kind, label, on) => `<div class="item ${on ? "on" : ""}"><button data-${kind}="${id}" ${on ? 'aria-current="true"' : ""}>${esc(label)}</button><button class="more" data-more-${kind}="${id}" aria-label="Options for ${esc(label)}">${icon("more")}</button></div>`;
function group(c) {
  const days = (new Date().setHours(0, 0, 0, 0) - new Date(c.updated).setHours(0, 0, 0, 0)) / 864e5;
  return c.pinned ? "Pinned" : days < 1 ? "Today" : days < 2 ? "Yesterday" : days < 8 ? "Last 7 days" : "Older";
}
function side() {
  const q = $("find").value.trim();
  const list = chats.filter((c) => (q ? T.matches(c, q) : !c.archived && (!project || c.project === project.id))).sort((a, b) => b.updated - a.updated);
  let html = "";
  if (!q) html += project ? `<h2>${esc(project.name)}<button class="btn quiet" data-leave>All chats</button></h2><div class="row"><button class="btn quiet" data-editproject>Instructions and files</button></div>`
    : `<h2>Projects<button class="btn quiet" data-newproject>New</button></h2>` + projects.map((p) => item(p.id, "project", p.name)).join("");
  for (const name of q ? ["Results"] : ["Pinned", "Today", "Yesterday", "Last 7 days", "Older"]) {
    const some = q ? list : list.filter((c) => group(c) === name);
    if (some.length) html += `<h2>${name}</h2>` + some.map((c) => item(c.id, "chat", c.title, c === chat)).join("");
  }
  if (!list.length) html += `<p>${q ? "No chats match." : "Your chats will show up here."}</p>`;
  $("lists").innerHTML = html;
  $("me").innerHTML = `<span class="face">${esc(me.emoji)}</span><span>${esc(me.name || "Guest")}</span>`;
  $("title").textContent = chat.private ? "Private chat" : chat.title;
}
const small = () => innerWidth <= 800;
function openChat(c) { if (busy) stop(); show(""); voice.hush(); chat = c; editing = null; if (small()) document.body.classList.add("no-side"); draw(); side(); bottom(); }
const newChat = (more) => { openChat(fresh(more)); $("input").focus(); };
async function removeChat(c) { await store.remove("chats", c.id); chats = chats.filter((x) => x !== c); if (c === chat) newChat(); else side(); }
const exportChat = (c, type) => panel.download(c.title.replace(/[^\p{L}\p{N} -]/gu, "").trim().slice(0, 50) + "." + type, type === "md" ? T.toMarkdown(c) : JSON.stringify(c, null, 2));
const chatMenu = (c) => [["Rename", () => askText("Rename chat", c.title, async (v) => { c.title = v; c.named = true; await saveChat(c); side(); })],
  [c.pinned ? "Unpin" : "Pin", async () => { c.pinned = !c.pinned; await saveChat(c); side(); }],
  projects.length && ["Move to a project", () => dialog(`<form><h2>Move to a project</h2><label>Project<select name="p"><option value="">None</option>${projects.map((p) => `<option value="${p.id}" ${c.project === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label><div class="row"><button class="btn primary">Move</button><button class="btn" type="button" data-close>Cancel</button></div></form>`, async (f) => { c.project = f.get("p") || null; await saveChat(c); side(); })],
  ["Duplicate", async () => { const d = { ...structuredClone(c), id: store.newId(), title: c.title + " (copy)", updated: Date.now() }; await saveChat(d); openChat(d); }],
  ["Copy as text", () => copy(T.toMarkdown(c))], ["Download as Markdown", () => exportChat(c, "md")], ["Download as JSON", () => exportChat(c, "json")],
  [c.archived ? "Take out of the archive" : "Archive", async () => { c.archived = !c.archived; await saveChat(c); side(); toast(c.archived ? "Archived. Search still finds it." : "Back in your chats"); }],
  ["Delete", () => askSure("Delete this chat?", `"${c.title}" will be gone for good.`, "Delete", () => removeChat(c)), true]];
function editProject(p) {
  const it = p || { id: store.newId(), account: me.id, name: "", instructions: "", files: [], created: Date.now() }, kept = [...it.files];
  const d = dialog(`<form><h2>${p ? "Edit project" : "New project"}</h2><label>Name<input name="name" maxlength="60" required value="${esc(it.name)}"></label><label>Instructions<small>What should the chatbot know or do in every chat here?</small><textarea name="how" rows="4" maxlength="1500">${esc(it.instructions)}</textarea></label><h3>Files</h3><ul class="plainlist" id="pfiles"></ul><button class="btn" type="button" id="padd">Add files</button><input type="file" id="pfile" multiple hidden><div class="row"><button class="btn primary">Save</button><button class="btn" type="button" data-close>Cancel</button></div></form>`, async (f) => {
    Object.assign(it, { name: f.get("name").trim(), instructions: f.get("how").trim(), files: kept });
    await store.put("projects", it); if (!p) projects.push(it); project = it; newChat();
  });
  const show = () => { d.querySelector("#pfiles").innerHTML = kept.map((f, i) => `<li>${esc(f.name)}<button class="btn quiet" type="button" data-i="${i}">Remove</button></li>`).join("") || "<li class='dim'>No files yet.</li>"; };
  d.querySelector("#pfiles").onclick = (e) => { if (e.target.dataset.i) { kept.splice(+e.target.dataset.i, 1); show(); } };
  d.querySelector("#padd").onclick = () => d.querySelector("#pfile").click();
  d.querySelector("#pfile").onchange = async (e) => { for (const f of e.target.files) try { const r = await read(f); if (r.kind !== "text") throw new Error("Projects can only hold files with text."); kept.push(r); } catch (x) { toast(x.message); } show(); };
  show();
}
$("lists").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset, c = (id) => chats.find((x) => x.id === id), p = (id) => projects.find((x) => x.id === id);
  if (d.chat) openChat(c(d.chat)); else if (d.moreChat) menu(b, chatMenu(c(d.moreChat)));
  else if (d.project) { project = p(d.project); newChat(); } else if ("leave" in d) { project = null; newChat(); }
  else if ("newproject" in d) editProject(); else if ("editproject" in d) editProject(project);
  else if (d.moreProject) menu(b, [["Edit", () => editProject(p(d.moreProject))], ["Delete", () => askSure("Delete this project?", "Its files and instructions are deleted. Its chats are kept.", "Delete", async () => { await store.remove("projects", d.moreProject); projects = projects.filter((x) => x.id !== d.moreProject); for (const x of chats) if (x.project === d.moreProject) { x.project = null; await saveChat(x); } side(); }), true]]);
});

/* ---------- messages ---------- */
const scroller = $("scroll"), nearEnd = () => scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 90, bottom = () => { scroller.scrollTop = scroller.scrollHeight; };
const blockTools = (b, i) => `<div class="block-tools">${b.type === "table" ? button("table", "Open as a chart", `data-i="${i}"`) : panel.canRun(b.lang) ? button("open", panel.verb(b.lang), `data-i="${i}"`) : button("open", "Open", `data-i="${i}"`)}${button("copyblock", "Copy", `data-i="${i}"`)}</div>`;
const versions = (n) => { const s = T.siblings(chat, n.id), i = s.indexOf(n.id); return s.length < 2 ? "" : `${button("older", "Previous version", `aria-label="Previous version" ${i ? "" : "disabled"}`)}<span>${i + 1} of ${s.length}</span>${button("newer", "Next version", `aria-label="Next version" ${i < s.length - 1 ? "" : "disabled"}`)}`; };
function inner(n, live) {
  if (n.role === "user") {
    if (editing === n.id) return `<label class="sr" for="editbox">Edit your message</label><textarea class="edit" id="editbox">${esc(n.content)}</textarea><div class="row">${button("saveedit", "Send again")}${button("canceledit", "Cancel")}</div>`;
    const pics = (n.files || []).map((f) => (f.kind === "image" ? `<img src="${f.url}" alt="${esc(f.name)}">` : `<span>${esc(f.name)}</span>`)).join("");
    return `${pics ? `<div class="pics">${pics}</div>` : ""}${n.content ? `<div class="msg user">${esc(n.content)}</div>` : ""}<div class="acts mine">${versions(n)}${button("edit", "Edit")}${button("copy", "Copy")}</div>`;
  }
  const notes = n.think ? `<details class="notes" ${live && !n.content ? "open" : ""}><summary>${live && !n.content ? "Thinking…" : "How it thought"}</summary><div>${esc(n.think)}</div></details>` : "";
  const from = n.sources?.length ? `<ol class="sources" aria-label="Sources">${n.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a> <span class="dim">${esc(s.source)}</span></li>`).join("")}</ol>` : "";
  const extra = [n.skills?.length && `Used the ${n.skills.length > 1 ? "skills" : "skill"}: ${n.skills.join(" and ")}.`, n.tool && !["About", "Planner", "Skills"].includes(n.tool) && `Worked out exactly by the ${n.tool.toLowerCase()}, not the AI.`, n.used?.length && `Read from: ${n.used.slice(0, 4).join("; ")}${n.used.length > 4 ? ` and ${n.used.length - 4} more parts` : ""}.${n.partial ? " The file is too long to read all at once, so it used the parts that match your question." : ""}`, n.end].filter(Boolean).map((t) => `<p class="meta">${esc(t)}</p>`).join("");
  return `${notes}<div class="msg assistant">${render(n.content, live ? undefined : blockTools)}${live && !n.content && !n.think ? `<p class="dim">${esc(live)}</p>` : ""}</div>${from}${extra}${live ? "" : `<div class="acts">${versions(n)}${button("copy", "Copy")}${voice.canSpeak ? button("speak", "Read aloud") : ""}${button("retry", n.tool ? "Ask the AI instead" : "Try again")}${n.offer ? button("lookup", "Look it up") : ""}${n.asked ? `<a class="btn quiet" href="${esc(web.googleLink(n.asked))}" target="_blank" rel="noopener noreferrer">Search Google</a>` : ""}${n.tool === "Skills" ? button("skills", "Open skills") : ""}${n.plan ? `${button("planner", "Open planner")}${n.calendar ? button("calendar", "Add to calendar") : ""}${n.alert && planner.mayAsk() ? button("allow", "Turn on notifications") : ""}` : ""}${button("branch", "New chat from here")}</div>`}`;
}
function draw() {
  const list = T.path(chat);
  $("messages").innerHTML = list.map((n) => `<article class="turn" data-id="${n.id}" aria-label="${n.role === "user" ? "You" : "Akshaj Chatbot"}">${inner(n)}</article>`).join("");
  $("hello").hidden = list.length > 0 || !engine; const h = new Date().getHours();
  $("greeting").textContent = chat.private ? "This chat won't be saved" : project ? project.name : `Good ${h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"}${me.name ? ", " + me.name : ""}`;
  const held = chat.skill && skills.get(chat.skill); $("skillchip").hidden = !held; $("skillchip").innerHTML = held ? `<div class="chip"><span>Skill: ${esc(held.name)}</span><button class="btn quiet" type="button">Remove</button></div>` : "";
  controls();
}
$("skillchip").onclick = (e) => { if (e.target.closest("button")) { chat.skill = null; if (chat.leaf) saveChat(); draw(); $("input").focus(); } };
function controls() {
  $("send").innerHTML = icon(busy ? "stop" : "send"); $("send").dataset.state = busy ? "Stop" : "Send"; $("send").setAttribute("aria-label", busy ? "Stop" : "Send"); $("send").title = busy ? "Stop" : "Send"; $("send").disabled = !busy && !$("input").value.trim() && !files.length;
  $("think").disabled = Boolean(busy); $("research").hidden = !on("research"); $("input").placeholder = on("research") ? "What should I research?" : "Ask anything";
}
const on = (id) => $(id).getAttribute("aria-pressed") === "true", press = (id, v) => $(id).setAttribute("aria-pressed", String(v));

/* ---------- answering ---------- */
function stop() { if (!busy) return; busy.stopped = true; busy.abort.abort(); engine?.stop(); }
async function maySearch() {   // asks once, because the search words leave this device
  if (local.get("search-ok:" + me.id)) return true;
  return new Promise((done) => { const d = dialog(`<form><h2>Look things up online?</h2><p>To search, Akshaj Chatbot sends your search words to Wikipedia, and sometimes to Stack Overflow, GitHub, Hacker News or Crossref. Your chats, files and name aren't sent.</p><div class="row"><button class="btn primary">Allow searching</button><button class="btn" type="button" data-close>Not now</button></div></form>`, () => { local.set("search-ok:" + me.id, true); }); d.addEventListener("close", () => done(Boolean(local.get("search-ok:" + me.id))), { once: true }); });
}
async function answer(parent, how = {}) {
  const c = chat, q = c.nodes[parent].content, job = (await coach.pause(), busy = { abort: new AbortController(), stopped: false }), signal = job.abort.signal;
  const n = T.add(c, parent, { role: "assistant", content: "" }); draw(); bottom();
  const el = document.querySelector(`[data-id="${n.id}"]`); let note = "Thinking…", queued = false;
  const paint = (t) => { if (t) note = t; if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; if (busy !== job || !el.isConnected) return; const stick = nearEnd(), was = el.querySelector("details"), open = was?.open; el.innerHTML = inner(n, note); const now = el.querySelector("details"); if (now && was) now.open = n.content ? open && was.dataset.kept === "1" : open; if (stick) bottom(); }); };
  try {
    const hasFiles = T.path(c, parent).some((x) => x.files?.length), quick = settings.instant && !how.model && !how.research && !how.search && !hasFiles && instant(q);
    if (quick) Object.assign(n, { content: quick.answer, tool: quick.tool });
    else {
      if (!engine) throw new Error("Start the model first. Exact math, dates and conversions work without it");
      const mode = how.search ? "always" : settings.search, want = mode === "always" || !train.recall(facts, q).length &&  (mode === "auto" && !hasFiles && !how.research && web.needsSearch(q));
      const known = hasFiles || how.research ? [] : train.recall(facts, q);
      const mem = settings.memory ? memory.map((m) => m.text) : [], small = Boolean(engine.slow), proj = projects.find((p) => p.id === c.project);
      const held = c.skill && skills.get(c.skill), used = how.research ? [] : [held, ...K.matching(skills.list(), q).filter((s) => s.id !== c.skill)].filter(Boolean).slice(0, small ? 1 : 2);   // a small model follows one well, not two
      if (used.length) n.skills = used.map((s) => s.name);
      const talk = async (path, sources, think) => {
        const made = build({ path, sources, room: engine.room, small, settings, name: me.name, style: c.style || settings.style, project: proj, memory: mem, skills: used });
        if (made.used.length) { n.used = made.used; n.partial = !made.all; }
        const r = await engine.chat(made.messages, { think, onText: (t) => { if (!job.stopped) { n.content += t; paint(); } }, onThink: (t) => { if (!job.stopped) { n.think = t; paint(); } } });
        if (r.speed && settings.speed) $("status").textContent = `${engine.label} · ${r.speed.toFixed(1)} tokens a second`;
        if (r.cut) n.end = "That's my longest answer. Say \"continue\" for more.";
      };
      const path = T.path(c, parent), look = async () => {
        paint("Looking it up…");
        try { const r = await web.search(q, { signal }); if (r.results.length) n.sources = r.results.map(({ title, url, source, text }) => ({ title, url, source, text: text.slice(0, small ? 700 : 1500) })); else n.end = "The search didn't find anything."; }
        catch (e) { signal.throwIfAborted(); n.end = e.message; }
      };
      if (how.research) {
        if (!(await maySearch())) throw new Error("Research needs to search online");
        const found = await web.research(q, { signal, limit: small ? 3 : 6, onStep: (s) => paint(s + "…") });
        if (!found.length) throw new Error("The search sites had nothing on that, or couldn't be reached");
        const facts = [];
        for (const [i, s] of found.entries()) {   // read each source on its own, then write the report from the notes
          signal.throwIfAborted(); paint(`Reading ${i + 1} of ${found.length}: ${s.title}…`); let got = "";
          await engine.chat([{ role: "user", content: `${s.text.slice(0, small ? 1200 : 3000)}\n\nIn at most three short bullet points, write what this text says about: ${q}\nIf it says nothing about that, write only: nothing.` }], { think: false, onText: (t) => { got += t; }, onThink() {} });
          signal.throwIfAborted(); if (!/^\W*nothing\b/i.test(got.trim()) && got.trim()) facts.push({ ...s, text: got.trim() });
        }
        if (!facts.length) throw new Error("None of the pages answered that. Try asking it another way");
        n.sources = facts.map(({ title, url, source, text }) => ({ title, url, source, text })); paint("Writing the report…");
        await talk([{ role: "user", content: `Write a report that answers: ${q}\nUse headings, and only the facts above. Say where the sources disagree or leave gaps.` }], facts.map((s, i) => ({ title: `source ${i + 1}, ${s.title}`, text: s.text })), false);
      } else {
        if (want && (await maySearch())) await look();
        signal.throwIfAborted(); paint("Thinking…" + (small ? " (this can take a while on a processor)" : ""));
        if (!n.sources && known.length) n.sources = known.map((f) => ({ title: f.title, url: f.url, source: "learned in training", text: f.sentence }));
        await talk(path, n.sources, how.think);
        if (!n.content.trim() && n.think && !job.stopped) { n.end = ""; paint("Answering…"); await talk(path, n.sources, false); }   // it thought for too long
        if (!job.stopped && !n.sources && !hasFiles && web.isUnsure(n.content)) {   // it didn't know, so look it up and try again
          if (settings.search !== "off" && (await maySearch())) { await look(); if (n.sources) { n.content = ""; n.think = ""; paint("Reading what I found…"); await talk(path, n.sources, false); } }
          else n.offer = true;
        }
      }
      n.asked = q.slice(0, 200);
    }
    if (!n.content.trim() && !job.stopped) n.end = n.think ? "It ran out of room while thinking. Try again with Think off." : "No answer came out. Try asking again.";
  } catch (e) { if (!job.stopped) { console.warn(e); n.end = e.message.replace(/\.?$/, "."); } }
  if (job.stopped) n.end = "Stopped.";
  if (busy === job) busy = null;
  c.updated = Date.now(); await saveChat(c); if (c === chat) { const stick = nearEnd(); draw(); if (stick) bottom(); } side(); controls();
}
async function send(text, more = [], parent = chat.leaf) {
  if (busy) return;
  const save = settings.memory && !more.length && text.match(/^(?:please )?remember(?: that)? (.{3,300})$/i);
  const first = !chat.leaf, how = { think: on("think"), search: on("search"), research: on("research") };
  const u = T.add(chat, parent, { role: "user", content: text, ...(more.length ? { files: more } : {}) });
  if (first && !chat.named) chat.title = T.titleFrom(text || more[0].name);
  if (save) {
    const m = { id: store.newId(), account: me.id, text: save[1].replace(/[.!]$/, ""), at: Date.now() }; await store.put("memory", m); memory.push(m);
    T.add(chat, u.id, { role: "assistant", content: `OK, I'll remember: ${m.text}.\n\nYou can see or delete what I remember in Settings.` }); await saveChat(); draw(); side(); bottom(); return;
  }
  const made = !more.length && K.fromChat(text);
  if (made) {
    let said; try { const r = await skills.add(made); said = `${r.replaced ? "Changed" : "Made"} the skill **${r.skill.name}**. It switches on when you write "${r.skill.when}".\n\nYou can change it on the Skills page.`; } catch (e) { console.warn(e); said = "This browser won't let me save that."; }
    T.add(chat, u.id, { role: "assistant", tool: "Skills", content: said }); chat.updated = Date.now(); await saveChat(); draw(); side(); bottom(); return;
  }
  const before = parent && chat.nodes[parent], plan = !more.length && !how.research && understand(text, planner.list(), { waiting: before?.waiting });
  if (plan) {
    try {
      const made = await planner.apply(plan);
      T.add(chat, u.id, { role: "assistant", tool: "Planner", plan: true, content: plan.answer + (chat.private && made.length ? "\n\nThis chat isn't saved, but this is kept in your planner." : ""), ...(plan.waiting ? { waiting: plan.waiting } : {}), ...(plan.calendar ? { calendar: made[0].id } : {}), ...(made.some((i) => i.kind !== "todo") ? { alert: true } : {}) });
    } catch (e) { console.warn(e); T.add(chat, u.id, { role: "assistant", content: "", end: "This browser won't let me save that." }); }
    chat.updated = Date.now(); await saveChat(); draw(); side(); bottom(); return;
  }
  press("research", false); saveChat(); side(); await answer(u.id, how);
}
$("ask").onsubmit = (e) => { e.preventDefault(); if (busy) return stop(); const t = $("input").value.trim(); if (!t && !files.length) return; const f = files; files = []; chips(); $("input").value = ""; hushMic?.(); grow(); send(t, f); };
$("messages").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-act]"); if (!b || (busy && !/copy|open|speak|table/.test(b.dataset.act))) return;
  const n = chat.nodes[b.closest(".turn").dataset.id], act = b.dataset.act, blk = b.dataset.i && parse(n.content)[+b.dataset.i], sib = T.siblings(chat, n.id), at = sib.indexOf(n.id);
  if (act === "copy") copy(n.content); if (act === "copyblock") copy(blk.type === "table" ? blk.rows.map((r) => r.join("\t")).join("\n") : blk.text);
  if (act === "open") panel.open(blk.lang, blk.text); if (act === "table") panel.open("csv", blk.rows.map((r) => r.map((c) => `"${c.replace(/\*\*/g, "").replace(/"/g, '""')}"`).join(",")).join("\n"), "Table");
  if (act === "speak") { const going = voice.speak(n.content, () => b.removeAttribute("aria-pressed")); if (going) b.setAttribute("aria-pressed", "true"); else b.removeAttribute("aria-pressed"); }
  if (act === "older" || act === "newer") { T.switchTo(chat, sib[at + (act === "older" ? -1 : 1)]); draw(); saveChat(); }
  if (act === "skills") show("skills"); if (act === "planner") show("planner"); if (act === "calendar") planner.download(n.calendar); if (act === "allow") planner.allow().then(draw);
  if (act === "retry") answer(n.parent, { model: true, think: on("think") }); if (act === "lookup") { if (await maySearch()) answer(n.parent, { model: true, search: true }); }
  if (act === "branch") { const d = fresh({ title: chat.title + " (branch)", named: true, project: chat.project }); let p = null; for (const x of T.path(chat, n.id)) { const { id, parent, children, ...rest } = x; p = T.add(d, p, rest).id; } await saveChat(d); openChat(d); toast("New chat made from here"); }
  if (act === "edit") { editing = n.id; draw(); $("editbox").focus(); } if (act === "canceledit") { editing = null; draw(); }
  if (act === "saveedit") { const t = $("editbox").value.trim(); editing = null; if (t) send(t, n.files || [], n.parent); else draw(); }
});

/* ---------- the message box ---------- */
const SLASH = [["/new", "Start a new chat", () => newChat()], ["/private", "Start a chat that isn't saved", () => newChat({ private: true })], ["/project", "Make a project", () => editProject()], ["/settings", "Open settings", () => openSettings()], ["/planner", "Timers, reminders and to-do lists", () => show("planner")], ["/talk", "Talk hands-free", () => $("talk-open").click()], ["/skills", "Skills: instructions for one kind of job", () => show("skills")], ["/timer", "Set a timer", "Set a timer for "], ["/remind", "Set a reminder", "Remind me to "], ["/todo", "Add to your to-do list", () => { show("planner"); $("plan-what").focus(); }], ["/keys", "Keyboard shortcuts", () => keys()], ["/export", "Download this chat", () => exportChat(chat, "md")],
  ["/summarize", "Summarize some text", "Summarize this in a few bullet points:\n\n"], ["/translate", "Translate some text", "Translate this into Spanish:\n\n"], ["/grammar", "Fix spelling and grammar", "Fix the spelling and grammar in this, and change nothing else:\n\n"], ["/explain", "Explain something simply", "Explain this in simple words: "], ["/quiz", "Get quizzed on a topic", "Ask me 5 quiz questions, without the answers, about "], ["/ideas", "Brainstorm", "Give me 10 ideas for "], ["/compare", "Compare two things", "Compare these two: "], ["/plan", "Make a plan", "Give me instructions for "], ["/debug", "Find a bug in code", "Find the bug in this code and show the fixed code:\n\n"], ["/email", "Write an email", "Write an email to "], ["/story", "Write a story", "Write a short story about "], ["/flashcards", "Make study cards", "Make a table with 8 flashcards (question, answer) about "], ["/proscons", "Pros and cons", "List the pros and cons of "], ["/rewrite", "Make text clearer", "Rewrite this so it's clearer and shorter:\n\n"]];
let slashAt = 0;
const slashes = (v) => (/^\/[\p{L}\p{N}-]*$/u.test(v) ? [...SLASH, ...skills.list().filter((s) => s.on).map((s) => ["/" + K.slug(s), "Skill: " + s.name, () => useSkill(s)]).filter((s) => !SLASH.some((x) => x[0] === s[0]))].filter((s) => s[0].startsWith(v.toLowerCase())) : []);
function useSkill(s) { chat.skill = s.id; if (chat.leaf) saveChat(); show(""); draw(); $("input").focus(); }
function slash() {
  const v = $("input").value, hits = slashes(v);
  $("slash").hidden = !hits.length; slashAt = Math.min(slashAt, Math.max(0, hits.length - 1));
  $("slash").innerHTML = hits.map((s, i) => `<button type="button" role="option" data-s="${s[0]}" aria-selected="${i === slashAt}">${s[0]}<small>${s[1]}</small></button>`).join(""); $("slash").children[slashAt]?.scrollIntoView({ block: "nearest" });
}
function pickSlash(name) { const s = slashes(name).find((x) => x[0] === name), text = typeof s[2] === "string"; $("input").value = text ? s[2] : ""; grow(); if (text) $("input").focus(); else s[2](); }
$("slash").onclick = (e) => { const b = e.target.closest("[data-s]"); if (b) pickSlash(b.dataset.s); };
const grow = () => { const t = $("input"); t.style.height = "auto"; t.style.height = t.scrollHeight + "px"; slash(); controls(); };
$("input").oninput = () => { slashAt = 0; grow(); };
$("input").onkeydown = (e) => {
  if (!$("slash").hidden) { const n = $("slash").children.length; if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); slashAt = (slashAt + (e.key === "ArrowDown" ? 1 : -1) + n) % n; return slash(); } if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); return pickSlash($("slash").children[slashAt].dataset.s); } if (e.key === "Escape") { $("slash").hidden = true; return; } }
  if (e.key === "Enter" && !e.isComposing && (settings.enter === "send" ? !e.shiftKey : e.ctrlKey || e.metaKey)) { e.preventDefault(); if (!busy) $("ask").requestSubmit(); }
  if (e.key === "ArrowUp" && !$("input").value && !busy) { const last = T.path(chat).filter((n) => n.role === "user").at(-1); if (last) { e.preventDefault(); editing = last.id; draw(); $("editbox").focus(); } }
};
function chips() { $("chips").hidden = !files.length; $("chips").innerHTML = files.map((f, i) => `<div class="chip"><span>${esc(f.name)}</span><button class="btn quiet" type="button" data-i="${i}" aria-label="Remove ${esc(f.name)}">Remove</button></div>`).join(""); controls(); }
$("chips").onclick = (e) => { if (e.target.dataset.i) { files.splice(+e.target.dataset.i, 1); chips(); } };
async function addFiles(list) {
  for (const f of list) try { const r = await read(f); if (r.kind === "image" && !engine?.images) throw new Error("The website's models can't see pictures. The Windows version can."); files.push(r); } catch (e) { console.warn(e); toast(e.message); }
  chips();
}
$("plus").onclick = (e) => menu(e.currentTarget, [["Add files or pictures", () => $("file").click()], ["Use a skill", () => show("skills")], ["Research a topic", () => { press("research", true); controls(); $("input").focus(); }], ["Writing style: " + STYLES[chat.style || settings.style][0], () => dialog(`<form><h2>Writing style</h2><label><span class="sr">Style</span><select name="s">${Object.entries(STYLES).map(([k, [t]]) => `<option value="${k}" ${k === (chat.style || settings.style) ? "selected" : ""}>${t}</option>`).join("")}</select></label><div class="row"><button class="btn primary">Use it in this chat</button><button class="btn" type="button" data-close>Cancel</button></div></form>`, (f) => { chat.style = f.get("s"); if (chat.leaf) saveChat(); if (chat.style === "custom" && !settings.customStyle) setTimeout(openSettings); })], ["Shortcuts", () => { $("input").value = "/"; slashAt = 0; grow(); $("input").focus(); }], ["New project", () => editProject()]]); $("file").onchange = (e) => { addFiles([...e.target.files]); e.target.value = ""; };
document.addEventListener("dragover", (e) => e.preventDefault()); document.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer.files.length) addFiles([...e.dataTransfer.files]); });
$("input").onpaste = (e) => { const f = [...e.clipboardData.files]; if (f.length) { e.preventDefault(); addFiles(f); return; } const t = e.clipboardData.getData("text"); if (t.length > 6000) { e.preventDefault(); files.push({ name: "Pasted text.txt", kind: "text", part: "", pages: [t] }); chips(); toast("That's long, so it's attached as a file"); } };
for (const id of ["think", "search", "research"]) $(id).onclick = () => { press(id, !on(id)); controls(); };
$("mic").hidden = !voice.canListen;
$("mic").onclick = () => {
  if (hushMic) return hushMic();
  const begin = () => { const had = $("input").value; press("mic", true); hushMic = voice.listen({ onText: (t) => { $("input").value = (had ? had + " " : "") + t; grow(); }, onEnd: () => { hushMic = null; press("mic", false); }, onError: toast }); };
  micOk(begin);
};
$("talk-open").hidden = !voice.canListen || !voice.canSpeak;
$("talk-open").onclick = () => { if (busy) return; hushMic?.(); voice.hush(); micOk(talk.open); };
function micOk(begin) {
  if (local.get("mic-ok")) begin(); else dialog(`<form><h2>Talk instead of typing</h2><p>Your browser turns speech into text. Chrome and Edge may send the sound to Google or Microsoft to do that. The answer still comes from the model on your computer.</p><div class="row"><button class="btn primary">Use the microphone</button><button class="btn" type="button" data-close>Cancel</button></div></form>`, () => { local.set("mic-ok", true); setTimeout(begin); });
}
if (!$("talk-open").hidden) talk.init({ send: (t) => send(t), stop, last: () => chat.nodes[chat.leaf], closed: () => $("input").focus() });

/* ---------- settings ---------- */
function openSettings() {
  const pick = (name, list) => `<select name="${name}">${list.map(([v, t]) => `<option value="${v}" ${String(settings[name]) === v ? "selected" : ""}>${t}</option>`).join("")}</select>`, check = (name, t) => `<label class="check"><input type="checkbox" name="${name}" ${settings[name] ? "checked" : ""}>${t}</label>`;
  const d = dialog(`<form><h2>Settings</h2><label>About you<small>It knows this in every chat.</small><textarea name="about" rows="3" maxlength="800">${esc(settings.about)}</textarea></label>
    <label>Writing style ${pick("style", Object.entries(STYLES).map(([k, [t]]) => [k, t]))}</label><label>My own style<textarea name="customStyle" rows="2" maxlength="400" placeholder="Example: Friendly, with a fun fact at the end.">${esc(settings.customStyle)}</textarea></label>
    <label>Look things up online ${pick("search", [["auto", "When it's needed"], ["always", "For every question"], ["off", "Never"]])}</label><label>Colors ${pick("theme", [["dark", "Dark"], ["light", "Light"], ["auto", "Same as my computer"]])}</label><label>Text size ${pick("size", [["small", "Small"], ["normal", "Normal"], ["large", "Large"]])}</label><label>Enter key ${pick("enter", [["send", "Sends the message"], ["line", "Makes a new line (Ctrl+Enter sends)"]])}</label>
    <div>${check("instant", "Use exact tools for math, dates and conversions")}${check("speed", "Show the answering speed")}${check("memory", "Remember things I ask it to")}</div>
    <h3>What it remembers</h3><ul class="plainlist" id="mem"></ul>
    <h3>Your chats</h3><div class="row"><button class="btn" type="button" id="backup">Download a backup</button><button class="btn" type="button" id="restore">Load a backup</button><button class="btn quiet" type="button" id="wipe">Delete all my chats</button><input type="file" id="bfile" accept=".json" hidden></div>
    <div class="row"><button class="btn primary">Save</button><button class="btn" type="button" data-close>Cancel</button></div></form>`, async (f) => {
    for (const k of ["about", "style", "customStyle", "search", "theme", "size", "enter"]) settings[k] = f.get(k).trim(); for (const k of ["instant", "speed", "memory"]) settings[k] = f.has(k);
    if (!chat.leaf) { chat.style = settings.style; } look(); acc.saveSettings(settings); toast("Saved");
  });
  const mem = () => { d.querySelector("#mem").innerHTML = memory.map((m) => `<li>${esc(m.text)}<button class="btn quiet" type="button" data-id="${m.id}">Forget</button></li>`).join("") || `<li class="dim">Nothing yet. Say "remember that…" in a chat.</li>`; };
  d.querySelector("#mem").onclick = async (e) => { const id = e.target.dataset.id; if (id) { await store.remove("memory", id); memory = memory.filter((m) => m.id !== id); mem(); } }; mem();
  d.querySelector("#backup").onclick = async () => panel.download("akshaj-chatbot-backup.json", JSON.stringify(await store.exportAll(me.id)), "application/json");
  d.querySelector("#restore").onclick = () => d.querySelector("#bfile").click();
  d.querySelector("#bfile").onchange = async (e) => { try { const n = await store.importAll(me.id, JSON.parse(await e.target.files[0].text())); await loadAll(); side(); mem(); toast(`Loaded ${n} things`); } catch (x) { toast(x instanceof SyntaxError ? "That file isn't a backup." : x.message); } };
  d.querySelector("#wipe").onclick = () => { d.close(); askSure("Delete all your chats?", "Every chat, project, memory, learned fact, timer, reminder, to-do and skill of yours in this account is deleted from this device. This can't be undone.", "Delete everything", async () => { stop(); await store.removeAll(me.id); await loadAll(); project = null; newChat(); }); };
}
const look = () => { document.documentElement.dataset.theme = settings.theme; document.documentElement.dataset.size = settings.size; };
const keys = () => dialog(`<h2>Keyboard shortcuts</h2><ul class="plainlist">${[["Search chats", "Ctrl K"], ["New chat", "Alt N"], ["Show or hide chats", "Alt S"], ["Think on or off", "Alt T"], ["Stop answering", "Esc"], ["Edit my last message", "↑ in an empty box"], ["New line", "Shift Enter"], ["This list", "Ctrl /"]].map(([a, b]) => `<li>${a}<kbd>${b}</kbd></li>`).join("")}</ul><p><button class="btn" data-close>Close</button></p>`);
document.addEventListener("keydown", (e) => {
  if ($("dialog").open) return; const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey;
  const act = c && k === "k" ? () => { document.body.classList.remove("no-side"); $("find").focus(); } : c && k === "/" ? keys : e.altKey && e.code === "KeyN" ? () => newChat() : e.altKey && e.code === "KeyS" ? () => document.body.classList.toggle("no-side") : e.altKey && e.code === "KeyT" ? () => $("think").click() : k === "escape" && busy ? stop : null;
  if (act) { e.preventDefault(); act(); }
});
$("new").onclick = () => newChat(); $("find").oninput = side; $("me").onclick = (e) => menu(e.currentTarget, [["Switch or add an account", () => (location.href = "signin.html")], ["Settings", openSettings], ["Keyboard shortcuts", keys], ["All features", () => (location.href = "features.html")]]);
$("side-close").onclick = () => document.body.classList.add("no-side"); $("side-open").onclick = () => document.body.classList.remove("no-side");
$("menu").onclick = (e) => menu(e.currentTarget, [["New private chat", () => newChat({ private: true })], ...(chat.private || !chat.leaf ? [] : chatMenu(chat)), chat.leaf && ["Print or save as PDF", () => print()], ["Settings", openSettings]]);
$("title").onclick = () => { if (!chat.private && chat.leaf) chatMenu(chat)[0][1](); };
for (const t of ["How does an ultrasonic sensor measure distance?", "Arduino vs Raspberry Pi", "Write a Python program that rolls a dice", "What is 15% of 80?", "Set a timer for 5 minutes"]) { const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = t; b.onclick = () => send(t); $("ideas").append(b); }

/* ---------- training: it quizzes itself while the page is open and nobody is chatting ---------- */
const pct = (n) => (n === null ? "–" : Math.round(n * 100) + "%"), prefs = () => ({ on: false, topics: Object.keys(train.PACKS), custom: "", ...local.get("training:" + me.id, {}) });
const coach = {
  log: [], doing: "", working: null, quiet: 0,
  open: false,
  async pause() { this.quiet = Date.now(); if (this.working) { this.halt = true; engine.stop(); await this.working; } },
  tick() { if (prefs().on && engine && !busy && !this.working && Date.now() - this.quiet > 8000) this.working = this.once().finally(() => { this.working = null; this.halt = false; }); },
  async once() {
    const p = prefs(), say = (t) => { this.doing = t; this.draw(); };
    const ask = async (prompt) => { if (this.halt) throw new Error("paused"); let out = ""; await engine.chat([{ role: "user", content: prompt }], { max: 90, onText: (t) => { out += t; } }); if (this.halt) throw new Error("paused"); return out; };
    try {
      const r = await train.round({ ask, get: web.getJson(), facts, topics: p.topics.length ? p.topics : Object.keys(train.PACKS), custom: p.custom, say });
      const f = { ...r.fact, id: r.fact.id || store.newId(), account: me.id }; await store.put("facts", f); facts = [...facts.filter((x) => x.id !== f.id), f];
      this.note({ good: r.right, text: f.q, more: r.right ? `${r.kind === "new" ? "It already knew" : "It remembered"}: ${f.a}` : `It said "${r.reply.trim().slice(0, 80)}". The answer is ${f.a}. ${r.kind === "new" ? "Learned it, and it will be asked again tomorrow." : "It will be asked again."}` });
      this.quiet = Date.now() - 5000;
    } catch (e) { if (!this.halt) { this.note({ text: e.message }); this.quiet = Date.now() + (/fetch|said|timed|abort/i.test(e.message + e.name) ? 120000 : -5000); } }
    this.doing = ""; this.draw();
  },
  note(x) { this.log.unshift(x); this.log.length = Math.min(this.log.length, 40); },
  draw() {
    if (!this.open) return; const p = prefs(), s = train.stats(facts);
    $("train-state").textContent = !engine ? "Start a model first, then it can train." : !p.on ? "Training is off." : this.doing ? this.doing : busy ? "Waiting while you chat." : "Getting the next question ready…";
    $("train-on").textContent = p.on ? "Stop training" : "Start training"; $("train-on").disabled = !engine;
    $("train-stats").innerHTML = [[s.facts, "checked facts learned"], [pct(s.first), "right on the first try"], [pct(s.review), "right when asked again"], [s.due, "waiting to be asked again"]].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join("");
    $("train-log").innerHTML = this.log.map((x) => `<li><b>${x.good === undefined ? "Skipped" : x.good ? "Right" : "Wrong"}</b> ${esc(x.text)}${x.more ? `<small>${esc(x.more)}</small>` : ""}</li>`).join("") || `<li class="dim">Each question it asks itself shows up here.</li>`;
    $("train-topics").innerHTML = Object.keys({ ...train.PACKS, ...s.byTopic }).filter((t) => train.PACKS[t] || s.byTopic[t]).map((t) => { const b = s.byTopic[t]; return `<label class="check"><input type="checkbox" value="${esc(t)}" ${p.topics.includes(t) || !train.PACKS[t] ? "checked" : ""} ${train.PACKS[t] ? "" : "disabled"}>${esc(t)} <span class="dim">${b ? `${b.facts} learned, ${pct(b.right / b.facts)} first try` : ""}</span></label>`; }).join("");
    $("train-facts").innerHTML = [...facts].sort((a, b) => b.at - a.at).slice(0, 100).map((f) => `<li><span>${esc(f.q)} <b>${esc(f.a)}</b> <a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.title)}</a></span><button class="btn quiet" data-forget="${f.id}">Forget</button></li>`).join("") || `<li class="dim">Nothing yet.</li>`;
  },
};
function show(page) {   // "" is the chat
  for (const [name, id, tab] of [["training", "training", "train-tab"], ["planner", "planner", "plan-tab"], ["skills", "skills", "skill-tab"]]) { $(id).hidden = page !== name; $(tab).setAttribute("aria-pressed", String(page === name)); }
  coach.open = page === "training"; $("ask").hidden = Boolean(page); document.querySelector(".thread").hidden = Boolean(page); if (!page) return;
  scroller.scrollTop = 0; if (small()) document.body.classList.add("no-side"); if (page === "planner") planner.draw(); else if (page === "skills") skills.draw(); else { $("train-custom").value = prefs().custom; coach.draw(); }
}
const setPrefs = (x) => { local.set("training:" + me.id, { ...prefs(), ...x }); coach.draw(); };
$("train-tab").onclick = () => show(coach.open ? "" : "training"); $("plan-tab").onclick = () => show($("planner").hidden ? "planner" : ""); $("clock").onclick = () => show("planner"); $("skill-tab").onclick = () => show($("skills").hidden ? "skills" : ""); for (const id of ["train-back", "plan-back", "skill-back"]) $(id).onclick = () => { show(""); draw(); };
$("train-on").onclick = async () => { if (prefs().on) { setPrefs({ on: false }); await coach.pause(); coach.draw(); } else if (await maySearch()) { setPrefs({ on: true }); coach.quiet = 0; coach.tick(); } };
$("train-topics").onchange = () => setPrefs({ topics: [...$("train-topics").querySelectorAll("input:checked:not(:disabled)")].map((i) => i.value) });
$("train-custom").onchange = (e) => setPrefs({ custom: e.target.value.trim() });
$("train-save").onclick = () => (facts.length ? panel.download("akshaj-chatbot-training.jsonl", train.asTrainingData(facts)) : toast("There's nothing to download yet."));
$("train-facts").onclick = async (e) => { const id = e.target.dataset.forget; if (id) { await store.remove("facts", id); facts = facts.filter((f) => f.id !== id); coach.draw(); } };
setInterval(() => coach.tick(), 2000);

/* ---------- starting up ---------- */
const gb = (n) => (n / 1e9).toFixed(2) + " GB";
async function start(models) {
  const m = models.find((x) => x.key === document.querySelector("[name=model]:checked").value), e = m.laptop ? laptopEngine(m) : browserEngine(m);
  $("go").hidden = true; $("problem").hidden = true; $("loading").hidden = false; $("models").disabled = true; $("bar").style.width = m.laptop ? "100%" : "0"; $("loadtext").textContent = m.laptop ? "Loading the model into memory…" : "Getting ready…";
  try {
    await e.load((a, b) => { $("bar").style.width = 100 * a / b + "%"; $("loadtext").textContent = a >= b ? "Starting the model. This can take a minute…" : `Loading the model: ${gb(a)} of ${gb(b)}`; });
    engine = e; $("start").hidden = true; $("status").textContent = e.label; draw(); $("input").focus();
  } catch (x) {
    e.close(); console.error(x); if (/bad_alloc|out of memory|allocation/i.test(x.message)) x = new Error("the browser ran out of room for it. Try the Fast model, or the PC version for bigger ones"); $("problem").textContent = `The model couldn't start: ${x.message.replace(/\.$/, "")}. ${m.laptop ? "Check that Ollama is running, then try again." : "Check your internet and free space, or try the latest Chrome or Edge on a computer."}`;
    $("problem").hidden = false; $("loading").hidden = true; $("go").hidden = false; $("models").disabled = false;
  }
}
// GitHub Pages can't send the headers that let a page use all the processor's cores (about 4 times faster),
// so a small service worker adds them. It only takes effect after one reload.
async function useAllCores() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.register("chat-sw.js"); await reg.update().catch(() => {});   // offline: keep the one it has
    const next = reg.installing || reg.waiting;   // a returning visitor may still have an old helper, which would block new files
    if (next) await new Promise((ok) => { const check = () => /activated|redundant/.test(next.state) && ok(); next.addEventListener("statechange", check); check(); setTimeout(ok, 8000); });
    await navigator.serviceWorker.ready; if (crossOriginIsolated) return;
    if (sessionStorage.getItem("akshaj-chatbot:reloaded")) return; sessionStorage.setItem("akshaj-chatbot:reloaded", "1"); location.reload(); await new Promise(() => {});
  } catch (e) { console.warn("Only one processor core can be used:", e); }
}
async function loadAll() { [chats, projects, memory, facts] = await Promise.all(["chats", "projects", "memory", "facts"].map((s) => store.all(s, me.id))); await planner.reload(); await skills.reload(); }
async function oldChat() {   // the first version kept one chat in localStorage
  const old = local.get("chat"); if (!Array.isArray(old) || !old.length) return local.remove("chat");
  const c = T.newChat(store.newId(), "guest"); let p = null; for (const m of old) p = T.add(c, p, { role: m.role, content: m.content }).id; c.title = T.titleFrom(old[0].content); await store.put("chats", c); local.remove("chat");
}
async function init() {
  look(); fill(); panel.init(toast); if (small()) document.body.classList.add("no-side");
  let models = BROWSER_MODELS;
  if (location.hostname === "localhost") { const r = await fetch("laptop.json").catch(() => null); if (r?.ok) { models = (await r.json()).map((m) => ({ ...m, key: m.id, laptop: true })); $("intro").textContent = "The model is on this computer and works without the internet. Your chats stay here."; $("home").href = "https://akshajtripathi24-ui.github.io/akshaj-chatbot/"; } }
  if (!models[0].laptop) await useAllCores();
  try { await planner.init(me, { toast, dialog, download: panel.download }); await skills.init(me, { toast, dialog, askSure, use: useSkill }); await oldChat(); await loadAll(); } catch (e) { console.warn(e); toast("This browser won't let chats be saved."); }
  // The first Smarter model was too big for browsers, so give its space back.
  try { const c = await caches.open("transformers-cache"); for (const r of await c.keys()) if (r.url.includes("/Qwen3-1.7B-ONNX/")) await c.delete(r); } catch { /* no saved models */ }
  newChat(); const gpu = await navigator.gpu?.requestAdapter().catch(() => null);
  models.forEach((m, i) => { const off = m.needsGpu && !gpu, row = document.createElement("label"); row.className = "model"; row.innerHTML = `<input type="radio" name="model" value="${esc(m.key)}" ${i ? "" : "checked"} ${off ? "disabled" : ""}><span><b>${esc(m.title)}</b><small>${esc(!gpu && m.backup ? m.backup.about : m.about)}${off ? " This browser can't use one." : ""}</small></span>`; $("models").append(row); });
  $("go").onclick = () => start(models);
}
init();
