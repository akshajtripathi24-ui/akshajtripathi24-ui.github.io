#!/bin/bash
# assemble.sh <episode folder> <cards folder> <output name>
# Joins hook + title card + rest + end screen, cleans and levels the speech, burns in captions.ass.
set -e
S=$(cd "$(dirname "$0")" && pwd); cd "$1"; C="$2"; OUT="$3"
python3 -c "
import json; l=json.load(open('parts.json')); s=json.load(open('split.json'))['title_index']
open('hook.txt','w').write(''.join(\"file '%s'\n\" % p for p in l[:s])); open('rest.txt','w').write(''.join(\"file '%s'\n\" % p for p in l[s:]))"
ffmpeg -v error -y -f concat -safe 0 -i hook.txt -an -c copy hook.mkv        # picture only: the sound is joined
ffmpeg -v error -y -f concat -safe 0 -i rest.txt -an -c copy rest.mkv        # sample by sample instead (no drift)
python3 "$S/join_audio.py" cfr.mkv
H=$(python3 -c "import wave; w=wave.open('hook.wav'); print(w.getnframes()/48000)")
# (the cards' real lengths: a Short's are 2 s and 3 s. This used to be fixed at 4 s and 12 s, so in a Short the sound
#  ran 2 s behind the picture after the title card, and the end, "keep engineering!", was cut off)
TL=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$C/title.mp4"); OL=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$C/outro.mp4")
ffmpeg -v error -y -i hook.wav -i rest.wav -filter_complex "[0:a][1:a]concat=n=2:v=0:a=1[a]" -map "[a]" -c:a pcm_s16le speech.wav
CH="highpass=f=70,afftdn=nr=10:nf=-50,acompressor=threshold=-21dB:ratio=2.5:attack=8:release=150:makeup=1.5"
J=$(ffmpeg -hide_banner -i speech.wav -af "$CH,loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | python3 -c "import json,sys; print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i speech.wav -af "$CH,loudnorm=I=-14:TP=-1.5:LRA=9:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -ac 1 -c:a pcm_s16le speech_clean.wav
ffmpeg -v error -y -i speech_clean.wav -i "$S/sfx_title.wav" -i "$S/sfx_outro.wav" -filter_complex \
 "[0]atrim=0:$H,asetpts=PTS-STARTPTS[a0];[0]atrim=start=$H,asetpts=PTS-STARTPTS[a1];[1]atrim=0:$TL,apad=whole_dur=$TL[t];[2]atrim=0:$OL,apad=whole_dur=$OL[o];[a0][t][a1][o]concat=n=4:v=0:a=1[a]" \
 -map "[a]" -ac 1 -c:a pcm_s16le full.wav
ffmpeg -v error -y -i hook.mkv -i "$C/title.mp4" -i rest.mkv -i "$C/outro.mp4" -i full.wav -filter_complex \
 "[0:v]setsar=1,fps=30[v0];[1:v]setsar=1,fps=30[v1];[2:v]setsar=1,fps=30[v2];[3:v]setsar=1,fps=30[v3];[v0][v1][v2][v3]concat=n=4:v=1:a=0,subtitles=captions.ass:fontsdir=/usr/share/fonts/opentype/inter,format=yuv420p[v]" \
 -map "[v]" -map 4:a -c:v libx264 -crf 20 -preset medium -profile:v high -c:a aac -b:a 192k -ac 2 -movflags +faststart -shortest "$OUT"
ffprobe -v error -show_entries format=duration,size -of compact "$OUT"
