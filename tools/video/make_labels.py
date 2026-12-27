"""make_labels.py: draws the on-screen chapter labels ("STEP 3 / EVOLUTION") as transparent 1920x1080 PNGs.

Reads labels.json in the episode folder, a list like
  [{"kicker": "STEP 1", "title": "How do you teach without teaching?", "at": 95.2, "dur": 5}, ...]
where "at" is the time in the SOURCE recording (cfr.mkv) when that part starts. Writes labels/l01.png, l02.png, ...
assemble.sh then puts each one on screen for "dur" seconds (default 5), with a short fade, in the top-right corner.
The look and size match the Space Station Tracker video (about 650 x 135 px, top right): a dark rounded box with a cyan border, a small cyan kicker line,
and the title in big white bold capitals.
"""
import html, json, os, subprocess

L = json.load(open("labels.json"))
os.makedirs("labels", exist_ok=True)
page = """<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:1920px;height:1080px;background:transparent;font-family:Inter,'Inter Display',Arial,sans-serif}
.box{position:absolute;top:38px;right:49px;max-width:600px;padding:16px 26px 18px;border:3px solid #38bdf8;border-radius:16px;
  background:rgba(8,15,30,.94);box-shadow:0 4px 14px rgba(0,0,0,.35)}
.k{color:#38bdf8;font-weight:800;font-size:24px;letter-spacing:1px;line-height:1.15}
.t{color:#fff;font-weight:900;font-size:44px;line-height:1.08;text-transform:uppercase;margin-top:2px}
</style></head><body>%s</body></html>"""
items = []
for i, l in enumerate(L, 1):
    body = '<div class="box"><div class="k">%s</div><div class="t">%s</div></div>' % (html.escape(l["kicker"]), html.escape(l["title"]))
    p = os.path.abspath("labels/l%02d.html" % i)
    open(p, "w").write(page % body)
    items.append((p, os.path.abspath("labels/l%02d.png" % i)))
js = """const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1920,height:1080}});const items=%s;
for(const [h,o] of items){await p.goto('file://'+h);await p.waitForTimeout(150);await p.screenshot({path:o,omitBackground:true});}
await b.close();})();""" % json.dumps(items)
subprocess.run(["node", "-e", js], check=True)
print(len(items), "labels drawn")
