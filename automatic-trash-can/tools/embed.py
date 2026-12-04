"""Copies the three .ino files into ../programs.js, so the page shows exactly the code you download.
Run after changing a sketch: python3 embed.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
names = {"original": "automatic_trash_can_original", "fixed": "automatic_trash_can", "upgrade": "automatic_trash_can_upgrade"}
src = {k: open(os.path.join(HERE, "..", "code", v, v + ".ino")).read() for k, v in names.items()}
with open(os.path.join(HERE, "..", "programs.js"), "w") as f:
    f.write("// Made by tools/embed.py from the .ino files in code/. Don't edit by hand.\n")
    f.write("window.TRASH_CODE = " + json.dumps(src, indent=1, ensure_ascii=False) + ";\n")
print("wrote programs.js:", {k: v.count("\n") for k, v in src.items()}, "lines")
