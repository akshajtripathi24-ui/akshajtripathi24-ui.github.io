---
name: edit-video
description: Edit an Akshaj Tech YouTube video or Short from Akshaj's raw recordings (Clipchamp screen/webcam .webm files, exports, phone clips) into the finished Video.mp4 with title and end cards, chapter labels, on-screen notes, blurs, burned-in captions, an .srt and the description's chapter times. Use when Akshaj sends or uploads recordings ("part 1", "next part", "it's in Google Drive"), asks to check a recording against the script, or asks to edit, fix or re-render a video or Short.
---

# Edit an Akshaj Tech video (or Short)

This is the full process used for the PlaneSim video (Dec 2026). Follow it in order. The rules in `CLAUDE.md`
("YouTube videos" and "How Akshaj backs up videos") still apply; this skill is the how-to.

## Where things are
- **Akshaj's PC** (attached machine `akshaj`, Windows): recordings land in `C:\Users\aksha\Downloads`
  (`12_28_2026, 4_34_36 PM - Screen - Video Project 40.webm` + the matching `... Webcam ...webm`, plus Clipchamp's
  `Video Project N.mp4` export). Channel folders: `E:\Akshaj\Akshaj Robotics Channel\<video folder>\`.
- **Editing scripts:** `C:\Users\aksha\caption-tool\` on the PC (PyAV, faster-whisper medium.en + large-v3; no ffmpeg
  there, no PIL). The container's `tools/video/` (ffmpeg) is the older pipeline for files that are only in the container.
- **The script** is the video folder's `Video Info.docx` (Shorts: `Youtube Shorts Info.docx`).
- PowerShell on the PC refuses commands with `(` or non-ASCII inside strings: put logic in a `.py` file and run it.
  The PC can't run background tool commands, so long jobs use `Start-Process python ... -WindowStyle Hidden` and a log file.
  Each foreground command has a 10-minute limit.

## 1. Check every part as it arrives (don't wait for the last one)
For each new part: list Downloads (`python inventory.py`-style listing), `probe.py` it, make a contact sheet
(`sheet.py <video> <out.png> <from> <to> <count> [cols] [width]`) and look at it, then report what's good and what to fix.
- **Prefer the raw `Screen` + `Webcam` .webm files over Clipchamp's export.** The export has cut off the end, and shifted
  the screen ~6 s against the voice. The raw pair share one clock and are always in sync.
- **Frozen webcam:** when screen + webcam record together, the webcam often stops sending frames (60 frames in 155 s).
  `check_part.py` / render's live check find it; the webcam corner is shown only where frames really arrive.
- Compare what he said with the script (step 2's transcripts) and tell him: lines skipped, restarts, mumbled lines worth
  re-recording, missing screen shots (offer an on-screen note instead of a re-record when that's enough).

## 2. Transcribe twice
Write the plan's `"sources"` first (see step 3), then in the background:
`Start-Process python -ArgumentList "-W","ignore","transcribe_all.py","plan_<video>.json" -WindowStyle Hidden`
and watch `tx\log.txt`. Output: `tx\<tag>_medium.en.json` and `tx\<tag>_large-v3.json` with word times.
**Give every video its own tag prefix** (e.g. `ps_p1`, `cl_face1`): `tx\` is shared by all videos.
Read them with `show_tx.py <model> <tags...>` and `words.py <model> <tag> <from> <to>`.
- large-v3 is usually more accurate but smooths over restarts and invents "Thank you." in silences; medium.en is better at
  restarts and at WHEN a line starts. Use both.

## 3. Write the plan (`plan_<video>.json`)
```json
{"title": {"text": "PlaneSim: ESP32-S3\\NFlight Simulator", "sub": "My end-of-year final project"},
 "whisper_prompt": "names and terms Whisper mishears",
 "sources": {"ps_p1": {"kind": "comp", "screen": "{DL}\\... Screen ...webm", "cam": "{DL}\\... Webcam ...webm", "corner": "auto"},
             "ps_p2": {"kind": "cam", "cam": "{DL}\\... Webcam ...webm"},
             "ps_sp": {"kind": "screen", "screen": "{DL}\\... Screen ...webm"}},
 "parts": [{"src": "ps_p1", "a": 0.0, "b": 104.0, "gap": 1.3},
           {"card": "title"},
           {"src": "ps_p3", "a": 2.0, "b": 162.6, "gap": 1.2, "protect": [[110, 128.8]], "cut": [[72.1, 83.35, "restart"]]},
           {"card": "outro"}],
 "labels": [{"src": "ps_p3", "t": 2.4, "kicker": "PART 1", "title": "What it is"}],
 "notes":  [{"src": "ps_i3", "t0": 0.6, "t1": 6.0, "lines": ["Right-click the ZIP → Extract All"]},
            {"src": "ps_p8", "t0": 1.6, "t1": 72, "where": "right", "lines": ["Tools menu:", "Board: ..."]}],
 "blur":   [{"src": "ps_p8", "t0": 388, "t1": 522, "x": 258, "y": 686, "w": 456, "h": 34}],
 "fix":    [["\\bKoga\\b", "Kohga"]],
 "caption_replace": [{"src": "ps_p2", "a": 0.0, "b": 7.35, "text": "Hey everyone, welcome back to Akshaj Tech..."}]}
```
- `kind`: `comp` = screen + webcam corner (`corner` `auto`/`off`; `pw`/`ph`/`px` resize it, e.g. beside a narrow screen),
  `cam` = webcam full frame, `screen` = screen with its own sound. `{DL}` = Downloads.
- `gap`: longest pause kept (0.6 talking, 1.2–1.5 screen work/gameplay, 2–3 where he's clicking through menus).
- `protect`: never shortened (crashes, demos, the "🎬 DO" moments). `cut`: restarts and asides, with a reason.
- Title card after the hook and greeting (in a real pause), end card last. Labels at each "Part"/"Step".
- `blur` uses the SCREEN recording's own pixel coordinates (find them with `cropsheet.py`).
- `caption_replace` replaces a span's captions with corrected text (spread over the kept time); an empty `text`
  removes hallucinated words. `fix` = regex fixes on caption text. ESP32 is always written **ESP32-S3** (Akshaj's rule),
  except exact names: `PlaneSim-ESP32`, "esp32 by Espressif", "ESP32S3 Dev Module".
- Build the cut list: `python plan.py plan_<video>.json edl_<video>.json`. It shortens a pause only where the audio is
  quiet, and never where BOTH transcriptions put a word (one model alone sometimes stretches a word over a real pause).
  A cut point that falls inside speech moves to the edge of that stretch of speech, so no word is cut in half.
  Explicit `cut`s still need checking by ear (step 6.2).

## 4. Privacy and honesty pass (before rendering)
- **Never show:** his home Wi-Fi name or password (they appear in the Serial Monitor's typing box and in the firmware's
  "Joining the home Wi-Fi" line), the ntfy topic, home coordinates or the home marker on the ISS map, his email,
  anything that names his town or school (e.g. a certificate on the wall), or his age. The words to scan for are in
  `C:\Users\aksha\caption-tool\private_words.txt` (PC only: never copy it into a repo, Drive or chat).
- Look at full-size crops (`cropsheet.py <video> <out.png> <from> <to> <count> <x> <y> <w> <h>`) of every typing moment.
- If he says something out of date (an old address, a wrong setting), keep his words in the captions and add an
  on-screen correction note. Don't put guessed words in his mouth: list the guesses for him.
- Captions follow what he said; fix only clear mishearings. Keep a list of guessed words for the report.

## 5. Render (title card, end card, captions, labels, notes, blur, sound)
- Check captions first without rendering: `$env:ASS_ONLY='1'; python render.py edl_<video>.json x.mp4`, then
  `python srt_lines.py x.srt` and read every line (look for 1-word captions, stray " -Fi", lowercase starts).
- Full render in the background:
  `Start-Process python -ArgumentList "-W","ignore","render.py","edl_<video>.json","<folder>\Video.mp4" -WindowStyle Hidden -RedirectStandardOutput render_out.txt`
  (~55 frames/s: a 20-minute video takes ~11 min). It refuses to overwrite. It writes `Video.srt` next to the video.
- Title card: the Space Station Tracker title card with the title erased (`card_title_clean.npy`, made by
  `card_make.py`); the end screen is copied from that video's last 12 s. Captions/labels/notes are drawn with libass
  (`ass` filter) in Segoe UI. Sound: highpass, afftdn, acompressor, then back to 2 separate channels (see Lessons),
  levelled to about -14 LUFS with a soft limit at -1.5 dB.
- Only the sound needs redoing? `$env:REMUX_FROM='<old Video.mp4>'; python render.py edl.json "<new>.mp4"` copies the
  picture and rebuilds only the sound (~1 min).

## 6. Check before delivering (every time)
1. `probe.py` / `probe_audio.py`: picture and sound the same length.
2. **Listen at the cut points:** `check_cuts.py <video> 0-14 168-192 ...` (medium.en on windows of the finished video).
   The words must match the captions at those times, with no repeats and no clipped words. This caught the half-speed
   sound in the PlaneSim render.
3. `timesheet.py <video> <out.png> <cols> <width> <t1> <t2> ...` at the title card, every label, note and blur, the
   cards; `cropsheet.py` the blurred areas at full size. `out_at.py edl_<video>.json <src> <t>` finds a moment's time
   in the finished video. (A full real plan: `plan_planesim.json` in the PC's caption-tool folder.)
4. First and last words present ("...keep engineering!" before the end screen).

## 7. Deliver
- Video folder: `Video.mp4`, `Video Captions.srt` (rename the render's `Video.srt`), `Video Description.txt`
  (chapters from `edl_times.py edl_<video>.json`), `Video Thumbnail.png`, `Video Info.docx`.
  Shorts: `Youtube Short.mp4`, `Youtube Short Captions.srt`, `Youtube Shorts Description.txt`, `Youtube Shorts Info.docx`,
  `Youtube Shorts Thumbnail.png`.
- Never overwrite or delete his files without asking (files you made in this session are fine). Open the result for him
  (`Start-Process` + Explorer `/select,`). The video can't be attached in chat from the PC: offer Google Drive.
- Report: what was cut, notes and blurs added, guessed caption words, anything he should re-record, and anything you
  noticed (e.g. the board forgot his Wi-Fi). Update `projects.json`/project pages only if the project itself changed.

## Shorts
Vertical 1080×1920, about 45–60 s, cards 2 s and 3 s (`CLAUDE.md`). Thumbnail: build an HTML page and screenshot it with
headless Edge on the PC (`render_short_thumb.py`, 540×960 at 2×); keep everything important between y 150 and 810 (CSS px)
so YouTube's 4:5 crop (rows 285–1635 of 1920) still shows it, and check both views (see `CLAUDE.md`).
Long-video thumbnails: `render_thumb.py` (1280×720).

## Lessons (each one cost a re-render)
- **Half-speed sound:** `acompressor` outputs interleaved doubles; without `aformat=sample_fmts=fltp:channel_layouts=stereo`
  the left/right samples were read as one long channel and the whole video played at half speed (same length!).
  `render.py` now asserts 2 channels. Always do check 6.2.
- **Words cut out:** trusting loudness alone cut quiet words ("So now", "to be"). Now a stretch where both
  transcriptions heard a word is never cut, however quiet it is.
- **Stretched words:** Whisper sometimes stretches one word over a long pause, so a word heard by only one model
  doesn't block a cut (otherwise almost no pauses get trimmed: 20.8 min instead of 20.1).
- **Captions:** group words on the finished timeline (not per piece), break at a new recording, fold 1–2-word leftovers
  into a neighbour, join "Wi -Fi" style splits.
- **Overlays in a cut pause** snap to the next kept moment of that recording.
- **Clipchamp** exports drift and cut off; webcams freeze with screen + webcam. Rebuild from the raw pair.
- Tell Akshaj before long steps how long they'll take, and don't start a second heavy job on the PC while one runs.
