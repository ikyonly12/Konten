import os, json
import torch, numpy as np
torch.set_num_threads(4)
from pocket_tts import TTSModel
import scipy.io.wavfile

# Phrase-level generation: controlled emotional pauses between phrases
# (Theo/marius is intrinsically ~260wpm on short lines; Pip/javert drawls
# with long internal silences that mix.py caps). Caption words unchanged.
LINES = [
 ("01","THEO","marius",[("My shadow quit",0.50),("this morning!",0)]),
 ("02","THEO","marius",[("It left a note.",0.55),("Stop stepping on me!",0)]),
 ("03","MRS_ALVAREZ","alba",[("Theo, shadows don't quit.",0)]),
 ("04","THEO","marius",[("Why is yours waving?!",0)]),
 ("05","THEO","marius",[("Pip!",0.42),("Wait!",0.38),("I'm sorry!",0)]),
 ("06","PIP","javert",[("You said,",0.30),("stop following me!",0)]),
 ("07","THEO","marius",[("Kids laughed",0.50),("when I fell.",0)]),
 ("08","PIP","javert",[("I fell too.",0.42),("Every day.",0)]),
 ("09","THEO","marius",[("I didn't know... it hurt.",0)]),
 ("10","PIP","javert",[("Shadows feel everything.",0.50),("We can't cry.",0)]),
 ("11","THEO","marius",[("Walk beside me.",0.50),("Side by side.",0)]),
 ("12","PIP","javert",[("Beside you?",0)]),
 ("13","THEO","marius",[("Beside me.",0.55),("Forever.",0)]),
 ("14","PIP","javert",[("Fine.",0.45),("Fridays, I lead!",0)]),
]
out=os.path.expanduser("~/workspace/konten-cloud/repo/episodes/cerpung-ep1/audio-phrases-v2")
os.makedirs(out,exist_ok=True)
model=TTSModel.load_model(); print("sr",model.sample_rate,flush=True)
states={}; report={}
for lid,spk,voice,phrases in LINES:
    if voice not in states: states[voice]=model.get_state_for_audio_prompt(voice)
    report[lid]=[]
    for pi,(text,pause) in enumerate(phrases):
        takes=[]
        for k in range(3):
            a=model.generate_audio(states[voice],text).numpy().astype(np.float64)
            idx=np.where(np.abs(a)>0.015)[0]
            dur=(idx[-1]-idx[0])/model.sample_rate if len(idx) else 0
            takes.append((dur,k,a))
        # pick median-duration take (avoid outliers / EOS failures)
        takes.sort(key=lambda x:x[0]); dur,k,a=takes[1]
        fn=f"{lid}-{spk.lower()}-p{pi}.wav"
        scipy.io.wavfile.write(f"{out}/{fn}",model.sample_rate,a.astype(np.float32))
        report[lid].append({"file":fn,"text":text,"pause_after":pause,"speech_s":round(float(dur),3),
                            "takes_s":[round(float(t[0]),3) for t in takes],"chosen":k})
        print(lid,pi,f"{dur:.2f}s pause={pause}",text,flush=True)
json.dump(report,open(f"{out}/phrases.json","w"),indent=1)
