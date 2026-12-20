#!/usr/bin/env python3
"""Cerpung "He Returned the Same TV 47 Times" (60s) VO generation, Kokoro-82M.

Casting (absolute F0 measured on a shared test sentence before production,
see SCRIPT.md): DAN = am_michael 0.7 + am_fenrir 0.3 (median 133 Hz,
adult-male target 100-140), MAYA = af_heart 0.7 + af_bella 0.3 (median
203 Hz, adult-female target 180-230). Kokoro weights Apache 2.0.
Highlight word starts its chunk (or stands alone for the "Ever." callback);
highlight chunks run slower, with an explicit pause before them. No global
pitch post. Script/timing/beat sheet: SCRIPT.md (135 words, 17 lines).
Run: ~/workspace/tools/tts-venv/bin/python gen_vo.py
Outputs audio-phrases/*.wav + phrases.json.
"""
import json, os
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "audio-phrases")
os.makedirs(OUT, exist_ok=True)
KOKORO_DIR = os.path.expanduser("~/workspace/tools/kokoro")
# measured first pass: speech+pauses filled 59.0s before inter-line gaps;
# native speed scale (not tempo post) + shorter explicit pauses fit 60s
# at ~134 wpm span with 0.38s gaps and a 0.95s pre-payoff hush.
SPEED_SCALE = 1.10
PAUSE_SCALE = 0.75

# id, speaker, window(start,end), script text, highlights[(word, occ)],
# gain class, chunks[(synth text, pause_after_s, hl_pos, speed)]
LINES = [
 ("01","DAN",(0.20,4.10),"Morning, Maya. I'm returning this TV for the forty-seventh time.",
  [("forty-seventh",0)],"hook",
  [("Morning, Maya. I'm returning this TV for the",0.30,None,0.96),
   ("forty-seventh time.",0.0,"first",0.88)]),
 ("02","MAYA",(4.48,6.62),"Dan, that screen is bigger than my car.",
  [("bigger",0)],"excited",
  [("Dan, that screen is",0.22,None,1.00),
   ("bigger than my car.",0.0,"first",0.93)]),
 ("03","DAN",(7.00,10.11),"Same TV. Well, same receipt: two hundred ninety-nine.",
  [("receipt",0)],"neutral",
  [("Same TV. Well, same",0.25,None,0.96),
   ("receipt: two hundred ninety-nine.",0.0,"first",0.98)]),
 ("04","MAYA",(10.49,13.88),"Forty-seven Fridays ago, that bought our smallest TV.",
  [("smallest",0)],"warm",
  [("Forty-seven Fridays ago, that bought our",0.25,None,0.98),
   ("smallest TV.",0.0,"first",0.90)]),
 ("05","DAN",(14.25,18.00),'Your sign promised: "No questions. No deadline. Ever."',
  [("Ever",0)],"hook",
  [("Your sign promised:",0.28,None,0.94),
   ("No questions. No deadline.",0.32,None,0.92),
   ("Ever.",0.0,"only",0.85)]),
 ("06","MAYA",(18.38,21.30),"Every Friday since, a bigger TV went on sale...",
  [("bigger",0)],"warm",
  [("Every Friday since, a",0.25,None,0.98),
   ("bigger TV went on sale...",0.0,"first",0.91)]),
 ("07","DAN",(21.68,25.15),"For exactly two hundred ninety-nine. I returned last week's,",
  [("exactly",0)],"neutral",
  [("For",0.20,None,0.96),
   ("exactly two hundred ninety-nine.",0.28,"first",0.96),
   ("I returned last week's,",0.0,None,0.96)]),
 ("08","MAYA",(25.53,27.92),"bought this week's, and never spent another cent.",
  [("never",0)],"excited",
  [("bought this week's, and",0.25,None,1.00),
   ("never spent another cent.",0.0,"first",0.92)]),
 ("09","DAN",(28.30,32.75),"Thirty-two inches. Forty-three. Fifty-five. Sixty-five inches.",
  [("Sixty-five",0)],"excited",
  [("Thirty-two inches.",0.24,None,0.94),
   ("Forty-three.",0.24,None,0.94),
   ("Fifty-five.",0.28,None,0.94),
   ("Sixty-five inches.",0.0,"first",0.88)]),
 ("10","MAYA",(33.13,37.02),"Seventy-five. Eighty-five. Our manager tried to stop you.",
  [("manager",0)],"warm",
  [("Seventy-five.",0.24,None,0.96),
   ("Eighty-five.",0.28,None,0.96),
   ("Our manager",0.20,"last",0.94),
   ("tried to stop you.",0.0,None,0.98)]),
 ("11","DAN",(37.40,39.85),"He read your sign, then quietly walked away.",
  [("quietly",0)],"neutral",
  [("He read your sign, then",0.28,None,0.94),
   ("quietly walked away.",0.0,"first",0.88)]),
 ("12","MAYA",(40.23,43.98),"Today makes forty-seven returns. Refund: two hundred ninety-nine.",
  [("forty-seven",0)],"neutral",
  [("Today makes",0.25,None,0.98),
   ("forty-seven returns.",0.28,"first",0.90),
   ("Refund: two hundred ninety-nine.",0.0,None,0.96)]),
 ("13","DAN",(44.93,47.52),"Then I'll take the biggest TV in the store.",
  [("biggest",0)],"payoff",
  [("Then I'll take the",0.30,None,0.94),
   ("biggest TV in the store.",0.0,"first",0.88)]),
 ("14","MAYA",(47.90,51.22),"The ninety-eight-inch? It finally dropped to two hundred ninety-nine.",
  [("ninety-eight-inch",0)],"payoff",
  [("The",0.18,None,0.98),
   ("ninety-eight-inch?",0.30,"first",0.90),
   ("It finally dropped to two hundred ninety-nine.",0.0,None,0.96)]),
 ("15","DAN",(51.60,54.70),"Perfect. My first TV just bought my last one.",
  [("first",0)],"payoff",
  [("Perfect. My",0.28,None,0.94),
   ("first TV just bought my last one.",0.0,"first",0.90)]),
 ("16","MAYA",(55.08,57.02),"No questions. No deadline.",
  [("deadline",0)],"warm",
  [("No questions. No",0.30,None,0.94),
   ("deadline!",0.0,"only",0.82)]),
 ("17","DAN",(57.40,59.48),"Ever. See you next Friday, Maya.",
  [("Ever",0)],"payoff",
  [("Ever.",0.38,"only",0.85),
   ("See you next Friday, Maya.",0.0,None,0.94)]),
]

CASTING = {
 "DAN": {"blend": {"am_michael": 0.7, "am_fenrir": 0.3},
         "test_sentence_f0_median_hz": 133, "test_f0_p25_hz": 106,
         "test_f0_p75_hz": 148, "target_median_hz": [100, 140]},
 "MAYA": {"blend": {"af_heart": 0.7, "af_bella": 0.3},
          "test_sentence_f0_median_hz": 203, "test_f0_p25_hz": 184,
          "test_f0_p75_hz": 226, "target_median_hz": [180, 230]},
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
        line_rec = {"id": lid, "speaker": spk, "voice": CASTING[spk]["blend"],
                    "window": [w0, w1], "text": text,
                    "highlights": [{"word": w, "occ": o} for w, o in highlights],
                    "gain_class": gclass, "chunks": []}
        for pi, (ctext, pause, hl_pos, speed) in enumerate(chunks):
            pause = round(pause*PAUSE_SCALE, 3)
            a, sr = kokoro.create(ctext, voice=styles[spk], speed=speed*SPEED_SCALE,
                                  lang="en-us", sentence_pause=0.14,
                                  clause_pause=0.06)
            a = np.asarray(a, dtype=np.float64)
            s, e = speech_bounds(a, sr)
            dur = (e-s)/sr
            words = len(ctext.replace(",", " ").replace(".", " ")
                        .replace("?", " ").replace(":", " ").split())
            fn = f"{lid}-{spk.lower()}-p{pi}.wav"
            sf.write(os.path.join(OUT, fn), np.clip(a, -1, 1), sr,
                     subtype="PCM_16")
            line_rec["chunks"].append(
                {"file": fn, "text": ctext, "pause_after": pause,
                 "hl_pos": hl_pos, "speed": round(speed*SPEED_SCALE, 3), "words": words,
                 "speech_s": round(dur, 3),
                 "wpm": round(words/dur*60) if dur else None,
                 "rms": round(float(np.sqrt(np.mean(a[s:e]**2))), 4)})
            print(lid, pi, spk, f"{dur:.2f}s", f"{words/dur*60:.0f}wpm",
                  f"speed={speed*SPEED_SCALE:.2f}", ctext, flush=True)
        report["lines"].append(line_rec)
    json.dump(report, open(os.path.join(OUT, "phrases.json"), "w"), indent=1)
    print("written", OUT)

if __name__ == "__main__":
    main()
