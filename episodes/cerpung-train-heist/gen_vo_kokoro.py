#!/usr/bin/env python3
"""Train VO part 2: Kokoro-82M VEX=am_onyx/am_fenrir, WREN=af_sky/af_bella, ELIAS=am_michael/am_fenrir.
MILO is Pocket marius (gen_vo_pocket.py). Run: tts-venv python."""
import json, os
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
HERE=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(HERE,"audio-phrases"); os.makedirs(OUT,exist_ok=True)
CAST={"VEX":{"am_onyx":0.7,"am_fenrir":0.3},"WREN":{"af_sky":0.6,"af_bella":0.4},
      "ELIAS":{"am_michael":0.7,"am_fenrir":0.3}}
KD=os.path.expanduser("~/workspace/tools/kokoro")
k=Kokoro(os.path.join(KD,"kokoro-v1.0.onnx"),os.path.join(KD,"voices-v1.0.bin"))
styles={}
for spk,blend in CAST.items():
    st=None
    for v,w in blend.items():
        part=k.get_voice_style(v)*w; st=part if st is None else st+part
    styles[spk]=st
spec=json.load(open(os.path.join(HERE,"lines.json")))
for rec in spec["lines"]:
    if rec["speaker"] not in CAST: continue
    for pi,(ctext,pause,hl,speed) in enumerate(rec["chunks"]):
        a,sr=k.create(ctext,voice=styles[rec["speaker"]],speed=speed,
                      lang="en-us",sentence_pause=0.14,clause_pause=0.06)
        fn=f"{rec['id']}-{rec['speaker'].lower()}-p{pi}.wav"
        sf.write(os.path.join(OUT,fn),np.clip(np.asarray(a),-1,1),sr,subtype="PCM_16")
        print(fn,f"{len(a)/sr:.2f}s",ctext,flush=True)
print("kokoro done")
