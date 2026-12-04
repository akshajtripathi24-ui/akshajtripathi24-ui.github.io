# 🗑️ Automatic Trash Can: a copy of the code for the project page

**The code's home is its own repo: [akshajtripathi24-ui/automatic-trash-can](https://github.com/akshajtripathi24-ui/automatic-trash-can).** Get it, build it and read the full build log there.

This folder is a copy that the [project page](https://akshajtripathi24-ui.github.io/automatic-trash-can/) uses for its download buttons and its simulator:

| Folder | What it is |
|---|---|
| `automatic_trash_can/` | ✅ The fixed code: the lid starts closed. |
| `automatic_trash_can_original/` | Exactly the code from my video, with the line 18 bug. |
| `automatic_trash_can_upgrade/` | The lid stays open while your hand is there, and closes 5 s after it's gone. |

**When the code changes:** change it in the repo first, copy the `.ino` files here, then run `python3 ../tools/embed.py` so the page shows the same code, and the simulator check in [`../tools/README.md`](../tools/README.md).
