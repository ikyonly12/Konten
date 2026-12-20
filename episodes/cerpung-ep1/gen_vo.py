import os, time
import torch
torch.set_num_threads(2)
from pocket_tts import TTSModel
import scipy.io.wavfile

# (id, speaker, voice, text-for-tts)
LINES = [
 ("01","THEO","marius","My shadow quit this morning!"),
 ("02","THEO","marius","It left me a note. Stop stepping on me!"),
 ("03","MRS_ALVAREZ","alba","Theo, honey, shadows don't quit."),
 ("04","THEO","marius","Then why is yours waving at me?!"),
 ("05","THEO","marius","Pip! Wait for me! I'm sorry!"),
 ("06","PIP","javert","You said, stop following me!"),
 ("07","THEO","marius","The other kids laughed when I fell."),
 ("08","PIP","javert","I tripped too. Every single day."),
 ("09","THEO","marius","I didn't know it hurt you."),
 ("10","PIP","javert","Shadows feel everything. We just can't cry."),
 ("11","THEO","marius","Walk with me. Side by side."),
 ("12","PIP","javert","Beside you?"),
 ("13","THEO","marius","Beside me. Forever."),
 ("14","PIP","javert","Fine. But on Fridays, I lead!"),
]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio-lines")
os.makedirs(out, exist_ok=True)
t0=time.time(); model = TTSModel.load_model(); print(f"load {time.time()-t0:.1f}s sr={model.sample_rate}", flush=True)
states={}
for lid, spk, voice, text in LINES:
    if voice not in states: states[voice]=model.get_state_for_audio_prompt(voice)
    audio = model.generate_audio(states[voice], text)
    dur=len(audio)/model.sample_rate
    scipy.io.wavfile.write(f"{out}/{lid}-{spk.lower()}.wav", model.sample_rate, audio.numpy())
    print(f"{lid} {spk} [{voice}] {dur:.2f}s  {text}", flush=True)
