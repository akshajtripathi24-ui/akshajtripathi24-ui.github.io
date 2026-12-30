// Reads attached files here in the browser. Nothing is uploaded.
const PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/";
const TEXT = /\.(txt|md|markdown|csv|tsv|json|jsonl|xml|yaml|yml|toml|ini|cfg|conf|log|srt|vtt|tex|html?|css|scss|js|mjs|ts|jsx|tsx|py|ino|c|h|cpp|hpp|cc|cs|java|kt|go|rs|rb|php|swift|lua|r|sql|sh|bash|ps1|bat|scad|gcode|svg)$/i;
const MAX = 30e6;

export async function unzip(buffer) {   // just enough ZIP for Word, Excel and PowerPoint files
  const v = new DataView(buffer), bytes = new Uint8Array(buffer), files = new Map();
  let end = buffer.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("This file is damaged, or isn't the type its name says.");
  let at = v.getUint32(end + 16, true);
  for (let i = v.getUint16(end + 10, true); i > 0; i--) {
    const method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), n = v.getUint16(at + 28, true), head = v.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + n));
    const start = head + 30 + v.getUint16(head + 26, true) + v.getUint16(head + 28, true);
    files.set(name, async () => {
      const raw = bytes.subarray(start, start + size);
      if (method === 0) return new TextDecoder().decode(raw);
      return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
    });
    at += 46 + n + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  return files;
}
const plain = (s) => s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, "&");
const byNumber = (a, b) => Number(a.match(/(\d+)\.xml$/)[1]) - Number(b.match(/(\d+)\.xml$/)[1]);

async function docx(buf) {
  const xml = await (await unzip(buf)).get("word/document.xml")?.();
  if (!xml) throw new Error("This Word file has no text in it.");
  return [plain(xml.replace(/<w:tab\/>/g, "\t").replace(/<w:br[^>]*\/>/g, "\n").replace(/<\/w:p>/g, "\n"))];
}
async function pptx(buf) {
  const zip = await unzip(buf), names = [...zip.keys()].filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort(byNumber);
  return Promise.all(names.map(async (k) => plain((await zip.get(k)()).replace(/<\/a:p>/g, "\n"))));
}
async function xlsx(buf) {
  const zip = await unzip(buf), shared = [...(await zip.get("xl/sharedStrings.xml")?.() || "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => plain(m[1]));
  const names = [...zip.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort(byNumber);
  return Promise.all(names.map(async (k) => {
    const xml = await zip.get(k)();
    return [...xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((r) => {
      const row = [];
      for (const c of r[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const col = [...(c[1].match(/r="([A-Z]+)/)?.[1] || "")].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1;
        const val = plain(c[2]?.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? c[2]?.match(/<t[^>]*>([\s\S]*?)<\/t>/)?.[1] ?? "");
        const cell = /t="s"/.test(c[1]) ? shared[+val] ?? "" : val;
        row[col < 0 ? row.length : col] = /[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
      }
      return Array.from(row, (x) => x ?? "").join(",");
    }).join("\n");
  }));
}
async function pdf(buf) {
  const lib = await import(PDFJS + "pdf.min.mjs");
  lib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.mjs";
  const doc = await lib.getDocument({ data: buf }).promise, pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const { items } = await (await doc.getPage(i)).getTextContent();
    pages.push(items.map((t) => t.str + (t.hasEOL ? "\n" : "")).join(""));
  }
  if (!pages.join("").trim()) throw new Error("This PDF is only pictures of pages, so there's no text to read.");
  return pages;
}
async function picture(file) {   // shrunk, so it's quick to look at
  const img = await createImageBitmap(file), k = Math.min(1, 1024 / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k;
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .85);
}
export async function read(file) {   // → { name, kind: "text", pages, part } or { name, kind: "image", url }
  const name = file.name;
  if (file.size > MAX) throw new Error(`${name} is too big (the limit is 30 MB).`);
  if (file.type.startsWith("image/") && !/svg/.test(file.type)) return { name, kind: "image", url: await picture(file) };
  const kind = name.match(/\.(pdf|docx|pptx|xlsx)$/i)?.[1].toLowerCase();
  if (kind) return { name, kind: "text", part: { pdf: "page", pptx: "slide", xlsx: "sheet", docx: "" }[kind], pages: await { pdf, docx, pptx, xlsx }[kind](await file.arrayBuffer()) };
  if (TEXT.test(name) || file.type.startsWith("text/")) return { name, kind: "text", part: "", pages: [await file.text()] };
  throw new Error(`I can't read ${name}. Try PDF, Word, Excel, PowerPoint, pictures, text or code.`);
}

const wordsOf = (s) => (s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).map((w) => w.replace(/(ing|ed|es|s)$/, ""));
const COMMON = new Set("the and for are was were what when where which who why how does did this that with from have has you your about can could would file document page tell show give".split(" "));
export function excerpts(files, question, room) {   // small models can't read a whole book, so send the parts that match the question
  const parts = [];
  for (const f of files) f.pages.forEach((page, i) => {
    const where = f.part ? `${f.name}, ${f.part} ${i + 1}` : f.name;
    for (let at = 0; at < page.length; at += 700) parts.push({ where, text: page.slice(at, at + 800), order: parts.length });
  });
  const total = parts.reduce((n, p) => n + p.text.length, 0);
  if (total <= room) return { parts: files.flatMap((f) => f.pages.map((text, i) => ({ where: f.part ? `${f.name}, ${f.part} ${i + 1}` : f.name, text }))).filter((p) => p.text.trim()), all: true };
  const want = new Set(wordsOf(question).filter((w) => !COMMON.has(w))), seen = {};
  for (const p of parts) { p.words = wordsOf(p.text); for (const w of new Set(p.words)) seen[w] = (seen[w] || 0) + 1; }
  for (const p of parts) p.score = p.words.reduce((n, w) => n + (want.has(w) ? Math.log(1 + parts.length / seen[w]) : 0), 0) - p.order * 1e-6;
  const keep = [];
  for (const p of [...parts].sort((a, b) => b.score - a.score)) { if (p.text.length > room) break; keep.push(p); room -= p.text.length; }
  return { parts: keep.sort((a, b) => a.order - b.order), all: false };
}
export function parseCsv(text) {
  const rows = [[]]; let cell = "", quoted = false;
  const tab = (text.split("\n")[0].match(/\t/g) || []).length > (text.split("\n")[0].match(/,/g) || []).length ? "\t" : ",";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"' && !cell) quoted = true;
    else if (c === tab) { rows.at(-1).push(cell); cell = ""; }
    else if (c === "\n") { rows.at(-1).push(cell.replace(/\r$/, "")); cell = ""; rows.push([]); }
    else cell += c;
  }
  rows.at(-1).push(cell);
  return rows.filter((r) => r.some((c) => c.trim()));
}
