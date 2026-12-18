"""Builds the sound for the kept pieces by cutting the FULL recording's sound at exact sample positions (48 kHz mono:
1,600 samples per frame at 30 fps), so it lines up with the picture to the sample, and nothing can drift.
(Cutting each piece's sound with ffmpeg kept a few hundredths of a second extra at the start of each piece: over 47 pieces
the sound ended up 1.65 s late, which cut "today" before the title card and "keep engineering" at the end of Ep. 9.)
Writes hook.wav and rest.wav (split at the title card). Usage: python join_audio.py cfr.mkv"""
import json, subprocess, sys, wave
import numpy as np
src = sys.argv[1] if len(sys.argv) > 1 else "cfr.mkv"
segs = json.load(open("edit.json"))["segments"]; ti = json.load(open("split.json"))["title_index"]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vn", "-f", "s16le", "-ac", "1", "-ar", "48000", "-"],
                     capture_output=True, check=True).stdout
full = np.frombuffer(raw, np.int16).astype(np.float32)
fade = np.linspace(0, 1, int(0.012 * 48000), dtype=np.float32)   # 12 ms fades at every cut: no clicks
def piece(a, b):
    s, n = round(round(a * 30) * 1600), round((round(b * 30) - round(a * 30)) * 1600)
    x = full[s:s + n].copy()
    x = np.concatenate([x, np.zeros(n - len(x), np.float32)])
    k = min(len(fade), n // 2); x[:k] *= fade[:k]; x[n - k:] *= fade[::-1][:k] if k else 1
    return x
for name, idx in (("hook.wav", range(0, ti)), ("rest.wav", range(ti, len(segs)))):
    y = np.concatenate([piece(*segs[i]) for i in idx]) if len(idx) else np.zeros(0, np.float32)
    w = wave.open(name, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000)
    w.writeframes(np.clip(y, -32768, 32767).astype(np.int16).tobytes()); w.close()
print("sound cut from the full recording for", len(segs), "pieces")
