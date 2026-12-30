// Turns the model's Markdown into safe HTML. Everything is escaped first, so nothing it writes can run on the page.
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export function inline(s) {
  return esc(s).split(/(`[^`]+`)/).map((part) => part.length > 2 && part.startsWith("`") ? `<code>${part.slice(1, -1)}</code>` : part
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/~~(.+?)~~/g, "<del>$1</del>")
    .replace(/(^|[\s(])\*([^\s*][^*]*)\*/g, "$1<em>$2</em>")).join("");
}
const KEYWORDS = "and as assert async await break case catch class const continue def del do elif else enum except export extends false False finally for from function if import in int is lambda let new None not null or pass print private public return static struct switch this throw true True try var void while with yield".split(" ");
const TOKEN = new RegExp(`(#include.*|(?:#|//)[^\\n]*|/\\*[\\s\\S]*?\\*/)|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`[^\`]*\`)|\\b(\\d+(?:\\.\\d+)?)\\b|\\b(${KEYWORDS.join("|")})\\b`, "g");
export function highlight(code, lang) {
  if (!lang || /^(text|txt|html|svg|xml|markdown|md|css|csv|json)$/i.test(lang)) return esc(code);
  let out = "", at = 0;
  for (const m of code.matchAll(TOKEN)) {
    out += esc(code.slice(at, m.index)) + `<i class="${m[1] ? "c" : m[2] ? "s" : m[3] ? "n" : "k"}">${esc(m[0])}</i>`;
    at = m.index + m[0].length;
  }
  return out + esc(code.slice(at));
}
export const cells = (line) => line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
export function parse(text) {   // the text as blocks: { type, ... }
  const blocks = [];
  let para = [], list = null, code = null, table = null, quote = [];
  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.join("\n") });
    if (list) blocks.push(list);
    if (table) blocks.push(table);
    if (quote.length) blocks.push({ type: "quote", text: quote.join("\n") });
    para = []; list = null; table = null; quote = [];
  };
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    const fence = line.match(/^\s*```\s*([\w+#-]*)/);
    if (fence) {
      if (code) { blocks.push({ ...code, text: code.lines.join("\n"), done: true }); code = null; }
      else { flush(); code = { type: "code", lang: fence[1].toLowerCase(), lines: [] }; }
      return;
    }
    if (code) return code.lines.push(line);
    const head = line.match(/^(#{1,6})\s+(.*)/), item = line.match(/^(\s*)(?:[-*•]|(\d+)[.)])\s+(.*)/);
    if (table && line.includes("|")) return table.rows.push(cells(line));
    if (line.includes("|") && /^\s*\|?[\s:|-]*-[\s:|-]*$/.test(lines[i + 1] || "") && lines[i + 1].includes("|")) { flush(); table = { type: "table", rows: [cells(line)] }; return; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { flush(); blocks.push({ type: "hr" }); return; }
    if (head) { flush(); blocks.push({ type: "h", text: head[2] }); return; }
    if (/^\s*>/.test(line)) { if (!quote.length) flush(); quote.push(line.replace(/^\s*>\s?/, "")); return; }
    if (item) {
      const tag = item[2] ? "ol" : "ul", deep = item[1].length >= 2 && list;
      if (!deep && list?.tag !== tag) { flush(); list = { type: "list", tag, start: Number(item[2]) || 1, items: [] }; }
      list.items.push({ text: item[3], deep: Boolean(deep) });
      return;
    }
    if (!line.trim()) { if (para.length || quote.length || table) flush(); return; }
    if (list || table || quote.length) flush();
    para.push(line);
  });
  flush();
  if (code) blocks.push({ ...code, text: code.lines.join("\n"), done: false });
  for (const b of blocks) if (b.type === "table") b.rows = b.rows.filter((r) => !r.every((c) => /^:?-*:?$/.test(c)));
  return blocks;
}
const box = (s) => s.replace(/^\[( |x|X)\]\s+/, (_, x) => (x === " " ? "☐ " : "☑ "));
export function render(text, tools = () => "") {   // tools(block, index) adds buttons under code and tables
  return parse(text).map((b, i) => {
    if (b.type === "p") return `<p>${inline(b.text).replace(/\n/g, "<br>")}</p>`;
    if (b.type === "h") return `<h3>${inline(b.text)}</h3>`;
    if (b.type === "hr") return "<hr>";
    if (b.type === "quote") return `<blockquote>${inline(b.text).replace(/\n/g, "<br>")}</blockquote>`;
    if (b.type === "list") return `<${b.tag}${b.tag === "ol" && b.start > 1 ? ` start="${b.start}"` : ""}>${b.items.map((it) => `<li${it.deep ? ' class="deep"' : ""}>${inline(box(it.text))}</li>`).join("")}</${b.tag}>`;
    if (b.type === "table") return `<div class="block"><div class="scroll"><table><thead><tr>${b.rows[0].map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${b.rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${tools(b, i)}</div>`;
    return `<div class="block code"><div class="scroll"><pre><code>${highlight(b.text, b.lang)}</code></pre></div>${tools(b, i)}</div>`;
  }).join("");
}
