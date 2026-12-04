"""Draws the page's three diagrams into ../images/:
wiring.svg (every wire), how-it-works.svg (the loop) and sound.svg (how the sensor measures).
Run: python3 diagrams.py"""
import os
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "images")
MONO = "JetBrains Mono, ui-monospace, Menlo, Consolas, monospace"
DISP = "Orbitron, JetBrains Mono, ui-monospace, monospace"
BG, GRID, TEXT, MUTED, ACCENT = "#050d1a", "#0c1a2e", "#dbe8f5", "#8aa3bd", "#22d3ee"


def t(x, y, s, size=14, fill=TEXT, anchor="start", weight=500, family=MONO, extra=""):
    return (f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" font-weight="{weight}" '
            f'fill="{fill}" text-anchor="{anchor}"{extra}>{escape(s)}</text>')


def frame(w, h, title, desc, body, defs=""):
    grid = "".join(f'<line x1="{x}" y1="0" x2="{x}" y2="{h}" stroke="{GRID}"/>' for x in range(0, w + 1, 40))
    grid += "".join(f'<line x1="0" y1="{y}" x2="{w}" y2="{y}" stroke="{GRID}"/>' for y in range(0, h + 1, 40))
    return (f'<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" '
            f'viewBox="0 0 {w} {h}" role="img"><title>{escape(title)}</title><desc>{escape(desc)}</desc>'
            f'<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
            f'<path d="M0 0 L10 5 L0 10 z" fill="#94a3b8"/></marker>{defs}</defs>'
            f'<rect width="{w}" height="{h}" fill="{BG}"/>{grid}{body}</svg>\n')


def save(name, svg):
    with open(os.path.join(OUT, name), "w") as f:
        f.write(svg)
    print("wrote", name, len(svg), "bytes")


# ---------------------------------------------------------------- wiring
def wiring():
    W, H = 960, 560
    b = []
    # breadboard power rails
    b.append('<rect x="40" y="470" width="880" height="70" rx="8" fill="#d9d4c7" stroke="#a8a294"/>')
    b.append('<line x1="56" y1="487" x2="904" y2="487" stroke="#dc2626" stroke-width="3"/>')
    b.append('<line x1="56" y1="523" x2="904" y2="523" stroke="#2563eb" stroke-width="3"/>')
    for x in range(70, 900, 15):
        for y in (496, 514):
            b.append(f'<rect x="{x - 2.5}" y="{y - 2.5}" width="5" height="5" rx="1" fill="#6b675e"/>')
    b.append(t(52, 501, "+", 16, "#dc2626", "middle", 800))
    b.append(t(52, 519, "−", 16, "#2563eb", "middle", 800))
    b.append(t(908, 501, "5V", 11, "#7f1d1d", "end", 700))
    b.append(t(908, 519, "GND", 11, "#1e3a8a", "end", 700))
    b.append(t(480, 556, "BREADBOARD POWER RAILS: everything shares 5V (+) and GND (−)", 11, MUTED, "middle", 600))

    # HC-SR04
    b.append('<rect x="60" y="34" width="220" height="96" rx="6" fill="#1d4ed8" stroke="#93c5fd" stroke-width="1.5"/>')
    for cx, lab in ((122, "T"), (218, "R")):
        b.append(f'<circle cx="{cx}" cy="76" r="33" fill="#cbd5e1" stroke="#64748b" stroke-width="3"/>')
        b.append(f'<circle cx="{cx}" cy="76" r="22" fill="#94a3b8"/>')
        b.append(t(cx, 81, lab, 14, "#0f172a", "middle", 800))
    b.append(t(170, 30, "HC-SR04 ULTRASONIC SENSOR", 12, "#93c5fd", "middle", 700))
    hc = {"VCC": 126, "Trig": 152, "Echo": 178, "GND": 204}
    for name, x in hc.items():
        b.append(f'<rect x="{x - 4}" y="118" width="8" height="16" fill="#e5e7eb"/>')
        b.append(t(x, 115, name, 9, "#e0ecff", "middle", 700))

    # servo
    b.append('<rect x="720" y="56" width="180" height="64" rx="6" fill="#2563eb" stroke="#93c5fd" stroke-width="1.5"/>')
    b.append('<rect x="700" y="74" width="220" height="10" rx="3" fill="#1d4ed8" stroke="#93c5fd"/>')
    b.append('<circle cx="860" cy="56" r="14" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>')
    b.append('<rect x="830" y="50" width="60" height="12" rx="6" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>')
    b.append(t(790, 108, "SERVO", 13, "#e0ecff", "middle", 800))
    b.append(t(810, 34, "SERVO MOTOR (like an SG90)", 12, "#93c5fd", "middle", 700))

    # Arduino Uno
    ux, uy, uw, uh = 330, 180, 370, 240
    b.append(f'<rect x="{ux}" y="{uy}" width="{uw}" height="{uh}" rx="12" fill="#0e7490" stroke="#67e8f9" stroke-width="1.5"/>')
    b.append(f'<rect x="{ux - 22}" y="{uy + 26}" width="62" height="46" rx="4" fill="#cbd5e1" stroke="#64748b"/>')
    b.append(t(ux + 10, uy + 90, "USB", 10, "#cffafe", "start", 700))
    b.append(f'<rect x="{ux - 14}" y="{uy + 160}" width="46" height="50" rx="5" fill="#111827" stroke="#374151"/>')
    b.append(f'<rect x="{ux + 150}" y="{uy + 96}" width="120" height="44" rx="4" fill="#111827"/>')
    b.append(t(ux + 210, uy + 123, "ATmega328P", 10, "#9ca3af", "middle", 600))
    b.append(t(ux + 210, uy + 175, "ARDUINO UNO", 20, "#ecfeff", "middle", 800, DISP))
    digital = ["SCL", "SDA", "AREF", "GND", "13", "12", "~11", "~10", "~9", "8"] + [None] + ["7", "~6", "~5", "4", "~3", "2", "TX1", "RX0"]
    pins = {}
    x = 420
    b.append(f'<rect x="{x - 8}" y="{uy + 4}" width="{13 * 10 + 4}" height="16" rx="2" fill="#111827"/>')
    b.append(f'<rect x="{x - 8 + 13 * 11}" y="{uy + 4}" width="{13 * 8 + 4}" height="16" rx="2" fill="#111827"/>')
    for name in digital:
        if name:
            on = name in ("~3", "~5", "~6")
            b.append(f'<rect x="{x - 3}" y="{uy + 9}" width="6" height="6" fill="{"#fde047" if on else "#4b5563"}"/>')
            b.append(t(x, uy + 26, name, 8.5 if not on else 10, "#fef9c3" if on else "#a5f3fc", "end", 700 if on else 500,
                       extra=f' transform="rotate(-90 {x} {uy + 26})" dx="0" dy="3"'))
            pins[name] = x
        x += 13
    power = ["IOREF", "RESET", "3.3V", "5V", "GND", "GND", "Vin"] + [None] + ["A0", "A1", "A2", "A3", "A4", "A5"]
    x = 445
    b.append(f'<rect x="{x - 8}" y="{uy + uh - 20}" width="{13 * 7 + 3}" height="16" rx="2" fill="#111827"/>')
    b.append(f'<rect x="{x - 8 + 13 * 8}" y="{uy + uh - 20}" width="{13 * 6 + 3}" height="16" rx="2" fill="#111827"/>')
    seen_gnd = False
    for name in power:
        if name:
            on = name == "5V" or (name == "GND" and not seen_gnd)
            if name == "GND":
                seen_gnd = True
            b.append(f'<rect x="{x - 3}" y="{uy + uh - 15}" width="6" height="6" fill="{"#fde047" if on else "#4b5563"}"/>')
            b.append(t(x, uy + uh - 24, name, 8.5 if not on else 10, "#fef9c3" if on else "#a5f3fc", "start", 700 if on else 500,
                       extra=f' transform="rotate(-90 {x} {uy + uh - 24})" dx="0" dy="3"'))
            pins["P" + name] = pins.get("P" + name, x)
        x += 13

    # wires: (id, colour, points, label, label position)
    top, bot = uy + 12, uy + uh - 12
    wires = [
        ("vcc", "#ef4444", [(126, 130), (126, 487)], "VCC → 5V", (134, 300)),
        ("trig", "#facc15", [(152, 130), (152, 150), (pins["~5"], 150), (pins["~5"], top)], "Trig → pin 5", (296, 168)),
        ("echo", "#22c55e", [(178, 130), (178, 140), (pins["~6"], 140), (pins["~6"], top)], "Echo → pin 6", (296, 133)),
        ("hgnd", "#9ca3af", [(204, 130), (204, 523)], "GND → GND", (212, 400)),
        ("sig", "#fb923c", [(770, 120), (770, 166), (pins["~3"], 166), (pins["~3"], top)], "orange → pin 3", (762, 158)),
        ("s5v", "#ef4444", [(790, 120), (790, 487)], "red → 5V", (782, 300)),
        ("sgnd", "#a16207", [(810, 120), (810, 523)], "brown → GND", (818, 400)),
        ("u5v", "#ef4444", [(pins["P5V"], bot), (pins["P5V"], 487)], "5V", (pins["P5V"] - 8, 456)),
        ("ugnd", "#9ca3af", [(pins["PGND"], bot), (pins["PGND"], 523)], "GND", (pins["PGND"] + 8, 456)),
    ]
    for wid, col, pts, lab, (lx, ly) in wires:
        d = "M" + " L".join(f"{px} {py}" for px, py in pts)
        anchor = "end" if wid in ("u5v", "sig", "s5v") else "start"
        b.append(f'<g class="w" data-w="{wid}"><path d="{d}" fill="none" stroke="#020617" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>'
                 f'<path class="core" d="{d}" fill="none" stroke="{col}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'
                 f'<circle cx="{pts[0][0]}" cy="{pts[0][1]}" r="4" fill="{col}" stroke="#020617" stroke-width="1.5"/>'
                 f'<circle cx="{pts[-1][0]}" cy="{pts[-1][1]}" r="4" fill="{col}" stroke="#020617" stroke-width="1.5"/>'
                 f'<rect x="{lx - (len(lab) * 7.2 + 8 if anchor == "end" else 2)}" y="{ly - 13}" width="{len(lab) * 7.2 + 10}" height="18" rx="4" fill="#020617" opacity=".82"/>'
                 + t(lx + (-4 if anchor == "end" else 3), ly, lab, 12, col if col not in ("#9ca3af", "#a16207") else "#e5e7eb", anchor, 700) + "</g>")
    desc = ("HC-SR04: VCC to 5V, Trig to pin 5, Echo to pin 6, GND to GND. Servo: orange signal wire to pin 3, red to 5V, "
            "brown to GND. The Uno's 5V and GND go to the breadboard's + and − rails, which everything shares.")
    save("wiring.svg", frame(W, H, "Automatic Trash Can wiring", desc, "".join(b)))


# ---------------------------------------------------------------- how it works (the loop)
def box(x, y, w, h, col, title, code, lines, warn=None):
    s = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="12" fill="#081629" stroke="{col}" stroke-width="2"/>',
         t(x + 16, y + 28, title, 15, col, "start", 800, DISP)]
    yy = y + 52
    if code:
        s.append(f'<rect x="{x + 12}" y="{yy - 15}" width="{w - 24}" height="22" rx="5" fill="#020814" stroke="#123049"/>')
        s.append(t(x + 20, yy, code, 13, "#c8f2fb", "start", 600))
        yy += 26
    for ln in lines:
        s.append(t(x + 16, yy, ln, 13, MUTED))
        yy += 19
    if warn:
        s.append(t(x + 16, yy + 2, warn, 12.5, "#fbbf24", "start", 700))
    return "".join(s)


def arrow(pts, label=None, lpos=None, head=True, col="#94a3b8"):
    d = "M" + " L".join(f"{x} {y}" for x, y in pts)
    s = f'<path d="{d}" fill="none" stroke="{col}" stroke-width="2.5" stroke-linejoin="round"{" marker-end=\"url(#arr)\"" if head else ""}/>'
    if label:
        s += t(lpos[0], lpos[1], label, 13, "#e2e8f0", "middle", 800)
    return s


def how():
    W, H = 1200, 680
    b = [t(40, 44, "WHAT THE ARDUINO DOES, OVER AND OVER", 14, ACCENT, "start", 700)]
    b.append(box(40, 80, 240, 170, "#818cf8", "1 · POWER ON", "setup()", ["Trig = output, Echo = input", "servo on pin 3", "lid to 0°: closed"],
                 "⚠ the original says 150°"))
    b.append(box(340, 80, 250, 170, ACCENT, "2 · MEASURE", "getDistance()", ["a 10 µs ping on Trig (pin 5)", "time the echo on Echo (pin 6)", "cm = µs × 0.034 ÷ 2"]))
    # decision diamond
    cx, cy, hw, hh = 790, 165, 140, 85
    b.append(f'<path d="M{cx - hw} {cy} L{cx} {cy - hh} L{cx + hw} {cy} L{cx} {cy + hh} Z" fill="#1a1405" stroke="#fbbf24" stroke-width="2"/>')
    b.append(t(cx, cy - 18, "3 · A HAND?", 15, "#fbbf24", "middle", 800, DISP))
    b.append(t(cx, cy + 6, "closer than 5 cm", 13, TEXT, "middle", 600))
    b.append(t(cx, cy + 27, "dist2 > 0 && dist2 < 5", 12, "#c8f2fb", "middle", 600))
    # yes column
    yx, yw, yh = 970, 200, 110
    ys = [36, 166, 296, 426]
    b.append(box(yx, ys[0], yw, yh, "#4ade80", "OPEN", "write(150)", ["lid opens to 150°"]))
    b.append(box(yx, ys[1], yw, yh, "#94a3b8", "WAIT 5 s", "delay(5000)", ["eyes closed: it can't", "see your hand now"]))
    b.append(box(yx, ys[2], yw, yh, "#fb7185", "CLOSE", "write(0)", ["even if your hand", "is still there"]))
    b.append(box(yx, ys[3], yw, yh, "#94a3b8", "PAUSE 1 s", "delay(1000)", ["then look again"]))
    b.append(box(690, 330, 200, 96, "#94a3b8", "STAY CLOSED", "write(0)", ["nothing close: 0°"]))
    b.append(box(340, 520, 250, 96, "#94a3b8", "4 · WAIT 0.1 s", "delay(100)", ["then back to 2"]))
    b.append(arrow([(280, 165), (338, 165)]))
    b.append(arrow([(590, 165), (cx - hw - 2, 165)]))
    b.append(arrow([(cx + hw, cy), (945, cy), (945, 91), (yx - 2, 91)], "YES", (918, cy - 12)))
    for a, c in zip(ys, ys[1:]):
        b.append(arrow([(yx + yw / 2, a + yh), (yx + yw / 2, c - 2)]))
    b.append(arrow([(cx, cy + hh), (cx, 328)], "NO", (cx + 22, cy + hh + 30)))
    b.append(arrow([(yx + yw / 2, ys[3] + yh), (yx + yw / 2, 568), (cx, 568)], head=False))
    b.append(f'<circle cx="{cx}" cy="568" r="5" fill="#94a3b8"/>')
    b.append(arrow([(cx, 426), (cx, 568), (592, 568)]))
    b.append(arrow([(465, 520), (465, 252)]))
    b.append(t(478, 400, "about 10 times a second", 13, MUTED, "start", 600))
    b.append(t(40, 660, "While it's waiting (delay), an Arduino does nothing else, so it can't see your hand.", 13.5, MUTED, "start", 500))
    desc = ("Power on: setup() sets the pins and closes the lid. Then, over and over: measure the distance; if a hand is closer than 5 cm, "
            "open to 150°, wait 5 s, close, pause 1 s; if not, stay closed. Wait 0.1 s and measure again.")
    save("how-it-works.svg", frame(W, H, "How the automatic trash can works", desc, "".join(b)))


# ---------------------------------------------------------------- sound
def sound():
    W, H = 1200, 600
    b = [t(40, 44, "HOW THE SENSOR MEASURES: A HAND 4 cm AWAY", 14, ACCENT, "start", 700)]
    # sensor front
    b.append('<rect x="40" y="80" width="250" height="120" rx="8" fill="#1d4ed8" stroke="#93c5fd" stroke-width="1.5"/>')
    for cx, lab, sub in ((105, "T", "sends"), (225, "R", "hears")):
        b.append(f'<circle cx="{cx}" cy="140" r="44" fill="#cbd5e1" stroke="#64748b" stroke-width="4"/>')
        b.append(f'<circle cx="{cx}" cy="140" r="30" fill="#94a3b8"/>')
        b.append(t(cx, 147, lab, 20, "#0f172a", "middle", 800))
        b.append(t(cx, 228, sub, 13, MUTED, "middle", 700))
    # waves out and back
    for i in range(6):
        x = 340 + i * 85
        b.append(f'<path d="M{x} 92 q 18 26 0 52" fill="none" stroke="{ACCENT}" stroke-width="3" opacity="{1 - i * .12:.2f}"/>')
        b.append(f'<path d="M{x + 30} 168 q -18 26 0 52" fill="none" stroke="#4ade80" stroke-width="3" opacity="{.4 + i * .12:.2f}"/>')
    b.append(arrow([(340, 80), (860, 80)], col=ACCENT))
    b.append(t(600, 70, "8 clicks of 40 kHz sound: too high for people to hear", 13, ACCENT, "middle", 700))
    b.append(arrow([(860, 240), (350, 240)], col="#4ade80"))
    b.append(t(600, 262, "the echo bounces back", 13, "#4ade80", "middle", 700))
    b.append(t(950, 182, "✋", 96, TEXT, "middle"))
    b.append(t(950, 228, "your hand", 13, MUTED, "middle", 700))
    # pin timeline
    b.append(t(40, 318, "WHAT THE ARDUINO SEES", 13, ACCENT, "start", 700))
    rows = [("Trig (pin 5)", 350), ("Echo (pin 6)", 420)]
    for lab, y in rows:
        b.append(t(40, y + 5, lab, 13, TEXT, "start", 700))
        b.append(f'<line x1="170" y1="{y + 18}" x2="1160" y2="{y + 18}" stroke="#123049"/>')
    hi, lo = 352, 386
    b.append(f'<path d="M170 {lo} L250 {lo} L250 {hi} L262 {hi} L262 {lo} L1160 {lo}" fill="none" stroke="#facc15" stroke-width="3"/>')
    b.append(t(256, 342, "10 µs ping", 12, "#facc15", "middle", 700))
    lo2, hi2 = 456, 422
    b.append(f'<path d="M170 {lo2} L420 {lo2} L420 {hi2} L886 {hi2} L886 {lo2} L1160 {lo2}" fill="#22c55e1f" stroke="#22c55e" stroke-width="3"/>')
    b.append(arrow([(424, 440), (882, 440)], col="#4ade80"))
    b.append(arrow([(882, 440), (424, 440)], col="#4ade80"))
    b.append(t(653, 434, "HIGH for 233 µs: there and back", 13, "#4ade80", "middle", 800))
    b.append(t(335, 413, "≈0.5 ms later", 11.5, MUTED, "middle", 600))
    b.append(t(1023, 413, "pulseIn() measures this", 12, MUTED, "middle", 600))
    # the math
    b.append('<rect x="40" y="488" width="1120" height="92" rx="12" fill="#04202b" stroke="#164e63"/>')
    b.append(t(64, 522, "233 µs × 0.034 cm per µs = 7.92 cm there and back   ÷ 2  =  3.96 cm   →   3 cm", 17, "#c8f2fb", "start", 700))
    b.append(t(64, 556, "0.034 cm per µs is the speed of sound (340 m/s). The Uno drops the decimals, so 3.96 becomes 3.", 13.5, MUTED, "start", 500))
    desc = ("The sensor's T speaker sends 8 clicks of 40 kHz sound. They bounce off your hand and R hears the echo. The Echo pin stays "
            "HIGH for the time there and back: 233 µs for 4 cm. 233 × 0.034 ÷ 2 = 3.96, and the Uno drops the decimals: 3 cm.")
    save("sound.svg", frame(W, H, "How the ultrasonic sensor measures", desc, "".join(b)))


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    wiring()
    how()
    sound()
