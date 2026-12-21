#!/usr/bin/env python3
"""Train VO part 1: Pocket TTS (Kyutai) ROSA=fantine, MILO=marius (ELIAS Kokoro: jean articulation failed verbatim).
ElevenLabs key unavailable this run (recorded). Run: tts-torch-venv python."""
import json, os
import numpy as np, soundfile as sf, torch
torch.set_num_threads(4)
from pocket_tts import TTSModel
HERE=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(HERE,"audio-phrases"); os.makedirs(OUT,exist_ok=True)
VOICE={"ROSA":"fantine","MILO":"marius"}
model=TTSModel.load_model(); print("pocket sr",model.sample_rate,flush=True)
states={s:model.get_state_for_audio_prompt(v) for s,v in VOICE.items()}
spec=json.load(open(os.path.join(HERE,"lines.json")))
for rec in spec["lines"]:
    if rec["speaker"] not in VOICE: continue
    for pi,(ctext,pause,hl,speed) in enumerate(rec["chunks"]):
        audio=model.generate_audio(states[rec["speaker"]],ctext)
        a=np.asarray(audio.numpy(),dtype=np.float64)
        fn=f"{rec['id']}-{rec['speaker'].lower()}-p{pi}.wav"
        sf.write(os.path.join(OUT,fn),np.clip(a,-1,1),model.sample_rate,subtype="PCM_16")
        print(fn,f"{len(a)/model.sample_rate:.2f}s",ctext,flush=True)
print("pocket done")
