#!/usr/bin/env python3
"""Audio gate parking: verbatim, F0 casting, LUFS/LRA/TP, wpm, hook."""
import json, os
import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
cap = json.load(open(os.path.join(HERE, "caption-words.json")))
stats = json.load(open(os.path.join(HERE, "master-stats.json")))
timeline = json.load(open(os.path.join(HERE, "timeline.json")))
vo, sr = sf.read(os.path.join(HERE, "vo-stem.wav"))

def f0_median(seg, sr):
    # autocorrelation F0 per 40ms voiced frame
    vals = []
    win = int(0.04 * sr)
    for i in range(0, len(seg) - win, win // 2):
        x = seg[i:i + win]
        if np.sqrt(np.mean(x ** 2)) < 0.03:
            continue
        x = x - x.mean()
        corr = np.correlate(x, x, "full")[len(x) - 1:]
        lo, hi = int(sr / 320), int(sr / 70)
        lag = lo + int(np.argmax(corr[lo:hi]))
        if corr[lag] > 0.35 * corr[0]:
            vals.append(sr / lag)
    return float(np.median(vals)) if vals else 0.0

lines = []
ok = True
def check(name, cond, detail):
    global ok
    print(f"{'PASS' if cond else 'FAIL'}  {name}  {detail}")
    lines.append(f"- {'PASS' if cond else 'FAIL'} {name}: {detail}")
    ok = ok and cond

verb = cap["verbatim_tokens"] / cap["script_tokens"]
check("verbatim >=95%", verb >= 0.95,
      f"{cap['verbatim_tokens']}/{cap['script_tokens']} = {verb:.1%} heard: {cap['heard'][:120]}...")
check("LUFS -14+-1", abs(stats["lufs_i"] + 14) <= 1, f"{stats['lufs_i']:.2f} LUFS-I")
check("LRA >=3.5", stats["lra_lu"] >= 3.5, f"LRA {stats['lra_lu']:.2f} LU (TV Return was 2.0->3.5)")
check("TP <=-1.5", stats["true_peak_dbtp"] <= -1.5, f"{stats['true_peak_dbtp']:.2f} dBTP")
# BEN young tenor coworker (ElevenLabs Liam): 120-165Hz
targets = {"MAYA": (180, 230), "BEN": (120, 165), "CEO": (80, 130)}
f0s = {}
for spk, (lo, hi) in targets.items():
    seg = np.concatenate([vo[int(t["start"] * sr):int(t["end"] * sr)]
                          for t in timeline if t["speaker"] == spk])
    f0s[spk] = f0_median(seg, sr)
    check(f"F0 {spk} in {lo}-{hi}Hz", lo <= f0s[spk] <= hi, f"median {f0s[spk]:.0f} Hz")
check("register order MAYA>BEN>CEO", f0s["MAYA"] > f0s["BEN"] > f0s["CEO"],
      str({k: round(v) for k, v in f0s.items()}))
words = len(cap["words"])
check("span wpm 115-145", 115 <= words / 48 * 60 <= 145,
      f"{words} words/48s = {words/48*60:.0f} wpm span")
penny = next(w for w in cap["words"] if w["word"] == "Two")
check("hook Two <1.5s", penny["start"] < 1.5, f"Two@{penny['start']}s")
with open(os.path.join(HERE, "AUDIO-GATE.md"), "w") as f:
    f.write("# Audio Gate — The Library Fine That Bought the Library (48s)\n\n"
            + "\n".join(lines) + "\n")
print("AUDIO GATE", "PASS" if ok else "FAIL")
raise SystemExit(0 if ok else 1)
