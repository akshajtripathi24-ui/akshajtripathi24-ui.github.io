#!/bin/sh
# Joins the source parts into one self-contained page: ../index.html
cd "$(dirname "$0")"
python3 - <<'PY'
import time
parts=['a-core.js','b-levels.js','b-world.js','c-models.js','b2-buses.js','d-traffic.js','d2-peds.js','e-bus.js','f-ui.js','h-extras.js','h1-more.js','h2-v5.js','h3-v51.js','h4-v52.js','h5-v53.js','h6-v54.js','h0-news.js','g-main.js']
import re
ver=re.search(r"const VERSION='([^']+)'",open('h0-news.js').read()).group(1)
js='\n'.join(open(p).read() for p in parts)
js="function rrMain(){if(!window.THREE){document.getElementById('loadp').textContent='The 3D engine could not load. Check your connection and reload.';return}\n"+js+"\n}\n// let the loading screen paint before the city is built\nrequestAnimationFrame(function(){setTimeout(rrMain,30)});"
html=open('shell.html').read().replace('<!--SCRIPT-->',js).replace('<!--BUILD-->',time.strftime('%Y%m%d%H%M%S')).replace('<!--VERSION-->',ver)
open('../index.html','w').write(html)
print('built', len(html), 'bytes')
PY
