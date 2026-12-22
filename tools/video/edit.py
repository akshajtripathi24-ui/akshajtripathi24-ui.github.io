"""Works out the edit (what to keep), lines the corrected script up with Whisper's word times, and writes the
captions (.srt for YouTube, .ass to burn in) on the final timeline: title card after the hook, end screen last."""
import json, re, difflib
# Settings for each video are in edit_config.json, in the episode's folder:
#   title_at: where the title card goes (seconds in the original), cuts: [[start, end, "why"], ...] (mistakes to cut),
#   protect: [[start, end], ...] (quiet bits that are on purpose: never shortened),
#   relaxed: [[start, end], ...] (pauses for the viewer, like a game: shortened to 1.2 s instead of 0.55 s)
CFG = json.load(open("edit_config.json"))
TITLE_AT, TITLE_LEN = CFG["title_at"], 4.0
MANUAL = [tuple(c) for c in CFG.get("cuts", [])]
PROTECT = [tuple(p) for p in CFG.get("protect", [])]
RELAXED = [tuple(p) for p in CFG.get("relaxed", [])]
words = [w for s in json.load(open("words_large.json")) for w in s["words"]]
END = CFG.get("end", max(w["e"] for w in words) + 0.6)   # where the video ends (set it when the last words run to the end of the recording)
sil = [tuple(map(float, l.split())) for l in open("silences.tsv")]
cuts = [(a, b) for a, b, _ in MANUAL]
for s, e in sil:
    if e - s > 0.9 and not any(s < pb and e > pa for pa, pb in PROTECT + cuts):
        if any(s < pb and e > pa for pa, pb in RELAXED):
            if e - s > 1.6: cuts.append((s + 0.60, e - 0.60))
        else:
            cuts.append((s + 0.30, e - 0.25))
cuts.append((END, 1e9))
cuts.sort()
keep, t = [], 0.0
for a, b in cuts:
    if a > t: keep.append([t, a])
    t = max(t, b)
# split the segment holding TITLE_AT (the title card goes there)
segs = []
for a, b in keep:
    if a < TITLE_AT < b: segs += [[a, TITLE_AT], [TITLE_AT, b]]
    else: segs.append([a, b])
segs = [[round(a * 30) / 30, round(b * 30) / 30] for a, b in segs]   # whole frames, so sound and picture stay the same length
segs = [x for x in segs if x[1] > x[0]]
TITLE_AT = round(TITLE_AT * 30) / 30
out, pos = [], 0.0
for a, b in segs:
    if abs(a - TITLE_AT) < 1e-6: pos += TITLE_LEN
    out.append((a, b, pos)); pos += b - a
body_len = sum(b - a for a, b in segs)
def m(t):
    for a, b, o in out:
        if t < a: return o
        if t <= b: return o + (t - a)
    return out[-1][2] + out[-1][1] - out[-1][0]
def in_cut(t): return any(a <= t < b for a, b in cuts)
# --- line the corrected script up with the recognized words
norm = lambda w: re.sub(r"[^a-z0-9%]", "", w.lower())
R = [w for w in words if not in_cut((w["s"] + w["e"]) / 2) and norm(w["w"])]
S = open("script.txt").read().split()
rn, sn = [norm(w["w"]) for w in R], [norm(w) for w in S]
times = [None] * len(S)
for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, sn, rn, autojunk=False).get_opcodes():
    if op == "equal":
        for k in range(i2 - i1): times[i1 + k] = (R[j1 + k]["s"], R[j1 + k]["e"])
    elif op == "replace":
        a, b = R[j1]["s"], R[j2 - 1]["e"]; n = i2 - i1
        for k in range(n): times[i1 + k] = (a + (b - a) * k / n, a + (b - a) * (k + 1) / n)
for i in range(len(S)):                          # words Whisper didn't hear at all: squeeze them in
    if times[i] is None:
        p = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
        q = next((times[j][0] for j in range(i + 1, len(S)) if times[j]), p)
        times[i] = (p, max(p, q))
def m2(t):                                       # Whisper's times can be a few hundredths early: a word that
    return m(max(t, TITLE_AT + 0.001)) if t >= TITLE_AT - 0.08 else m(t)   # starts right at the title break goes after it
ot = [(m2(a), max(m2(a) + 0.05, m2(b) if a >= TITLE_AT - 0.08 else m(min(b, TITLE_AT)))) for a, b in times]
# --- cues: up to 2 lines of about 38 characters
# clauses: runs of words ending in punctuation (or at a pause); then pack clauses into cues of up to 2 lines
clauses, cur = [], []
for i, w in enumerate(S):
    if cur and ot[i][0] - ot[cur[-1]][1] > 0.8:
        clauses.append(cur); cur = []
    cur.append(i)
    if w[-1] in ".?!,:;":
        clauses.append(cur); cur = []
if cur: clauses.append(cur)
def L(ix): return len(" ".join(S[j] for j in ix))
pieces = []
for c in clauses:                                # a clause too long for one cue: split it in balanced halves
    stack = [c]
    while stack:
        x = stack.pop(0)
        if L(x) <= 74: pieces.append(x); continue
        best = min(range(1, len(x)), key=lambda k: abs(L(x[:k]) - L(x[k:])))
        stack[:0] = [x[:best], x[best:]]
cues, cur = [], []
for x in pieces:
    if cur and (L(cur + x) > 74 or ot[x[0]][0] - ot[cur[-1]][1] > 0.8 or ot[x[-1]][1] - ot[cur[0]][0] > 6.5
                or (S[cur[-1]][-1] in ".?!" and L(cur) > 30)):
        cues.append(cur); cur = []
    cur = cur + x
cues.append(cur)
def wrap(t):
    if len(t) <= 42: return [t]
    ws, best = t.split(), None
    for k in range(1, len(ws)):
        a, b = " ".join(ws[:k]), " ".join(ws[k:])
        sc = max(len(a), len(b)) - (6 if a[-1] in ",.?!:;" else 0)
        if best is None or sc < best[0]: best = (sc, a, b)
    return [best[1], best[2]]
C = []
for c in cues:
    s, e = ot[c[0]][0], ot[c[-1]][1] + 0.25
    C.append([s, e, wrap(" ".join(S[j] for j in c))])
for k in range(len(C) - 1):
    C[k][1] = min(max(C[k][1], C[k][0] + 0.9), C[k + 1][0] - 0.02)
T0 = m(TITLE_AT)                                 # nothing shows over the title card
for c in C:
    if c[0] < T0: c[1] = min(c[1], T0)
def ts(t, sep): h, r = divmod(t, 3600); mi, se = divmod(r, 60); return "%02d:%02d:%02d%s%03d" % (h, mi, int(se), sep, int(round((se % 1) * 1000)) % 1000)
with open("captions.srt", "w") as f:
    for n, (s, e, L) in enumerate(C, 1): f.write("%d\n%s --> %s\n%s\n\n" % (n, ts(s, ","), ts(e, ","), "\n".join(L)))
def at(t): h, r = divmod(t, 3600); mi, se = divmod(r, 60); return "%d:%02d:%05.2f" % (h, mi, se)
with open("captions.ass", "w") as f:
    f.write("[Script Info]\nScriptType: v4.00+\nPlayResX: 1280\nPlayResY: 720\nWrapStyle: 2\n\n[V4+ Styles]\n"
            "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n"
            "Style: Cap,Inter,34,&H00FFFFFF,&H00FFFFFF,&H00000000,&H9E0A0F1A,1,0,0,0,100,100,0,0,3,10,0,2,60,60,34,1\n\n"
            "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n")
    for s, e, L in C: f.write("Dialogue: 0,%s,%s,Cap,,0,0,0,,%s\n" % (at(s), at(e), "\\N".join(L)))
json.dump({"segments": segs, "body_len": body_len, "end": END, "cuts": cuts}, open("edit.json", "w"))
ti = next(i for i, (a, b) in enumerate(segs) if abs(a - TITLE_AT) < 1e-6)
json.dump({"title_index": ti, "hook_len": sum(b - a for a, b in segs[:ti])}, open("split.json", "w"))
print("source %.1f s -> body %.1f s (+%.0f s title, + end screen); %d cuts (%d manual), %d captions" % (
    END, body_len, TITLE_LEN, len(cuts) - 1, len(MANUAL), len(C)))
unmatched = sum(1 for op in difflib.SequenceMatcher(None, sn, rn, autojunk=False).get_opcodes() if op[0] != "equal")
print("script words %d, recognized %d, differing blocks %d" % (len(S), len(R), unmatched))
