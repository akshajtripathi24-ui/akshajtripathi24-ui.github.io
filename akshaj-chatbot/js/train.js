// Self-training, with the same rules as Pi Self-Learning AI (selftrain.py). The model's own brain (its weights) can't be
// changed in a browser. What grows is a memory of facts: each one was checked against Wikipedia, and the chat uses them.
export const PACKS = {
  Space: ["planet", "moon of Jupiter", "spacecraft", "space telescope", "comet", "constellation", "astronaut", "galaxy", "Mars rover"],
  Science: ["chemical element", "physics law", "scientist", "invention", "mineral", "unit of measurement", "electricity"],
  Biology: ["mammal", "bird species", "human organ", "dinosaur", "insect", "tree species", "cell biology"],
  Geography: ["capital city", "river", "mountain", "island country", "desert", "lake", "US state"],
  History: ["ancient civilization", "empire", "explorer", "US president", "revolution", "castle"],
  Technology: ["computer", "programming language", "video game console", "internet history", "microprocessor"],
  Robotics: ["robot", "industrial robot", "humanoid robot", "Raspberry Pi", "Arduino", "sensor", "electric motor"],
  AI: ["artificial intelligence", "machine learning", "neural network", "computer vision", "Alan Turing"],
  Sports: ["Olympic sport", "football club", "tennis player", "basketball team"],
  Art: ["painting", "composer", "musical instrument", "sculpture", "architect"],
};
const DAYS = [1, 3, 7, 30], DAY = 864e5;
const LITTLE = new Set("a an the of in on at to is was are were and or for by with from it its as be".split(" "));
const tokens = (t) => (String(t || "").toLowerCase().replace(/(\d),(?=\d)/g, "$1").match(/[\p{L}\p{N}.]+/gu) || []).map((w) => w.replace(/^\.+|\.+$/g, "")).filter((w) => w && !LITTLE.has(w));
export const norm = (t) => tokens(t).join(" ");
export const has = (big, small) => Boolean(norm(small)) && ` ${norm(big)} `.includes(` ${norm(small)} `);   // whole words: "art" isn't in "start"
const stem = (w) => { for (const e of ["ing", "ed", "es", "s"]) if (w.length > e.length + 3 && w.endsWith(e)) return w.slice(0, -e.length); return w; };
const stems = (t) => new Set(tokens(t).filter((w) => w.length > 2 || /^\d/.test(w)).map(stem));
const share = (a, b) => [...a].filter((x) => b.has(x)).length;
const nums = (t) => norm(t).match(/\d+(?:\.\d+)?/g) || [];

export function isRight(reply, answer) {   // all of the answer, or for a long one its numbers and 3/4 of its words
  if (!norm(answer)) return false;
  if (has(reply, answer)) return true;
  const r = nums(reply), n = nums(answer);
  if (n.length && !n.every((x) => r.includes(x))) return false;
  const a = new Set(tokens(answer).filter((w) => !/^\d+$/.test(w)).map(stem)), b = new Set(tokens(reply).map(stem));
  return a.size >= 2 && share(a, b) / a.size >= .75;
}
export function parseTeacher(text, title, article) {   // the question and answer, if they pass every check
  const get = (k) => text.match(new RegExp(`${k}:\\**\\s*(.+)`, "i"))?.[1].trim().replace(/^[*"']+|[*"']+$/g, "").trim();
  const q = get("QUESTION"), a = get("ANSWER")?.replace(/\.$/, "");
  const bad = (why) => { throw new Error(why); };
  if (!q || !a) bad("It didn't write a question and an answer.");
  if (!q.endsWith("?") || q.length < 10 || q.length > 220) bad("That isn't a proper question.");
  if (a.split(/\s+/).length > 6) bad("The answer is too long to mark.");
  if (!has(article, a)) bad("The answer isn't in the article, so it can't be checked.");
  if (has(q, a)) bad("The question gives away the answer.");
  if (/\b(the|this) (text|article|passage|paragraph)\b|\baccording to\b/i.test(q)) bad("The question talks about a text that nobody will see later.");
  if (/^(when|(in )?(what|which) year)\b/i.test(q) && !/\d|January|February|March|April|May|June|July|August|September|October|November|December|century/.test(a)) bad('A "when" question needs a date.');
  if (/^how (many|much|long|tall|far|old)\b/i.test(q) && !/\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozen|hundred|thousand|million|billion)\b/i.test(a)) bad('A "how many" question needs a number.');
  if (/^who\b/i.test(q) && !/[A-Z]/.test(a)) bad('A "who" question needs a name.');
  const about = stems(title.replace(/\s*\(.*?\)/g, ""));
  if (share(about, stems(q)) < Math.min(2, about.size)) bad(`The question doesn't say it's about ${title}.`);
  return { q, a };
}
export function sentenceWith(article, answer) {
  return (article.replace(/\n/g, " ").match(/.+?[.!?](?=\s+[A-Z0-9"“]|$)|.+$/g) || []).find((s) => has(s, answer))?.trim().slice(0, 400) || "";
}
export function recall(facts, question, count = 3) {   // the learned facts that match a question
  const q = stems(question), out = [];
  for (const f of facts) {
    const title = stems(f.title.replace(/\s*\(.*?\)/g, "")), words = stems(f.q);
    const score = share(words, q) / Math.max(3, words.size) + (title.size && share(title, q) === title.size ? .5 : 0);
    if (score >= .75) out.push([score, f]);
  }
  return out.sort((a, b) => b[0] - a[0]).slice(0, count).map(([, f]) => f);
}
export function stats(facts) {
  const reviewed = facts.filter((f) => f.reviews), byTopic = {};
  for (const f of facts) { const t = byTopic[f.topic] ??= { facts: 0, right: 0 }; t.facts++; t.right += f.firstRight ? 1 : 0; }
  return { facts: facts.length, first: facts.length ? facts.filter((f) => f.firstRight).length / facts.length : null, review: reviewed.length ? reviewed.filter((f) => f.lastRight).length / reviewed.length : null, due: facts.filter((f) => f.due && f.due <= Date.now()).length, byTopic };
}
export const asTrainingData = (facts) => facts.map((f) => JSON.stringify({ messages: [{ role: "user", content: f.q }, { role: "assistant", content: f.a }], source: f.url })).join("\n") + "\n";

async function article(word, get, random) {
  const api = (p) => get("https://en.wikipedia.org/w/api.php?" + new URLSearchParams({ format: "json", formatversion: "2", origin: "*", action: "query", ...p }));
  const hits = (await api({ list: "search", srsearch: word, srlimit: "30" })).query?.search || [];
  if (!hits.length) throw new Error(`Wikipedia has nothing on "${word}".`);
  const p = (await api({ prop: "extracts|info", inprop: "url", explaintext: "1", exintro: "1", redirects: "1", titles: hits[Math.floor(random() * hits.length)].title })).query.pages[0];
  if ((p?.extract || "").length < 250 || /^(List of|.*\(disambiguation\))/.test(p.title) || /may refer to:/.test(p.extract)) throw new Error("That article was too short, so it picked another.");
  return { title: p.title, url: p.canonicalurl || p.fullurl, text: p.extract.slice(0, 1400) };
}
export function pickTopic(topics, facts, random) {   // the weakest topics come up most
  const by = stats(facts).byTopic, weight = topics.map((t) => 1.2 - (by[t] ? by[t].right / by[t].facts : 0));
  let r = random() * weight.reduce((a, b) => a + b, 0);
  return topics.find((_, i) => (r -= weight[i]) <= 0) || topics.at(-1);
}
// One round: ask(prompt) runs the model, get(url) reads Wikipedia. It returns what happened, and the fact if one passed.
export async function round({ ask, get, facts, topics, custom = "", say = () => {}, random = Math.random, now = Date.now() }) {
  const due = facts.filter((f) => f.due && f.due <= now).sort((a, b) => a.due - b.due)[0];
  if (due) {
    say(`Reviewing: ${due.q}`);
    const reply = await ask(`Fact: ${due.sentence}\n\nQuestion: ${due.q}\nAnswer in a few words.`), right = isRight(reply, due.a), step = right ? due.step + 1 : 0;
    return { kind: "review", right, reply, fact: { ...due, step, reviews: due.reviews + 1, lastRight: right, due: step < DAYS.length ? now + DAYS[step] * DAY : null } };
  }
  const topic = custom && random() < .5 ? custom : pickTopic(topics, facts, random), words = PACKS[topic] || [topic];
  say(`Finding an article about ${topic.toLowerCase()}`);
  const page = await article(words[Math.floor(random() * words.length)], get, random), kind = ["who", "what", "when", "where", "how many", "which"][Math.floor(random() * 6)];
  say(`Writing a question about ${page.title}`);
  const made = parseTeacher(await ask(`Text about ${page.title}:\n${page.text}\n\nWrite one quiz question about ${page.title}, a "${kind}" question if the text allows it. The question must include the name "${page.title.replace(/\s*\(.*?\)/g, "")}". The answer must be 1 to 6 words copied exactly from the text.\nUse exactly this format:\nQUESTION: ...?\nANSWER: ...`), page.title, page.text);
  if (facts.some((f) => f.url === page.url && (norm(f.a) === norm(made.a) || norm(f.q) === norm(made.q)))) throw new Error("It already knows that one.");
  say(`Checking the answer: ${made.q}`);
  if (!isRight(await ask(`Text:\n${page.text}\n\nQuestion: ${made.q}\nAnswer in a few words from the text.`), made.a)) throw new Error("A second look at the article gave a different answer, so the question was thrown out.");
  say(`Answering without the article: ${made.q}`);
  const reply = await ask(`${made.q}\nAnswer in a few words.`), right = isRight(reply, made.a);
  return { kind: "new", right, reply, fact: { ...made, topic, title: page.title, url: page.url, sentence: sentenceWith(page.text, made.a), firstRight: right, reviews: 0, step: 0, due: right ? null : now + DAY, at: now } };
}
