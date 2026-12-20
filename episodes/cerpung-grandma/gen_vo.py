#!/usr/bin/env python3
"""Cerpung "Grandma's Wi-Fi Password" (60s) VO generation, Pocket TTS.

Recipe: ../cerpung-ep1/VO-V3-RECIPE.md. Leo=marius (pitch +0 st global,
pace slowed at synthesis, <=230 wpm/line), Grandma Rose=alba (no post).
Highlight word starts/ends its chunk; 8 takes/chunk (temp 0.45) selected
by prosody score, NOT median duration. Script/timing: SCRIPT.md
(137 words, 17 lines). Run: ~/workspace/tools/tts-torch-venv/bin/python gen_vo.py
Outputs audio-phrases/*.wav + phrases.json (all take scores);
all takes kept in /tmp/cerpung-grandma-takes for audit/re-selection.
"""
import json, math, os
import numpy as np
import scipy.io.wavfile
import torch
torch.set_num_threads(4)
from pocket_tts import TTSModel

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "audio-phrases")
TAKES = "/tmp/cerpung-grandma-takes"
os.makedirs(OUT, exist_ok=True); os.makedirs(TAKES, exist_ok=True)
N_TAKES = 8
TEMP = 0.45

# id, speaker, voice, window(start,end), script text, highlights[(word, occ)],
# gain class, chunks[(synth text, pause_after_s, highlight_pos first/last/None)]
LINES = [
 ("01","LEO","marius",(0.20,3.60),"Grandma! My homework video call starts in five minutes!",
  [("five",0)],"hook",
  [("Grandma! My homework video call starts in",0.15,None),("five minutes!",0.0,"first")]),
 ("02","LEO","marius",(3.95,6.55),"Please, what's the Wi-Fi password? The screen is locked!",
  [("password",0)],"excited",
  [("Please, what's the",0.12,None),("Wi-Fi password?",0.22,"last"),("The screen is locked!",0.0,None)]),
 ("03","GRANDMA","alba",(6.90,10.50),"Oh dear. I hid that password from burglars... and from myself.",
  [("myself",0)],"warm",
  [("Oh dear. I hid that password from burglars...",0.25,None),("and from myself.",0.0,"last")]),
 ("04","GRANDMA","alba",(10.85,14.25),"But I left myself clues. Start with the fridge, sweetheart.",
  [("fridge",0)],"warm",
  [("But I left myself clues. Start with the",0.18,None),("fridge, sweetheart.",0.0,"first")]),
 ("05","LEO","marius",(14.60,17.40),'On the recipe note: "First, my favorite grandson."',
  [("grandson",0)],"warm",
  [("On the recipe note:",0.20,None),("First, my favorite grandson.",0.0,"last")]),
 ("06","LEO","marius",(17.75,20.15),"That's me! L-E-O! One clue down.",
  [("L-E-O",0)],"excited",
  [("That's me!",0.20,None),("L, E, O!",0.20,"first"),("One clue down.",0.0,None)]),
 ("07","GRANDMA","alba",(20.50,24.10),"Now the old photo. The year I married your grandpa.",
  [("married",0)],"warm",
  [("Now the old photo.",0.22,None),("The year I",0.15,None),("married your grandpa.",0.0,"first")]),
 ("08","LEO","marius",(24.45,27.45),"Nineteen sixty-two! So far: LEO, nineteen sixty-two.",
  [("sixty-two",1)],"excited",
  [("Nineteen sixty-two!",0.22,"last"),("So far: Leo,",0.18,None),("nineteen sixty-two.",0.0,"last")]),
 ("09","GRANDMA","alba",(27.80,31.20),"Mochi guards the ending. Check the tag on her collar.",
  [("collar",0)],"warm",
  [("Mochi guards the ending.",0.22,None),("Check the tag",0.15,None),("on her collar.",0.0,"last")]),
 ("10","LEO","marius",(31.55,34.75),"Her tag says... wait, an exclamation mark? Really?",
  [("exclamation",0)],"excited",
  [("Her tag says...",0.22,None),("wait, an",0.15,None),("exclamation mark? Really?",0.0,"first")]),
 ("11","LEO","marius",(35.10,38.30),"Okay: leo, nineteen sixty-two, exclamation mark. Typing...",
  [("exclamation",0)],"neutral",
  [("Okay: leo, nineteen sixty-two,",0.18,None),("exclamation mark.",0.20,"first"),("Typing...",0.0,None)]),
 ("12","LEO","marius",(38.65,41.65),"It failed? Grandma, the router is blinking red!",
  [("red",0)],"excited",
  [("It failed?",0.20,None),("Grandma, the router is",0.15,None),("blinking red!",0.0,"last")]),
 ("13","GRANDMA","alba",(42.00,45.40),'Read the little router sticker, dear. "Caps lock, Grandma!"',
  [("Caps",0)],"warm",
  [("Read the little router sticker, dear.",0.22,None),("Caps lock, Grandma!",0.0,"first")]),
 ("14","LEO","marius",(45.75,48.95),"Capital L-E-O, nineteen sixty-two, exclamation mark!",
  [("Capital",0)],"payoff",
  [("Capital L, E, O,",0.18,"first"),("nineteen sixty-two,",0.18,None),("exclamation mark!",0.0,None)]),
 ("15","LEO","marius",(49.30,52.10),"Green light! It worked! I'm in, Grandma!",
  [("Green",0),("worked",0)],"payoff",
  [("Green light!",0.20,"first"),("It worked!",0.20,"last"),("I'm in, Grandma!",0.0,None)]),
 ("16","GRANDMA","alba",(52.45,55.85),"Of course, sweetheart. You are simply unforgettable.",
  [("unforgettable",0)],"warm",
  [("Of course, sweetheart.",0.25,None),("You are simply unforgettable.",0.0,"last")]),
 ("17","LEO","marius",(56.20,58.60),"Plus punctuation, Grandma. Plus punctuation!",
  [("punctuation",1)],"payoff",
  [("Plus punctuation, Grandma.",0.22,None),("Plus punctuation!",0.0,"last")]),
]
WPM_CAP = {"LEO": 230, "GRANDMA": 200}
F0_RANGE = {"LEO": (140, 480), "GRANDMA": (90, 360)}

def speech_bounds(a, sr):
    idx = np.where(np.abs(a) > 0.015)[0]
    if len(idx) == 0: return 0, len(a)
    return max(0, idx[0]-int(0.01*sr)), min(len(a), idx[-1]+int(0.03*sr))

def max_silence(a, sr):
    loud = np.abs(a) > 0.015; best = cur = 0
    s, e = speech_bounds(a, sr)
    for v in loud[s:e]:
        cur = 0 if v else cur+1; best = max(best, cur)
    return best/sr

def f0_median(a, sr, spk):
    """Autocorrelation F0, median of voiced 40ms frames (hop 10ms)."""
    lo, hi = F0_RANGE[spk]
    win, hop = int(0.04*sr), int(0.01*sr)
    vals = []
    for s in range(0, max(1, len(a)-win), hop):
        x = a[s:s+win].astype(np.float64); x -= x.mean()
        if np.sqrt(np.mean(x**2)) < 0.01: continue
        ac = np.correlate(x, x, "full")[len(x)-1:]
        if ac[0] <= 0: continue
        ac /= ac[0]
        lmin, lmax = int(sr/hi), min(int(sr/lo), len(ac)-1)
        if lmax <= lmin: continue
        seg = ac[lmin:lmax]; lag = lmin + int(np.argmax(seg))
        # octave guard: prefer shorter lag with near-equal correlation
        for cand in range(lmin, lag):
            if ac[cand] > 0.92*ac[lag] and ac[cand] >= ac[cand-1] and ac[cand] >= ac[cand+1]:
                lag = cand; break
        if ac[lag] > 0.45: vals.append(sr/lag)
    return float(np.median(vals)) if len(vals) >= 3 else None

def score_take(a, sr, spk, words, hl_pos, target_dur):
    s, e = speech_bounds(a, sr); sp = a[s:e].astype(np.float64)
    dur = len(sp)/sr
    rms = float(np.sqrt(np.mean(sp**2))) + 1e-9
    peak = float(np.max(np.abs(sp)))
    wpm = words/dur*60 if dur > 0 else 999
    sil = max_silence(a, sr)
    f0 = f0_median(sp, sr, spk)
    hl_db = hl_st = None
    score = 0.0
    # pace: hard-ish cap, reward near/below cap, penalise drawl
    cap = WPM_CAP[spk]
    if wpm > cap: score -= (wpm-cap)/35.0
    elif wpm < 115: score -= (115-wpm)/70.0
    else: score += 0.6
    # duration fit to window share (target already floored at cap pace)
    score -= 1.4*abs(math.log(max(dur, 0.05)/target_dur))
    # truncation / EOS failure
    if dur < 0.14*words: score -= 5
    if words == 1 and dur < 0.25: score -= (0.25-dur)*6
    if words == 1 and dur > 0.65: score -= (dur-0.65)*2
    if sil > 0.32: score -= (sil-0.32)*3
    if peak > 0.98: score -= 2
    if rms < 0.004: score -= 1.5
    # highlight-region contrast proxy (first/last ~1.3 words of speech)
    if hl_pos and words >= 2:
        frac = min(0.55, 1.3/words); cut = int(len(sp)*frac)
        hl, rest = (sp[:cut], sp[cut:]) if hl_pos == "first" else (sp[-cut:], sp[:-cut])
        hl_db = 20*math.log10((np.sqrt(np.mean(hl**2))+1e-9)/(np.sqrt(np.mean(rest**2))+1e-9))
        f_hl, f_rest = f0_median(hl, sr, spk), f0_median(rest, sr, spk)
        if f_hl and f_rest: hl_st = 12*math.log2(f_hl/f_rest)
        score += min(max(hl_db, -3), 4.5)/2.2
        if hl_db > 8: score -= (hl_db-8)*0.25
        if hl_st is not None:
            score += min(max(hl_st, -3), 5)/2.6
            if hl_st > 7: score -= (hl_st-7)*0.3
    elif hl_pos and words == 1:
        # name call / payoff word: reward energy + presence, sane duration
        score += min(rms/0.03, 1.0)*0.8
        if f0 and spk == "LEO": score += min(max((f0-260)/120, -0.5), 0.8)
    return score, {"speech_s": round(dur,3), "wpm": round(wpm), "rms": round(rms,4),
                   "peak": round(peak,3), "max_silence_s": round(sil,3),
                   "f0_med": round(f0) if f0 else None,
                   "hl_region_db": round(hl_db,2) if hl_db is not None else None,
                   "hl_region_st": round(hl_st,2) if hl_st is not None else None,
                   "score": round(score,3)}

def main():
    model = TTSModel.load_model(temp=TEMP)
    sr = model.sample_rate; print("sr", sr, "temp", TEMP, flush=True)
    states, report = {}, {"temp": TEMP, "n_takes": N_TAKES, "lines": []}
    for lid, spk, voice, (w0, w1), text, highlights, gclass, chunks in LINES:
        if voice not in states:
            states[voice] = model.get_state_for_audio_prompt(voice)
        line_words = len(text.replace("—", " ").split())
        pauses = sum(p for _, p, _ in chunks)
        line_rec = {"id": lid, "speaker": spk, "voice": voice,
                    "window": [w0, w1], "text": text,
                    "highlights": [{"word": w, "occ": o} for w, o in highlights],
                    "gain_class": gclass, "chunks": []}
        for pi, (ctext, pause, hl_pos) in enumerate(chunks):
            words = len(ctext.replace(",", " ").replace(".", " ").replace("!", " ")
                        .replace("?", " ").replace(":", " ").split())
            share = (w1-w0-pauses)*words/line_words
            target = max(share, words/WPM_CAP[spk]*60)  # never reward >cap pace
            takes = []
            for k in range(N_TAKES):
                torch.manual_seed(20261220 + int(lid)*1000 + pi*100 + k)
                a = model.generate_audio(states[voice], ctext).numpy().astype(np.float64)
                sc, meta = score_take(a, sr, spk, words, hl_pos, target)
                fn = f"{lid}-{spk.lower()}-p{pi}-t{k}.wav"
                scipy.io.wavfile.write(os.path.join(TAKES, fn), sr,
                                       (np.clip(a, -1, 1)*32767).astype(np.int16))
                takes.append({"take": k, "file": fn, **meta})
            takes.sort(key=lambda t: -t["score"])
            best = takes[0]
            chosen = f"{lid}-{spk.lower()}-p{pi}.wav"
            a = scipy.io.wavfile.read(os.path.join(TAKES, best["file"]))[1]
            scipy.io.wavfile.write(os.path.join(OUT, chosen), sr, a)
            line_rec["chunks"].append(
                {"file": chosen, "text": ctext, "pause_after": pause,
                 "hl_pos": hl_pos, "words": words,
                 "target_speech_s": round(target, 3), "chosen_take": best["take"],
                 "chosen": best, "takes": takes})
            print(lid, pi, f"take{best['take']} {best['speech_s']}s {best['wpm']}wpm "
                  f"score={best['score']} hl_db={best['hl_region_db']} hl_st={best['hl_region_st']}",
                  ctext, flush=True)
        report["lines"].append(line_rec)
    json.dump(report, open(os.path.join(OUT, "phrases.json"), "w"), indent=1)
    print("written", OUT)

if __name__ == "__main__":
    main()
