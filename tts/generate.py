"""Synthesize voice lines with Kokoro (kokoro-onnx).

stdin: JSON {"speed": float, "outDir": str, "lines": [{"id","say","voice"}]}
stdout: JSON {id: {"seconds": float}}
Leading/trailing silence is trimmed so beats can be sized from real speech.
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
req = json.load(sys.stdin)
k = Kokoro(os.path.join(HERE, "models/kokoro-v1.0.int8.onnx"), os.path.join(HERE, "models/voices-v1.0.bin"))
if req.get("list"):
    print(json.dumps(sorted(k.get_voices())))
    sys.exit(0)

os.makedirs(req["outDir"], exist_ok=True)
result = {}
for line in req["lines"]:
    samples, sr = k.create(line["say"], voice=line["voice"], speed=req["speed"], lang="en-us")
    loud = np.where(np.abs(samples) > 0.015)[0]
    pad = int(0.04 * sr)
    a = max(0, loud[0] - pad) if len(loud) else 0
    b = min(len(samples), loud[-1] + pad) if len(loud) else len(samples)
    clip = samples[a:b]
    # 10 ms fades to avoid clicks
    f = int(0.01 * sr)
    clip[:f] *= np.linspace(0, 1, f)
    clip[-f:] *= np.linspace(1, 0, f)
    sf.write(os.path.join(req["outDir"], f"{line['id']}.wav"), clip, sr)
    result[line["id"]] = {"seconds": round(len(clip) / sr, 3)}
    print(f"  {line['id']:9} {line['voice']:9} {len(clip)/sr:5.2f}s  {line['say']}", file=sys.stderr)
print(json.dumps(result))
