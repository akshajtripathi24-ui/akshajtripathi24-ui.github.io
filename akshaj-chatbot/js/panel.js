// The panel beside the chat: preview web pages, run code, draw charts, and edit or download what the chatbot made.
import { esc, render } from "./markdown.js";
import { parseCsv } from "./files.js";
import { draw, setup } from "./chart.js";
const $ = (id) => document.getElementById(id);
const KIND = { html: "page", svg: "page", xml: "code", js: "js", javascript: "js", python: "python", py: "python", csv: "table", tsv: "table", md: "doc", markdown: "doc" };
const EXT = { python: "py", py: "py", javascript: "js", js: "js", markdown: "md", md: "md", bash: "sh", cpp: "cpp", "c++": "cpp", arduino: "ino", csharp: "cs", typescript: "ts" };
export const canRun = (lang) => ["page", "js", "python", "table", "doc"].includes(KIND[lang]);
export const verb = (lang) => ({ python: "Run", js: "Run", table: "Chart", page: "Preview", doc: "Preview" })[KIND[lang]] || "Open";
let now = null, worker = null;

// Code from the chat runs in a locked frame: it can't see your chats, and it can't use the internet.
const LOCK = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:">`;
const CONSOLE = `<style>body{font:14px/1.6 ui-monospace,Consolas,monospace;margin:14px;white-space:pre-wrap;background:#fff;color:#111}.e{color:#b00020}</style><script>for(const k of["log","info","warn","error"])console[k]=(...a)=>{const d=document.createElement("div");if(k=="error")d.className="e";d.textContent=a.map(x=>typeof x=="object"?JSON.stringify(x,null,1):String(x)).join(" ");document.body.append(d)};onerror=m=>{console.error(m)};<\/script>`;
function frame(html) {
  const f = document.createElement("iframe");
  f.setAttribute("sandbox", "allow-scripts allow-modals"); f.title = "Preview"; f.srcdoc = LOCK + html;
  $("result").replaceChildren(f);
}
function stop() { worker?.terminate(); worker = null; $("runstop").hidden = true; }
function python(code) {
  stop();
  $("result").innerHTML = `<label class="stdin">What to type in, if the program asks (one answer per line)<textarea id="stdin" rows="2"></textarea></label><pre class="out" id="out" aria-live="polite"></pre>`;
  $("stdin").value = now.input || "";
  $("stdin").oninput = (e) => { now.input = e.target.value; };
  const out = $("out"), say = (t, c = "") => { const s = document.createElement("span"); s.className = c; s.textContent = t; out.append(s); };
  say("Starting Python… (about a 6 MB download the first time)\n", "dim");
  const w = worker = new Worker(new URL("./python-worker.js", import.meta.url), { type: "module" });
  $("runstop").hidden = false;
  w.onerror = () => { say("Python couldn't start. Check your internet, then try again.", "bad"); stop(); };
  w.onmessage = ({ data }) => {
    if (data.type === "started") out.replaceChildren();
    if (data.type === "out") say(data.text);
    if (data.type === "done") { if (data.text) say(data.text + "\n"); say("Finished.", "dim"); stop(); }
    if (data.type === "failed") { say(data.text, "bad"); stop(); }
  };
  w.postMessage({ code, input: now.input || "" });
}
function table(text) {
  const rows = parseCsv(text), how = rows.length > 1 && setup(rows);
  const grid = `<div class="scroll"><table><thead><tr>${rows[0].map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.slice(1, 201).map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${rows.length > 201 ? `<p class="dim">The first 200 of ${rows.length - 1} rows.</p>` : ""}`;
  if (!how) { $("result").innerHTML = `<p class="dim">There's no column of numbers to chart.</p>${grid}`; return; }
  const show = (col, line) => {
    $("result").innerHTML = `<div class="row"><label>Show <select id="col">${how.values.map((c) => `<option value="${c}" ${c === col ? "selected" : ""}>${esc(rows[0][c])}</option>`).join("")}</select></label><label>as <select id="shape"><option value="">bars</option><option value="1" ${line ? "selected" : ""}>a line</option></select></label></div>${draw(rows, { label: how.label, col, line })}${grid}`;
    $("col").onchange = $("shape").onchange = () => show(+$("col").value, Boolean($("shape").value));
  };
  show(how.values[0], how.line);
}
function run() {
  const kind = KIND[now.lang], text = $("source").value;
  if (kind === "page") frame(text); else if (kind === "js") frame(CONSOLE + `<body><script>${text.replace(/<\/script/gi, "<\\/script")}<\/script>`);
  else if (kind === "python") python(text); else if (kind === "table") table(text); else $("result").innerHTML = `<div class="msg assistant">${render(text)}</div>`;
}
function tab(name) {
  $("tab-result").setAttribute("aria-pressed", String(name === "result")); $("tab-source").setAttribute("aria-pressed", String(name === "source"));
  $("result").hidden = name !== "result"; $("source").hidden = name !== "source";
  if (name === "result") run();
}
export function open(lang, text, title = "") {
  now = { lang, input: "" };
  $("panel").hidden = false; document.body.classList.add("with-panel");
  $("panel-title").textContent = title || (lang ? lang[0].toUpperCase() + lang.slice(1) : "Text");
  $("source").value = text;
  $("tab-result").hidden = !canRun(lang); $("tab-result").textContent = verb(lang);
  tab(canRun(lang) ? "result" : "source"); $("panel-close").focus();
}
export function close() { stop(); $("result").replaceChildren(); $("panel").hidden = true; document.body.classList.remove("with-panel"); }
export function download(name, data, type = "text/plain") {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function init(toast) {
  $("panel-close").onclick = close; $("runstop").onclick = () => { stop(); $("out")?.append("\nStopped."); };
  $("tab-result").onclick = () => tab("result"); $("tab-source").onclick = () => tab("source");
  $("panel-copy").onclick = async () => { try { await navigator.clipboard.writeText($("source").value); toast("Copied"); } catch { toast("Your browser didn't allow copying."); } };
  $("panel-save").onclick = () => download("akshaj-chatbot." + (EXT[now.lang] || (/^[a-z]{1,5}$/.test(now.lang) ? now.lang : "txt")), $("source").value);
}
