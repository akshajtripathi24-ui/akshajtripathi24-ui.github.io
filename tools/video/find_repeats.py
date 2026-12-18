"""Finds restarts that the careful Whisper model (large-v3) quietly smooths over: transcribe the EDITED video with
medium.en (python transcribe.py out16k.wav out_words.json medium.en), then run: python find_repeats.py out_words.json
It lists a phrase said twice within a few words ("nobody knows the future, nobody knows the future for sure").
Not every hit is a mistake (people repeat things on purpose), so listen to the 10 s around each one and test the cut."""
import json, re, sys
W = [(re.sub(r"[^a-z0-9']", "", w["w"].lower()), w["s"]) for s in json.load(open(sys.argv[1])) for w in s["words"]]
W = [w for w in W if w[0]]
last = -99
for i in range(len(W) - 3):
    g = [x[0] for x in W[i:i + 3]]
    for j in range(i + 3, min(i + 14, len(W) - 3)):
        if [x[0] for x in W[j:j + 3]] == g and W[i][1] - last > 5:
            print("%6.1f s: %s" % (W[i][1], " ".join(x[0] for x in W[i:j + 4])))
            last = W[i][1]; break
