#!/bin/bash
# make_cards.sh <out folder> <episode number> "<title>" ["<subtitle>"]
# Makes title.mp4 (4 s, slow zoom) and outro.mp4 (12 s end screen) in the Akshaj Tech look.
set -e
T=$(cd "$(dirname "$0")" && pwd); mkdir -p "$1"; O=$(cd "$1" && pwd)
cp "$T/logo.png" "$T/outro.html" "$O/"
python3 - "$T/title.html" "$O/title.html" "$2" "$3" "${4:-}" <<'PY'
import sys, html
s = open(sys.argv[1]).read().replace("{EP}", html.escape(sys.argv[3])).replace("{TITLE}", html.escape(sys.argv[4])).replace("{SUB}", html.escape(sys.argv[5]))
open(sys.argv[2], "w").write(s)
PY
node -e "
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
for(const n of ['title','outro']){await p.goto('file://$O/'+n+'.html');await p.waitForTimeout(500);await p.screenshot({path:'$O/'+n+'.png'});}await b.close();})();"
ffmpeg -v error -y -loop 1 -framerate 30 -i "$O/title.png" -f lavfi -i "anullsrc=r=48000:cl=mono" -t 4 -filter_complex "[0:v]scale=2560:-1,zoompan=z='1+0.04*on/120':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=120:s=1280x720:fps=30,fade=t=in:st=0:d=0.6,fade=t=out:st=3.4:d=0.6,format=yuv420p[v]" -map "[v]" -map 1:a -c:v libx264 -crf 18 -preset medium -r 30 -c:a aac -b:a 160k -shortest "$O/title.mp4"
ffmpeg -v error -y -loop 1 -framerate 30 -i "$O/outro.png" -f lavfi -i "anullsrc=r=48000:cl=mono" -t 12 -filter_complex "[0:v]fade=t=in:st=0:d=0.8,fade=t=out:st=11.2:d=0.8,format=yuv420p[v]" -map "[v]" -map 1:a -c:v libx264 -crf 18 -preset medium -r 30 -c:a aac -b:a 160k -shortest "$O/outro.mp4"
echo "cards in $O"
