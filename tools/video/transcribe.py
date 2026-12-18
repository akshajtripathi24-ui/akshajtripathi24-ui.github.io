import json, sys
from faster_whisper import WhisperModel
m = WhisperModel(sys.argv[3] if len(sys.argv) > 3 else "small.en", device="cpu", compute_type="int8", cpu_threads=4)
import wave, numpy as np
w = wave.open(sys.argv[1]); audio = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0
segs, info = m.transcribe(audio, word_timestamps=True, vad_filter=False, beam_size=5, condition_on_previous_text=False, initial_prompt=sys.argv[4] if len(sys.argv) > 4 else None)
out = []
for s in segs:
    out.append({"start": s.start, "end": s.end, "text": s.text, "words": [{"w": w.word, "s": w.start, "e": w.end, "p": w.probability} for w in s.words]})
    print("%7.1f %s" % (s.start, s.text), flush=True)
json.dump(out, open(sys.argv[2], "w"))
