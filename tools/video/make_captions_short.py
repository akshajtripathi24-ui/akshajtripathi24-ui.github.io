"""Week 5-style captions for a Short: every word of the script, timed from the finished video's word timings (words the
recognition missed are placed between their neighbours, so none are skipped), 2-6 words at a time, never ending on a small
word like "the" or "of", big bold capitals above the head."""
import json, re, difflib
words = json.load(open("final_words.json"))
script = open("script.txt").read()
script = script.replace("This week's question is:", "The next question is:").replace("the company's computers", "the computer")
toks = script.split()
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower().replace("’", "'"))
A = [norm(t) for t in toks]; B = [norm(w["w"]) for w in words]
st = [None] * len(toks); en = [None] * len(toks)
for blk in difflib.SequenceMatcher(None, A, B, autojunk=False).get_matching_blocks():
    for k in range(blk.size):
        st[blk.a + k] = words[blk.b + k]["s"]; en[blk.a + k] = words[blk.b + k]["e"]
TITLE = (8.6, 10.6)
matched = [x is not None for x in st]
def fill():
    """Times for the words the recognition missed, between their neighbours. Returns the index of a doubtful match that
    squeezes them (under 0.18 s a word), or None."""
    i = 0
    while i < len(toks):
        if not matched[i]:
            j = i
            while j < len(toks) and not matched[j]: j += 1
            a = en[i - 1] if i > 0 else 0.0
            b = st[j] if j < len(toks) else a + 0.4 * (j - i)
            if a < TITLE[1] <= b and a <= TITLE[0] + 0.3: a = max(a, TITLE[1])
            step = (b - a) / (j - i)
            if step < 0.18 and j < len(toks):
                return j
            for k in range(i, j): st[k] = a + step * (k - i); en[k] = st[k] + step * 0.9
            i = j
        i += 1
    return None
while True:
    bad = fill()
    if bad is None:
        break
    matched[bad] = False                          # (that match was probably the wrong word: spread the gap wider)
SMALL = {"the", "a", "an", "of", "for", "to", "my", "your", "and", "in", "on", "it's", "is", "if", "only", "so", "i", "at", "it", "like", "about", "what"}
chunks, cur = [], []
for k, t in enumerate(toks):
    cur.append(k)
    text = " ".join(toks[x] for x in cur)
    end_punct = re.search(r"[.,?!:]$", t)
    small_end = norm(t) in SMALL and not end_punct
    nxt = toks[k + 1] if k + 1 < len(toks) else ""
    takes_next = re.search(r"[.,?!:]$", nxt) and len(cur) < 6 and len(text + " " + nxt) <= 28   # ("OUT LOUD." not "LOUD." alone)
    if end_punct and t.endswith(",") and takes_next:
        continue                                   # ("IT WASN'T EASY, THOUGH." together)
    if end_punct or ((len(cur) >= 4 or len(text) >= 20) and not small_end and not takes_next) or len(cur) >= 6 or len(text) >= 28:
        chunks.append(cur); cur = []
if cur: chunks.append(cur)
def ts(x):
    h, r = divmod(x, 3600); m, s = divmod(r, 60); return "%d:%02d:%05.2f" % (h, m, s)
def lines(ws):
    t = " ".join(ws).upper()
    if len(t) <= 13 or len(ws) == 1: return t
    best = min(range(1, len(ws)), key=lambda c: max(len(" ".join(ws[:c])), len(" ".join(ws[c:]))))
    return " ".join(ws[:best]).upper() + "\\N" + " ".join(ws[best:]).upper()
ev = []
for n, c in enumerate(chunks):
    s = max(0, st[c[0]] - 0.05); e = en[c[-1]] + 0.25
    if n + 1 < len(chunks):
        nxt = st[chunks[n + 1][0]] - 0.05
        e = nxt if nxt - en[c[-1]] < 0.7 else e
    if s < TITLE[1] and e > TITLE[0]:
        if s < TITLE[0]: e = TITLE[0]
        else: s = TITLE[1]
    ev.append((s, max(e, s + 0.3), lines([toks[x] for x in c])))
head = open("captions.ass").read().split("[Events]")[0]
open("captions.ass", "w").write(head + "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n" +
                                "".join("Dialogue: 0,%s,%s,Cap,,0,0,0,,%s\n" % (ts(s), ts(e), t) for s, e, t in ev))
print(len(ev), "chunks; every word in one:", sum(len(c) for c in chunks) == len(toks), "| longest line:", max(len(l) for _, _, t in ev for l in t.split("\\N")), "letters")
for s, e, t in ev: print("  %5.2f-%5.2f %s" % (s, e, t.replace("\\N", " / ")))
