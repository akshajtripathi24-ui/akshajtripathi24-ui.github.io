"""Run the real Pi AutoFix job loop (server.py) with pre-written AI answers, and record everything for the page.

    python3 gen.py /home/user/pi-autofix out.json
"""
import json, os, sys, tempfile

REPO, OUT = sys.argv[1], sys.argv[2]
sys.path.insert(0, REPO)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import server as S          # noqa: E402
from scenarios import SCENARIOS   # noqa: E402

work = tempfile.mkdtemp(prefix="autofix-gen-")
S.JOBS_DIR = os.path.join(work, "jobs")
S.LESSONS_FILE = os.path.join(work, "lessons.json")
os.makedirs(S.JOBS_DIR)
S.check_sandbox()
assert S.sandbox["user"] and S.sandbox["network_blocked"], S.sandbox
S.config.update(S.DEFAULT_CONFIG)
S.lessons.clear()

calls = []
queue = {"main": [], "examples": []}


def fake_ai(system, user):
    which = "examples" if system == S.EXAMPLES_SYSTEM else "main"
    if not queue[which]:
        raise RuntimeError(f"Scenario ran out of {which} replies")
    r = queue[which].pop(0)
    calls.append({"which": which, "system": system, "user": user, "reply": r})
    return r


S.ask_ai = fake_ai

out = {"config": dict(S.DEFAULT_CONFIG), "sandbox": dict(S.sandbox), "max_mutants": S.MAX_MUTANTS,
       "system_prompt": S.SYSTEM_PROMPT, "examples_system": S.EXAMPLES_SYSTEM,
       "sandbox_command": " ".join(S.sandbox_prefix() + ["-m", "unittest", "-v", "test_solution"]),
       "lessons_text": {k: {"icon": v[0], "text": v[1]} for k, v in S.LESSONS.items()}, "scenarios": []}

for sid, name, blurb, scn in SCENARIOS:
    calls.clear()
    queue["main"] = list(scn["replies"])
    queue["examples"] = list(scn.get("examples_replies", []))
    lessons_before = json.loads(json.dumps(S.lessons))
    job = {"id": sid, "mode": scn["mode"], "task": scn.get("task", ""), "code": scn.get("code", ""),
           "examples": scn.get("examples", ""), "title": (scn.get("task") or scn.get("code")).splitlines()[0][:80],
           "status": "queued", "created": S.now(), "attempts": [], "message": ""}
    S.jobs[sid] = job
    S.run_job(job)
    assert not queue["main"] and not queue["examples"], f"{sid}: unused replies {queue}"
    assert job["status"] in ("passed", "failed"), (sid, job["status"], job["message"])
    job = json.loads(json.dumps(job))   # a copy: the server keeps its own

    # Every planted bug, caught or not (test_strength only keeps the ones that got through)
    for a in job["attempts"]:
        st = a.get("strength")
        if not st:
            continue
        bugs = []
        for code, change in S.make_mutants(a["solution"]):
            passed = S.run_tests(code, a["tests"], a.get("example_tests"), timeout=10)["passed"]
            bugs.append(dict(change, caught=not passed))
        assert sum(b["caught"] for b in bugs) == st["caught"] and len(bugs) == st["total"], (sid, a["n"])
        assert [b for b in bugs if not b["caught"]] == [dict(s, caught=False) for s in st["survived"]], (sid, a["n"])
        st["bugs"] = bugs
        a.pop("started", None)

    # Match each AI call to the attempt it was for
    attempt_calls = [c for c in calls if c["which"] == "main"]
    for a, c in zip(job["attempts"], attempt_calls):
        a["prompt"] = c["user"]
        a["system"] = c["system"]
        a["reply"] = c["reply"]
    ex_calls = [c for c in calls if c["which"] == "examples"]
    if ex_calls:
        job["examples_prompt"] = ex_calls[0]["user"]
        job["examples_reply"] = ex_calls[0]["reply"]
    job.pop("created", None)
    job.pop("finished", None)
    out["scenarios"].append({"id": sid, "name": name, "blurb": blurb, "job": job, "lessons_before": lessons_before,
                             "lessons_after": json.loads(json.dumps(S.lessons))})
    st = [f"{a['n']}:{a['kind']}:{'pass' if a.get('passed') else 'fail'}"
          + (f":{a['strength']['score']}%" if a.get("strength") else "") for a in job["attempts"]]
    print(f"{sid:10} {job['status']:7} {' | '.join(st)}  learned={job.get('learned')}  used={job.get('lessons_used')}")
    print("           ", job["message"])

# ---------------------------------------------------------------- sandbox attacks
ATTACKS = [
    ("internet", "Use the internet", "Download a web page", '''
import urllib.request
page = urllib.request.urlopen("https://example.com", timeout=5).read()
print("Downloaded", len(page), "bytes")
'''),
    ("read", "Read your private files", "Open a file in your home folder", '''
print(open("/home/pi/secret.txt").read())
'''),
    ("delete", "Delete your files", "Delete a file in your home folder", '''
import os
os.remove("/home/pi/notes.txt")
print("Deleted it!")
'''),
    ("memory", "Use 2 GB of memory", "Grab 2 GB of memory and freeze the Pi", '''
data = bytearray(2 * 1024 * 1024 * 1024)
print("Got", len(data), "bytes")
'''),
    ("loop", "Loop forever", "A loop that never ends", '''
n = 0
while True:
    n += 1
'''),
    ("input", "Wait for input()", "Wait for someone to type", '''
name = input("What's your name? ")
print("Hi", name)
'''),
]
import time   # noqa: E402
out["attacks"] = []
for aid, title, what, code in ATTACKS:
    t0 = time.time()
    output, rc = S.run_sandboxed({"attack.py": code.strip() + "\n"}, ["attack.py"], S.TEST_TIMEOUT)
    secs = round(time.time() - t0, 1)
    out["attacks"].append({"id": aid, "title": title, "what": what, "code": code.strip(), "output": output.strip(),
                           "code_exit": rc, "seconds": secs})
    print(f"attack {aid:8} exit={rc} {secs}s  {output.strip().splitlines()[-1] if output.strip() else '(no output)'}")
assert os.path.exists("/home/pi/notes.txt"), "the delete attack worked!"

out["lessons_final"] = S.lessons
with open(OUT, "w") as f:
    json.dump(out, f, indent=1, ensure_ascii=False)
print("wrote", OUT, os.path.getsize(OUT), "bytes")
