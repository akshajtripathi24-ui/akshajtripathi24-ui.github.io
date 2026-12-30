// Looks things up in free, open sources. Google doesn't let websites read its results, so there's a link to open it instead.
// Only the search words are sent, and only after the person has said yes.
const STOP = new Set("a an the is are was were do does did can could would should will of to in on at for from by with about and or if it its my me i you your please tell explain what who whom when where why how which whose much many long there this that be been has have had find search look up google web latest".split(" "));
export const keywords = (q) => (q.replace(/['’]s\b/g, "").match(/[\p{L}\p{N}][\p{L}\p{N}.+#-]*/gu) || []).filter((w) => !STOP.has(w.toLowerCase())).slice(0, 10).join(" ");
export const googleLink = (q) => "https://www.google.com/search?q=" + encodeURIComponent(q);

const UNSURE = /\b(I(?:'m| am) not (?:sure|certain|aware)|I (?:don['’]t|do not) (?:know|have (?:any |enough |access|real|current|up-to-date|specific)?\s*(?:info|data|details|access|knowledge|the answer))|I can(?:['’]t|not) (?:look|browse|access|verify|confirm)|(?:my|as of my) (?:knowledge|training)|no information (?:about|on))/i;
export const isUnsure = (answer) => UNSURE.test(answer);
export function needsSearch(q) {   // a guess at which questions a small model shouldn't answer from memory
  if (q.length > 300 || /```/.test(q) || /^(write|make|create|code|translate|rewrite|fix|summari[sz]e|imagine|draw|help me|let['’]?s|hi|hello|hey|thanks)\b/i.test(q.trim())) return false;
  if (/\b(you|your|yourself|my|me)\b/i.test(q) && !/\btell me about\b/i.test(q)) return false;
  if (/\b(latest|newest|recent(?:ly)?|news|current(?:ly)?|right now|this (?:year|month|week)|today|20[2-9]\d|price of|population|net worth|release date|president|prime minister|ceo|champion|won|winner|record)\b/i.test(q)) return true;
  if (/^(who (?:is|was|are|were|invented|made|wrote|discovered|founded)|when (?:did|was|is|were)|where (?:is|was|are)|how (?:old|tall|far|big|heavy|deep) (?:is|was|are)|what happened|tell me about)\b/i.test(q.trim())) return true;
  return /^(what|which|how many|how much)\b/i.test(q.trim()) && /\s[A-Z][\p{L}\d]+/u.test(q.trim());
}

const text = (html) => html.replace(/<pre>[\s\S]*?<\/pre>/g, (c) => c).replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const url = (base, p) => base + "?" + new URLSearchParams(p);
const SOURCES = {
  Wikipedia: async (q, get, n) => {
    const api = (p) => get(url("https://en.wikipedia.org/w/api.php", { format: "json", formatversion: "2", origin: "*", ...p }));
    const hits = (await api({ action: "query", list: "search", srsearch: q, srlimit: String(n) })).query?.search || [];
    const pages = await Promise.all(hits.map((h) => api({ action: "query", prop: "extracts|info", inprop: "url", explaintext: "1", redirects: "1", titles: h.title })));
    return pages.map((p) => p.query?.pages?.[0]).filter((p) => p?.extract).map((p) => ({ title: p.title, url: p.canonicalurl || p.fullurl, text: p.extract }));
  },
  "Stack Overflow": async (q, get, n) => {
    const r = await get(url("https://api.stackexchange.com/2.3/search/advanced", { order: "desc", sort: "relevance", q, site: "stackoverflow", accepted: "True", pagesize: String(n), filter: "withbody" }));
    const items = r.items || [];
    if (!items.length) return [];
    const a = await get(url(`https://api.stackexchange.com/2.3/answers/${items.map((i) => i.accepted_answer_id).join(";")}`, { site: "stackoverflow", filter: "withbody" }));
    return items.map((i) => ({ title: text(i.title), url: i.link, text: text(a.items?.find((x) => x.answer_id === i.accepted_answer_id)?.body || "") })).filter((x) => x.text);
  },
  GitHub: async (q, get, n) => ((await get(url("https://api.github.com/search/repositories", { q, per_page: String(n) }))).items || []).filter((r) => r.description)
    .map((r) => ({ title: r.full_name, url: r.html_url, text: `${r.description} (${r.stargazers_count.toLocaleString("en-US")} stars, mainly ${r.language || "text"}, last updated ${r.pushed_at.slice(0, 10)})` })),
  "Hacker News": async (q, get, n) => ((await get(url("https://hn.algolia.com/api/v1/search", { query: q, tags: "story", hitsPerPage: String(n) }))).hits || []).filter((h) => h.url)
    .map((h) => ({ title: h.title, url: h.url, text: `News story headline: "${h.title}" (${h.created_at.slice(0, 10)})` })),
  Crossref: async (q, get, n) => ((await get(url("https://api.crossref.org/works", { query: q, rows: String(n * 2), select: "title,abstract,URL,issued,container-title" }))).message?.items || []).filter((w) => w.abstract && w.title?.[0]).slice(0, n)
    .map((w) => ({ title: text(w.title[0]), url: w.URL, text: `Study published ${w.issued?.["date-parts"]?.[0]?.[0] || ""} in ${w["container-title"]?.[0] || "a journal"}: ${text(w.abstract)}` })),
};
export function choose(q, deep = false) {   // which sources fit this question
  const code = /\b(code|error|exception|python|javascript|java|c\+\+|arduino|esp32|function|api|linux|git|css|html|sql|library|compile|install)\b/i.test(q);
  const news = /\b(latest|newest|news|recent|launch|release|startup|app|ai)\b/i.test(q), study = /\b(study|studies|research|evidence|effects?|health|science|scientists?|disease|climate|brain)\b/i.test(q);
  return ["Wikipedia", ...(code ? ["Stack Overflow", "GitHub"] : []), ...(news ? ["Hacker News"] : []), ...(study || deep ? ["Crossref"] : [])];
}
export const getJson = (signal) => async (u) => {
  const r = await fetch(u, { signal: AbortSignal.any([AbortSignal.timeout(12000), ...(signal ? [signal] : [])]) });
  if (!r.ok) throw new Error(`${new URL(u).hostname} said ${r.status}`);
  return r.json();
};
export async function search(question, { signal, count = 2, deep = false, get = getJson(signal) } = {}) {
  const q = keywords(question) || question, names = choose(question, deep);
  const done = await Promise.allSettled(names.map((n) => SOURCES[n](q, get, count)));
  signal?.throwIfAborted();
  const results = done.flatMap((d, i) => (d.status === "fulfilled" ? d.value.map((r) => ({ ...r, source: names[i] })) : []));
  const failed = names.filter((_, i) => done[i].status === "rejected");
  if (!results.length && failed.length === names.length) throw new Error("The search sites couldn't be reached.");
  return { results, failed };
}
export function subtopics(question) {   // research looks at the question from a few sides
  const q = keywords(question), parts = question.split(/\b(?:vs\.?|versus|compared (?:to|with)|or|and)\b/i).map(keywords).filter((p) => p && p !== q);
  return [...new Set([q, ...(parts.length > 1 && parts.length < 5 ? parts : []), `${q} history`, `${q} advantages disadvantages`])].slice(0, 5);
}
export async function research(question, { signal, limit = 6, onStep = () => {}, find = search } = {}) {
  const seen = new Map();
  for (const topic of subtopics(question)) {
    onStep(`Searching for "${topic}"`);
    try { for (const r of (await find(topic, { signal, count: 2, deep: true })).results) if (!seen.has(r.url)) seen.set(r.url, r); }
    catch (e) { signal?.throwIfAborted(); }
  }
  const want = keywords(question).toLowerCase().split(" ");
  const rank = (r) => want.filter((w) => (r.title + " " + r.text).toLowerCase().includes(w)).length + (r.source === "Wikipedia" ? .5 : 0);
  return [...seen.values()].sort((a, b) => rank(b) - rank(a)).slice(0, limit);
}
