#!/bin/bash
# make_cards.sh <out folder> <episode number> "<title>" ["<subtitle>"]
# Makes title.mp4 (4 s, slow zoom) and outro.mp4 (12 s end screen) in the Akshaj Tech look.
# EVERY video gets both cards. For a video that isn't a Robotics Decoded episode, set SERIES (and pass "" as the episode):
#   SERIES="Akshaj Tech Builds" OUTRO_SUB="Subscribe for more builds" ./make_cards.sh cards "" "My title" "subtitle"
# CARD_W=1920 makes the cards 1080p, to match a 1080p video.
set -e
T=$(cd "$(dirname "$0")" && pwd); mkdir -p "$1"; O=$(cd "$1" && pwd)
cp "$T/logo.png" "$O/"
python3 - "$T" "$O" "$2" "$3" "${4:-}" <<'PY'
import sys, html, os
T, O, ep, title, sub = sys.argv[1:6]
ser = os.environ.get("SERIES")
serline = html.escape(ser) if ser else 'Robotics Decoded <span class="ep">EP. %s</span>' % html.escape(ep)
osub = os.environ.get("OUTRO_SUB") or ("Subscribe for more %s" % (ser or "Robotics Decoded"))
s = open(T + "/title.html").read().replace("{SERLINE}", serline).replace("{TITLE}", html.escape(title)).replace("{SUB}", html.escape(sub))
open(O + "/title.html", "w").write(s)
open(O + "/outro.html", "w").write(open(T + "/outro.html").read().replace("{OSUB}", html.escape(osub)))
PY
W=${CARD_W:-1280}; H=$((W * 9 / 16)); DSF=$(python3 -c "print($W/1280)")
node -e "
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:$DSF});
for(const n of ['title','outro']){await p.goto('file://$O/'+n+'.html');await p.waitForTimeout(500);await p.screenshot({path:'$O/'+n+'.png'});}await b.close();})();"
ffmpeg -v error -y -loop 1 -framerate 30 -i "$O/title.png" -f lavfi -i "anullsrc=r=48000:cl=mono" -t 4 -filter_complex "[0:v]scale=$((W * 2)):-1,zoompan=z='1+0.04*on/120':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=120:s=${W}x${H}:fps=30,fade=t=in:st=0:d=0.6,fade=t=out:st=3.4:d=0.6,format=yuv420p[v]" -map "[v]" -map 1:a -c:v libx264 -crf 18 -preset medium -r 30 -c:a aac -b:a 160k -shortest "$O/title.mp4"
ffmpeg -v error -y -loop 1 -framerate 30 -i "$O/outro.png" -f lavfi -i "anullsrc=r=48000:cl=mono" -t 12 -filter_complex "[0:v]scale=${W}:${H},fade=t=in:st=0:d=0.8,fade=t=out:st=11.2:d=0.8,format=yuv420p[v]" -map "[v]" -map 1:a -c:v libx264 -crf 18 -preset medium -r 30 -c:a aac -b:a 160k -shortest "$O/outro.mp4"
echo "cards in $O"
