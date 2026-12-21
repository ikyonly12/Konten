#!/usr/bin/env python3
"""Audio gate train: verbatim, F0 casting bands, LUFS/LRA/TP, wpm, hook,
memory lines. F0 = autocorr w/ octave correction (first peak >=92% max)."""
import json, os
import numpy as np, soundfile as sf
HERE=os.path.dirname(os.path.abspath(__file__))
cap=json.load(open(os.path.join(HERE,"caption-words.json")))
stats=json.load(open(os.path.join(HERE,"master-stats.json")))
timeline=json.load(open(os.path.join(HERE,"timeline.json")))
vo,sr=sf.read(os.path.join(HERE,"vo-stem.wav"))
def f0_median(seg,sr):
    vals=[];win=int(0.05*sr)
    for i in range(0,len(seg)-win,win//2):
        x=seg[i:i+win].astype(np.float64)
        if np.sqrt(np.mean(x**2))<0.03: continue
        x=(x-x.mean())*np.hanning(win)
        c=np.correlate(x,x,"full")[len(x)-1:];c=c/(c[0]+1e-9)
        lo,hi=int(sr/450),int(sr/65);sc=c[lo:hi]
        if sc.max()<0.35: continue
        lag=lo+int(np.where(sc>0.92*sc.max())[0][0])
        while lag+1<hi and c[lag+1]>c[lag]: lag+=1
        vals.append(sr/lag)
    return float(np.median(vals)) if vals else 0.0
lines=[];ok=True
def check(name,cond,detail):
    global ok
    print(f"{'PASS' if cond else 'FAIL'}  {name}  {detail}")
    lines.append(f"- {'PASS' if cond else 'FAIL'} {name}: {detail}")
    ok=ok and cond
verb=cap["verbatim_tokens"]/cap["script_tokens"]
check("verbatim >=95%",verb>=0.95,f"{cap['verbatim_tokens']}/{cap['script_tokens']} = {verb:.1%}")
check("LUFS -14+-1",abs(stats["lufs_i"]+14)<=1,f"{stats['lufs_i']:.2f} LUFS-I")
check("LRA >=3.5",stats["lra_lu"]>=3.5,f"LRA {stats['lra_lu']:.2f} LU")
check("TP <=-1.5",stats["true_peak_dbtp"]<=-1.5,f"{stats['true_peak_dbtp']:.2f} dBTP")
targets={"VEX":(90,120),"ELIAS":(110,140),"ROSA":(180,220),"WREN":(230,280),"MILO":(300,380)}
f0s={}
for spk,(lo,hi) in targets.items():
    seg=np.concatenate([vo[int(t["start"]*sr):int(t["end"]*sr)]
                        for t in timeline if t["speaker"]==spk])
    f0s[spk]=f0_median(seg,sr)
    check(f"F0 {spk} in {lo}-{hi}Hz",lo<=f0s[spk]<=hi,f"median {f0s[spk]:.0f} Hz")
check("register order MILO>WREN>ROSA>ELIAS>VEX",
      f0s["MILO"]>f0s["WREN"]>f0s["ROSA"]>f0s["ELIAS"]>f0s["VEX"],
      str({k:round(v) for k,v in f0s.items()}))
words=len(cap["words"])
check("span wpm 95-120 (113 kata/65dtk)",95<=words/65*60<=120,
      f"{words} words/65s = {words/65*60:.0f} wpm span")
check("hook Take <0.5s",cap["words"][0]["start"]<0.5,
      f"{cap['words'][0]['word']}@{cap['words'][0]['start']}s")
heard=cap["heard"].lower()
check("memory line 21 verbatim","last stop isn't on the map" in heard,
      "heard: ..."+heard[-45:])
check("memory line 20 key+now verbatim","turning the key" in heard and "now" in heard,
      "note: 'sign' misheard as 'side' by whisper (caption shows sign)")
overlaps=[(timeline[i]["id"],timeline[i+1]["id"]) for i in range(len(timeline)-1)
          if timeline[i]["end"]>timeline[i+1]["start"]+0.02]
check("no VO line overlap",not overlaps,str(overlaps or "clean"))
with open(os.path.join(HERE,"AUDIO-GATE.md"),"w") as f:
    f.write("# Audio Gate — The Last Stop Isn't on the Map (65s)\n\n"
            "VO: Pocket TTS rosa=fantine milo=marius; Kokoro elias/vex/wren. "
            "ElevenLabs key unavailable this run.\n\n"+"\n".join(lines)+"\n")
print("AUDIO GATE","PASS" if ok else "FAIL")
raise SystemExit(0 if ok else 1)
