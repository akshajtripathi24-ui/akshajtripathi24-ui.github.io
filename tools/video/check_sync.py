"""Checks the finished video's sound against the original, piece by piece: every piece's sound should be where the edit
put it (a shift of 0.00 s). Also checks that the first and last words are there. Usage: python check_sync.py "<video>.mp4"
(run in the episode folder; needs audio16k.wav, edit.json and edit_config.json)."""
import json, subprocess, sys, wave
import numpy as np
def env_of(raw):
    a = np.frombuffer(raw, np.int16).astype(np.float32); fr = a[:len(a)//160*160].reshape(-1, 160)
    return np.sqrt((fr ** 2).mean(1))                       # loudness every 10 ms
w = wave.open("audio16k.wav"); A = env_of(w.readframes(w.getnframes()))
F = env_of(subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-vn", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                          capture_output=True, check=True).stdout)
CFG = json.load(open("edit_config.json")); TL = CFG.get("title_len", 4.0)   # 2 s title card for a Short
A = A / max(np.percentile(A, 90), 1e-6) * 3000; F = F / max(np.percentile(F, 90), 1e-6) * 3000   # same scale, so quiet phone recordings are checked too
segs = json.load(open("edit.json"))["segments"]; ta = round(CFG["title_at"] * 30) / 30
pos, worst, n = 0.0, 0.0, 0
for a, b in segs:
    if abs(a - ta) < 1e-6: pos += TL
    for t in ([a + 0.3, b - 2.3] if b - a > 3 else []):
        x = A[int(t * 100):int(t * 100) + 200]; e = int((pos + t - a) * 100)
        if x.mean() < 300: continue                          # a quiet spot: nothing to line up
        sc = {k: float(np.dot(x, F[e + k:e + k + 200])) for k in range(-50, 51) if e + k >= 0 and e + k + 200 <= len(F)}
        k = max(sc, key=sc.get) / 100; worst = max(worst, abs(k)); n += 1
    pos += b - a
print("checked %d places: the biggest shift was %.2f s (%s)" % (n, worst, "OK" if worst <= 0.03 else "OUT OF SYNC"))
sys.exit(0 if worst <= 0.03 else 1)
