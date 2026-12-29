# Akshaj Tech: standing rules

These are Akshaj's standing instructions for working on this site and on his projects. Follow them without being asked.

## Ask first, every task
Before starting **any** new task, ask Akshaj 1 to 4 short questions (with choices) about what he wants, then do it
(Akshaj said so, Dec 29 2026, after "include the breadboard" could have meant more than one thing). Example: put the
breadboard back in place of the wires, or as an extra option? Ask even when the request looks clear.

## Keep the projects page up to date, every time
Whenever a project **starts**, **changes status**, hits a **milestone**, or a **bug is found or fixed**:
1. Update `projects.json` (status, milestones, highlights, `page`, `github`, and `updated`). The main page, the "Project pages" section
   and every page's "Every project page" strip are all built from it.
2. If the project has a page (`<project>/index.html`), add the problem and the fix to its **Build log**.
3. Update the same project on the monday.com **My Projects** board (board 18442674130; the project page link is the `link_mm9pa0b2` column).
4. Commit, push, and check that the GitHub Pages deploy succeeded (`gh run list -R akshajtripathi24-ui/akshajtripathi24-ui.github.io -L 1`).

## Raspberry Pi projects
- Each one has its own GitHub repo with all the instructions and a build log of every problem.
- Deliver code to the Pi with `git pull` from that repo.
- **Set `"updated"` in projects.json to today's date** whenever the website changes. (The home page also shows the site's
  publish date if that's newer, since Akshaj spotted "last updated December 23" three days later.)
- **Every Shorts thumbnail must be FULLY crop-safe** (Akshaj said so, Dec 2026, after the QotW #6 "fixed" one wasn't).
  YouTube crops Shorts thumbnails to 4:5 on Home/Subscriptions: of 1080×1920 it keeps only rows 285 to 1635. So design the
  layout itself with every word, button and picture inside rows ~300 to ~1620 (CSS 150 to 810 at 540×960), and only
  background (sky, desk, colour) above and below. NEVER shrink the old thumbnail onto a blurred copy (that was the bad fix).
  Check both views (full and the 285–1635 crop) before sending, keep it under 2 MB, and save it in the Short's folder on
  his PC as `Youtube Shorts Thumbnail (fixed for YouTube crop).png` next to `Youtube Shorts Thumbnail.png`.
- **All setup goes in the project's ONE setup command** (Akshaj said so, Dec 2026). For the Self-Learning AI that's
  `bash setup-all.sh`: every new package, download, service or device (like the smart speaker) is added to it, and anything
  that needs Akshaj (pairing a speaker, pasting a key) is asked right there, in that same command. Never tell him to run a second script.

## Every project has its own repo
- The code's home is the project's own repo (the `github` link in `projects.json`), with a README, the instructions and a build log.
- The Automatic Trash Can's repo is `akshajtripathi24-ui/automatic-trash-can`. `automatic-trash-can/code/` on this site is a copy for the page:
  change the repo first, copy the `.ino` files over, run `automatic-trash-can/tools/embed.py`, and re-run the parity check.

## Project pages
- Use the shared look: `assets/project.css` and `assets/project.js`.
- Be honest: build logs only list real problems, and demos say what is simulated or recorded.
- Before pushing, test with Playwright at desktop and phone width: no console errors and no sideways scrolling.

## The Akshaj Tech app (free, on GitHub Pages)
- The website itself is the app (a PWA): `manifest.webmanifest` + `sw.js` (offline helper) + the "📲 Get the app" button in `index.html`.
  People install it from https://akshajtripathi24-ui.github.io/ (Chrome/Edge: Install; iPhone: Safari → Share → Add to Home Screen).
- It's always the same page as the website, so there's nothing to rebuild: push the site and the app updates by itself.
- `sw.js` is network-first (never stale) and keeps a copy for offline. If you change what it saves, bump `CACHE` ("akshaj-tech-v2"…).
- Base44 is no longer used (Dec 2026: Akshaj wanted something completely free with no limits). The old Base44 app
  (https://akshajtech.base44.app, id `6b1875ae592688ebcfd95968`) only sends people to the website. Its old page builder (make-app-page.js) is deleted.

## YouTube videos: edit every new video the same way
**Every single video gets the title card and the end card** (Akshaj said so, Dec 2026): Robotics Decoded episodes, build videos
(series line "Akshaj Tech Builds" instead of "Robotics Decoded EP. n"), and any other upload. Never skip them.
**YouTube Shorts get short vertical cards** (Akshaj chose this, Dec 2026): a 2 s title card and a 3 s end card, 1080×1920
(`VERTICAL=1 SERIES="Akshaj Tech Shorts" TITLE_LEN=2 OUTRO_LEN=3 ./make_cards.sh …`). Long videos keep 4 s and 12 s.
When Akshaj puts a new video in Google Drive (like "Robotics Decoded Ep. 10"), edit it like Ep. 9, without being asked for each step:
1. **Cut mistakes and pauses:** restarts, forgotten lines and repeated phrases, and shrink pauses over 0.9 s to about half a second.
   Keep pauses that are on purpose (like a hands-on demo).
2. **Fix the sound:** gentle noise reduction and compression, levelled to -14 LUFS (YouTube's level), peaks under -1.5 dB.
3. **Title card and end screen:** a 4 s title card (Akshaj Tech logo, "ROBOTICS DECODED", the episode number and title, the same
   blue look as Ep. 9, with a soft chime), and a 12 s "Thanks for watching!" end screen with room for YouTube's end-screen links.
   Put the title card in a **real pause**, after the hook and the "Hey everyone, welcome back…" greeting, never between two words
   that run together (in Ep. 9 that clipped "today").
4. **Captions:** burned in, plus an `.srt` file to upload to YouTube. Whisper mishears names and terms ("Dr. Tech" for Akshaj Tech),
   so correct the transcript by hand, and tell Akshaj which words were guesses.
5. **Compare the script with the video, line by line, every time** (Akshaj said so, Dec 2026: "you should be doing this for
   every single video"; he often misreads words). Transcribe twice (large-v3 and medium.en) and line each one up against the
   script from the episode's `Video Info.docx`. List: restarts and corrections ("Step 4. Step 4.", "No, delete that part"),
   which get cut, the wrong try only; lines he skipped or added; and words he said differently from the script. The captions
   follow what he really said (never the script over his voice), except clear Whisper mishearings. Give him the list of
   misreads that stayed in, and of caption words that were guesses. Also cut long pauses (not the "🎬 DO" moments).
6. **Chapter labels on screen, every video** (Akshaj said so, Dec 2026: "it should say which parts it is at… just like the
   Space Station Tracker video, do this for all the videos"). When a new step or part starts ("Step 3: Evolution", "Part 2"),
   show a label in the top-right corner for about 5 s: a dark rounded box with a cyan border, a small cyan line ("STEP 3" /
   "PART 2") and the section name in big white bold capitals, exactly like the ISS tracker video. Also label the recap.
   `make_labels.py` draws them and `assemble.sh` puts them on (`labels.json`, times in the source recording).
7. **Check, then deliver:** `check_sync.py` must say OK, and the first and last words must be there (transcribe the output's
   first and last minute). Then send the MP4 (H.264, AAC), the `.srt`, and a list of what was cut. The Drive connector can't
   upload files this big, so send them in the chat. Never change the original in Drive.
The scripts are in `tools/video/` (see its README). **For recordings on his PC, follow the `edit-video` skill**
(`.claude/skills/edit-video/SKILL.md`, also installed on his PC): the full step-by-step used for the PlaneSim video.

## How Akshaj backs up videos (his computer: `E:\Akshaj\Akshaj Robotics Channel`)
Mapped Dec 2026 by a read-only look at the folder. Match this whenever you deliver a finished video, Short, thumbnail or info doc.
- **One folder per video, named by topic. No dates in names.**
  - Robotics Decoded: `ROBOTICS DECODED - Series\Episode N - Title\` (no leading zero, plain hyphen: "Episode 9 - How Does AI Actually Learn").
    Episodes 11–19 already have their Info doc and thumbnail there and only need `Video.mp4`.
  - Question of the Week: `Question Of The Weeks Youtube Shorts Info\Week N Info - Youtube Shorts\`
  - AI Shorts: `AI Youtube Shorts Series\Title - Youtube Shorts\`
  - Builds and other videos: their own top-level folder, named by topic. A project with a video and a Short gets one project
    folder with `Youtube Video Info` and `Youtube Shorts Info` subfolders.
  - Unfinished work: the folder name ends in ` - Upcoming Video - In Progress`.
- **Exact file names** (never "edited"/"final" names):
  - Long video: `Video.mp4`, `Video Info.docx` (title, description, script, tags, pinned comment), `Video Thumbnail.png`
  - Short: `Youtube Short.mp4`, `Youtube Shorts Info.docx`, `Youtube Shorts Thumbnail.png` (Question of the Week may add a square post image)
  - Captions (Akshaj asked, Dec 28 2026): save the final `.srt` in the video's folder as `Video Captions.srt` (long video) or
    `Youtube Short Captions.srt` (Short), every time. These are text files, so they can be written straight into the folder.
- Raw `.webm` recordings (and older `.srt` copies) live in Downloads, and Clipchamp projects in `OneDrive\Videos\Clipchamp`, not here.
- Never overwrite or delete an existing file without asking. Don't leave videos loose in the main folder.
- **Ignore** `Project Folder - Photos` and any `DSC_####` photos (.JPG/.NEF): never sort, rename, move, copy or delete them.
- Since Dec 23 this cloud session can attach to that folder through Remote Control (computer "Akshaj"; approve each command there).
  It can only write *text* files there. For pictures, Word files or videos: send a zip in the chat for Akshaj to extract into `E:\Akshaj`,
  or (only if he says yes each time) the temporary Drive link: upload, share "anyone with the link", `curl.exe` into the folder,
  check SHA-256, then set `downloadRestriction.restrictedReader` and trash the copies. **Trashing alone does NOT turn the link off**,
  and the view page stays open until Akshaj clicks "Delete forever" in Drive's Trash, so tell him to do that.
- There is no separate full backup: the folder is the only organized copy, and the Downloads copies are on the same drive.
  The Google Drive folder "Akshaj Robotics & IoT – YouTube Backup" only holds the Ep. 1 script.

## Shorts Akshaj records on his phone (WhatsApp videos, Dec 2026)
- Filming order he follows: Birthday → Students → Coding → Robots → Prompts → Can't Do. After each recording he sends,
  close that Short's `Youtube Shorts Info.docx` in Word on his PC and open the next one (Word COM: `$d.Close([ref]0)`, then `Start-Process`).
  The "Short N" labels inside the docs are the old package order, not the filming order.
- WhatsApp audio is very quiet (about -40 LUFS): find pauses from the RMS level (noise floor + 18 dB), not `silencedetect -40dB`,
  and never trim where Whisper has a word. `check_sync.py` now scales both tracks, so quiet recordings are checked too.
- Edit each one with `shorts/top5/compose.py` (cards from `short.html` modes, `make_cards.sh` with VERTICAL=1), then a thumbnail
  from a frame of the recording (rembg `u2net_human_seg`; erase the black chair behind him by hand).
- He wants every finished video uploaded to YouTube (private until he says) and saved in its folder on his PC.
  The YouTube API quota (shared through Composio) has been exhausted since Dec 22, so give him the paste-ready fields instead.
