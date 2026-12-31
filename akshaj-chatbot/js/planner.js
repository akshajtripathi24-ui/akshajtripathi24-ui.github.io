// Timers, reminders and to-do lists, from plain sentences: "remind me to feed the cat every day at 7".
// Nothing here touches the page or the clock, so every rule can be tested. It answers null when a message is meant for the AI.
const NAMED = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, "forty-five": 45, fifty: 50, sixty: 60, ninety: 90 };
const SECONDS = { s: 1, m: 60, h: 3600, d: 86400, w: 604800 };
const NUM = String.raw`(?:(?<![\d.])\d+(?:\.\d+)?|\b(?:${Object.keys(NAMED).sort((a, b) => b.length - a.length).join("|")})\b)`;
const UNIT = "(?:seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?|[smh])";
const PART = String.raw`(?:half an hour|half a minute|${NUM}(?: and a half)?[ -]?${UNIT}(?![a-z])(?: and a half)?)`;
const DUR = String.raw`${PART}(?:(?:,? and|,)? ?${PART})*`;
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"], MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const DAYNAME = "(?:sun|mon|tues|wednes|thurs|fri|satur)day", MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

export function seconds(text) {
  let all = 0;
  for (const [p] of text.toLowerCase().matchAll(new RegExp(PART, "g"))) {
    if (p.startsWith("half")) { all += p.endsWith("hour") ? 1800 : 30; continue; }
    const [, n, half, u, late] = p.match(new RegExp(`^(${NUM})( and a half)?[ -]?(${UNIT})( and a half)?$`));
    all += ((NAMED[n] ?? Number(n)) + (half || late ? .5 : 0)) * SECONDS[u[0]];
  }
  return Math.round(all);
}
export function length(s) {
  const out = [];
  for (const [n, w] of [[86400, "day"], [3600, "hour"], [60, "minute"], [1, "second"]]) { const k = Math.floor(s / n); if (k) out.push(`${k} ${w}${k === 1 ? "" : "s"}`); s -= k * n; }
  return out.length > 1 ? out.slice(0, -1).join(", ") + " and " + out.at(-1) : out[0] || "0 seconds";
}
export const left = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), two = (n) => String(n).padStart(2, "0"); return `${h ? h + ":" + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)}:${two(s % 60)}`; };
const midnight = (d, plus = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + plus);
export function say(at, now = new Date()) {
  const d = new Date(at), days = Math.round((midnight(d) - midnight(now)) / 864e5), time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\u202f/g, " ");
  const day = days === 0 ? "today" : days === 1 ? "tomorrow" : days === -1 ? "yesterday" : d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }) });
  return `${day} at ${time}`;
}
export const often = (it) => ({ day: "every day", weekday: "every weekday", week: `every ${new Date(it.at).toLocaleDateString("en-US", { weekday: "long" })}` })[it.repeat] || "";

// Finds the time in a sentence, and gives back what's left of the sentence without it.
export function when(text, now = new Date()) {
  let rest = " " + text + " ", m, repeat = null, day = null, h = null, min = 0, half = null, part = null, bare = false;
  const take = (re) => { const x = rest.match(new RegExp(re, "i")); if (x) rest = rest.slice(0, x.index) + " " + rest.slice(x.index + x[0].length); return x; };
  if ((m = take(String.raw`\b(?:in|after) (${DUR})(?: from now)?(?=\s|[,.]|$)|\b(${DUR}) from now\b`))) { const s = seconds(m[1] || m[2]); return s ? { at: now.getTime() + s * 1000, repeat: null, rest: tidy(rest) } : null; }
  if ((m = take(String.raw`\b(?:on )?every ?(day|morning|afternoon|evening|night|weekday|week|${DAYNAME})s?\b|\bdaily\b|\bon (weekdays|${DAYNAME}s)\b`))) {
    const w = (m[1] || m[2] || "day").toLowerCase().replace(/s$/, "");
    repeat = w === "weekday" ? "weekday" : w === "week" || DAYS.includes(w) ? "week" : "day";
    if (DAYS.includes(w)) day = DAYS.indexOf(w); if (/morning|afternoon|evening|night/.test(w)) part = w;
  }
  if ((m = take(String.raw`\b(?:at |by )?(\d{1,2})(?::(\d\d))? ?([ap])\.?m\b\.?`))) { h = +m[1]; min = +(m[2] || 0); half = m[3].toLowerCase(); if (h < 1 || h > 12) return null; }
  else if ((m = take(String.raw`\b(?:at |by )?(\d{1,2}):(\d\d)\b`))) { h = +m[1]; min = +m[2]; bare = h > 0 && h < 13 && m[1][0] !== "0"; if (h > 23) return null; }
  else if ((m = take(String.raw`\b(?:at |by )?(noon|midday|midnight)\b`))) { h = /night/i.test(m[1]) ? 24 : 12; }
  else if ((m = take(String.raw`\b(?:at|by) (\d{1,2})(?: ?o'?clock)?(?=\s*$|\s*[,.]|\s+(?:to|about|that|today|tonight|tomorrow|on|every|this|next|in the|${DAYNAME})\b)|\b(\d{1,2}) ?o'?clock\b`))) { h = +(m[1] || m[2]); bare = h > 0 && h < 13; if (h > 23) return null; }
  if (min > 59) return null;
  if ((m = take(String.raw`\btonight\b`))) { day = "today"; part = "night"; }
  if ((m = take(String.raw`\b(?:tomorrow|today)\b`))) day = m[0].toLowerCase();
  else if (repeat !== "week" && (m = take(String.raw`\b(on |this |next )?(${DAYNAME})\b`))) day = DAYS.indexOf(m[2].toLowerCase());
  else if ((m = take(String.raw`\b(?:on )?(${MONTH})\.? (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?\b|\b(?:on )?(?:the )?(\d{1,2})(?:st|nd|rd|th)?(?: of)? (${MONTH})(?:,? (\d{4}))?\b`))) {
    const mo = MONTHS.indexOf((m[1] || m[5]).slice(0, 3).toLowerCase()), d = +(m[2] || m[4]), y = +(m[3] || m[6]) || now.getFullYear();
    day = new Date(y, mo, d); if (day.getDate() !== d) return null; if (!(m[3] || m[6]) && day < midnight(now)) day = new Date(y + 1, mo, d);
  }
  if ((m = take(String.raw`\b(?:in the |this |at )?(morning|afternoon|evening|night)\b`)) ) part ??= m[1].toLowerCase();
  if (day === null && h === null && !part && !repeat) return null;
  if (h === null) { if (day === "today" && !part) return { vague: true, rest: tidy(rest) }; h = { morning: 8, afternoon: 15, evening: 18, night: 20 }[part] ?? 9; if (h < 12) half = "a"; }
  else if (half) h = h % 12 + (half === "p" ? 12 : 0);
  else if (bare && part) { h = part === "morning" ? h % 12 : h === 12 ? (part === "night" ? 24 : 12) : h + 12; bare = false; }
  else if (bare && (repeat || (day !== null && day !== "today"))) { if (h < 7) h += 12; bare = false; }   // "tomorrow at 5" is the afternoon, "tomorrow at 8" is the morning
  const base = day instanceof Date ? day : midnight(now, day === "tomorrow" ? 1 : typeof day === "number" ? (day - now.getDay() + 7) % 7 : 0), on = (plus, hour = h) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + plus, hour, min).getTime();
  let at = on(0);
  if (bare && at <= now) at = h === 12 ? on(1, 0) : on(0, h + 12);
  if (at <= now) {
    if (day === "today" || day instanceof Date) return { past: true, rest: tidy(rest) };
    at = on(typeof day === "number" ? 7 : 1);
  }
  if (repeat === "weekday") while ([0, 6].includes(new Date(at).getDay())) at = again(at, "day");
  return { at, repeat, rest: tidy(rest) };
}
const tidy = (s) => s.replace(/\s+/g, " ").replace(/\s+([,.])/g, "$1").replace(/^[\s,.]+|[\s,.]+$/g, "").replace(/ (?:at|on|by)$/i, "");
const again = (at, repeat) => { const d = new Date(at); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + (repeat === "week" ? 7 : 1), d.getHours(), d.getMinutes()).getTime(); };
export function next(it, now = Date.now()) {   // the next time a repeating reminder is due
  let at = it.at; do at = again(at, it.repeat); while (at <= now || (it.repeat === "weekday" && [0, 6].includes(new Date(at).getDay())));
  return at;
}

/* ---------- sentences ---------- */
const big = (s) => s[0].toUpperCase() + s.slice(1), quote = (s) => `**${s.replace(/[*_`]/g, "")}**`;
const mine = (s) => s.replace(/\bmyself\b/gi, "yourself").replace(/\bmy\b/gi, "your").replace(/\bI'm\b/gi, "you're").replace(/\bI\b/g, "you").replace(/\bme\b/gi, "you");
const LIST = String.raw`(?:(?:my|our) (?:([a-z][a-z' -]{0,30}?) )?(?:list|to-?dos?)|(?:the )?(to-?do|to do|shopping|grocery|packing|homework|chores?) list)`;
const listName = (a, b) => { const n = (a || b || "").toLowerCase().trim(); return !n || /^to[- ]?do$/.test(n) ? "To-do" : big(n); };
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
function find(items, q) { q = q.toLowerCase().replace(/^(?:the|my|a|an) /, "").replace(/["']/g, ""); return items.find((i) => i.text.toLowerCase() === q) || items.find((i) => i.text.toLowerCase().startsWith(q)) || items.find((i) => i.text.toLowerCase().includes(q)); }
const split = (s) => (/, and /i.test(s) ? s.split(/\s*,\s*(?:and\s+)?/i) : /,/.test(s) ? s.split(/\s*,\s*(?:and\s+)?|\s+and\s+(?=[^,]*$)/i) : [s]).map((x) => x.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
const lines = (list, now) => list.map((i) => (i.kind === "todo" ? `- ${i.done ? `~~${i.text}~~ (done)` : i.text}` : i.kind === "timer" ? `- ${i.text || "Timer"}: ${i.paused ? "paused, " : ""}${left(i.paused || i.at - now)} left` : `- ${i.text}: ${i.repeat ? often(i) + ", next " : ""}${say(i.at, now)}`)).join("\n");

export function understand(text, items = [], { now = new Date(), waiting = null } = {}) {
  const q = text.trim().replace(/\s+/g, " ").replace(/[’‘]/g, "'").replace(/^(?:hey|hi|ok|okay)?,? ?(?:(?:please|can you|could you|will you|would you) )+/i, "").replace(/,? please[?.!]*$/i, "").replace(/[?.!]+$/, "").trim();
  if (!q || q.length > 400 || /\n/.test(text.trim())) return null;
  const live = items.filter((i) => i.kind !== "todo" && !i.over), timers = live.filter((i) => i.kind === "timer"), reminders = live.filter((i) => i.kind === "reminder").sort((a, b) => a.at - b.at), todos = items.filter((i) => i.kind === "todo"); let m;

  // timers
  const v = "(?:set|start|run|put on|begin) (?:me )?(?:a |an |another )?";
  m = q.match(new RegExp(`^(?:${v})?(?:timer|countdown)(?: for| of)? (${DUR})(?:,? (?:for|called|named) (.+))?$`, "i")) || q.match(new RegExp(`^(?:${v}|a |an )?(${DUR}) (?:timer|countdown)(?:,? (?:for|called|named) (.+))?$`, "i"));
  const named = !m && q.match(new RegExp(`^${v}([a-z][a-z' -]{0,40}) timer for (${DUR})$`, "i")); if (named) m = [0, named[2], named[1]];
  if (m) {
    const s = seconds(m[1]), name = m[2] ? big(m[2].replace(/^(?:the|my) /i, "").slice(0, 80)) : "";
    if (s < 1) return { answer: "A timer needs at least 1 second." }; if (s > 604800) return { answer: "A timer can be up to 7 days long. For later than that, try a reminder, like \"remind me to water the plants on March 3 at 9 am\"." };
    return { add: [{ kind: "timer", text: name, at: now.getTime() + s * 1000, long: s }], answer: `Your ${name ? quote(name) + " " : ""}timer is set for ${length(s)}. It ends ${say(now.getTime() + s * 1000, now)}.\n\nKeep this page open, so it can ring.` };
  }
  if (/^how (?:much time|long) (?:is |do i have )?left(?: on (?:my|the) timers?)?$|^(?:show|check|what are|how are|list)(?: me)? (?:my|the) timers?$/i.test(q)) return { show: "timer", answer: timers.length ? lines(timers, now) : "You have no timers running. Try \"set a timer for 10 minutes\"." };

  // reminders and alarms
  const remind = (what, w) => {
    what = tidy(what).replace(/^(?:to|about|that|of|:)\s+/i, "").slice(0, 200);
    if (w?.past) return { answer: "That time has already passed. Try a later one, like \"tomorrow at 9\".", waiting: what };
    if (!what) return { answer: "What should I remind you about? Try \"remind me to take out the trash at 7 pm\"." };
    if (!w?.at) return { answer: `When should I remind you to ${mine(what)}? You can say things like "in 20 minutes", "tomorrow at 8" or "every Monday at 4 pm".`, waiting: what };
    const it = { kind: "reminder", text: big(what), at: w.at, repeat: w.repeat };
    return { add: [it], calendar: true, answer: `OK, I'll remind you: ${quote(it.text)}, ${it.repeat ? often(it) + ", starting " : ""}${say(it.at, now)}.\n\nI can only ring while this page is open. Add it to your calendar, and your phone or computer reminds you even when it's closed.` };
  };
  if (waiting) { const w = when(/^\d{1,2}$/.test(q) ? "at " + q : q, now); if (w && !w.rest) return remind(waiting, w); }
  if ((m = q.match(/^set (?:an |my )?alarm (?:for |at )?(.+)$/i) || q.match(/^wake me(?: up)? (.+)$/i))) { const w = when(/^\d{1,2}$/.test(m[1]) ? "at " + m[1] : m[1], now); if (w && (!w.rest || /^(?:to|for) /i.test(w.rest))) return remind(w.rest.replace(/^for /i, "") || (/^wake/i.test(q) ? "Wake up" : "Alarm"), w); }
  if ((m = q.match(/^(.*?),? ?\bremind me\b,?(.*)$/i))) {
    const before = m[1].trim(), after = m[2].trim();
    if (!before || (when(before, now) && !when(before, now).rest)) {
      const w = when(before ? before + " , " + after : after, now), what = w ? w.rest : after;
      if (!/^(?:what|who|how|why|when|where|which|of)\b/i.test(after) && (w || /^to\b/i.test(after) || !after)) return remind(what.replace(/^,\s*/, ""), w);
    }
  }
  if (/^(?:show|list|see|read|what are|do i have)(?: me)? (?:my|the|any|all my) reminders$/i.test(q)) return { show: "reminder", answer: reminders.length ? lines(reminders, now) : "You have no reminders. Try \"remind me to feed the cat at 6 pm\"." };
  if ((m = q.match(/^(?:cancel|stop|delete|remove|turn off|end) (all )?(?:of )?(?:my |the )?(?:(.+?) )?(timer|reminder|alarm)(s?)(?:,? (?:to|for|about|called|named) (.+))?$/i))) {
    const kind = m[3].toLowerCase() === "timer" ? "timer" : "reminder", some = kind === "timer" ? timers : reminders, name = m[2] || m[5], word = (n) => `${n} ${kind}${n === 1 ? "" : "s"}`;
    if (!some.length) return { show: kind, answer: `You have no ${kind}s to cancel.` };
    if (name) { const it = find(some, name); return it ? { remove: [it.id], answer: `Canceled: ${quote(it.text || "Timer")}.` } : { show: kind, answer: `I couldn't find that one. You have:\n\n${lines(some, now)}` }; }
    if (m[1] || some.length === 1) return { remove: some.map((i) => i.id), answer: some.length === 1 ? `Canceled: ${quote(some[0].text || "your timer")}.` : `Canceled ${word(some.length)}.` };
    return { show: kind, answer: `Which one? You have:\n\n${lines(some, now)}\n\nSay "cancel the ${(some.find((i) => i.text)?.text || "pasta").toLowerCase()} ${kind}" or "cancel all ${kind}s".` };
  }

  // to-do lists
  const on = (name) => todos.filter((i) => same(i.list, name)), open = (name) => on(name).filter((i) => !i.done);
  if ((m = q.match(new RegExp(`^(?:add|put|write) (.+) (?:to|on|onto|in|into|down on) ${LIST}$`, "i")))) {
    const name = listName(m[2], m[3]), add = split(m[1]).slice(0, 50).map((t) => ({ kind: "todo", text: big(t).slice(0, 200), list: on(name)[0]?.list || name, done: false }));
    return add.length ? { add, show: "todo", answer: `Added to your ${name === "To-do" ? "to-do" : name.toLowerCase()} list: ${add.map((i) => quote(i.text)).join(", ")}. It has ${open(name).length + add.length} left to do.` } : null;
  }
  if ((m = q.match(new RegExp(`^(?:show|open|read|see|check|what's on|what is on|what's in|what is in)(?: me)? ${LIST}$`, "i")))) { const name = listName(m[1], m[2]), some = on(name); return some.length || name === "To-do" || m[2] ? { show: "todo", answer: some.length ? `${quote(name)}\n\n${lines(some, now)}` : `Your ${name.toLowerCase()} list is empty. Try "add milk to my shopping list".` } : null; }
  if (/^what (?:do i (?:have|need) to do|(?:is|are) my (?:tasks|to-?dos))(?: today)?$/i.test(q)) { const some = todos.filter((i) => !i.done); return { show: "todo", answer: some.length ? lines(some, now) : "Nothing on your lists. Try \"add math homework to my to-do list\"." }; }
  if ((m = q.match(new RegExp(`^(?:check|cross|tick) (?:off )?(.+?)(?: off)?(?: (?:from|on|off|of) ${LIST})?$`, "i"))) && /^(?:check|cross|tick) off | off$| off (?:of )?(?:my|our|the) /i.test(q) || (m = q.match(/^mark (.+?) (?:as )?(?:done|finished|complete)$/i))) {
    const some = (m[2] || m[3] ? on(listName(m[2], m[3])) : todos).filter((i) => !i.done), it = find(some, m[1]);
    if (it) return { change: [{ ...it, done: true }], show: "todo", answer: `Done: ${quote(it.text)}. ${open(it.list).length - 1 ? `${open(it.list).length - 1} left on that list.` : "That was the last one on that list."}` };
    return todos.length ? { show: "todo", answer: `I couldn't find "${m[1]}" on your lists.` } : null;
  }
  if ((m = q.match(new RegExp(`^(?:remove|delete|take) (.+) (?:from|off|off of) ${LIST}$`, "i")))) { const it = find(on(listName(m[2], m[3])), m[1]); return it ? { remove: [it.id], show: "todo", answer: `Removed: ${quote(it.text)}.` } : on(listName(m[2], m[3])).length ? { show: "todo", answer: `I couldn't find "${m[1]}" on that list.` } : null; }
  if ((m = q.match(new RegExp(`^(?:clear|empty|delete) ${LIST}$`, "i")))) { const some = on(listName(m[1], m[2])); return some.length ? { remove: some.map((i) => i.id), show: "todo", answer: `Cleared ${quote(some[0].list)}. These were on it, in case you need them back:\n\n${lines(some, now)}` } : null; }
  return null;
}

/* ---------- a calendar file, so a phone or computer reminds you even when the page is closed ---------- */
export function calendar(it, now = new Date()) {
  const two = (n) => String(n).padStart(2, "0"), d = new Date(it.at), utc = (x) => x.toISOString().replace(/[-:]|\.\d+/g, ""), safe = (s) => s.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
  // One-time reminders are the exact moment. Repeating ones follow the clock on the wall, so 7:00 stays 7:00 when summer time starts.
  const clock = `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`, rule = { day: "FREQ=DAILY", weekday: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR", week: "FREQ=WEEKLY" }[it.repeat];
  const out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Akshaj Tech//Akshaj Chatbot//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", `UID:${it.id}@akshaj-chatbot`, `DTSTAMP:${utc(now)}`, `DTSTART:${it.repeat ? clock : utc(d)}`, "DURATION:PT15M", ...(rule ? ["RRULE:" + rule] : []), `SUMMARY:${safe(it.text)}`, "DESCRIPTION:Made with Akshaj Chatbot", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${safe(it.text)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"];
  const bytes = new TextEncoder(), fold = (l) => { const parts = [""]; for (const c of l) { if (bytes.encode(parts.at(-1) + c).length > 73) parts.push(""); parts[parts.length - 1] += c; } return parts.join("\r\n "); };   // the rules allow 75 bytes a line
  return out.map(fold).join("\r\n") + "\r\n";
}
