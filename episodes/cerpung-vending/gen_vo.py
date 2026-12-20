#!/usr/bin/env python3
"""Cerpung 'The $1,000,000 Vending Machine' (48s) VO, Kokoro-82M.
Casting: MAYA af_heart .7+af_bella .3, BEN am_michael .7+am_fenrir .3,
CEO am_onyx .7+am_fenrir .3 (F0 measured in gate.py).
Hook paradox word 'penny' <1.5s, no greeting. Highlight chunk slower
+ pause before. Run: ~/workspace/tools/tts-venv/bin/python gen_vo.py"""
import json, os
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "audio-phrases"); os.makedirs(OUT, exist_ok=True)
KOKORO_DIR = os.path.expanduser("~/workspace/tools/kokoro")
SPEED_SCALE = 1.06; PAUSE_SCALE = 0.75

# id, speaker, window, text, highlights, gain class, chunks(text,pause,hl,speed)
LINES = [
 ("01","MAYA",(0.15,2.6),"One penny bought everything in this machine.",
  [("penny",0)],"hook",
  [("One",0.16,None,0.94),("penny bought everything in this machine.",0.0,"first",0.92)]),
 ("02","BEN",(2.85,4.95),"Even the forty-dollar headphones?",
  [("forty-dollar",0)],"excited",
  [("Even the",0.18,None,0.98),("forty-dollar headphones?",0.0,"first",0.92)]),
 ("03","MAYA",(5.25,7.25),"Even the headphones. Watch.",
  [("headphones",0)],"excited",
  [("Even the",0.16,None,0.98),("headphones. Watch.",0.0,"first",0.92)]),
 ("04","BEN",(7.5,9.35),"Why is everyone lining up?",
  [("lining",0)],"neutral",
  [("Why is everyone",0.18,None,0.98),("lining up?",0.0,"first",0.92)]),
 ("05","MAYA",(9.6,12.9),"One coin, one snack. Then accounting read the contract.",
  [("contract",0)],"neutral",
  [("One coin, one snack.",0.24,None,0.96),("Then accounting read the",0.18,None,0.98),
   ("contract.",0.0,"only",0.88)]),
 ("06","BEN",(13.15,15.65),"The company pays the vendor for every sale.",
  [("every",0)],"neutral",
  [("The company pays the vendor for",0.20,None,0.96),("every sale.",0.0,"first",0.90)]),
 ("07","MAYA",(15.9,18.45),"So my penny lunch costs us forty dollars?",
  [("forty",0)],"excited",
  [("So my penny lunch costs us",0.18,None,0.98),("forty dollars?",0.0,"first",0.90)]),
 ("08","CEO",(19.05,22.2),"Stop! That line cost us a million dollars!",
  [("million",0)],"payoff",
  [("Stop!",0.30,"only",0.88),("That line cost us a",0.18,None,0.96),
   ("million dollars!",0.0,"first",0.88)]),
 ("09","BEN",(22.45,24.2),"A million? For snacks?",
  [("million",0)],"excited",
  [("A",0.14,None,0.96),("million? For snacks?",0.0,"first",0.90)]),
 ("10","CEO",(24.45,27.15),"Twenty-five thousand snacks. One morning.",
  [("Twenty-five",0)],"neutral",
  [("Twenty-five thousand snacks.",0.26,"first",0.90),("One morning.",0.0,None,0.92)]),
 ("11","MAYA",(27.4,29.3),"So we stop selling snacks?",
  [("stop",0)],"neutral",
  [("So we",0.16,None,0.98),("stop selling snacks?",0.0,"first",0.92)]),
 ("12","CEO",(29.95,33.35),"No. Everything now costs one thousand dollars.",
  [("thousand",0)],"payoff",
  [("No.",0.34,"only",0.86),("Everything now costs one",0.20,None,0.96),
   ("thousand dollars.",0.0,"first",0.86)]),
 ("13","BEN",(33.6,35.35),"One thousand? For gum?",
  [("thousand",0)],"excited",
  [("One",0.14,None,0.96),("thousand? For gum?",0.0,"first",0.90)]),
 ("14","CEO",(35.6,37.9),"Until the million is paid back.",
  [("million",0)],"neutral",
  [("Until the",0.18,None,0.96),("million is paid back.",0.0,"first",0.90)]),
 ("15","MAYA",(38.15,39.95),"Then nobody buys anything.",
  [("nobody",0)],"warm",
  [("Then",0.16,None,0.96),("nobody buys anything.",0.0,"first",0.92)]),
 ("16","BEN",(40.5,42.45),"Good thing I saved one penny.",
  [("penny",0)],"payoff",
  [("Good thing I saved one",0.22,None,0.94),("penny.",0.0,"only",0.86)]),
 ("17","MAYA",(44.0,45.45),"Would you spend it?",
  [("spend",0)],"payoff",
  [("Would you",0.20,None,0.94),("spend it?",0.0,"first",0.88)]),
]
CASTING = {
 "MAYA": {"blend": {"af_heart": 0.7, "af_bella": 0.3}, "target_median_hz": [180, 230]},
 "BEN": {"blend": {"am_michael": 0.7, "am_fenrir": 0.3}, "target_median_hz": [100, 140]},
 "CEO": {"blend": {"am_onyx": 0.7, "am_fenrir": 0.3}, "target_median_hz": [85, 125]},
}

def speech_bounds(a, sr):
    idx = np.where(np.abs(a) > 0.015)[0]
    if len(idx) == 0: return 0, len(a)
    return max(0, idx[0]-int(0.01*sr)), min(len(a), idx[-1]+int(0.03*sr))

def main():
    kokoro = Kokoro(os.path.join(KOKORO_DIR, "kokoro-v1.0.onnx"),
                    os.path.join(KOKORO_DIR, "voices-v1.0.bin"))
    styles = {}
    for spk, cast in CASTING.items():
        style = None
        for voice, weight in cast["blend"].items():
            part = kokoro.get_voice_style(voice) * weight
            style = part if style is None else style + part
        styles[spk] = style
    report = {"engine": "kokoro-82m (kokoro-onnx), weights Apache 2.0",
              "casting": CASTING, "lines": []}
    for lid, spk, (w0, w1), text, highlights, gclass, chunks in LINES:
        rec = {"id": lid, "speaker": spk, "voice": CASTING[spk]["blend"],
               "window": [w0, w1], "text": text,
               "highlights": [{"word": w, "occ": o} for w, o in highlights],
               "gain_class": gclass, "chunks": []}
        for pi, (ctext, pause, hl_pos, speed) in enumerate(chunks):
            pause = round(pause*PAUSE_SCALE, 3)
            a, sr = kokoro.create(ctext, voice=styles[spk], speed=speed*SPEED_SCALE,
                                  lang="en-us", sentence_pause=0.14, clause_pause=0.06)
            a = np.asarray(a, dtype=np.float64)
            s, e = speech_bounds(a, sr); dur = (e-s)/sr
            words = len(ctext.replace(",", " ").replace(".", " ").replace("?", " ").split())
            fn = f"{lid}-{spk.lower()}-p{pi}.wav"
            sf.write(os.path.join(OUT, fn), np.clip(a, -1, 1), sr, subtype="PCM_16")
            rec["chunks"].append({"file": fn, "text": ctext, "pause_after": pause,
                "hl_pos": hl_pos, "speed": round(speed*SPEED_SCALE, 3), "words": words,
                "speech_s": round(dur, 3), "wpm": round(words/dur*60) if dur else None,
                "rms": round(float(np.sqrt(np.mean(a[s:e]**2))), 4)})
            print(lid, pi, spk, f"{dur:.2f}s", f"{words/dur*60:.0f}wpm", ctext, flush=True)
        report["lines"].append(rec)
    json.dump(report, open(os.path.join(OUT, "phrases.json"), "w"), indent=1)
    print("written", OUT)

if __name__ == "__main__":
    main()
