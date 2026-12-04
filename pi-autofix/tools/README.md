# How the demo on this page was recorded

The "Try it" demo replays jobs recorded from the real [Pi AutoFix](https://github.com/akshajtripathi24-ui/pi-autofix) `server.py`.
Only the AI's answers were written in advance (`scenarios.py`), because there's no AI model on a web page.
Everything else (the job loop, the sandbox runs, the test output, the planted bugs, the scores and the lessons) is what the real code did.

| File | What it does |
|---|---|
| `scenarios.py` | The pre-written AI answers for the five runs |
| `gen.py` | Runs `server.run_job()` for each run with those answers, plus the six sandbox attacks, and saves `runs.json` |
| `lab.py` | For the test strength lab: plants `server.py`'s 15 bugs in three programs and records which tests catch each one (`lab.json`) |
| `pack.py` | Turns `runs.json` and `lab.json` into `../runs.js` and `../lab.js` for the page |
| `parity_py.py`, `parity_js.js` | Check `../fakepi.js` gives the same answers as `server.py` for settings and lessons (58 of 58) |

To record again, on Linux with a clone of pi-autofix, as root (it needs the sandbox user, like `setup-sandbox.sh` makes):

```bash
useradd --system --no-create-home --shell /usr/sbin/nologin autofix
useradd --create-home pi && echo secret > /home/pi/secret.txt && echo notes > /home/pi/notes.txt && chown pi:pi /home/pi/*.txt && chmod 700 /home/pi
python3 gen.py /path/to/pi-autofix runs.json
python3 lab.py /path/to/pi-autofix lab.json
python3 pack.py ..
python3 parity_py.py runs.json /path/to/pi-autofix py.json && node parity_js.js runs.json py.json
```
