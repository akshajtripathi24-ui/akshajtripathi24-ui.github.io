import { persona } from "./persona.js";

const $ = (id) => document.getElementById(id);
const BROWSER_MODELS = [
  { key: "fast", title: "Fast", id: "onnx-community/Qwen3.5-0.8B-Text-ONNX", revision: "25cdf33f386b487a25f3d743e86442517bdb77ff",
    about: "Qwen3.5 0.8B, on your graphics chip. About a 0.5 GB download, once.",
    backup: { id: "onnx-community/Qwen3-0.6B-ONNX", revision: "79346d370dfae34801d26993fda9ae2372900fd0",
      about: "Qwen3 0.6B, on your processor. About a 0.6 GB download, once. Answers can take a while." } },
  { key: "smart", title: "Smarter", id: "onnx-community/Qwen3-1.7B-ONNX", revision: "3231b522c6e703b2f9b3cd8ea27426a1289a02f2", needsGpu: true,
    about: "Qwen3 1.7B. A 1.4 to 2.1 GB download, once. Needs a good graphics chip." },
];
const IDEAS = ["How does an ultrasonic sensor measure distance?", "Write a Python program that rolls a dice", "Explain neural networks like I'm 10"];
const SAVE = "akshaj-chatbot:chat";

let engine = null, busy = false, stopped = false;
let chat = [];
try { chat = JSON.parse(localStorage.getItem(SAVE)) || []; } catch { /* nothing saved, or storage is off */ }
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(chat)); } catch { /* storage is off: just don't remember */ } };

/* ---------- engine 1: the model runs inside this browser ---------- */
function browserEngine(model) {
  const worker = new Worker("worker.js", { type: "module" });
  let handlers = {};
  worker.onmessage = ({ data }) => handlers[data.type]?.(data);
  worker.onerror = (e) => handlers.error?.({ message: e.message || "The model stopped working." });
  const run = (message, on) => new Promise((ok, fail) => {
    handlers = { ...on, ready: ok, done: ok, error: (d) => fail(new Error(d.message)) };
    worker.postMessage(message);
  });
  return {
    room: 6000, label: model.title,
    async load(onProgress) {
      const { device } = await run({ type: "load", id: model.id, revision: model.revision, needsGpu: model.needsGpu, backup: model.backup },
        { progress: (d) => onProgress(d.loaded, d.total), warming: () => onProgress(1, 1) });
      this.label = `${model.title} model on your ${device}`;
      this.slow = device === "processor";
    },
    chat: (messages, onText) => run({ type: "chat", messages, maxTokens: 700 }, { text: (d) => onText(d.text) }),
    stop: () => worker.postMessage({ type: "stop" }),
    close: () => worker.terminate(),
  };
}

/* ---------- engine 2: the bigger model on the laptop, run by Ollama ---------- */
function laptopEngine(model) {
  let abort;
  const post = (body, signal) => fetch("http://localhost:11434/api/chat", { method: "POST", signal, body: JSON.stringify({ model: model.id, think: false, ...body }) });
  return {
    room: 18000, label: `${model.title} model on this laptop`,
    async load() {   // an empty chat loads the model into memory
      const r = await post({ messages: [], stream: false });
      if (!r.ok) throw new Error((await r.json()).error || "Ollama couldn't start the model.");
    },
    async chat(messages, onText) {
      abort = new AbortController();
      try {
        const r = await post({ messages }, abort.signal);
        if (!r.ok) throw new Error((await r.json()).error || "Ollama couldn't answer.");
        const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
        let rest = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) return {};
          const lines = (rest + value).split("\n");
          rest = lines.pop();
          for (const line of lines.filter(Boolean)) {
            const d = JSON.parse(line);
            if (d.error) throw new Error(d.error);
            if (d.message?.content) onText(d.message.content);
            if (d.done) return { speed: d.eval_count / (d.eval_duration / 1e9), cut: d.done_reason === "length" };
          }
        }
      } catch (e) { if (e.name === "AbortError") return {}; throw e; }
    },
    stop: () => abort?.abort(),
    close() {},
  };
}

/* ---------- showing messages ---------- */
// Everything is escaped first, so nothing the model writes can run as code on the page.
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const inline = (s) => esc(s).split(/(`[^`]+`)/).map((part) => part.length > 2 && part.startsWith("`") ? `<code>${part.slice(1, -1)}</code>`
  : part.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[\s(])\*([^\s*][^*]*)\*/g, "$1<em>$2</em>")).join("");

function render(text) {
  const out = [];
  let list = null, para = [], code = null;
  const flush = () => {
    if (para.length) out.push(`<p>${para.map(inline).join("<br>")}</p>`);
    if (list) out.push(`<${list.tag}${list.tag === "ol" ? ` start="${list.start}"` : ""}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.tag}>`);
    para = []; list = null;
  };
  const endCode = () => { out.push(`<div class="code"><pre><code>${esc(code.join("\n"))}</code></pre><button class="btn" type="button" data-copy>Copy</button></div>`); code = null; };
  for (const line of text.split("\n")) {
    if (/^\s*```/.test(line)) { if (code) endCode(); else { flush(); code = []; } continue; }
    if (code) { code.push(line); continue; }
    const head = line.match(/^#{1,6}\s+(.*)/), item = line.match(/^\s*(?:[-*•]|(\d+)[.)])\s+(.*)/);
    if (head) { flush(); out.push(`<h3>${inline(head[1])}</h3>`); }
    else if (item) {
      const tag = item[1] ? "ol" : "ul";
      if (list?.tag !== tag) { flush(); list = { tag, start: Number(item[1]) || 1, items: [] }; }
      list.items.push(item[2]);
    }
    else if (!line.trim()) { if (para.length) flush(); }
    else { if (list) flush(); para.push(line); }
  }
  flush();
  if (code) endCode();
  return out.join("");
}

const scroller = $("scroll");
const atBottom = () => scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 80;
const toBottom = () => { scroller.scrollTop = scroller.scrollHeight; };

function show(role, text) {
  const el = document.createElement("div");
  el.className = "msg " + role;
  if (role === "user") el.textContent = text; else el.innerHTML = render(text);
  $("messages").append(el);
  return el;
}

/* ---------- chatting ---------- */
function refresh() {
  $("input").disabled = !engine;
  $("input").placeholder = engine ? "Ask anything" : "Start the chatbot first";
  $("send").textContent = busy ? "Stop" : "Send";
  $("send").disabled = !engine || (!busy && !$("input").value.trim());
  $("new").disabled = !chat.length;
  $("ideas").hidden = !engine || chat.length > 0;
}

function recent(room) {   // the newest messages that fit in the model's memory, starting with a question
  const keep = [];
  for (const m of [...chat].reverse()) {
    room -= m.content.length;
    if (room < 0 && keep.length) break;
    keep.unshift({ role: m.role, content: m.content });
  }
  while (keep.length > 1 && keep[0].role !== "user") keep.shift();
  return keep;
}

async function ask(question) {
  busy = true; stopped = false;
  const mine = chat;   // "New chat" swaps the list, so a late answer can't land in the wrong chat
  chat.push({ role: "user", content: question }); save();
  show("user", question);
  const el = show("assistant", "");
  el.innerHTML = `<p class="waiting">Thinking…${engine.slow ? " (this can take a while on a processor)" : ""}</p>`;
  refresh(); toBottom();
  let answer = "", painting = false;
  const paint = () => { painting = false; const stick = atBottom(); el.innerHTML = render(answer); if (stick) toBottom(); };
  let end = "";
  try {
    const { speed, cut } = await engine.chat([...persona(engine.slow), ...recent(engine.room)], (t) => {
      if (stopped) return;
      answer += t;
      if (!painting) { painting = true; requestAnimationFrame(paint); }
    });
    if (stopped) end = "Stopped.";
    else if (cut) end = "That's my longest answer. Say \"continue\" for more.";
    else if (!answer.trim()) end = "No answer came out. Try asking again.";
    if (speed) $("status").textContent = `${engine.label} · ${speed.toFixed(1)} tokens a second`;
  } catch (e) {
    end = `Something went wrong: ${e.message}`;
  }
  busy = false;
  if (mine === chat) {
    if (answer.trim()) mine.push({ role: "assistant", content: answer }); else mine.pop();
    save();
    const stick = atBottom();
    el.innerHTML = render(answer) + (end ? `<p class="meta">${esc(end)}</p>` : "");
    if (stick) toBottom();
  }
  painting = true;   // a paint that was already queued must not wipe the final version
  refresh();
}

$("ask").addEventListener("submit", (e) => {
  e.preventDefault();
  if (busy) { stopped = true; engine.stop(); return; }
  const q = $("input").value.trim();
  if (!q || !engine) return;
  $("input").value = ""; grow();
  ask(q);
});
const grow = () => { const t = $("input"); t.style.height = "auto"; t.style.height = t.scrollHeight + "px"; refresh(); };
$("input").addEventListener("input", grow);
$("input").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!busy) $("ask").requestSubmit(); }
});
$("new").addEventListener("click", () => {
  if (busy) { stopped = true; engine.stop(); }
  chat = []; save(); $("messages").innerHTML = ""; refresh(); $("input").focus();
});
document.addEventListener("click", async (e) => {
  if (!e.target.matches("[data-copy]")) return;
  try { await navigator.clipboard.writeText(e.target.previousElementSibling.innerText); e.target.textContent = "Copied"; }
  catch { e.target.textContent = "Select it"; }
  setTimeout(() => (e.target.textContent = "Copy"), 1500);
});
for (const idea of IDEAS) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "btn"; b.textContent = idea;
  b.onclick = () => ask(idea);
  $("ideas").append(b);
}

/* ---------- starting up ---------- */
const gb = (n) => (n / 1e9).toFixed(2) + " GB";

async function start(models) {
  const model = models.find((m) => m.key === document.querySelector("[name=model]:checked").value);
  const laptop = model.laptop, e = laptop ? laptopEngine(model) : browserEngine(model);
  $("go").hidden = true; $("problem").hidden = true; $("loading").hidden = false; $("models").disabled = true;
  $("bar").style.width = laptop ? "100%" : "0";
  $("loadtext").textContent = laptop ? "Loading the model into memory…" : "Getting ready…";
  try {
    await e.load((loaded, total) => {
      const all = loaded >= total;
      $("bar").style.width = (100 * loaded / total) + "%";
      $("loadtext").textContent = all ? "Starting the model. This can take a minute…" : `Loading the model: ${gb(loaded)} of ${gb(total)}`;
    });
    engine = e;
    $("start").hidden = true;
    $("status").textContent = e.label;
    refresh(); toBottom(); $("input").focus();
  } catch (err) {
    e.close();
    console.error(err);
    $("problem").textContent = `The model couldn't start: ${err.message}. ${laptop ? "Check that Ollama is running, then try again." : "Check your internet and free space, or try the latest Chrome or Edge on a computer."}`;
    $("problem").hidden = false; $("loading").hidden = true; $("go").hidden = false; $("models").disabled = false;
  }
}

// GitHub Pages can't send the headers that let a page use all the processor's cores (about 4 times faster),
// so a small service worker adds them. It only takes effect after one reload.
async function useAllCores() {
  if (crossOriginIsolated || !("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("chat-sw.js");
    await navigator.serviceWorker.ready;
    if (sessionStorage.getItem("akshaj-chatbot:reloaded")) return;   // it didn't help last time: carry on with one core
    sessionStorage.setItem("akshaj-chatbot:reloaded", "1");
    location.reload();
    await new Promise(() => {});
  } catch (e) { console.warn("Only one processor core can be used:", e); }
}

async function init() {
  chat.forEach((m) => show(m.role, m.content));
  refresh();
  let models = BROWSER_MODELS;
  if (location.hostname === "localhost") {   // the laptop version lists its models in laptop.json
    const r = await fetch("laptop.json").catch(() => null);
    if (r?.ok) {
      models = (await r.json()).map((m) => ({ ...m, key: m.id, laptop: true }));
      $("intro").textContent = "The model is on this laptop and works without the internet. Your messages never leave it.";
      $("home").href = "https://akshajtripathi24-ui.github.io/akshaj-chatbot/";
    }
  }
  if (!models[0].laptop) await useAllCores();
  const gpu = await navigator.gpu?.requestAdapter().catch(() => null);
  models.forEach((m, i) => {
    const off = m.needsGpu && !gpu;
    const row = document.createElement("label");
    row.className = "model";
    row.innerHTML = `<input type="radio" name="model" value="${esc(m.key)}" ${i === 0 ? "checked" : ""} ${off ? "disabled" : ""}><span><b>${esc(m.title)}</b><small>${esc(!gpu && m.backup ? m.backup.about : m.about)}${off ? " This browser can't use one." : ""}</small></span>`;
    $("models").append(row);
  });
  $("go").onclick = () => start(models);
}
init();
