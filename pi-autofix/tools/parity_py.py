"""Parity check, Python side: run the real server.py's settings and lessons code.

    python3 parity_py.py runs.json /path/to/pi-autofix py.json
"""
import json, os, sys, tempfile
sys.path.insert(0, sys.argv[2])
import server as S
tmp = tempfile.mkdtemp()
S.CONFIG_FILE = os.path.join(tmp, "config.json"); S.LESSONS_FILE = os.path.join(tmp, "lessons.json")
S.JOBS_DIR = os.path.join(tmp, "jobs"); os.makedirs(S.JOBS_DIR)
runs = json.load(open(sys.argv[1]))
BASE = dict(S.DEFAULT_CONFIG, ollama_url="http://192.168.1.150:11434")
CONFIG_CASES = [
  {"ollama_url": "192.168.1.150:11434", "model": "qwen2.5-coder:3b", "max_attempts": "5", "min_strength": "70"},
  {"ollama_url": "http://pi.local"}, {"ollama_url": "https://x.y:8080/"}, {"ollama_url": "bad url!"}, {"ollama_url": ""},
  {"ollama_url": "  10.0.0.5  "}, {"ollama_url": None}, {"ollama_url": 12345}, {"model": "   "}, {"model": None},
  {"max_attempts": "0"}, {"max_attempts": "11"}, {"max_attempts": "abc"}, {"max_attempts": "5.5"}, {"max_attempts": 7},
  {"max_attempts": 7.9}, {"max_attempts": None}, {"max_attempts": True}, {"max_attempts": " 3 "}, {"max_attempts": "1_0"},
  {"max_attempts": "_1"}, {"max_attempts": "+4"}, {"max_attempts": []},
  {"min_strength": "-1"}, {"min_strength": "101"}, {"min_strength": ""}, {"min_strength": " 80 "}, {"min_strength": 0}, {},
]
out = {"config": []}
for body in CONFIG_CASES:
    S.config.clear(); S.config.update(BASE)
    try:
        code, res = S.api_config(body)
    except Exception as e:
        code, res = "exception", type(e).__name__
    out["config"].append(json.loads(json.dumps([code, res])))

# lessons: the recorded jobs in order, from nothing
S.config.clear(); S.config.update(BASE); S.lessons.clear()
seq = []
for s in runs["scenarios"]:
    used = S.lessons_to_use()
    job = json.loads(json.dumps(s["job"])); job["lessons_used"] = used
    learned = S.learn_from(job)
    seq.append({"used": used, "learned": learned, "api": S.api_lessons()})
strip = lambda d: {k: {a: b for a, b in v.items() if a != "last"} for k, v in d.items()}
out["lessons_seq"] = seq
out["lessons_final"] = strip(S.lessons)
for item in out["lessons_seq"]:
    for x in item["api"]["lessons"]: x.pop("last", None)
posts = []
for body in [{"action": "enable", "enabled": False}, {"action": "enable", "enabled": True}, {"action": "forget", "kind": "math"},
             {"action": "forget", "kind": "nope"}, {"action": "huh"}, {"action": "forget_all"}]:
    code, res = S.api_lessons_post(body)
    for x in res.get("lessons", []): x.pop("last", None)
    posts.append(json.loads(json.dumps([code, res])))
out["lessons_posts"] = posts
S.config.clear(); S.config.update(BASE)
starts = []
for body in [{"mode": "x"}, {"mode": "build", "task": "abc"}, {"mode": "build", "task": "    hi    "}, {"mode": "fix", "code": "   "},
             {"mode": "fix"}, {"mode": None}]:
    starts.append(list(S.api_start(body)) if not (body.get("mode") in ("build", "fix") and (body.get("task", "").strip().__len__() >= 5 or body.get("code", "").strip())) else "would start")
out["starts"] = starts
json.dump(out, open(sys.argv[3], "w"), indent=1, ensure_ascii=False)
print("python side:", len(out["config"]), "config cases,", len(seq), "lesson steps,", len(posts), "lesson posts,", len(starts), "start checks")
