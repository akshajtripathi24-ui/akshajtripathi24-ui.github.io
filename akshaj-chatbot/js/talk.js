// A hands-free conversation: it listens, asks the AI, reads the answer aloud while it's still being written, and listens again.
import { spoken } from "./voice.js";
import { local } from "./store.js";
import { icon } from "./icons.js";
const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const WORDS = { listen: ["Listening…", "Just talk. Say \"goodbye\" to finish."], think: ["Thinking…", "Tap the circle to stop it."], speak: ["Talking…", "Tap the circle to interrupt."], pause: ["Paused", "Tap the circle to talk."] };
let app, on = false, run = 0, state = "", ear = null, lock = null;
const prefs = () => ({ voice: "", rate: 1, ...local.get("talk", {}) });

function show(s, hint) { state = s; $("talk").dataset.state = s; $("talk-state").textContent = WORDS[s][0]; $("talk-hint").textContent = hint || WORDS[s][1]; $("talk-orb").setAttribute("aria-label", { listen: "Pause", think: "Stop", speak: "Interrupt", pause: "Talk" }[s]); }

function listen() {   // one thing you say. Answers "" for silence, and null when it was stopped
  return new Promise((ok, fail) => {
    const R = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition, r = new R(); let text = "", bad = null, stopped = false;
    r.lang = navigator.language || "en-US"; r.interimResults = true; r.continuous = false;
    r.onresult = (e) => { text = [...e.results].map((x) => x[0].transcript).join(""); $("talk-you").textContent = text; };
    r.onerror = (e) => { if (!["no-speech", "aborted"].includes(e.error)) bad = e.error; };
    r.onend = () => { ear = null; if (stopped) ok(null); else if (bad) fail(new Error({ "not-allowed": "Allow the microphone in your browser, then tap the circle.", "service-not-allowed": "This browser doesn't allow speech here. Try Chrome or Edge.", network: "Your browser needs the internet to understand speech.", "audio-capture": "I can't find a microphone." }[bad] || "I couldn't hear that. Tap the circle to try again.")); else ok(text.trim()); };
    ear = { stop() { stopped = true; r.abort(); } }; r.start();
  });
}

let left = 0;   // pieces still to be read
function say(text) {
  const p = prefs(), voice = speechSynthesis.getVoices().find((v) => v.voiceURI === p.voice);
  for (const part of text.match(/[^.!?\n]+[.!?\n]*/g) || []) {   // short pieces, because Chrome stops long ones
    if (!/[\p{L}\p{N}]/u.test(part)) continue; const u = new SpeechSynthesisUtterance(part.trim()); if (voice) { u.voice = voice; u.lang = voice.lang; } u.rate = p.rate; let done = false;
    left++; u.onend = u.onerror = () => { if (!done) { done = true; left = Math.max(0, left - 1); } }; speechSynthesis.speak(u);
  }
}
const hush = () => { left = 0; speechSynthesis.cancel(); };
// How much of an unfinished answer can be read already: up to the last full sentence, and never half a code block.
export function ready(text, from, finished) {
  if (finished) return text.length;
  let end = from; for (const m of text.slice(from).matchAll(/[.!?:](?=\s)|\n/g)) { const at = from + m.index + 1, inCode = (text.slice(0, at).match(/^```/gm) || []).length % 2, inTable = /(?:^|\n)[ \t]*\|[^\n]*\n?$/.test(text.slice(0, at)); if (!inCode && !inTable && !/(?:^|\s)\d+\.$/.test(text.slice(0, at))) end = at; }
  return end;
}
async function answer(text, mine) {
  let over = false, at = 0, quietSince = 0; const job = app.send(text).catch(console.warn).finally(() => { over = true; });
  show("think");
  while (on && mine === run) {
    const n = app.last(), all = n?.role === "assistant" ? n.content : ""; if (at > all.length) at = 0;   // it started again, after looking something up
    const to = ready(all, at, over); if (to > at) { const piece = spoken(all.slice(at, to)); at = to; if (piece.trim()) { say(piece); show("speak"); } $("talk-ai").textContent = spoken(all).slice(-280); }
    if (over && at >= all.length) {
      if (!all.trim() && n?.end && !n.told) { n.told = true; say(n.end); show("speak"); $("talk-ai").textContent = n.end; }
      if (!left) break;
      if (speechSynthesis.speaking || speechSynthesis.pending) quietSince = 0; else if (!quietSince) quietSince = Date.now(); else if (Date.now() - quietSince > 1500) break;   // some browsers never say they finished
    }
    await wait(120);
  }
  left = 0; await job;
}
async function loop() {
  const mine = ++run; let silent = 0; hush();
  try {
    while (on && mine === run) {
      show("listen"); const text = await listen(); if (!on || mine !== run || text === null) return;
      if (!text) { if (++silent >= 3) return show("pause", "I didn't hear anything. Tap the circle to talk."); await wait(250); continue; }
      silent = 0; if (/^(?:stop|goodbye|good bye|bye|bye bye|that's all|end (?:the )?(?:conversation|chat))[.!]?$/i.test(text)) return close();
      await answer(text, mine);
    }
  } catch (e) { if (on && mine === run) { console.warn(e); show("pause", e.message); } }
}
function tap() {
  if (state === "pause") return loop();
  if (state === "listen") { run++; ear?.stop(); return show("pause"); }
  run++; hush(); app.stop(); setTimeout(() => on && loop(), 200);   // stop thinking or talking, and listen
}
async function awake() { try { lock = await navigator.wakeLock?.request("screen"); } catch { /* the screen may turn off */ } }
export function open() {
  on = true; $("talk-you").textContent = ""; $("talk-ai").textContent = ""; $("talk").showModal(); speechSynthesis.speak(new SpeechSynthesisUtterance(" ")); voices();   /* iPhones only talk after a tap has made a first sound */ awake(); loop(); $("talk-orb").focus();
}
export function close() { if (!on) return; on = false; run++; ear?.stop(); hush(); app.stop(); lock?.release().catch(() => {}); lock = null; $("talk").close(); app.closed(); }
function voices() {
  const me = (navigator.language || "en").slice(0, 2), all = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(me)), p = prefs();
  $("talk-voice").replaceChildren(...[{ voiceURI: "", name: "Your browser's voice" }, ...all].map((v) => new Option(v.name, v.voiceURI, false, v.voiceURI === p.voice))); $("talk-rate").value = String(p.rate);
}
export function init(how) {
  app = how; $("talk-orb").innerHTML = icon("voice"); $("talk-orb").onclick = tap; $("talk-end").onclick = close; $("talk").addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  $("talk-voice").onchange = (e) => local.set("talk", { ...prefs(), voice: e.target.value }); $("talk-rate").onchange = (e) => local.set("talk", { ...prefs(), rate: Number(e.target.value) });
  speechSynthesis.addEventListener?.("voiceschanged", voices); document.addEventListener("visibilitychange", () => { if (on && !document.hidden) awake(); });
}
