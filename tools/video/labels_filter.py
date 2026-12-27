"""labels_filter.py <title_len>: used by assemble.sh. Turns labels.json (times in the source recording) into ffmpeg inputs
and an overlay chain, using where each kept piece lands in the final video (edit.json + split.json, same frame rounding as
cut_parts.py). Prints two lines: the extra -i inputs, then the filter chain from [cv] to [lv]. Prints nothing without labels.json."""
import json, os, sys
if not os.path.exists("labels.json"): sys.exit(0)
TL = float(sys.argv[1]); L = json.load(open("labels.json"))
segs = json.load(open("edit.json"))["segments"]; ti = json.load(open("split.json"))["title_index"]
def out_time(t):
    pos = 0.0
    for i, (a, b) in enumerate(segs):
        if i == ti: pos += TL
        n = round((b - a) * 30) / 30
        if a <= t < a + n: return pos + (t - a)
        if t < a: return pos          # in a cut: the next kept piece
        pos += n
    raise SystemExit("label time %.2f is after the end" % t)
ins, chain, last = [], [], "cv"
for k, l in enumerate(L):
    A, D = out_time(l["at"]), float(l.get("dur", 5))
    ins.append("-loop 1 -framerate 30 -t %.3f -i labels/l%02d.png" % (D, k + 1))
    chain.append("[%d:v]format=rgba,fade=t=in:st=0:d=0.3:alpha=1,fade=t=out:st=%.3f:d=0.3:alpha=1,setpts=PTS-STARTPTS+%.3f/TB[l%d]"
                 % (5 + k, D - 0.3, A, k))
    chain.append("[%s][l%d]overlay=0:0:eof_action=pass:enable='between(t,%.3f,%.3f)'[o%d]" % (last, k, A, A + D, k)); last = "o%d" % k
    print("label %d at %.2f s in the video: %s %s" % (k + 1, A, l["kicker"], l["title"]), file=sys.stderr)
chain.append("[%s]null[lv]" % last)
print(" ".join(ins)); print(";".join(chain))
