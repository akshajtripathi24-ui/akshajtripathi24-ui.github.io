#!/bin/bash
# make_cards.sh <out folder> <episode number> "<title>" ["<subtitle>"]
# Makes title.mp4 (4 s, slow zoom) and outro.mp4 (12 s end screen) in the Akshaj Tech look.
# EVERY video gets both cards. For a video that isn't a Robotics Decoded episode, set SERIES (and pass "" as the episode):
#   SERIES="Akshaj Tech Builds" OUTRO_SUB="Subscribe for more builds" ./make_cards.sh cards "" "My title" "subtitle"
# CARD_W=1920 makes the cards 1080p, to match a 1080p video.
# VERTICAL=1 makes 1080x1920 cards for a YouTube Short (title_v.html, outro_v.html).
# TITLE_LEN and OUTRO_LEN set the cards' length in seconds (default 4 and 12).
set -e
T=$(cd "$(dirname "$0")" && pwd); mkdir -p "$1"; O=$(cd "$1" && pwd)
cp "$T/logo.png" "$O/"
python3 - "$T" "$O" "$2" "$3" "${4:-}" <<'PY'
import sys, html, os
T, O, ep, title, sub = sys.argv[1:6]
ser = os.environ.get("SERIES")
serline = html.escape(ser) if ser else 'Robotics Decoded <span class="ep">EP. %s</span>' % html.escape(ep)
osub = os.environ.get("OUTRO_SUB") or ("Subscribe for more %s" % (ser or "Robotics Decoded"))
V = "_v" if os.environ.get("VERTICAL") == "1" else ""
s = open(T + "/title%s.html" % V).read().replace("{SERLINE}", serline).replace("{TITLE}", html.escape(title)).replace("{SUB}", html.escape(sub))
open(O + "/title.html", "w").write(s)
open(O + "/outro.html", "w").write(open(T + "/outro%s.html" % V).read().replace("{OSUB}", html.escape(osub)))
PY
TL=${TITLE_LEN:-4}; OL=${OUTRO_LEN:-12}
if [ "$VERTICAL" = "1" ]; then W=1080; H=1920; VW=540; VH=960; else W=${CARD_W:-1280}; H=$((W * 9 / 16)); VW=1280; VH=720; fi
DSF=$(python3 -c "print($W/$VW)")
node -e "
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:$VW,height:$VH},deviceScaleFactor:$DSF});
for(const n of ['title','outro']){await p.goto('file://$O/'+n+'.html');await p.waitForTimeout(500);await p.screenshot({path:'$O/'+n+'.png'});}await b.close();})();"
ffmpeg -v error -y -loop 1 -framerate 30 -i "$O/title.png" -f lavfi -i "anullsrc=r=48000:cl=mono" -t $TL -filter_complex "[0:v]scale=$((W * 2)):-1,zoompan=z='1+0.04*on/$((TL * 30))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=$((TL * 30)):s=${W}x${H}:fps=30,fade=t=in:st=0:d=0.6,fade=t=out:st=$(python3 -c "print($TL-0.6)"):d=0.6,format=yuv420p[v]" -map "[v]" -map 1:a -c:v libx264 -crf 18 -preset medium -r 30 -c:a aac -b:a 160k -shortest "$O/title.mp4"
ffmpeg -v error -y -loop 1 -framerate 30 -i "$O/outro.png" -f lavfi -i "anullsrc=r=48000:cl=mono" -t $OL -filter_complex "[0:v]scale=${W}:${H},fade=t=in:st=0:d=0.8,fade=t=out:st=$(python3 -c "print($OL-0.8)"):d=0.8,format=yuv420p[v]" -map "[v]" -map 1:a -c:v libx264 -crf 18 -preset medium -r 30 -c:a aac -b:a 160k -shortest "$O/outro.mp4"
echo "cards in $O"
