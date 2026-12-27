# Video editing toolkit (Robotics Decoded and other Akshaj Tech videos)

Every new video gets the same edit (see "YouTube videos" in `CLAUDE.md`): cut mistakes and pauses, clean and level the
sound, a title card after the hook, a 12 s end screen, and captions (burned in, plus an `.srt` for YouTube).

Needs: ffmpeg, Python 3 with `faster-whisper` (for `transcribe.py`), Node with Playwright (for `make_cards.sh`).

## Steps, for one episode (in its own folder)
1. **Get the video** into `src/`, and make a 30 fps copy:
   `ffmpeg -i src/epN.webm -vf fps=30 -c:v libx264 -crf 14 -preset veryfast -c:a pcm_s16le -ar 48000 -ac 1 cfr.mkv`
2. **Transcribe** (word timings): `ffmpeg -i src/epN.webm -vn -ac 1 -ar 16000 audio16k.wav`, then
   `python transcribe.py audio16k.wav words_large.json large-v3 "<names and words in this episode>"`.
   The last argument is a hint with names like "Akshaj Tech" and "Robotics Decoded", which Whisper otherwise mishears.
3. **Find pauses:** `ffmpeg -i audio16k.wav -af silencedetect=noise=-40dB:d=0.6 -f null -` into `silences.tsv`
   (two columns: start, end). Look for restarts: repeated phrases, long gaps in the middle of a sentence.
   Check them on frames: a quiet bit can be on purpose (a demo, a game for the viewer).
4. **Write `script.txt`:** what was really said, corrected by hand, without the parts being cut.
   Keep a list of words that were guesses.
5. **Write `edit_config.json`:**
   ```json
   {"title_at": 25.56,
    "cuts": [[344.45, 346.80, "first 'pick up your'"]],
    "protect": [[380.0, 397.0]],
    "relaxed": [[376.0, 438.5]]}
   ```
   - `title_at`: where the title card goes. Put it in a real pause (over half a second) after the hook and the greeting, inside the
     part of the pause that's kept (the first 0.3 s). Never put it between two words that run together: in Ep. 9, a cut between
     "today" and "Hey" clipped "today".
   - `cuts`: mistakes to remove. Start and end each one inside a silence.
   - `protect`: quiet bits that stay as they are.
   - `relaxed`: viewer pauses, which are shortened to 1.2 s instead of 0.55 s.
6. `python edit.py`: works out what to keep, snapped to whole frames, and writes `captions.srt` and `captions.ass` on the final
   timeline.
7. `python cut_parts.py cfr.mkv`: cuts the kept pieces into `parts/`.
8. `./make_cards.sh cards <episode> "<title>" ["<subtitle>"]`: makes the title card and the end screen.
   **Every video gets both cards**, not just Robotics Decoded. For a build video:
   `SERIES="Akshaj Tech Builds" OUTRO_SUB="Subscribe for more builds" CARD_W=1920 ./make_cards.sh cards "" "<title>" "<subtitle>"`
   (`CARD_W=1920` makes 1080p cards, to match a 1080p video.)
   For a **YouTube Short**: `VERTICAL=1 SERIES="Akshaj Tech Shorts" TITLE_LEN=2 OUTRO_LEN=3 ./make_cards.sh cards "" "<title>" "<subtitle>"`
   (1080×1920 cards; Shorts get shorter cards, since viewers swipe away fast and Shorts can't show end-screen links).
9. `./assemble.sh <episode folder> <cards folder> "<output>.mp4"`: joins everything, cleans the sound (noise reduction,
   compression, -14 LUFS), adds the chimes and burns in the captions.
10. **Check it before sending:** `python check_sync.py "<output>.mp4"` must say OK, with the sound within 0.03 s everywhere.
    Then transcribe the output with medium.en, and run `find_repeats.py` on it to find restarts the first pass missed.
    Test each cut on the audio first (cut, transcribe 10+ seconds around it), add it to `cuts`, and render again.
    Make sure the first and last words are there.

## Things learned the hard way
- **Crop-safe Shorts thumbnails:** YouTube shows Shorts thumbnails cropped to 4:5 (rows 285–1635 of 1920) on Home and
  Subscriptions. Put everything that matters inside CSS y 150–810 (540×960 page at 2×) and only background outside.
  Example layout: `shorts_thumb_cropsafe_example.html` (QotW #6). Shrinking a finished thumbnail onto a blurred copy is not
  a fix: the text gets small and blurry bits of the big copy show at the edges.
- **Shorts captions (QotW #6 feedback: "cut off", "skips some", "make them better").** The landscape-style captions were
  long lines at the bottom, where YouTube's title and buttons cover them, and edit.py drops words it can't time. Now:
  `make_captions_short.py` times EVERY script word from the finished video's own word timings (missed words are placed
  between their neighbours), 2 to 6 words at a time, never ending on "the"/"of", Week 5 style: Inter Black 80, capitals,
  outline, above the head (`MarginV` 560 from the top), max about 16 letters a line. Check: no speech without a caption.
  Edit its `TITLE` times and the script fixes at the top for each Short.
- **The "❓ QUESTION OF THE WEEK #N" pill** at the top (like Week 5): `qotw_pill.html` → Playwright screenshot with a
  transparent background → ffmpeg `overlay` with `enable=` so it's hidden on the title card and end card.
- **A Short's cards are 2 s and 3 s, not 4 s and 12 s.** `assemble.sh` used to leave fixed 4 s and 12 s gaps in the sound
  for the cards, so in Question of the Week #6 the sound ran 2 s behind the picture after the title card, and the end
  was cut off. It now uses each card's real length. `check_sync.py` caught it ("OUT OF SYNC").
- **A phone video can be stored sideways** with a "rotate" tag (WhatsApp's 1024×576 was really 576×1024): ffmpeg turns it
  upright when it reads it. **Vertical captions** for a full-screen face: use the `captions_v` style with `MarginV` about
  400, below the chin; the middle (885) suits Shorts with cards on top.
- **Cut the sound from the full recording, by sample** (`join_audio.py`). First, ffmpeg's concat dropped bits of sound where pieces met.
  Then, cutting each piece's sound with ffmpeg kept a few hundredths of a second extra at its start. Over 47 pieces the sound
  ended up 1.65 s late. That cut "today" before the title card and "keep engineering" at the end of Ep. 9, and Akshaj
  noticed. `check_sync.py` catches this now.
- **Cut on whole frames.** Pieces cut to the exact second came out up to half a frame longer each, and 47 of them added up to 0.76 s.
- **Render the pieces one at a time.** Trimming 47 pieces in one ffmpeg command ran out of memory.
- **A word right at the title-card break** can be timed a few hundredths early, so its caption has to be moved after the card.
- **large-v3 smooths over restarts.** Its transcript of Ep. 9 read "All through the series, we have said", but the video said
  "All through the series… all through the series, we have, we have said". Check the edited video with medium.en.
- **Whisper's word times can be off by half a second.** Find cut points from the silences, and test every cut by transcribing the result.
- **Short clips confuse Whisper.** To check a word, transcribe at least 10 seconds around it.
- **Webcam recordings (.webm) can have gaps in their sound.** In the Space Station Tracker video, part 8's sound lost
  about 0.84 s over 3.7 minutes, so the voice slowly fell behind the lips and the end cut off "…keep engineering".
  Convert every .webm first, filling the gaps so sound and picture stay matched:
  `ffmpeg -i in.webm -vf fps=30 -af aresample=async=1:first_pts=0 -c:v libx264 -crf 16 -c:a pcm_s16le -ar 48000 -ac 1 out.mkv`,
  and transcribe the converted file, not the .webm.
- **When the last words run to the end of a recording,** set `"end"` in `edit_config.json` so the video doesn't stop early.

## Chapter labels (every video, Akshaj's rule, Dec 2026)
Write `labels.json` in the episode folder: `[{"kicker": "STEP 1", "title": "How do you teach without teaching?", "at": 95.16}, ...]`
(`at` = when that part starts in `cfr.mkv`; optional `dur`, default 5 s). Run `make_labels.py` to draw them, then `assemble.sh`
puts each one top right with a short fade (`labels_filter.py` works out where each time lands after the cuts).
Keep them medium-sized like the Space Station Tracker video (about 650 x 135 px); long titles wrap to two lines.

`assemble.sh` now limits the few loud spikes before levelling, so the speech really reaches -14 LUFS (Ep. 12 was stuck at -18.6).
