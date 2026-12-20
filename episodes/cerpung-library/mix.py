#!/usr/bin/env python3
"""Cerpung library 48s mix. VO ElevenLabs phrases, highlight +1.8/-0.7dB,
music ducked, office ambience + diegetic SFX (coin/beep/snack fall/
queue murmur/contract paper/counter ticks/price ka-ching/error buzz),
macro arc for LRA>=3.5, limiter + ONE linear gain to -14 LUFS.
Run: ~/workspace/tools/tts-torch-venv/bin/python mix.py"""
import json, math, os, subprocess
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000; DUR = 48.0; N = int(SR*DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(20261221)
TARGET_RMS = {"hook": 0.125, "excited": 0.118, "neutral": 0.110,
              "warm": 0.110, "payoff": 0.128}
SILENCE_CAP = 0.65

def cap_silence(x, cap_s):
    thr = 0.015; cap = int(cap_s*SR); loud = np.abs(x) > thr
    out = []; i = 0
    while i < len(x):
        j = i
        while j < len(x) and loud[j] == loud[i]: j += 1
        run = x[i:j]
        if not loud[i] and len(run) > cap:
            keep = cap//2; run = np.concatenate([run[:keep], run[-keep:]])
        out.append(run); i = j
    return np.concatenate(out) if out else x

def ffmpeg_af(x, af, tag, sr_in=SR):
    src, dst = f"/tmp/lib-{tag}-in.wav", f"/tmp/lib-{tag}-out.wav"
    sf.write(src, x, sr_in, subtype="PCM_16")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af", af, dst], check=True)
    y, _ = sf.read(dst); return y.astype(np.float64)

def process_chunk(fn, hl_pos):
    x, sr0 = sf.read(os.path.join(HERE, "audio-phrases", fn))
    x = ffmpeg_af(x.astype(np.float64),
                  f"aresample={SR},highpass=f=70,equalizer=f=4000:t=o:w=1:g=1.5",
                  os.path.basename(fn).replace(".wav", "").replace(".mp3", ""), sr_in=sr0)
    idx = np.where(np.abs(x) > 0.015)[0]
    a = max(0, idx[0]-int(0.01*SR)); b = min(len(x), idx[-1]+int(0.03*SR))
    x = cap_silence(x[a:b], SILENCE_CAP)
    x = x * 10**((1.8 if hl_pos else -0.7)/20)
    f = int(0.008*SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    return x

phrases = json.load(open(os.path.join(HERE, "audio-phrases", "phrases.json")))
VO_EL = os.environ.get("VO_EL") == "1"  # ElevenLabs VO (user-authorized) vs Kokoro
vo = np.zeros(N); timeline = []
for li, rec in enumerate(phrases["lines"]):
    lid, spk = rec["id"], rec["speaker"]; w0, w1 = rec["window"]
    if VO_EL:
        parts = [process_chunk(os.path.join("..", "audio-el",
                     f"{lid}-{spk.lower()}.mp3"), "first")]
        pauses = [0]
    else:
        parts = [process_chunk(c["file"], c["hl_pos"]) for c in rec["chunks"]]
        pauses = [c["pause_after"] for c in rec["chunks"]]
    speech = sum(len(p) for p in parts)/SR
    budget = (w1-w0) - speech
    if sum(pauses) > budget and sum(pauses) > 0:
        pauses = [max(0.10, p*max(0.55, budget/sum(pauses))) if p else 0 for p in pauses]
    buf = []
    for part, pause in zip(parts, pauses):
        buf.append(part)
        if pause: buf.append(np.zeros(int(pause*SR)))
    line = np.concatenate(buf)
    mask = np.abs(line) > 0.015
    rms = float(np.sqrt(np.mean(line[mask]**2))) + 1e-9
    gain = min(6.0, max(0.5, TARGET_RMS[rec["gain_class"]]/rms))
    line = line*gain
    nxt = phrases["lines"][li+1]["window"][0] if li+1 < len(phrases["lines"]) else 46.0
    allowed = nxt-0.22-w0; fit = 1.0
    if len(line)/SR > allowed:
        fit = min(1.12, (len(line)/SR)/allowed)
        line = ffmpeg_af(line, f"rubberband=tempo={fit:.3f}:pitch=1.0:"
                               "formant=preserved:pitchq=quality", "fit")
        print(f"  fit {lid}: x{fit:.3f} -> {len(line)/SR:.2f}s (allowed {allowed:.2f})")
    s = int(w0*SR); e = min(N, s+len(line)); vo[s:e] += line[:e-s]
    timeline.append({"id": lid, "speaker": spk, "start": w0,
                     "end": round(w0+len(line)/SR, 3), "window": [w0, w1],
                     "text": rec["text"], "highlights": rec["highlights"],
                     "gain_class": rec["gain_class"], "speech_s": round(speech, 3),
                     "pauses_s": [round(p, 3) for p in pauses], "fit_tempo": round(fit, 3)})
    print(lid, spk, w0, "->", timeline[-1]["end"])
sf.write(os.path.join(HERE, "vo-stem.wav"), vo, SR, subtype="PCM_16")
json.dump(timeline, open(os.path.join(HERE, "timeline.json"), "w"), indent=1)

FPS = 30; FRAMES = int(DUR*FPS); spf = SR//FPS
frame_rms = np.sqrt(np.mean(vo[:FRAMES*spf].reshape(FRAMES, spf)**2, axis=1))
envelope = {}
for spk in ("MAYA", "BEN", "CEO"):
    vals = np.zeros(FRAMES)
    for t in timeline:
        if t["speaker"] != spk: continue
        a, b = int(t["start"]*FPS), min(FRAMES, int(math.ceil(t["end"]*FPS)))
        seg = np.clip(frame_rms[a:b]/0.22, 0, 1)
        for i in range(1, len(seg)): seg[i] = max(seg[i], 0.6*seg[i-1])
        vals[a:b] = seg
    envelope[spk] = [round(float(v), 3) for v in vals]
json.dump({"fps": FPS, "frames": FRAMES, "source": "vo-stem.wav frame RMS/0.22",
           "speakers": envelope}, open(os.path.join(HERE, "vo-envelope.json"), "w"), indent=1)
print("envelope", {k: sum(v > 0.06 for v in vals) for k, vals in envelope.items()})

def lp(x, fc, o=2): return sosfilt(butter(o, fc, btype="low", fs=SR, output="sos"), x)
def hp(x, fc, o=2): return sosfilt(butter(o, fc, btype="high", fs=SR, output="sos"), x)
def env(n, a=0.01, d=None):
    e = np.ones(n); fa = int(a*SR); e[:fa] = np.linspace(0, 1, fa)
    fd = int((d or a)*SR); e[-fd:] = np.linspace(1, 0, fd); return e
def place(buf, sig, start, gain=1.0, pan=0.0):
    s = int(start*SR)
    if s >= N: return
    e = min(N, s+len(sig)); sig = sig[:e-s]*gain
    buf[s:e, 0] += sig*math.sqrt(1-pan)*0.7071
    buf[s:e, 1] += sig*math.sqrt(1+pan)*0.7071
T = {t["id"]: t for t in timeline}
tt = np.arange(N)/SR

# music: bright office pluck, C G Am F, 112 BPM 8ths
music = np.zeros((N, 2))
chords = [(261.63, [523.25, 659.25, 783.99, 1046.5]),
          (196.0, [392.0, 493.88, 587.33, 783.99]),
          (220.0, [440.0, 523.25, 659.25, 880.0]),
          (174.61, [349.23, 440.0, 523.25, 698.46])]
step = 60/112/2; bar = step*8
def pluck(f, dur=0.5):
    n = int(dur*SR); t2 = np.arange(n)/SR
    return (np.sin(2*np.pi*f*t2)+0.4*np.sin(4*np.pi*f*t2)+0.15*np.sin(6*np.pi*f*t2)) \
        * np.exp(-t2*7.5)*0.5
def pad(freqs, dur):
    n = int(dur*SR); t2 = np.arange(n)/SR; y = np.zeros(n)
    for f in freqs:
        for det in (-3, 3): y += np.sin(2*np.pi*f*2**(det/1200)*t2)
    return lp(y/len(freqs)/2, 1500)*env(n, 0.4, 0.4)*0.15
def bass(f, dur):
    n = int(dur*SR); t2 = np.arange(n)/SR
    return np.sin(2*np.pi*f/2*t2)*env(n, 0.02, 0.15)*0.28
bt, bi = 0.0, 0
while bt < DUR:
    root, notes = chords[bi % 4]
    place(music, pad(notes[:3], bar+0.3), bt, 0.9)
    place(music, bass(root, bar*0.95), bt, 0.8)
    for i in range(8):
        place(music, pluck(notes[[0, 1, 2, 3, 2, 1, 2, 3][i]]), bt+i*step, 0.30,
              pan=(-0.25 if i % 2 else 0.25))
    bt += bar; bi += 1
for i, f in enumerate([783.99, 1046.5, 1567.98]):  # deed sparkle
    place(music, pluck(f, 0.9), 37.15+i*0.13, 0.5)
for i, f in enumerate([1046.5, 1318.5, 1567.98]):  # fines-gone sparkle
    place(music, pluck(f, 0.9), 43.3+i*0.13, 0.45)
for f in (130.81, 196.0, 261.63):  # CEO entrance sting
    place(music, pluck(f, 1.1), T["08"]["start"]-0.05, 0.4)
vo_abs = np.abs(vo); follow = np.zeros(N); level = 0.0
a_att = 1-math.exp(-1/(0.012*SR)); a_rel = 1-math.exp(-1/(0.250*SR))
hop = SR//1000
for i in range(0, N, hop):
    peak = float(vo_abs[i:i+hop].max()) if i < N else 0.0
    level += (a_att if peak > level else a_rel)*(peak-level)
    follow[i:i+hop] = level
music *= (1-0.80*np.clip(follow/0.35, 0, 1))[:, None]
arc = np.ones(N)*0.85
arc[tt < 9.6] = 0.66
arc[(tt >= 9.6) & (tt < T["08"]["start"])] = 0.78
arc[(tt >= T["08"]["start"]) & (tt < T["11"]["end"])] = 1.02
hush = (tt > T["11"]["end"]) & (tt < T["12"]["start"]+0.4); arc[hush] = 0.10
arc[tt >= T["12"]["start"]+0.4] = 1.25
arc[tt >= T["15"]["start"]] = 0.80
arc[tt >= T["16"]["end"]] = 0.30
music *= lp(arc, 2.0)[:, None]

# ambience + diegetic SFX
amb = np.zeros((N, 2)); sfx = np.zeros((N, 2))
noise = rng.standard_normal(N)
place(amb, lp(noise, 420)*0.024, 0, 1)
place(amb, np.sin(2*np.pi*120*tt)*0.005+np.sin(2*np.pi*240*tt)*0.0025, 0, 1)
# queue murmur swell 7-19s: bandpassed noise amplitude wobble
mur = hp(lp(rng.standard_normal(N), 900), 300)
mur_env = np.zeros(N)
q0, q1 = int(6.8*SR), int(19.2*SR)
mur_env[q0:q1] = np.linspace(0, 1, q1-q0)**0.7
mur_env[int(18.6*SR):int(19.2*SR)] *= np.linspace(1, 0.15, int(0.6*SR))
wob = 0.7+0.3*np.sin(2*np.pi*2.7*tt)*np.sin(2*np.pi*0.9*tt+1.3)
place(amb, mur*mur_env*wob*0.05, 0, 1)

def beep(f=1568, dur=0.14, gain=0.055):
    t2 = np.arange(int(dur*SR))/SR
    return np.sin(2*np.pi*f*t2)*env(len(t2), 0.005, 0.05)*gain
def coin(gain=0.09):
    t2 = np.arange(int(0.45*SR))/SR
    y = (np.sin(2*np.pi*2093*t2)*np.exp(-t2*18) +
         np.sin(2*np.pi*2637*t2)*0.7*np.exp(-t2*24) +
         np.sin(2*np.pi*3520*t2)*0.4*np.exp(-t2*30))
    return y*gain
def thud(gain=0.16):
    t2 = np.arange(int(0.25*SR))/SR
    return lp(rng.standard_normal(len(t2)), 300)*np.exp(-t2*16)*gain
def paper(gain=0.07):
    t2 = np.arange(int(0.5*SR))/SR
    return hp(rng.standard_normal(len(t2)), 1800)*env(len(t2), 0.08, 0.25)*gain
def buzz(gain=0.07):
    t2 = np.arange(int(0.5*SR))/SR
    return np.sign(np.sin(2*np.pi*185*t2))*0.5*env(len(t2), 0.01, 0.08)*gain \
        + np.sin(2*np.pi*370*t2)*0.3*env(len(t2), 0.01, 0.08)*gain
# hook: coin + beep + snack fall; watch: headphones drop
# hook: book thud + stamp; watch: calendar page flips
place(sfx, thud(0.18), 0.3, 1, pan=0.2); place(sfx, beep(880, 0.1, 0.04), 0.65, 1, pan=0.2)
place(sfx, thud(0.2), 6.3, 1, pan=0.2)
for i in range(6):
    place(sfx, paper(0.045), 6.5+i*0.14, 1, pan=0.25)
# charter paper, month-stamp thuds during fee counter
place(sfx, paper(), 10.6, 1, pan=-0.2); place(sfx, paper(0.05), 12.75, 1, pan=-0.2)
for i in range(14):
    place(sfx, thud(0.07), 13.4+i*0.16, 1, pan=0.3)
# chair door + gavel; appraisal ticks; must-collect stamp
place(sfx, thud(0.12), 18.85, 1, pan=-0.4)
place(sfx, thud(0.22), 19.1, 1, pan=-0.3); place(sfx, thud(0.22), 19.45, 1, pan=-0.3)
for i in range(10):
    place(sfx, beep(2200, 0.05, 0.026), 24.6+i*0.16, 1, pan=0.3)
place(sfx, thud(0.24), 32.25, 1, pan=0.2)
# deed payoff: key jingle; fines-gone stamp; loop echo
place(sfx, coin(0.12), 37.15, 1, pan=0.2)
place(sfx, beep(2093, 0.2, 0.055), 37.3, 1, pan=0.2)
place(sfx, coin(0.08), 41.9, 1, pan=-0.2)
place(sfx, thud(0.26), 43.25, 1, pan=0.1)
place(sfx, coin(0.09), 43.45, 1, pan=0.1)
place(sfx, coin(0.05), 47.1, 1, pan=0.1)  # loop echo

mix = np.stack([vo, vo], axis=1) + music + amb + sfx
# macro-dynamics arc (whole mix): quiet setup -> loud CEO/payoff -> quiet tail
seg_gain = np.ones(N)
for a, b, g in [(0, 9.6, 0.86), (9.6, 19.0, 0.94), (19.0, 29.3, 1.10),
                (29.3, 30.0, 0.72), (30.0, 38.1, 1.14), (38.1, 42.5, 0.95),
                (42.5, 48.0, 0.82)]:
    seg_gain[int(a*SR):int(b*SR)] = g
mix *= lp(seg_gain, 1.5)[:, None]
print("premaster peak", round(float(np.max(np.abs(mix))), 3))
sf.write(os.path.join(HERE, "premaster.wav"), mix, SR, subtype="PCM_16")

pre = os.path.join(HERE, "premaster.wav"); master = os.path.join(HERE, "master-48s.wav")
def measure(path):
    out = subprocess.run(["ffmpeg", "-i", path, "-af",
                          "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(out[out.rindex("{"):out.rindex("}")+1])
    return float(m["input_i"]), float(m["input_tp"]), float(m["input_lra"])
limit = 0.42
for _ in range(5):
    limited = "/tmp/lib-limited.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", pre, "-af",
                    f"alimiter=limit={limit}:attack=2:release=80:level=false",
                    "-c:a", "pcm_s16le", limited], check=True)
    li, ltp, llra = measure(limited); gain_db = -14.0-li
    print(f"limited limit={limit:.3f} I={li:.2f} TP={ltp:.2f} LRA={llra:.2f} "
          f"-> gain {gain_db:+.2f} dB, predicted TP {ltp+gain_db:.2f}")
    if ltp+gain_db <= -1.6: break
    limit *= 0.82
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", limited, "-af",
                f"volume={gain_db:.3f}dB", "-c:a", "pcm_s16le", master], check=True)
for ext, args in [("mp3", ["-c:a", "libmp3lame", "-b:a", "192k"]),
                  ("m4a", ["-c:a", "aac", "-b:a", "192k", "-ar", "48000"])]:
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", master, *args,
                    os.path.join(HERE, f"master-48s.{ext}")], check=True)
mi, mtp, mlra = measure(master)
print(f"MASTER 48.0s I={mi:.2f} LUFS TP={mtp:.2f} dBTP LRA={mlra:.2f} LU")
json.dump({"duration_s": DUR, "lufs_i": mi, "true_peak_dbtp": mtp, "lra_lu": mlra},
          open(os.path.join(HERE, "master-stats.json"), "w"), indent=1)
