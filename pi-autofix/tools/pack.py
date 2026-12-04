"""Turn runs.json and lab.json into ../runs.js and ../lab.js.   python3 pack.py ..
"""
import json, sys
runs = json.load(open("runs.json")); lab = json.load(open("lab.json"))
for s in runs["scenarios"]:
    for a in s["job"]["attempts"]:
        a.pop("started", None)
head = "// Recorded by running the real Pi AutoFix server.py (job loop, sandbox, planted bugs, lessons).\n// Only the AI's answers were written in advance. Made with gen.py and lab.py.\n"
open(sys.argv[1] + "/runs.js", "w").write(head + "window.AUTOFIX_RUNS = " + json.dumps(runs, ensure_ascii=False, separators=(",", ":")) + ";\n")
open(sys.argv[1] + "/lab.js", "w").write(head + "window.AUTOFIX_LAB = " + json.dumps(lab, ensure_ascii=False, separators=(",", ":")) + ";\n")
