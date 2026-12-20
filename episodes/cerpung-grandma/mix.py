#!/usr/bin/env python3
"""Cerpung "Grandma's Wi-Fi Password" 60s mix.

VO: Pocket phrases (audio-phrases/), Leo pitch +0 st / no tempo post,
Grandma no post; presence EQ only for Leo. Directed per-line gain by
emotion class (no RMS flattening). Optional highlight-post.json (from
gate.py) applies LOCAL post on highlight-word segments only: tempo-only
rubberband and pitch-only rubberband as SEPARATE passes (never combined),
plus gain, 40 ms crossfades. Music/SFX/home ambience procedural (seeded),
ducked under VO. Outputs vo-stem.wav, premaster.wav, timeline.json and
loudnorm master-60s.wav/.mp3 (exactly 60.000 s, -14 LUFS, TP <= -1.5)
+ ../../public/cerpung-grandma-60s.m4a.b64.
Run: ~/workspace/tools/tts-torch-venv/bin/python mix.py
"""
import base64, json, math, os, subprocess
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000; DUR = 60.0; N = int(SR*DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(20261220)
TARGET_RMS = {"hook": 0.125, "excited": 0.12, "neutral": 0.105,
              "warm": 0.095, "payoff": 0.14}  # directed gain by class
SILENCE_CAP = {"LEO": 0.65, "GRANDMA": 0.70}  # internal pauses are the breath;
# only extreme drawl is capped (aggressive caps = rushed bursts + dead air)
WPM_CAP = {"LEO": 230, "GRANDMA": 215}

def cap_silence(x, cap_s):
    thr = 0.015; cap = int(cap_s*SR); loud = np.abs(x) > thr
    out = []; i = 0; n = len(x)
    while i < n:
        j = i
        while j < n and loud[j] == loud[i]: j += 1
        run = x[i:j]
        if not loud[i] and len(run) > cap:
            keep = cap//2; run = np.concatenate([run[:keep], run[-keep:]])
        out.append(run); i = j
    return np.concatenate(out) if out else x

def ffmpeg_af(x, af, tag, sr_in=SR):
    src, dst = f"/tmp/gm-{tag}-in.wav", f"/tmp/gm-{tag}-out.wav"
    sf.write(src, x, sr_in, subtype="PCM_16")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af", af, dst],
                   check=True)
    y, _ = sf.read(dst); return y.astype(np.float64)

def process_chunk(fn, spk, words=0):
    x, sr0 = sf.read(os.path.join(HERE, "audio-phrases", fn))
    x = x.astype(np.float64)
    if spk == "LEO":  # presence, not pitch (recipe §4.3); pitch stays +0 st
        af = f"aresample={SR},highpass=f=80,equalizer=f=4000:t=o:w=1:g=2"
    else:
        af = f"aresample={SR},highpass=f=70"
    x = ffmpeg_af(x, af, fn.replace(".wav", ""), sr_in=sr0)
    idx = np.where(np.abs(x) > 0.015)[0]
    a = max(0, idx[0]-int(0.01*SR)); b = min(len(x), idx[-1]+int(0.03*SR))
    x = x[a:b]; raw_dur = len(x)/SR
    x = cap_silence(x, SILENCE_CAP[spk])
    # pace guard: tempo-ONLY slowdown if chunk span pace exceeds cap
    if words:
        wpm = words/raw_dur*60
        if wpm > WPM_CAP[spk]:
            tempo = max(0.82, WPM_CAP[spk]/wpm)
            x = ffmpeg_af(x, f"rubberband=tempo={tempo:.3f}:pitch=1.0:"
                             f"formant=preserved:pitchq=quality",
                          fn.replace(".wav", "-slow"))
            print(f"  pace {fn}: {wpm:.0f}wpm tempo-only x{tempo:.2f}")
    f = int(0.008*SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    return x

def apply_highlight_post(line, plan, spk):
    """Local post on highlight segment(s); times relative to line start."""
    ordered = [p for p in plan if p["word"] == "__line__"] + \
        sorted([p for p in plan if p["word"] != "__line__"],
               key=lambda p: -p["start"])  # deaccent first, then last-first
    for p in ordered:
        a, b = int(p["start"]*SR), int(p["end"]*SR)
        a = max(0, a-int(0.03*SR)); b = min(len(line), b+int(0.03*SR))
        seg = line[a:b].copy()
        if p.get("tempo", 1.0) < 0.999:  # tempo ONLY
            seg = ffmpeg_af(seg, f"rubberband=tempo={p['tempo']:.3f}:pitch=1.0:"
                                 f"formant=preserved:pitchq=quality", "hl-tempo")
        if abs(p.get("pitch_st", 0)) > 0.05:  # pitch ONLY, separate pass
            ratio = 2**(p["pitch_st"]/12)
            seg = ffmpeg_af(seg, f"rubberband=pitch={ratio:.4f}:tempo=1.0:"
                                 f"formant=preserved:pitchq=quality", "hl-pitch")
        seg = seg * 10**(p.get("gain_db", 0)/20)
        xf = int(0.04*SR)
        head, tail = line[:a], line[b:]
        # crossfade seg edges into head/tail
        seg[:xf] = seg[:xf]*np.linspace(0, 1, xf) + \
            np.pad(head[-xf:], (max(0, xf-len(head)), 0))[-xf:]*np.linspace(1, 0, xf) \
            if len(head) else seg[:xf]*np.linspace(0, 1, xf)
        if len(tail):
            seg[-xf:] = seg[-xf:]*np.linspace(1, 0, xf) + \
                np.pad(tail[:xf], (0, max(0, xf-len(tail))))[:xf]*np.linspace(0, 1, xf)
            tail = tail[xf:]
        line = np.concatenate([head, seg, tail])
        print(f"  hl-post {p['word']}: tempo={p.get('tempo',1):.2f} "
              f"pitch=+{p.get('pitch_st',0):.1f}st gain=+{p.get('gain_db',0):.1f}dB")
    return line

phrases = json.load(open(os.path.join(HERE, "audio-phrases", "phrases.json")))
post_path = os.path.join(HERE, "highlight-post.json")
post_plan = json.load(open(post_path)) if os.path.exists(post_path) else {}

vo = np.zeros(N); timeline = []
for li, rec in enumerate(phrases["lines"]):
    lid, spk = rec["id"], rec["speaker"]
    w0, w1 = rec["window"]
    parts, pauses = [], []
    for c in rec["chunks"]:
        parts.append(process_chunk(c["file"], spk, c["words"])); pauses.append(c["pause_after"])
    speech = sum(len(p) for p in parts)/SR
    # fit window: shrink pauses first (min 0.08), never squeeze speech
    budget = (w1-w0) - speech
    if sum(pauses) > budget and sum(pauses) > 0:
        scale = max(0.25, budget/sum(pauses))
        pauses = [max(0.08, p*scale) if p else 0 for p in pauses]
    buf = []
    for part, pause in zip(parts, pauses):
        buf.append(part)
        if pause: buf.append(np.zeros(int(pause*SR)))
    line = np.concatenate(buf)
    # directed gain to class target (speech RMS), clamp sane
    sp_mask = np.abs(line) > 0.015
    rms = float(np.sqrt(np.mean(line[sp_mask]**2))) + 1e-9
    gain = min(6.0, max(0.5, TARGET_RMS[rec["gain_class"]]/rms))
    line = line*gain
    if lid in post_plan:
        line = apply_highlight_post(line, post_plan[lid], spk)
    # window fit: tempo-ONLY speedup (pitch untouched) if line would
    # collide with the next line; capped 1.18x
    next_start = phrases["lines"][li+1]["window"][0] if li+1 < len(phrases["lines"]) else 59.2
    allowed = next_start-0.22-w0
    if len(line)/SR > allowed:
        tempo = min(1.18, (len(line)/SR)/allowed)
        line = ffmpeg_af(line, f"rubberband=tempo={tempo:.3f}:pitch=1.0:"
                               f"formant=preserved:pitchq=quality", "fit")
        print(f"  fit {lid}: tempo-only x{tempo:.3f} -> {len(line)/SR:.2f}s "
              f"(allowed {allowed:.2f})")
    s = int(w0*SR); e = min(N, s+len(line))
    vo[s:e] += line[:e-s]
    timeline.append({"id": lid, "speaker": spk, "start": w0,
                     "end": round(w0+len(line)/SR, 3), "window": [w0, w1],
                     "text": rec["text"], "highlights": rec["highlights"],
                     "gain_class": rec["gain_class"], "gain_db": round(20*math.log10(gain), 2),
                     "speech_s": round(speech, 3),
                     "pauses_s": [round(p, 3) for p in pauses]})
    print(lid, spk, w0, "->", timeline[-1]["end"], f"(window end {w1})",
          f"gain {20*math.log10(gain):+.1f}dB")
sf.write(os.path.join(HERE, "vo-stem.wav"), vo, SR, subtype="PCM_16")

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
# ---- music: warm pluck arpeggio + pad + bass, C Am F G, 100 BPM 8ths
music = np.zeros((N, 2))
chords = [(261.63, [523.25, 659.25, 783.99, 1046.5]), (220.0, [440, 523.25, 659.25, 880]),
          (174.61, [349.23, 440, 523.25, 698.46]), (196.0, [392, 493.88, 587.33, 783.99])]
step = 60/100/2; bar = step*8
def pluck(f, dur=0.55):
    n = int(dur*SR); tt = np.arange(n)/SR
    return (np.sin(2*np.pi*f*tt)+0.45*np.sin(4*np.pi*f*tt)+0.18*np.sin(6*np.pi*f*tt)) \
        * np.exp(-tt*7)*0.5
def pad(freqs, dur):
    n = int(dur*SR); tt = np.arange(n)/SR; y = np.zeros(n)
    for f in freqs:
        for det in (-3, 3): y += np.sin(2*np.pi*f*2**(det/1200)*tt)
    return lp(y/len(freqs)/2, 1400)*env(n, 0.4, 0.4)*0.16
def bass(f, dur):
    n = int(dur*SR); tt = np.arange(n)/SR
    return np.sin(2*np.pi*f/2*tt)*env(n, 0.02, 0.15)*0.30
bt, bi = 0.0, 0
while bt < DUR:
    root, notes = chords[bi % 4]
    if bt > 52: root, notes = chords[0]  # resolve home for payoff tail
    place(music, pad(notes[:3], bar+0.3), bt, 0.9)
    place(music, bass(root, bar*0.95), bt, 0.8)
    for i in range(8):
        place(music, pluck(notes[[0, 1, 2, 3, 2, 1, 2, 3][i]]), bt+i*step, 0.32,
              pan=(-0.25 if i % 2 else 0.25))
    bt += bar; bi += 1
for i, f in enumerate([659.25, 783.99, 1046.5]):  # success sparkle
    place(music, pluck(f, 0.9), T["15"]["start"]+0.05+i*0.13, 0.5)
# duck under VO (-5 dB) + arc: dip before caps reveal, lift payoff
vo_env = lp(np.abs(vo), 18); vo_env /= (vo_env.max()+1e-9)
music *= (1-0.72*np.clip(vo_env*2.6, 0, 1))[:, None]
tt = np.arange(N)/SR; arc = np.ones(N)*0.85
arc[tt < 6.9] = 0.70
dip = (tt > T["12"]["end"]-0.2) & (tt < T["13"]["start"]+0.4); arc[dip] = 0.32
arc[tt >= T["15"]["start"]] = 1.18
arc[tt >= T["16"]["start"]] = 1.05
music *= lp(arc, 2.0)[:, None]

# ---- home ambience + diegetic SFX (seeded, synthesized)
amb = np.zeros((N, 2)); sfx = np.zeros((N, 2))
noise = rng.standard_normal(N)
place(amb, lp(noise, 380)*0.030, 0, 1)                       # room tone
hum = (np.sin(2*np.pi*100*tt)*0.010 + np.sin(2*np.pi*200*tt)*0.004)
hum[:int(10.5*SR)] = 0; hum[int(20.5*SR):] = 0               # fridge hum, clue 1
place(amb, hum, 0, 1)
for bt0 in rng.uniform(1, 58, 16):                           # window birds
    n = int(0.16*SR); t2 = np.arange(n)/SR; f0 = rng.uniform(2400, 3800)
    place(amb, np.sin(2*np.pi*(f0*t2+900*t2**2))*env(n, 0.02, 0.06)*0.035,
          bt0, 1, pan=rng.uniform(-0.7, 0.7))
tick = hp(rng.standard_normal(int(0.03*SR)), 3000)*env(int(0.03*SR), 0.002, 0.02)*0.05
for t0 in np.arange(0.5, 60, 1.0): place(amb, tick, t0, 1, pan=-0.5)  # wall clock
purr_n = int(3.2*SR); pt = np.arange(purr_n)/SR              # Mochi purr
purr = np.sin(2*np.pi*52*pt)*(0.5+0.5*np.sin(2*np.pi*24*pt))**2*0.05
place(amb, purr*env(purr_n, 0.3, 0.3), T["09"]["start"]+0.2, 1, pan=0.3)
place(amb, purr*env(purr_n, 0.3, 0.3), T["16"]["start"]+0.2, 1, pan=0.3)

def bell(f=2093, dur=0.5, gain=0.07):
    t2 = np.arange(int(dur*SR))/SR
    return (np.sin(2*np.pi*f*t2)+0.5*np.sin(2*np.pi*f*1.34*t2))*np.exp(-t2*9)*gain
for ft in np.arange(T["01"]["start"]+0.05, T["01"]["start"]+1.1, 0.34):  # footsteps in
    place(sfx, lp(rng.standard_normal(int(0.07*SR)), 500)
          * env(int(0.07*SR), 0.005, 0.05)*0.16, ft, 1, pan=rng.uniform(-0.3, 0.3))
paper = hp(rng.standard_normal(int(0.35*SR)), 2500)*env(int(0.35*SR), 0.03, 0.15)*0.09
place(sfx, paper, T["05"]["start"]+0.1, 1, pan=-0.3)         # recipe note
place(sfx, bell(1568, 0.7, 0.06), T["06"]["end"]-0.1, 1, pan=0.3)   # clue chime
place(sfx, bell(2637, 0.35, 0.05), T["09"]["start"]+0.3, 1, pan=0.4)  # collar bell
place(sfx, bell(2637, 0.35, 0.05), T["10"]["start"]+0.15, 1, pan=0.4)
def typing(t0, dur):
    for ct in np.arange(t0, t0+dur, 0.16):
        place(sfx, hp(rng.standard_normal(int(0.025*SR)), 2000)
              * env(int(0.025*SR), 0.002, 0.018)*0.045, ct+rng.uniform(0, 0.05), 1, pan=0.2)
typing(T["11"]["end"]-0.9, 0.9); typing(T["14"]["end"]-0.7, 0.7)   # tablet typing (quiet, tail only)
buzz_t = np.arange(int(0.28*SR))/SR                          # wrong-password buzz
buzz = np.sign(np.sin(2*np.pi*155*buzz_t))*0.05*env(len(buzz_t), 0.01, 0.05)
place(sfx, lp(buzz, 900), T["12"]["start"]-0.32, 1)
place(sfx, bell(1046, 0.4, 0.06), T["13"]["start"]+0.1, 1, pan=-0.3)  # router beep
place(sfx, bell(1318, 0.6, 0.07), T["15"]["end"]-0.5, 1)     # connected blip
place(sfx, bell(2637, 0.5, 0.05), T["17"]["end"]+0.15, 1, pan=0.4)  # Mochi bell out

mix = np.zeros((N, 2))
mix[:, 0] += vo*0.92; mix[:, 1] += vo*0.92
mix += music*0.50 + amb*0.7 + sfx*0.9
mix[int(59.4*SR):] *= np.linspace(1, 0.25, int(0.6*SR))[:, None]  # gentle tail
sf.write(os.path.join(HERE, "premaster.wav"), mix, SR, subtype="PCM_16")
json.dump({"timeline": timeline, "words": 137, "duration_s": DUR,
           "post": {"LEO": {"pitch_st": 0, "tempo": 1.0},
                    "GRANDMA": {"pitch_st": 0, "tempo": 1.0}},
           "highlight_post": post_plan},
          open(os.path.join(HERE, "timeline.json"), "w"), indent=1)
print("premaster peak", round(float(np.max(np.abs(mix))), 3))

# ---- loudnorm two-pass -> master exactly 60.000 s, -14 LUFS, TP <= -1.5
pre = os.path.join(HERE, "premaster.wav"); master = os.path.join(HERE, "master-60s.wav")
meas = subprocess.run(["ffmpeg", "-i", pre, "-af",
                       "loudnorm=I=-14:TP=-1.8:LRA=11:print_format=json",
                       "-f", "null", "-"], capture_output=True, text=True).stderr
m = json.loads(meas[meas.rindex("{"):meas.rindex("}")+1])
af = (f"loudnorm=I=-14:TP=-1.8:LRA=11:measured_I={m['input_i']}:"
      f"measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
      f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:"
      f"linear=true,aresample={SR},apad,atrim=0:{DUR}")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", pre, "-af", af,
                "-c:a", "pcm_s16le", master], check=True)
x, _ = sf.read(master)
assert len(x) == N, f"master samples {len(x)} != {N}"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", master, "-c:a", "libmp3lame",
                "-b:a", "192k", os.path.join(HERE, "master-60s.mp3")], check=True)
m4a = "/tmp/cerpung-grandma-60s.m4a"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", master, "-c:a", "aac",
                "-b:a", "192k", "-movflags", "+faststart", m4a], check=True)
pub = os.path.join(HERE, "..", "..", "public", "cerpung-grandma-60s.m4a.b64")
with open(m4a, "rb") as fh, open(pub, "wb") as out:
    out.write(base64.encodebytes(fh.read()))
print("master + mp3 + public b64 written")
