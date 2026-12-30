// Draws one column of a table as a bar chart (or a line, for dates and years). One color, a zero baseline, and values on hover.
import { esc } from "./markdown.js";
const toNum = (s) => { const t = String(s).replace(/[$€£,%\s]/g, ""); return t && Number.isFinite(+t) ? +t : null; };
export function numeric(rows) {   // the columns that hold numbers
  return rows[0].map((_, c) => c).filter((c) => { const v = rows.slice(1).map((r) => r[c]).filter((x) => x?.trim()); return v.length > 1 && v.every((x) => toNum(x) !== null); });
}
export function setup(rows) {
  const nums = numeric(rows), years = nums.find((c) => rows.slice(1).every((r) => /^(1[5-9]|20|21)\d\d$/.test(r[c]?.trim())));
  const text = rows[0].map((_, c) => c).find((c) => !nums.includes(c));
  const label = years ?? text ?? 0, values = nums.filter((c) => c !== label);
  const line = rows.length > 3 && (years !== undefined || rows.slice(1).every((r) => /^\d{4}-\d\d(-\d\d)?$/.test(r[label]?.trim())));
  return values.length ? { label, values, line } : null;
}
function ticks(lo, hi) {
  const raw = (hi - lo) / 4 || 1, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => s >= raw);
  const out = []; for (let v = Math.floor(lo / step) * step; v < hi + step * .999; v += step) out.push(Number(v.toPrecision(10)));
  return out;
}
const short = (n) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(n);
export function draw(rows, { label, col, line }) {
  const data = rows.slice(1).map((r) => ({ name: r[label] ?? "", v: toNum(r[col] ?? "") })).filter((d) => d.v !== null).slice(0, 60);
  const W = 640, H = 340, L = 56, B = 54, T = 14, t = ticks(Math.min(0, ...data.map((d) => d.v)), Math.max(0, ...data.map((d) => d.v)));
  const lo = t[0], hi = t.at(-1), y = (v) => T + (H - T - B) * (hi - v) / (hi - lo || 1), step = (W - L - 10) / data.length, x = (i) => L + step * (i + .5);
  const every = Math.ceil(data.length / Math.floor((W - L) / 70)), cut = (s) => (s.length > 11 ? s.slice(0, 10) + "…" : s);
  const grid = t.map((v) => `<line x1="${L}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" class="${v === 0 ? "base" : "grid"}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${short(v)}</text>`).join("");
  const names = data.map((d, i) => (i % every ? "" : `<text x="${x(i)}" y="${H - B + 20}" text-anchor="middle">${esc(cut(d.name))}</text>`)).join("");
  const w = Math.min(36, Math.max(2, step - 2)), tip = (d) => `<title>${esc(d.name)}: ${d.v.toLocaleString("en-US")}</title>`;
  const bar = (d, i) => { const a = y(0), b = y(d.v), r = Math.min(4, w / 2, Math.abs(a - b)), s = d.v < 0 ? -1 : 1, x0 = x(i) - w / 2; return `<path class="bar" d="M${x0} ${a}V${b + s * r}Q${x0} ${b} ${x0 + r} ${b}H${x0 + w - r}Q${x0 + w} ${b} ${x0 + w} ${b + s * r}V${a}Z"/>`; };
  const marks = line ? `<polyline class="line" points="${data.map((d, i) => `${x(i)},${y(d.v)}`).join(" ")}"/>` + data.map((d, i) => `<circle class="dot" cx="${x(i)}" cy="${y(d.v)}" r="4"/>`).join("") : data.map(bar).join("");
  const hits = data.map((d, i) => `<rect class="hit" x="${x(i) - step / 2}" y="${T}" width="${step}" height="${H - T - B}">${tip(d)}</rect>`).join("");
  return `<figure class="chart"><figcaption>${esc(rows[0][col])}${rows.length - 1 > 60 ? " (first 60 rows)" : ""}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${line ? "Line" : "Bar"} chart of ${rows[0][col]} by ${rows[0][label]}`)}">${grid}${names}${marks}${hits}</svg></figure>`;
}
