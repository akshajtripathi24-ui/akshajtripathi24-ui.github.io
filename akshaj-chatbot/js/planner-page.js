// The Planner page, the clock that watches timers and reminders, and the ringing.
import * as store from "./store.js";
import * as P from "./planner.js";
import { esc } from "./markdown.js";
import { icon } from "./icons.js";
const $ = (id) => document.getElementById(id), TITLE = document.title;
let me, tools, items = [], wire = null, sound = null, ringing = new Map(), busy = false;
export const list = () => items;
const canNotify = () => "Notification" in globalThis;
export const mayAsk = () => canNotify() && Notification.permission === "default";
export async function allow() {
  const said = await Notification.requestPermission(); tools.toast(said === "granted" ? "Notifications are on" : "Your browser said no. You can change that in its settings for this page."); draw();
}

/* ---------- changing things ---------- */
const tell = (m = {}) => wire?.postMessage({ account: me.id, ...m });
export async function reload() { items = (await store.all("plans", me.id)).sort((a, b) => a.made - b.made); for (const id of ringing.keys()) if (!items.some((i) => i.id === id)) quiet(id); draw(); }
export async function apply({ add = [], change = [], remove = [] }) {
  const made = add.map((i, n) => ({ ...i, id: store.newId(), account: me.id, made: Date.now() + n / 1000 }));
  for (const i of [...made, ...change]) await store.put("plans", i);
  for (const id of remove) await store.remove("plans", id);
  await reload(); tell(); return made;
}
export const download = (id) => { const it = items.find((i) => i.id === id); if (!it) return tools.toast("That reminder is gone."); tools.download(it.text.replace(/[^\p{L}\p{N} -]/gu, "").trim().slice(0, 40).trim() + ".ics", P.calendar(it), "text/calendar"); };

/* ---------- ringing ---------- */
export function wake() {   // browsers only allow sound after a click or a key, so this runs on the first ones
  try { sound ??= new AudioContext(); if (sound.state === "suspended") sound.resume(); } catch { /* no sound here */ }
}
function chime() {
  if (sound?.state !== "running") return;
  [659, 784, 988].forEach((f, i) => { const o = sound.createOscillator(), g = sound.createGain(), t = sound.currentTime + i * .17; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .55); o.connect(g).connect(sound.destination); o.start(t); o.stop(t + .6); });
}
async function notify(it, title, body) {
  if (!canNotify() || Notification.permission !== "granted") return;
  const more = { body, tag: it.id, icon: "icon.svg", requireInteraction: true };
  try { const r = await navigator.serviceWorker?.getRegistration(); if (r) await r.showNotification(title, more); else new Notification(title, more).onclick = () => focus(); } catch (e) { console.warn("No notification:", e); }
}
function ring(it, due, loud) {   // loud: only the tab that got there first makes the sound
  const late = Date.now() - due > 60000, title = it.kind === "timer" ? (late ? "Your timer ended while you were away" : "Time's up") : late ? "You missed a reminder" : "Reminder", text = it.text || (it.long ? P.length(it.long) + " timer" : "Timer");
  quiet(it.id); const el = document.createElement("div"); el.className = "ring"; el.dataset.id = it.id;
  el.innerHTML = `${icon(it.kind === "timer" ? "clock" : "bell")}<span><b>${esc(text)}</b><small>${title}${late ? ", " + P.say(due) : ""}</small></span><button class="btn quiet" type="button" data-snooze>5 more minutes</button><button class="btn primary" type="button" data-ok>OK</button>`;
  el.onclick = async (e) => { const b = e.target.closest("button"); if (!b) return; quiet(it.id); tell({ quiet: it.id }); if ("snooze" in b.dataset) { await apply({ add: [{ kind: it.kind, text: it.text, at: Date.now() + 3e5, ...(it.kind === "timer" ? { long: 300 } : { repeat: null }) }] }); tools.toast("I'll ring again in 5 minutes"); } };
  $("rings").append(el); let times = 0; const most = it.kind === "timer" ? 20 : 4, go = () => { chime(); if (++times >= most) clearInterval(ringing.get(it.id)?.beat); };
  ringing.set(it.id, { el, beat: loud && !late ? setInterval(go, 2000) : 0 }); if (loud) { if (!late) go(); notify(it, late ? title : text, late ? text : title); }
}
function quiet(id) { const r = ringing.get(id); if (r) { clearInterval(r.beat); r.el.remove(); ringing.delete(id); } }
async function tick() {
  if (busy) return; busy = true;
  try {
    const now = Date.now(), due = items.filter((i) => i.kind !== "todo" && !i.over && !i.paused && i.at <= now);
    for (const it of due) {
      const at = it.at, done = await store.change("plans", it.id, (x) => (x.at !== at || x.over || x.paused ? null : x.repeat ? { ...x, at: P.next(x, now) } : { ...x, over: now }));
      if (done) { ring(done, at, true); tell({ ring: done, due: at }); }
    }
    if (due.length) await reload(); else count();
  } catch (e) { console.warn(e); } finally { busy = false; }
}

/* ---------- the page ---------- */
const act = (what, id, label, name) => `<button class="iconbtn" type="button" data-do="${what}" data-id="${id}" title="${label}" aria-label="${label}">${icon(name)}</button>`;
const timers = () => items.filter((i) => i.kind === "timer" && !i.over).sort((a, b) => (a.paused ? 1 : 0) - (b.paused ? 1 : 0) || a.at - b.at), time = (i) => P.left(i.paused || i.at - Date.now());
function count() {   // only the numbers change here, so a button never disappears under a finger
  const t = timers(), first = t.find((i) => !i.paused);
  for (const i of t) { const el = document.querySelector(`#plan-timers [data-left="${i.id}"]`); if (el) el.textContent = time(i); }
  $("clock").hidden = !first; if (first) { let s = $("clock").querySelector("span"); if (!s) { $("clock").innerHTML = icon("clock") + "<span></span>"; s = $("clock").querySelector("span"); } s.textContent = time(first); $("clock").setAttribute("aria-label", `${first.text || "Timer"}, ${time(first)} left. Open the planner`); }
  document.title = ringing.size ? "Time's up · " + TITLE : first ? `${time(first)} · ${TITLE}` : TITLE;
}
export function draw() {
  count(); if ($("planner").hidden) return;
  $("plan-timers").innerHTML = timers().map((i) => `<li><span><span class="time" data-left="${i.id}">${time(i)}</span><small>${esc(i.text || P.length(i.long) + " timer")}${i.paused ? ", paused" : ""}</small></span><div class="row"><button class="btn quiet" type="button" data-do="more" data-id="${i.id}">+1 minute</button>${i.paused ? act("go", i.id, "Go on", "play") : act("pause", i.id, "Pause", "pause")}${act("delete", i.id, "Cancel this timer", "close")}</div></li>`).join("");
  const r = items.filter((i) => i.kind === "reminder"), soon = r.filter((i) => !i.over).sort((a, b) => a.at - b.at), old = r.filter((i) => i.over).sort((a, b) => b.at - a.at).slice(0, 10);
  $("plan-reminders").innerHTML = [...soon, ...old].map((i) => `<li><span${i.over ? ' class="dim"' : ""}>${esc(i.text)}<small>${esc(big((i.over ? "rang " : i.repeat ? P.often(i) + ", next " : "") + P.say(i.at)))}</small></span><div class="row">${i.over ? "" : act("calendar", i.id, "Add to my calendar", "save")}${act("edit", i.id, i.over ? "Use it again" : "Change", i.over ? "retry" : "edit")}${act("delete", i.id, "Delete", "close")}</div></li>`).join("") || `<li class="dim">No reminders yet.</li>`;
  $("plan-allow").hidden = !mayAsk();
  $("plan-note").textContent = `Timers and reminders ring while this page is open, even in a background tab.${!canNotify() ? "" : Notification.permission === "granted" ? " Notifications are on." : Notification.permission === "denied" ? " Notifications are blocked in your browser's settings for this page." : ""} The save button on a reminder makes a calendar file, so your phone or computer reminds you even when this page is closed. Everything here stays on this device.`;
  const todo = items.filter((i) => i.kind === "todo").sort((a, b) => a.made - b.made), names = [...new Set(todo.map((i) => i.list))].sort((a, b) => (b === "To-do") - (a === "To-do") || a.localeCompare(b));
  $("plan-lists").innerHTML = names.map((n) => `<option value="${esc(n)}">`).join("");
  $("plan-todos").innerHTML = names.map((n) => { const some = todo.filter((i) => i.list === n), done = some.filter((i) => i.done); return `<h3>${esc(n)}${done.length ? `<button class="btn quiet" type="button" data-do="tidy" data-list="${esc(n)}">Remove finished</button>` : ""}</h3><ul class="plainlist plans">${[...some.filter((i) => !i.done), ...done].map((i) => `<li><label class="check"><input type="checkbox" data-do="check" data-id="${i.id}" ${i.done ? "checked" : ""}><span>${esc(i.text)}</span></label>${act("delete", i.id, "Delete", "close")}</li>`).join("")}</ul>`; }).join("") || `<p class="dim">Nothing to do yet.</p>`;
}
const big = (s) => s && s[0].toUpperCase() + s.slice(1);
function edit(it) {
  const two = (n) => String(n).padStart(2, "0"), d = new Date(it && !it.over ? it.at : Math.ceil((Date.now() + 36e5) / 3e5) * 3e5), local = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
  const box = tools.dialog(`<form><h2>${it ? "Change reminder" : "New reminder"}</h2><label>Remind me to<input name="text" maxlength="200" required value="${esc(it?.text || "")}"></label><label>When<input name="at" type="datetime-local" required value="${local}"></label><label>Repeat<select name="repeat">${[["", "Never"], ["day", "Every day"], ["weekday", "Every weekday"], ["week", "Every week"]].map(([v, t]) => `<option value="${v}" ${(it?.repeat || "") === v ? "selected" : ""}>${t}</option>`).join("")}</select></label><p class="problem" role="alert" hidden></p><div class="row"><button class="btn primary">Save</button><button class="btn" type="button" data-close>Cancel</button></div></form>`, async (f) => {
    const next = { ...it, kind: "reminder", text: big(f.get("text").trim()), at: new Date(f.get("at")).getTime(), repeat: f.get("repeat") || null }; delete next.over;
    const bad = !next.text ? "Write what to remind you about." : !next.at ? "Pick a day and a time." : next.at <= Date.now() ? "That time has already passed." : "";
    if (bad) { const p = box.querySelector(".problem"); p.textContent = bad; p.hidden = false; return false; }
    await apply(it ? { change: [next] } : { add: [next] }); tools.toast("Saved");
  });
}
async function click(e) {
  const b = e.target.closest("[data-do]"); if (!b) return; const it = items.find((i) => i.id === b.dataset.id), now = Date.now(), what = b.dataset.do;
  if (what === "tidy") return apply({ remove: items.filter((i) => i.kind === "todo" && i.done && i.list === b.dataset.list).map((i) => i.id) });
  if (!it) return; if (what === "check") return apply({ change: [{ ...it, done: b.checked }] });
  if (what === "delete") return apply({ remove: [it.id] }); if (what === "calendar") return download(it.id); if (what === "edit") return edit(it);
  if (what === "more") return apply({ change: [it.paused ? { ...it, paused: it.paused + 6e4 } : { ...it, at: it.at + 6e4 }] });
  if (what === "pause") return apply({ change: [{ ...it, paused: Math.max(1000, it.at - now) }] }); if (what === "go") return apply({ change: [{ ...it, at: now + it.paused, paused: null }] });
}
export async function init(account, how) {
  me = account; tools = how;
  if ("BroadcastChannel" in globalThis) { wire = new BroadcastChannel("akshaj-chatbot:plans"); wire.onmessage = ({ data }) => { if (data.account !== me.id) return; if (data.quiet) quiet(data.quiet); if (data.ring) ring(data.ring, data.due, false); reload().catch(console.warn); }; }
  $("plan-quick").innerHTML = [1, 5, 10, 25, 60].map((n) => `<button class="btn" type="button" data-min="${n}">${n === 60 ? "1 hour" : n + " min"}</button>`).join("");
  $("plan-quick").onclick = (e) => { const n = +e.target.dataset.min; if (n) apply({ add: [{ kind: "timer", text: "", at: Date.now() + n * 6e4, long: n * 60 }] }); };
  $("plan-timer").onsubmit = async (e) => { e.preventDefault(); const said = $("plan-long").value.trim(), r = P.understand(`set a timer for ${/^\d+$/.test(said) ? said + " minutes" : said}`); if (!r?.add) return tools.toast(r?.answer || "I didn't get that. Try \"10 minutes\"."); r.add[0].text = $("plan-name").value.trim() || r.add[0].text; await apply(r); e.target.reset(); };
  $("plan-todo").onsubmit = async (e) => { e.preventDefault(); const text = big($("plan-what").value.trim()), typed = big($("plan-list").value.trim()) || "To-do"; if (!text) return; await apply({ add: [{ kind: "todo", text, list: items.find((i) => i.list?.toLowerCase() === typed.toLowerCase())?.list || typed, done: false }] }); $("plan-what").value = ""; $("plan-what").focus(); };
  $("plan-new").onclick = () => edit(); $("plan-allow").onclick = allow; for (const id of ["plan-timers", "plan-reminders", "plan-todos"]) $(id).addEventListener("click", click);
  for (const type of ["pointerdown", "keydown"]) document.addEventListener(type, wake, { passive: true });
  try { const w = new Worker(new URL("./clock-worker.js", import.meta.url)); w.onmessage = tick; w.onerror = () => setInterval(tick, 500); } catch { setInterval(tick, 500); }
  await reload();
}
