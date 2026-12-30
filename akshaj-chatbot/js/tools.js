// Tools that work out exact answers. Small AI models are bad at math, dates and counting letters, so these answer first.
import { ABOUT } from "./persona.js";
const round = (n) => Number(Number(n).toPrecision(12));
export function show(n) {
  if (!Number.isFinite(n)) throw new Error("That has no answer.");
  n = round(n);
  return Math.abs(n) >= 1e15 || (n && Math.abs(n) < 1e-9) ? String(n) : n.toLocaleString("en-US", { maximumFractionDigits: 10 });
}
const FUN = { sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil, ln: Math.log, log: Math.log10, exp: Math.exp,
  sin: (d) => Math.sin(d * Math.PI / 180), cos: (d) => Math.cos(d * Math.PI / 180), tan: (d) => Math.tan(d * Math.PI / 180) };
export function calculate(text) {   // a real parser, so nothing typed here is ever run as code
  const t = text.replace(/\s+/g, "").match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[a-z]+|\*\*|[-+*/^%!()]/gi) || [];
  if (t.join("") !== text.replace(/\s+/g, "")) throw new Error("I can't read that as math.");
  let i = 0;
  const starts = () => t[i] !== undefined && /^[\d.(a-z]/i.test(t[i]);
  const sum = () => { let v = product(); while (t[i] === "+" || t[i] === "-") v = t[i++] === "+" ? v + product() : v - product(); return v; };
  const product = () => {
    let v = sign();
    for (;;) {
      if (t[i] === "*") { i++; v *= sign(); }
      else if (t[i] === "/") { i++; const d = sign(); if (d === 0) throw new Error("You can't divide by zero."); v /= d; }
      else if (t[i] === "%" && /^[\d.(a-z]/i.test(t[i + 1] || "")) { i++; const m = sign(); if (m === 0) throw new Error("You can't divide by zero."); v %= m; }
      else if (starts()) v *= power();
      else return v;
    }
  };
  const sign = () => (t[i] === "-" ? (i++, -sign()) : t[i] === "+" ? (i++, sign()) : power());
  const power = () => { const b = after(); if (t[i] === "^" || t[i] === "**") { i++; return b ** sign(); } return b; };
  const after = () => {
    let v = atom();
    while (t[i] === "!" || (t[i] === "%" && !/^[\d.(a-z]/i.test(t[i + 1] || ""))) {
      if (t[i++] === "%") { v /= 100; continue; }
      if (!Number.isInteger(v) || v < 0 || v > 170) throw new Error("Factorials need a whole number from 0 to 170.");
      let f = 1; for (let k = 2; k <= v; k++) f *= k; v = f;
    }
    return v;
  };
  const atom = () => {
    const x = t[i++];
    if (x === "(") { const v = sum(); if (t[i++] !== ")") throw new Error("A bracket is missing."); return v; }
    if (/^[\d.]/.test(x || "")) return Number(x);
    const name = x?.toLowerCase();
    if (name === "pi") return Math.PI;
    if (name === "e") return Math.E;
    if (Object.hasOwn(FUN, name || "")) { if (t[i++] !== "(") throw new Error(`Write ${name}(…).`); i--; return FUN[name](atom()); }
    throw new Error("I can't read that as math.");
  };
  const v = sum();
  if (i < t.length) throw new Error("I can't read that as math.");
  return round(v);
}

const UNITS = {
  length: { m: 1, meter: 1, metre: 1, km: 1000, kilometer: 1000, kilometre: 1000, cm: .01, centimeter: .01, mm: .001, millimeter: .001, mile: 1609.344, mi: 1609.344, yard: .9144, yd: .9144, foot: .3048, feet: .3048, ft: .3048, inch: .0254, inches: .0254, in: .0254 },
  weight: { g: 1, gram: 1, kg: 1000, kilogram: 1000, kilo: 1000, mg: .001, milligram: .001, lb: 453.59237, lbs: 453.59237, pound: 453.59237, oz: 28.349523125, ounce: 28.349523125, ton: 907184.74, tonne: 1e6, stone: 6350.29318 },
  volume: { l: 1, liter: 1, litre: 1, ml: .001, milliliter: .001, cup: .2365882365, gallon: 3.785411784, gal: 3.785411784, quart: .946352946, pint: .473176473, tablespoon: .01478676478125, tbsp: .01478676478125, teaspoon: .00492892159375, tsp: .00492892159375 },
  time: { s: 1, sec: 1, second: 1, min: 60, minute: 60, h: 3600, hr: 3600, hour: 3600, day: 86400, week: 604800, year: 31557600 },
  data: { byte: 1, b: 1, kb: 1e3, kilobyte: 1e3, mb: 1e6, megabyte: 1e6, gb: 1e9, gigabyte: 1e9, tb: 1e12, terabyte: 1e12 },
  speed: { "m/s": 1, mps: 1, "km/h": 1 / 3.6, kph: 1 / 3.6, kmh: 1 / 3.6, mph: .44704, knot: .514444444444 },
};
const TEMP = { c: "c", celsius: "c", f: "f", fahrenheit: "f", k: "k", kelvin: "k" };
export function convert(n, from, to) {
  const clean = (u) => { u = u.toLowerCase().replace(/^°/, "").replace(/^degrees? /, ""); for (const k of Object.values(UNITS)) if (Object.hasOwn(k, u)) return u; return Object.hasOwn(TEMP, u) ? u : u.replace(/e?s$/, (x) => (x === "es" && !u.endsWith("ches") ? "e" : "")); };
  from = clean(from); to = clean(to);
  if (from === to) return null;
  if (TEMP[from] && TEMP[to]) {
    const c = TEMP[from] === "f" ? (n - 32) * 5 / 9 : TEMP[from] === "k" ? n - 273.15 : n;
    return round(TEMP[to] === "f" ? c * 9 / 5 + 32 : TEMP[to] === "k" ? c + 273.15 : c);
  }
  for (const kind of Object.values(UNITS)) if (Object.hasOwn(kind, from) && Object.hasOwn(kind, to)) return round(n * kind[from] / kind[to]);
  return null;
}

const DAY = 86400000;
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export function readDate(s, now = new Date()) {
  s = s.trim().toLowerCase().replace(/^the /, "").replace(/(\d)(st|nd|rd|th)\b/g, "$1").replace(/[?.!]+$/, "").replace(/ of /g, " ");
  const y = now.getFullYear(), next = (m, d) => { const x = new Date(y, m, d); return x < midnight(now) ? new Date(y + 1, m, d) : x; };
  const named = { today: midnight(now), tomorrow: new Date(y, now.getMonth(), now.getDate() + 1), yesterday: new Date(y, now.getMonth(), now.getDate() - 1),
    christmas: next(11, 25), "christmas eve": next(11, 24), halloween: next(9, 31), "new year": next(0, 1), "new years": next(0, 1), "new year's": next(0, 1), "new year's day": next(0, 1), "valentine's day": next(1, 14), "pi day": next(2, 14) };
  if (Object.hasOwn(named, s)) return named[s];
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) { const d = new Date(+m[1], m[2] - 1, +m[3]); return d.getDate() === +m[3] ? d : null; }
  const months = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
  m = s.match(/^([a-z]+) (\d{1,2})(?:,? (\d{4}))?$/) || (s.match(/^(\d{1,2}) ([a-z]+)(?:,? (\d{4}))?$/) || []).map((v, i, a) => [a[0], a[2], a[1], a[3]][i]);
  if (!m?.length) return null;
  const mo = months.indexOf(m[1].slice(0, 3));
  if (mo < 0) return null;
  const d = m[3] ? new Date(+m[3], mo, +m[2]) : next(mo, +m[2]);
  return d.getDate() === +m[2] ? d : null;
}
const long = (d) => d.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
const gap = (a, b) => Math.round((midnight(b) - midnight(a)) / DAY);
const plural = (n, w) => `${show(n)} ${w}${n === 1 ? "" : "s"}`;

export function roman(n) {
  let out = "";
  for (const [v, s] of [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]) while (n >= v) { out += s; n -= v; }
  return out;
}
const fromRoman = (s) => { const v = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }; let n = 0; [...s].forEach((c, i) => { n += v[c] < (v[s[i + 1]] || 0) ? -v[c] : v[c]; }); return roman(n) === s ? n : null; };
export function factors(n) { const out = []; for (let p = 2; p * p <= n; p++) while (n % p === 0) { out.push(p); n /= p; } if (n > 1) out.push(n); return out; }
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const pick = (n) => { const lim = Math.floor(2 ** 32 / n) * n; let r; do r = crypto.getRandomValues(new Uint32Array(1))[0]; while (r >= lim); return r % n; };
const NUM = String.raw`(-?[\d,]*\.?\d+)`, num = (s) => Number(s.replace(/,/g, ""));
const NUMS = (s) => (s.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);

// Each rule has to match the whole message, so ordinary questions still go to the AI.
const RULES = [
  ["About", /^(?:hi|hello|hey)?[, ]*(?:who|what) are you(?:,? (?:and )?who (?:made|created|built) you)?$|^who (?:made|created|built|trained) you$|^what(?:'s| is) your name$|^are you (?:akshaj|a person|human|real|an? (?:ai|robot|bot))$|^what (?:ai )?model are you$/i, () => ABOUT],
  ["Clock", /^(?:what(?:'s| is) )?(?:the )?(?:time|current time)(?: is it)?(?: now| right now)?$|^what time is it(?: now| right now)?$/i, (_, now) => `It's ${now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}.`],
  ["Calendar", /^(?:what(?:'s| is) )?(?:the |today'?s )?(?:date|day)(?: is it)?(?: today)?$|^what (?:day|date) is (?:it|today)(?: today)?$/i, (_, now) => `Today is ${long(now)}.`],
  ["Calendar", /^what year is it(?: now)?$/i, (_, now) => `It's ${now.getFullYear()}.`],
  ["Calendar", /^(?:how many days|how long)(?: is it| are there| left)? (?:until|till|to) (.+)$/i, (m, now) => { const d = readDate(m[1], now); if (!d) return null; const n = gap(now, d); return n === 0 ? "That's today!" : n < 0 ? `That was ${plural(-n, "day")} ago (${long(d)}).` : `${plural(n, "day")}, until ${long(d)}.`; }],
  ["Calendar", /^(?:how many )?days (?:are (?:there )?)?(?:between|from) (.+?) (?:and|to) (.+)$/i, (m, now) => { const a = readDate(m[1], now), b = readDate(m[2], now); return a && b ? `${plural(Math.abs(gap(a, b)), "day")}, from ${long(a)} to ${long(b)}.` : null; }],
  ["Calendar", /^what day (?:of the week )?(?:is|was|will be) (.+)$/i, (m, now) => { const d = readDate(m[1], now); return d ? `${long(d)}.` : null; }],
  ["Calendar", /^what(?:'s| is)? (?:the )?(?:date|day) (?:is |will it be )?(?:in )?(\d+) (days?|weeks?) (?:from now|from today)$|^what (?:date|day) will it be in (\d+) (days?|weeks?)$/i, (m, now) => { const n = +(m[1] || m[3]) * (/^w/i.test(m[2] || m[4]) ? 7 : 1); return `${long(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n))}.`; }],
  ["Calendar", /^is (\d{4}) a leap year$/i, (m) => { const y = +m[1], yes = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; return `${yes ? "Yes" : "No"}, ${y} is ${yes ? "" : "not "}a leap year.`; }],
  ["Letter counter", /^how many (?:times (?:is|does) )?(?:the )?(?:letter )?["']?([a-z])["']?(?:'?s)?(?: are)?(?: there)?(?: appear)? in (?:the word )?["']?([a-z' -]+?)["']?$/i, (m) => { const n = [...m[2].toLowerCase()].filter((c) => c === m[1].toLowerCase()).length; return `There ${n === 1 ? "is" : "are"} **${n}** "${m[1].toLowerCase()}"${n === 1 ? "" : "s"} in "${m[2]}".`; }],
  ["Letter counter", /^how many (letters|characters|words) (?:are )?(?:there )?in ["']?(.+?)["']?$/i, (m) => { const w = m[1].toLowerCase(), n = w === "letters" ? (m[2].match(/\p{L}/gu) || []).length : w === "words" ? m[2].trim().split(/\s+/).length : [...m[2]].length; if (/^(the|a|an|this|my|your|english)\b/i.test(m[2]) && w !== "characters") return null; return `**${n}** ${n === 1 ? w.slice(0, -1) : w}.`; }],
  ["Text tool", /^(?:spell|reverse|write) ["']?(.+?)["']? backwards?$|^reverse (?:the word |the text )?["']?(.+?)["']?$/i, (m) => `**${[...(m[1] || m[2])].reverse().join("")}**`],
  ["Text tool", /^(?:sort|alphabetize|put) (?:these |this )?(?:words|list|numbers)?(?: in alphabetical order| alphabetically)?:? ?(.+,.+)$/i, (m) => { const w = m[1].replace(/ (?:in alphabetical order|alphabetically)$/i, "").split(/,\s*(?:and\s+)?/).filter(Boolean); const n = w.every((x) => /^-?\d+(\.\d+)?$/.test(x)); return w.sort((a, b) => (n ? a - b : a.localeCompare(b))).join(", "); }],
  ["Random", /^(?:flip|toss) a coin$/i, () => `**${pick(2) ? "Heads" : "Tails"}**`],
  ["Random", /^roll (?:a |an |one )?(?:dice|die)$/i, () => `You rolled a **${pick(6) + 1}**.`],
  ["Random", /^roll (?:a )?(\d*)d(\d+)$/i, (m) => { const n = +(m[1] || 1), s = +m[2]; if (n < 1 || n > 100 || s < 2 || s > 1000) return null; const r = Array.from({ length: n }, () => pick(s) + 1); return n === 1 ? `You rolled a **${r[0]}**.` : `${r.join(" + ")} = **${r.reduce((a, b) => a + b)}**`; }],
  ["Random", /^(?:pick |give me |choose |generate )?(?:a )?random (?:whole )?number (?:between|from) (\d+) (?:and|to) (\d+)$/i, (m) => { const a = +m[1], b = +m[2]; return b > a && b - a < 2 ** 31 ? `**${show(a + pick(b - a + 1))}**` : null; }],
  ["Random", /^(?:pick|choose) (?:one|one of|between|from):? (.+(?:,| or ).+)$/i, (m) => { const o = m[1].split(/\s*,\s*(?:or\s+)?|\s+or\s+/).filter(Boolean); return `I pick **${o[pick(o.length)]}**.`; }],
  ["Random", /^(?:make|generate|give me|create) (?:me )?a (?:strong |random |secure )?password$/i, () => { const c = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789!@#$%&*?"; return "`" + Array.from({ length: 18 }, () => c[pick(c.length)]).join("") + "`\n\nIt was made on this device. Save it in a password manager, not in this chat."; }],
  ["Calculator", new RegExp(`^(?:what(?:'s| is) )?${NUM} ?(?:%|percent) of \\$?${NUM}$`, "i"), (m) => `**${show(num(m[1]) * num(m[2]) / 100)}**`],
  ["Calculator", new RegExp(`^${NUM} is what (?:%|percent|percentage) of ${NUM}$|^what (?:%|percent|percentage) of ${NUM} is ${NUM}$`, "i"), (m) => { const part = num(m[1] || m[4]), whole = num(m[2] || m[3]); return whole ? `**${show(part / whole * 100)}%**` : null; }],
  ["Calculator", new RegExp(`^(?:.{0,60}?)\\$${NUM}(?: and)?(?: is| it's| it is)?(?: now)? ${NUM}% off[.,?]?(?: (?:what|how much) (?:do|will|would) (?:i|you|it) (?:pay|cost)| what(?:'s| is) the (?:new |final |sale )?price)?$`, "i"), (m) => { const p = num(m[1]), off = p * num(m[2]) / 100; const $ = (n) => "$" + n.toFixed(2).replace(/\.00$/, ""); return `**${$(p - off)}**\n\n${$(p)} − ${$(off)} (${m[2]}% off)`; }],
  ["Calculator", new RegExp(`^(?:what(?:'s| is) )?(?:a )?${NUM}% tip (?:on|for) \\$?${NUM}$`, "i"), (m) => { const t = num(m[2]) * num(m[1]) / 100; return `The tip is **$${t.toFixed(2)}**, so the total is **$${(num(m[2]) + t).toFixed(2)}**.`; }],
  ["Converter", new RegExp(`^(?:convert |what(?:'s| is) |how much is )?${NUM} ?(°?[a-z/]+|degrees [a-z]+) (?:to|in|into|as) (°?[a-z/]+|degrees [a-z]+)$`, "i"), (m) => { const v = convert(num(m[1]), m[2], m[3]); return v === null ? null : `${m[1]} ${m[2]} = **${show(v)} ${m[3]}**`; }],
  ["Converter", /^how many ([a-z]+) (?:are )?(?:there )?in (?:a|an|one|(\d+(?:\.\d+)?)) ([a-z]+)$/i, (m) => { const n = +(m[2] || 1), v = convert(n, m[3], m[1]); return v === null ? null : `**${show(v)}** ${m[1]} in ${show(n)} ${m[3]}.`; }],
  ["Number tool", /^(?:convert |what(?:'s| is) )?(\d+) (?:in|to|into) (binary|hex|hexadecimal|octal|roman numerals?)$/i, (m) => { const n = +m[1], k = m[2].toLowerCase(); if (!Number.isSafeInteger(n)) return null; if (k.startsWith("roman")) return n > 0 && n < 4000 ? `**${roman(n)}**` : "Roman numerals only go from 1 to 3,999."; return `**${n.toString(k === "binary" ? 2 : k === "octal" ? 8 : 16).toUpperCase()}**`; }],
  ["Number tool", /^(?:convert |what(?:'s| is) )?(?:binary |0b)([01]+) (?:in|to) decimal$|^(?:convert |what(?:'s| is) )?(?:hex |0x)([\da-f]+) (?:in|to) decimal$/i, (m) => `**${show(m[1] ? parseInt(m[1], 2) : parseInt(m[2], 16))}**`],
  ["Number tool", /^(?:convert |what(?:'s| is) )?([IVXLCDM]+) in (?:numbers|decimal|normal numbers)$/, (m) => { const n = fromRoman(m[1]); return n ? `**${show(n)}**` : null; }],
  ["Number tool", /^is ([\d,]+) (?:a )?prime(?: number)?$/i, (m) => { const n = num(m[1]); if (n > 1e12) return null; const f = factors(n); return n < 2 ? `No, ${show(n)} isn't prime.` : f.length === 1 ? `Yes, ${show(n)} is prime.` : `No, ${show(n)} = ${f.join(" × ")}.`; }],
  ["Number tool", /^(?:what are )?(?:the )?(?:prime )?factor(?:s of|ize) ([\d,]+)$/i, (m) => { const n = num(m[1]); return n > 1 && n <= 1e12 ? `${show(n)} = **${factors(n).join(" × ")}**` : null; }],
  ["Number tool", /^(?:what(?:'s| is) )?(?:the )?(gcd|gcf|greatest common factor|greatest common divisor|lcm|least common multiple) of (\d+) and (\d+)$/i, (m) => { const a = +m[2], b = +m[3], g = gcd(a, b); return g ? `**${show(/^g/i.test(m[1]) ? g : a / g * b)}**` : null; }],
  ["Statistics", /^(?:what(?:'s| is) |find )?(?:the )?(average|mean|median|mode|range|sum) of:? ([-\d., and]+)$/i, (m) => { const a = NUMS(m[2]).sort((x, y) => x - y), k = m[1].toLowerCase(); if (a.length < 2) return null; const s = a.reduce((x, y) => x + y, 0); if (k === "mode") { const c = {}; a.forEach((x) => (c[x] = (c[x] || 0) + 1)); const top = Math.max(...Object.values(c)); return top === 1 ? "No number appears more than once, so there's no mode." : `**${Object.keys(c).filter((x) => c[x] === top).join(", ")}** (appears ${top} times)`; } return `**${show(k === "sum" ? s : k === "range" ? a.at(-1) - a[0] : k === "median" ? (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2 : s / a.length)}**`; }],
];
const WORDS = [[/\bto the power of\b/g, "^"], [/\bsquare root of\b/g, "sqrt "], [/\bcube root of\b/g, "cbrt "], [/\bmultiplied by\b|\btimes\b|×/g, "*"], [/(\d)\s*x\s*(?=\d)/g, "$1*"], [/\bdivided by\b|÷/g, "/"], [/\bplus\b/g, "+"], [/\bminus\b|−/g, "-"], [/\bsquared\b/g, "^2"], [/\bcubed\b/g, "^3"], [/\bmod\b/g, "%"], [/(\d),(?=\d{3}\b)/g, "$1"], [/\b(sqrt|cbrt)\s+(\d+(?:\.\d+)?)/g, "$1($2)"]];
export function instant(text, now = new Date()) {
  const q = text.trim().replace(/\s+/g, " ").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s*[?!.=]+$/, (s) => (s.includes("!") && /\d!$/.test(text.trim()) ? "!" : ""));
  if (!q || q.length > 300) return null;
  for (const [tool, re, work] of RULES) {
    const m = q.match(re);
    if (m) { const answer = work(m, now); if (answer) return { tool, answer }; }
  }
  let math = q.toLowerCase().replace(/^(?:what(?:'s| is)|calculate|compute|solve|work out|how much is)\s+/, "");
  for (const [a, b] of WORDS) math = math.replace(a, b);
  if (!/\d/.test(math) || !/[-+*/^%!]|\b(sqrt|cbrt|sin|cos|tan|log|ln)\b/.test(math) || /^\d{4}-\d{1,2}-\d{1,2}$/.test(math) || /^[\d\s()-]{7,}$/.test(math) && /^\(?\d{3}\)?[ -]\d{3}-\d{4}$/.test(math)) return null;
  try { return { tool: "Calculator", answer: `**${show(calculate(math))}**` }; }
  catch (e) { return /divide by zero|Factorials|no answer/.test(e.message) ? { tool: "Calculator", answer: e.message } : null; }
}
