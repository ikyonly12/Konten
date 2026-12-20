#!/usr/bin/env python3
"""Cerpung "He Returned the Same TV 47 Times" 60s mix.

VO: Kokoro phrases (audio-phrases/), DAN am_michael/am_fenrir blend,
MAYA af_heart/af_bella blend, no global pitch post, identical light EQ
for both speakers (RMS parity before emotion gain). Highlight chunks get
+1.8 dB and non-highlight chunks -0.7 dB inside each line before the line
is normalized to its class target, so emphasis contrast survives parity.
Optional highlight-post.json (from gate.py) applies LOCAL post on
highlight-word segments only: tempo-only and pitch-only rubberband as
SEPARATE passes (never combined), plus gain, 40 ms crossfades.
Music/store ambience/diegetic SFX procedural (seeded), music ducked
under VO (attack/release follower), pre-payoff hush before line 13.
Macro-dynamics arc (overnight audit 2026-12-21): whole-mix gain per
narrative segment (quiet flashback/setup, loud payoff) so LRA widens
without changing VO/music ratio inside a line; mastering is peak
limiter + ONE linear gain to -14 LUFS (dynamic loudnorm rode the gain
and squashed premaster LRA 2.9 -> master 2.0). Outputs vo-stem.wav,
vo-envelope.json (30 fps per speaker, for mouth flap), premaster.wav,
timeline.json and master-60s.wav/.mp3/.m4a (60.000 s, TP <= -1.5).
Run: ~/workspace/tools/tts-torch-venv/bin/python mix.py
"""
import json, math, os, subprocess
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000; DUR = 60.0; N = int(SR*DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(20261221)
TARGET_RMS = {"hook": 0.125, "excited": 0.118, "neutral": 0.110,
              "warm": 0.110, "payoff": 0.128}  # same targets both speakers
SILENCE_CAP = 0.65

# Structured beat per line (mirror of SCRIPT.md beat sheet; audit gate 1:
# choreography is derived from {speaker, listener, gaze target, stop
# point, shot, highlight word, listener reaction}, not a template path).
STOP = {"DAN": "floor mark left-front of returns counter",
        "MAYA": "behind returns counter right"}
BEATS = {
 "01": {"listener":"MAYA","eyeline":"MAYA, then receipt on 'forty-seventh'",
        "expression":"DAN easy half-smile / MAYA brows up, mouth neutral",
        "action":"DAN stops at floor mark, sets receipt on counter, huge TV box beside him",
        "camera":"wide two-shot push-in, anchor 'forty-seventh'",
        "insert":"receipt 'RETURN #47 - $299.00' readable before 'forty-seventh', dwell>=0.8s; RETURNS sign + MAYA name tag; policy sign still hidden by TV box"},
 "02": {"listener":"DAN","eyeline":"TV box on 'bigger', back to DAN on 'car'",
        "expression":"MAYA incredulous / DAN quietly proud",
        "action":"MAYA stops facing DAN, hands measure box width",
        "camera":"two-shot shift right, anchor 'bigger'",
        "insert":"box size label '85in' readable"},
 "03": {"listener":"MAYA","eyeline":"receipt on 'receipt', MAYA on 'two ninety-nine'",
        "expression":"DAN deadpan / MAYA suspicious squint",
        "action":"DAN taps receipt twice (hand to target)",
        "camera":"push-in to receipt between them, anchor 'receipt'",
        "insert":"receipt '$299.00' large readable, dwell>=0.8s"},
 "04": {"listener":"DAN","eyeline":"small TV on 'smallest'",
        "expression":"MAYA wry remembering / DAN relaxed",
        "action":"flashback match cut on receipt stamp; MAYA slides small 24in TV to DAN, same counter/stop marks",
        "camera":"wider two-shot, anchor 'smallest'",
        "insert":"small TV price tag '$299' + '24in' label readable before 'smallest'"},
 "05": {"listener":"MAYA","eyeline":"policy sign on 'sign', MAYA on 'Ever'",
        "expression":"DAN pointedly clear / MAYA swallows",
        "action":"DAN points at policy sign (arm on target side), MAYA turns to follow",
        "camera":"tilt/push to sign behind MAYA, anchor 'No questions' (arrive -0.3s)",
        "insert":"policy sign first fully readable 'NO QUESTIONS. NO DEADLINE. EVER.', dwell>=1.2s"},
 "06": {"listener":"DAN","eyeline":"TV wall on 'bigger', DAN on 'sale'",
        "expression":"MAYA resigned, counting / DAN nods",
        "action":"MAYA points along growing TV row",
        "camera":"short pan following MAYA hand, anchor 'bigger'",
        "insert":"sale tag 'SALE $299' on bigger TV readable"},
 "07": {"listener":"MAYA","eyeline":"price tag on 'exactly', old TV box on 'last week's'",
        "expression":"DAN pleased-logical / MAYA sighs",
        "action":"DAN pushes last week's TV box onto counter",
        "camera":"two-shot, push-in price tag, anchor 'exactly'",
        "insert":"price tag '$299' beside refund receipt '$299.00' readable"},
 "08": {"listener":"DAN","eyeline":"DAN throughout, his closed wallet on 'never'",
        "expression":"MAYA amazed-annoyed / DAN shrugs",
        "action":"MAYA hands over bigger TV box; DAN never opens wallet",
        "camera":"two-shot, anchor 'never'",
        "insert":"size label one step up + '$299' tag readable"},
 "09": {"listener":"MAYA","eyeline":"each size label as named",
        "expression":"DAN prouder each cut / MAYA tireder each cut",
        "action":"escalation montage, match cut mid-action per size 32/43/55/65in, both return to stop marks facing each other",
        "camera":"locked two-shot, gradual push-in, anchor each size number",
        "insert":"labels '32in','43in','55in','65in' + return counter #8/#19/#31/#40 readable in turn"},
 "10": {"listener":"DAN","eyeline":"75in/85in labels, then manager silhouette on 'manager'",
        "expression":"MAYA exhausted / DAN calm",
        "action":"75in then 85in boxes (counter #44/#46); manager steps into background, raises stopping hand",
        "camera":"two-shot widens, anchor 'manager'",
        "insert":"labels '75in','85in' + counter '#46' readable"},
 "11": {"listener":"MAYA","eyeline":"policy sign on 'sign', departing manager on 'quietly'",
        "expression":"DAN deadpan / MAYA suppresses smile",
        "action":"manager reads policy sign, lowers hand, walks away; DAN points at sign once",
        "camera":"two-shot, push-in sign, anchor 'sign'",
        "insert":"policy sign 'NO QUESTIONS. NO DEADLINE. EVER.' readable, dwell>=0.8s"},
 "12": {"listener":"DAN","eyeline":"receipt on 'forty-seven', register screen on 'Refund'",
        "expression":"MAYA formally resigned / DAN waits",
        "action":"present day match cut on stamp; MAYA stamps receipt, register beeps, refund receipt prints; then ~1.0s pre-payoff hush, both still facing each other",
        "camera":"push-in receipt/register between them, anchor 'forty-seven'",
        "insert":"stamp 'RETURN #47' + register 'REFUND $299.00' readable, dwell>=0.8s"},
 "13": {"listener":"MAYA","eyeline":"biggest TV on far wall on 'biggest', MAYA at line end",
        "expression":"DAN quietly certain / MAYA freezes",
        "action":"DAN points at 98in TV (size label still covered by sale banner), stops facing MAYA",
        "camera":"two-shot push toward point direction, anchor 'biggest'",
        "insert":"biggest TV full in frame, SALE banner visible, price not yet readable"},
 "14": {"listener":"DAN","eyeline":"98in TV on 'ninety-eight', price tag on 'two ninety-nine'",
        "expression":"MAYA disbelieving, melting / DAN small smile",
        "action":"banner shifts / MAYA points at price tag",
        "camera":"push-in price tag, anchor 'ninety-eight' (label arrives -0.3s)",
        "insert":"label '98in' + tag 'SALE $299' readable, dwell>=1.0s"},
 "15": {"listener":"MAYA","eyeline":"first receipt on 'first', 98in TV on 'last'",
        "expression":"DAN warmly pleased / MAYA small surrender laugh",
        "action":"DAN sets $299 receipt on counter, MAYA slides it to register",
        "camera":"two-shot, anchor 'first'",
        "insert":"receipt '$299.00' and '98in' label readable in one frame"},
 "16": {"listener":"DAN","eyeline":"policy sign on 'No questions', DAN on 'deadline'",
        "expression":"MAYA formally quoting, wry smile / DAN waits for punchline",
        "action":"MAYA thumbs toward policy sign",
        "camera":"two-shot, push-in sign, anchor 'deadline'",
        "insert":"policy sign readable, dwell>=0.8s"},
 "17": {"listener":"MAYA","eyeline":"MAYA on 'Ever', sliding door on 'next Friday', back to MAYA",
        "expression":"DAN deadpan smile / MAYA eyes-closed resigned, then smiles",
        "action":"DAN pushes cart with 98in TV one step toward door (match-on-action, never passes MAYA), small wave",
        "camera":"pull-back to hook composition (loop echo), anchor 'Friday'",
        "insert":"receipt 'RETURN #47 - $299.00' on counter + '98in' label readable in final frame"},
}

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
    src, dst = f"/tmp/tv-{tag}-in.wav", f"/tmp/tv-{tag}-out.wav"
    sf.write(src, x, sr_in, subtype="PCM_16")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af", af, dst],
                   check=True)
    y, _ = sf.read(dst); return y.astype(np.float64)

def process_chunk(fn, hl_pos):
    x, sr0 = sf.read(os.path.join(HERE, "audio-phrases", fn))
    x = x.astype(np.float64)
    # identical light EQ both speakers: articulation clean, effects minimal
    af = f"aresample={SR},highpass=f=70,equalizer=f=4000:t=o:w=1:g=1.5"
    x = ffmpeg_af(x, af, fn.replace(".wav", ""), sr_in=sr0)
    idx = np.where(np.abs(x) > 0.015)[0]
    a = max(0, idx[0]-int(0.01*SR)); b = min(len(x), idx[-1]+int(0.03*SR))
    x = cap_silence(x[a:b], SILENCE_CAP)
    gain_db = 1.8 if hl_pos else -0.7  # emphasis contrast inside the line
    x = x * 10**(gain_db/20)
    f = int(0.008*SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    return x

def apply_highlight_post(line, plan):
    ordered = [p for p in plan if p["word"] == "__line__"] + \
        sorted([p for p in plan if p["word"] != "__line__"],
               key=lambda p: -p["start"])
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
        parts.append(process_chunk(c["file"], c["hl_pos"]))
        pauses.append(c["pause_after"])
    speech = sum(len(p) for p in parts)/SR
    budget = (w1-w0) - speech
    pause_scale = 1.0
    if sum(pauses) > budget and sum(pauses) > 0:
        pause_scale = max(0.55, budget/sum(pauses))
        pauses = [max(0.10, p*pause_scale) if p else 0 for p in pauses]
    buf = []
    for part, pause in zip(parts, pauses):
        buf.append(part)
        if pause: buf.append(np.zeros(int(pause*SR)))
    line = np.concatenate(buf)
    sp_mask = np.abs(line) > 0.015
    rms = float(np.sqrt(np.mean(line[sp_mask]**2))) + 1e-9
    gain = min(6.0, max(0.5, TARGET_RMS[rec["gain_class"]]/rms))
    line = line*gain
    if lid in post_plan:
        line = apply_highlight_post(line, post_plan[lid])
    next_start = phrases["lines"][li+1]["window"][0] if li+1 < len(phrases["lines"]) else 59.35
    allowed = next_start-0.22-w0
    fit_tempo = 1.0
    if len(line)/SR > allowed:
        fit_tempo = min(1.12, (len(line)/SR)/allowed)
        line = ffmpeg_af(line, f"rubberband=tempo={fit_tempo:.3f}:pitch=1.0:"
                               f"formant=preserved:pitchq=quality", "fit")
        print(f"  fit {lid}: tempo-only x{fit_tempo:.3f} -> {len(line)/SR:.2f}s "
              f"(allowed {allowed:.2f})")
    s = int(w0*SR); e = min(N, s+len(line))
    vo[s:e] += line[:e-s]
    beat = dict(BEATS[lid]); beat["stop_point"] = STOP[spk]
    beat["highlight"] = rec["highlights"][0]["word"]
    timeline.append({"id": lid, "speaker": spk, "start": w0,
                     "end": round(w0+len(line)/SR, 3), "window": [w0, w1],
                     "text": rec["text"], "highlights": rec["highlights"],
                     "gain_class": rec["gain_class"],
                     "gain_db": round(20*math.log10(gain), 2),
                     "speech_s": round(speech, 3),
                     "pauses_s": [round(p, 3) for p in pauses],
                     "pause_scale": round(pause_scale, 3),
                     "fit_tempo": round(fit_tempo, 3), "beat": beat})
    print(lid, spk, w0, "->", timeline[-1]["end"], f"(window end {w1})",
          f"gain {20*math.log10(gain):+.1f}dB pause_scale={pause_scale:.2f}")
sf.write(os.path.join(HERE, "vo-stem.wav"), vo, SR, subtype="PCM_16")

# VO envelope 30 fps per speaker (mouth flap source of truth; scene
# VO_ENVELOPE is synced from this file by sync_scene_data.py).
# Frame RMS normalized /0.22, causal decay smoothing, zero outside the
# speaker's own lines so the listener's mouth stays neutral.
FPS = 30; FRAMES = int(DUR*FPS); spf = SR//FPS
frame_rms = np.sqrt(np.mean(vo[:FRAMES*spf].reshape(FRAMES, spf)**2, axis=1))
envelope = {}
for spk in ("DAN", "MAYA"):
    vals = np.zeros(FRAMES)
    for t in timeline:
        if t["speaker"] != spk: continue
        a, b = int(t["start"]*FPS), min(FRAMES, int(math.ceil(t["end"]*FPS)))
        seg = np.clip(frame_rms[a:b]/0.22, 0, 1)
        for i in range(1, len(seg)): seg[i] = max(seg[i], 0.6*seg[i-1])
        vals[a:b] = seg  # decay inside the line only, zero outside
    envelope[spk] = [round(float(v), 3) for v in vals]
json.dump({"fps": FPS, "frames": FRAMES, "source": "vo-stem.wav frame RMS/0.22",
           "speakers": envelope},
          open(os.path.join(HERE, "vo-envelope.json"), "w"), indent=1)
print("vo-envelope.json written", {k: sum(v > 0.06 for v in vals)
                                   for k, vals in envelope.items()})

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
# ---- music: bright store pluck arpeggio + pad + bass, G C D Em, 104 BPM 8ths
music = np.zeros((N, 2))
chords = [(196.0, [392.0, 493.88, 587.33, 783.99]),
          (261.63, [523.25, 659.25, 783.99, 1046.5]),
          (293.66, [587.33, 739.99, 880.0, 1174.66]),
          (164.81, [329.63, 493.88, 659.25, 987.77])]
step = 60/104/2; bar = step*8
def pluck(f, dur=0.5):
    n = int(dur*SR); tt = np.arange(n)/SR
    return (np.sin(2*np.pi*f*tt)+0.4*np.sin(4*np.pi*f*tt)+0.15*np.sin(6*np.pi*f*tt)) \
        * np.exp(-tt*7.5)*0.5
def pad(freqs, dur):
    n = int(dur*SR); tt = np.arange(n)/SR; y = np.zeros(n)
    for f in freqs:
        for det in (-3, 3): y += np.sin(2*np.pi*f*2**(det/1200)*tt)
    return lp(y/len(freqs)/2, 1500)*env(n, 0.4, 0.4)*0.15
def bass(f, dur):
    n = int(dur*SR); tt = np.arange(n)/SR
    return np.sin(2*np.pi*f/2*tt)*env(n, 0.02, 0.15)*0.28
bt, bi = 0.0, 0
while bt < DUR:
    root, notes = chords[bi % 4]
    if bt > 50: root, notes = chords[0]
    place(music, pad(notes[:3], bar+0.3), bt, 0.9)
    place(music, bass(root, bar*0.95), bt, 0.8)
    for i in range(8):
        place(music, pluck(notes[[0, 1, 2, 3, 2, 1, 2, 3][i]]), bt+i*step, 0.30,
              pan=(-0.25 if i % 2 else 0.25))
    bt += bar; bi += 1
for i, f in enumerate([587.33, 783.99, 1174.66]):  # payoff sparkle, line 15
    place(music, pluck(f, 0.9), T["15"]["start"]+0.05+i*0.13, 0.5)
# payoff-entrance stinger out of the hush (line 13 "biggest" ~45.88):
# soft low pluck chord, under the voice, one shot only (not per joke)
for f in (196.0, 293.66, 392.0):
    place(music, pluck(f, 1.1), T["13"]["start"]+0.02, 0.34)
# Duck under VO: attack/release follower (attack ~12 ms so the first
# syllable is clear, release ~350 ms so music does not pump between
# words; depth 0.80, follower normalized /0.35 so music swells back
# in inter-line gaps instead of staying pinned down).
vo_abs = np.abs(vo)
follow = np.zeros(N); level = 0.0
a_att = 1-math.exp(-1/(0.012*SR)); a_rel = 1-math.exp(-1/(0.250*SR))
# block follower at 1 ms hops (deterministic, cheap)
hop = SR//1000
for i in range(0, N, hop):
    peak = float(vo_abs[i:i+hop].max()) if i < N else 0.0
    level += (a_att if peak > level else a_rel)*(peak-level)
    follow[i:i+hop] = level
music *= (1-0.80*np.clip(follow/0.35, 0, 1))[:, None]
# music arc: intro low, flashback intimate, escalation build, hush
# before payoff, payoff lift, callback settle BELOW payoff (line 17
# residual was only -2.5 dB under VO), drop-out before "Ever."
tt = np.arange(N)/SR; arc = np.ones(N)*0.85
arc[tt < 7.7] = 0.66
arc[(tt >= T["04"]["start"]) & (tt < T["07"]["start"])] = 0.62
arc[(tt >= T["09"]["start"]) & (tt < T["12"]["start"])] = 0.95
hush = (tt > T["12"]["end"]-0.1) & (tt < T["13"]["start"]+0.3); arc[hush] = 0.12
arc[tt >= T["15"]["start"]] = 1.32
arc[tt >= T["16"]["start"]] = 0.82
arc[(tt >= T["16"]["end"]) & (tt < T["17"]["start"]+0.1)] = 0.25
music *= lp(arc, 2.0)[:, None]

# ---- store ambience + diegetic SFX (seeded, synthesized)
amb = np.zeros((N, 2)); sfx = np.zeros((N, 2))
noise = rng.standard_normal(N)
place(amb, lp(noise, 420)*0.026, 0, 1)                       # room tone
hum = np.sin(2*np.pi*120*tt)*0.006 + np.sin(2*np.pi*240*tt)*0.003
place(amb, hum, 0, 1)                                        # AC/display hum
for t0 in rng.uniform(2, 58, 10):                            # distant cart squeaks
    n = int(0.12*SR); t2 = np.arange(n)/SR; f0 = rng.uniform(1800, 2600)
    place(amb, np.sin(2*np.pi*(f0*t2-500*t2**2))*env(n, 0.02, 0.05)*0.012,
          t0, 1, pan=rng.uniform(-0.8, 0.8))

amb_gain = np.ones(N)  # room tone thins in the hush, never digital-zero
amb_gain[(tt > T["12"]["end"]) & (tt < T["13"]["start"])] = 0.5
amb *= lp(amb_gain, 3.0)[:, None]

def beep(f=1568, dur=0.14, gain=0.055):
    t2 = np.arange(int(dur*SR))/SR
    return np.sin(2*np.pi*f*t2)*env(len(t2), 0.005, 0.04)*gain
def paper(dur=0.35, gain=0.08):
    return hp(rng.standard_normal(int(dur*SR)), 2500)*env(int(dur*SR), 0.03, 0.15)*gain
def cardboard(dur=0.4, gain=0.13):
    thump = lp(rng.standard_normal(int(dur*SR)), 380)*env(int(dur*SR), 0.008, 0.22)
    rustle = hp(rng.standard_normal(int(dur*SR)), 1800)*env(int(dur*SR), 0.05, 0.2)*0.35
    return (thump+rustle)*gain
def sliding_door(t0):
    n = int(0.9*SR)
    swell = lp(rng.standard_normal(n), 900)*np.sin(np.pi*np.arange(n)/n)**2*0.10
    place(sfx, swell, t0, 1, pan=-0.4)
    place(sfx, beep(2093, 0.12, 0.035), t0+0.55, 1, pan=-0.4)  # door chime

sliding_door(0.02)                                           # Dan enters (hook)
place(sfx, cardboard(), T["01"]["start"]+0.35, 1, pan=-0.3)  # huge box set down
place(sfx, paper(), T["03"]["start"]+0.9, 1, pan=0.1)        # receipt tap
place(sfx, cardboard(0.3, 0.09), T["04"]["start"]+0.2, 1, pan=0.3)  # small TV
place(sfx, paper(0.25, 0.06), T["07"]["start"]+1.6, 1, pan=0.2)     # refund receipt
place(sfx, cardboard(), T["08"]["start"]+0.25, 1, pan=0.3)   # bigger box handed over
for i in range(4):                                           # size escalation 09
    place(sfx, cardboard(0.32, 0.10+0.015*i), T["09"]["start"]+0.15+i*0.82, 1,
          pan=-0.2+0.1*i)
for i in range(2):                                           # 75/85in boxes 10
    place(sfx, cardboard(0.36, 0.14), T["10"]["start"]+0.15+i*0.85, 1, pan=0.25)
place(sfx, paper(0.2, 0.07), T["12"]["start"]+0.55, 1, pan=0.2)     # stamp
place(sfx, beep(1568, 0.14, 0.06), T["12"]["start"]+1.75, 1, pan=0.35)  # register
place(sfx, paper(0.45, 0.07), T["12"]["start"]+1.95, 1, pan=0.35)   # refund print
place(sfx, paper(0.22, 0.06), T["14"]["start"]+0.75, 1, pan=0.45)   # price-tag flip
place(sfx, beep(1568, 0.14, 0.055), T["15"]["start"]+1.5, 1, pan=0.35)  # register
place(sfx, beep(2093, 0.18, 0.05), T["15"]["end"]-0.25, 1, pan=0.35)    # sale done
for i in range(5):                                           # cart wheels out 17
    place(sfx, hp(rng.standard_normal(int(0.05*SR)), 1200)
          * env(int(0.05*SR), 0.005, 0.035)*0.032,
          T["17"]["start"]+0.9+i*0.28, 1, pan=-0.3+0.12*i)
sliding_door(59.32)                                          # door after Maya tail, loop echo

mix = np.zeros((N, 2))
mix[:, 0] += vo*0.92; mix[:, 1] += vo*0.92
mix += music*0.50 + amb*0.7 + sfx*0.9
# Macro-dynamics arc (dB per line, whole mix: VO/music ratio inside a
# line is untouched, so intelligibility margin is preserved while the
# 3 s short-term loudness distribution widens -> LRA). Ramps sit in the
# inter-line gaps; the pre-payoff hush dips further, then line 13
# enters hot out of the hole. Quiet lines are acting dynamics
# (flashback/setup), loud lines are the payoff -- not random riding.
ARC_DB = {"01": 1.0, "02": 0.5, "03": -0.5, "04": -1.6, "05": -0.5,
          "06": -1.3, "07": -1.2, "08": -0.2, "09": 0.0, "10": 0.5,
          "11": -1.0, "12": 0.7, "13": 1.7, "14": 1.9, "15": 2.1,
          "16": -0.3, "17": 0.9}
pts = [(0.0, ARC_DB["01"])]
for i, t in enumerate(timeline):
    v = ARC_DB[t["id"]]
    if i == 0:
        pts.append((t["end"], v)); continue
    prev = timeline[i-1]; mid = (prev["end"]+t["start"])/2
    if t["id"] == "13":
        pts += [(prev["end"]+0.05, -1.2), (t["start"]-0.18, -1.2),
                (t["start"], v), (t["end"], v)]
    else:
        pts += [(mid-0.12, ARC_DB[prev["id"]]), (mid+0.12, v), (t["end"], v)]
pts.append((DUR, ARC_DB["17"]))
arc_db = np.interp(tt, [p[0] for p in pts], [p[1] for p in pts])
kernel = np.ones(2401)/2401  # 50 ms smoothing, no zipper/clicks
arc_db = np.convolve(np.pad(arc_db, (1200, 1200), mode="edge"),
                     kernel, mode="valid")[:N]
mix *= (10**(arc_db/20))[:, None]
mix[int(59.55*SR):] *= np.linspace(1, 0.3, int(0.45*SR))[:, None]
# constant peak headroom so premaster PCM16 never clips the payoff
peak = float(np.max(np.abs(mix)))
if peak > 0.89: mix *= 0.89/peak
sf.write(os.path.join(HERE, "premaster.wav"), mix, SR, subtype="PCM_16")
json.dump({"timeline": timeline, "words": 135, "duration_s": DUR,
           "casting": phrases["casting"],
           "post": {"DAN": {"pitch_st": 0, "tempo": 1.0},
                    "MAYA": {"pitch_st": 0, "tempo": 1.0}},
           "highlight_post": post_plan},
          open(os.path.join(HERE, "timeline.json"), "w"), indent=1)
print("premaster peak", round(float(np.max(np.abs(mix))), 3))

# ---- mastering: peak limiter + ONE linear gain -> exactly 60.000 s,
# -14 LUFS, TP <= -1.5. (Dynamic loudnorm fell back from linear=true
# because the +5 dB gain would breach TP, then rode gain on a 3 s
# window and squashed LRA 2.9 -> 2.0; a peak-only limiter + constant
# gain preserves the macro arc.) Iterate limit so predicted TP lands
# <= -1.6 dBTP (alimiter overshoots its ceiling by ~0.5 dB).
pre = os.path.join(HERE, "premaster.wav"); master = os.path.join(HERE, "master-60s.wav")
def measure(path):
    out = subprocess.run(["ffmpeg", "-i", path, "-af",
                          "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(out[out.rindex("{"):out.rindex("}")+1])
    return float(m["input_i"]), float(m["input_tp"]), float(m["input_lra"])
limit = 0.42
for _ in range(4):
    limited = "/tmp/tv-limited.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", pre, "-af",
                    f"alimiter=limit={limit}:attack=2:release=80:level=false",
                    "-c:a", "pcm_s16le", limited], check=True)
    li, ltp, llra = measure(limited)
    gain_db = -14.0-li
    print(f"limited limit={limit:.3f} I={li:.2f} TP={ltp:.2f} LRA={llra:.2f} "
          f"-> gain {gain_db:+.2f} dB, predicted TP {ltp+gain_db:.2f}")
    if ltp+gain_db <= -1.6: break
    limit *= 10**((-1.6-(ltp+gain_db))/20)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", limited, "-af",
                f"volume={gain_db:.3f}dB,aresample={SR},apad,atrim=0:{DUR}",
                "-c:a", "pcm_s16le", master], check=True)
x, _ = sf.read(master)
assert len(x) == N, f"master samples {len(x)} != {N}"
mi, mtp, mlra = measure(master)
print(f"master I={mi:.2f} LUFS TP={mtp:.2f} dBTP LRA={mlra:.2f} LU")
assert mtp <= -1.5, f"master TP {mtp} > -1.5"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", master, "-c:a", "libmp3lame",
                "-b:a", "192k", os.path.join(HERE, "master-60s.mp3")], check=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", master, "-c:a", "aac",
                "-b:a", "192k", os.path.join(HERE, "master-60s.m4a")], check=True)
print("master + mp3 + m4a written")
