"""Cuts each kept piece of the original into parts/ (whole frames, so sound and picture stay the same length)."""
import json, subprocess, sys, os
src = sys.argv[1]
segs = json.load(open("edit.json"))["segments"]
os.makedirs("parts", exist_ok=True)
lst = []
for i, (a, b) in enumerate(segs):
    n = round((b - a) * 30); o = "parts/p%02d.mkv" % i
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "%.4f" % a, "-i", src, "-frames:v", str(n), "-t", "%.6f" % (n / 30),
                    "-af", "aresample=48000,apad,atrim=end_sample=%d,afade=t=in:d=0.012,afade=t=out:st=%.4f:d=0.012" % (n * 1600, n / 30 - 0.012),
                    "-c:v", "libx264", "-crf", "15", "-preset", "veryfast", "-r", "30", "-c:a", "pcm_s16le", "-ac", "1", o], check=True)
    lst.append(o)
json.dump(lst, open("parts.json", "w"))
print(len(lst), "parts")
