#!/usr/bin/env python3
"""v2 audio: Kokoro am_michael narration + fully procedural original music /
ambience / foley (no samples, licence-clear). Phase dynamics, voice ducking,
0.3s hush before the memory line, master -14 LUFS (ffmpeg loudnorm 2-pass).
Outputs audio/master.wav + audio/timing.json (beat starts/ends)."""
import json, math, os, subprocess, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

SR = 48000
BEATS = [
    "There's a river under your street, and it's not the sewer.",
    "Follow one raindrop.",
    "Your house has two exits.",
    "Toilet and sink water goes to treatment.",
    "But rain on your driveway? Different pipe. No filter. No treatment.",
    "Leaves, oil, and fertilizer ride along.",
    "In most towns with separate pipes, it runs straight to a creek, river, or lake.",
    "Some older cities combine both pipes. About forty million people live there.",
    "So your curb drain isn't a trash can.",
    "It's the front door of the water your kids play in.",
    "Only rain down the drain, because that drain is already a river.",  # memory line
    "Does your street flood when it rains? Tell me your city.",
]
MEMORY = 10
GAP = 0.16          # tight gaps -> pace
HUSH = 0.46         # gap before memory line (0.3s+ of true hush after decay)
HEAD, TAIL = 0.25, 1.7   # tail: music/rain resolve + loop breath

def synth():
    k = Kokoro(os.path.expanduser('~/workspace/tools/kokoro/kokoro-v1.0.onnx'),
               os.path.expanduser('~/workspace/tools/kokoro/voices-v1.0.bin'))
    clips = []
    for i, text in enumerate(BEATS):
        s, sr = k.create(text, voice='am_michael', speed=0.90, lang='en-us')
        s = np.asarray(s, dtype=np.float64)
        # trim near-silence edges, keep 30ms
        env = np.abs(s)
        idx = np.where(env > 0.012)[0]
        a = max(0, idx[0] - int(0.03 * sr)); b = min(len(s), idx[-1] + int(0.05 * sr))
        s = s[a:b]
        # resample 24k -> 48k (linear; voice band-limited anyway)
        x_old = np.linspace(0, 1, len(s)); x_new = np.linspace(0, 1, int(len(s) * SR / sr))
        s = np.interp(x_new, x_old, s)
        clips.append(s)
        print(f'beat {i}: {len(s)/SR:.2f}s  {text[:48]}')
    return clips

def layout(clips):
    starts, t = [], HEAD
    for i, c in enumerate(clips):
        starts.append(t)
        t += len(c) / SR + (HUSH if i + 1 == MEMORY else GAP)
    dur = t - GAP + TAIL
    # round duration to whole 0.5s for clean loop periods
    dur = math.ceil(dur * 2) / 2
    voice = np.zeros(int(dur * SR))
    beats = []
    for i, (c, st) in enumerate(zip(clips, starts)):
        a = int(st * SR); voice[a:a + len(c)] += c
        beats.append({'start': round(st, 3), 'end': round(st + len(c) / SR, 3), 'text': BEATS[i]})
    return voice, beats, dur

# ---------- procedural music: warm plucked arpeggio + pad, phase arc ----------
def note(freq, t0, dur, amp, kind='pluck'):
    n = int(dur * SR); t = np.arange(n) / SR
    if kind == 'pluck':
        y = (np.sin(2 * np.pi * freq * t) + 0.45 * np.sin(4 * np.pi * freq * t)
             + 0.18 * np.sin(6 * np.pi * freq * t)) * np.exp(-t * 3.2)
        y *= np.minimum(1, t / 0.008)
    else:  # pad
        y = (np.sin(2 * np.pi * freq * t) + 0.5 * np.sin(2 * np.pi * freq * 1.005 * t)
             + 0.25 * np.sin(4 * np.pi * freq * t))
        y *= np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.6)
    return t0, amp * y

def music(dur, beats):
    # C major pastel: C - Am - F - G, 8th-note plucks; intensity by phase
    chords = [[261.63, 329.63, 392.00, 523.25], [220.00, 261.63, 329.63, 440.00],
              [174.61, 220.00, 261.63, 349.23], [196.00, 246.94, 293.66, 392.00]]
    out = np.zeros((int(dur * SR), 2))
    bar = 2.4  # seconds per chord
    mem_t = beats[MEMORY]['start']
    creek_t = beats[9]['start']
    t = 0.0; step = 0
    while t < dur:
        ch = chords[int(t / bar) % 4]
        # phase gain: hook soft, journey build, hush dip, memory bloom, CTA resolve
        g = 0.55 + 0.45 * min(1, t / max(1, beats[5]['start']))
        if mem_t - 0.5 < t < mem_t + 0.4: g *= 0.12          # hush
        elif t >= mem_t: g = 1.15
        if t > dur - 2.2: g *= max(0.25, (dur - t) / 2.2)    # loop breath
        for j, f in enumerate(ch):  # pad root+fifth
            if j in (0, 2):
                t0, y = note(f / 2, t, bar, 0.05 * g, 'pad')
                a = int(t0 * SR); b = min(len(out), a + len(y))
                out[a:b, 0] += y[:b - a] * 0.9; out[a:b, 1] += y[:b - a]
        # plucks: pattern density rises after creek
        dens = 4 if t < creek_t else 8
        for k in range(dens):
            tt = t + bar * k / dens
            if tt >= dur: break
            f = ch[[0, 2, 1, 3, 2, 0, 3, 1][k % 8]] * (2 if k % 4 == 3 else 1)
            gg = g * (0.12 if mem_t - 0.5 < tt < mem_t + 0.3 else 1)
            t0, y = note(f, tt, 0.9, 0.16 * gg)
            a = int(t0 * SR); b = min(len(out), a + len(y))
            pan = 0.35 + 0.3 * ((k % 3) / 2)
            out[a:b, 0] += y[:b - a] * (1 - pan); out[a:b, 1] += y[:b - a] * pan
        t += bar; step += 1
    return out

def noise(dur, seed):
    rng = np.random.default_rng(seed)
    return rng.standard_normal(int(dur * SR))

def lowpass(x, cutoff):
    # one-pole cascade x2
    a = 1 - math.exp(-2 * math.pi * cutoff / SR)
    for _ in range(2):
        y = np.empty_like(x); acc = 0.0
        for i, v in enumerate(x):
            acc += a * (v - acc); y[i] = acc
        x = y
    return x

def ambience(dur, beats):
    n = int(dur * SR); t = np.arange(n) / SR
    rain = lowpass(noise(dur, 7), 2600)
    rain /= np.max(np.abs(rain)) + 1e-9
    # rain arc: present at hook, heavier mid, eases at creek, returns for loop
    arc = 0.5 + 0.5 * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    arc *= 1 - 0.75 * np.exp(-((t - (beats[MEMORY]['start'] - 0.25)) ** 2) / 0.08)  # hush
    creek = lowpass(noise(dur, 11), 900); creek /= np.max(np.abs(creek)) + 1e-9
    creek_g = 0.55 / (1 + np.exp(-(t - beats[9]['start']) / 1.2))  # creek fades in
    creek_g *= 1 - 0.6 / (1 + np.exp(-(t - (dur - 2.0)) / 0.8))     # and out for loop
    l = rain * arc * 0.16 + creek * creek_g * 0.20
    r = np.roll(rain, 613) * arc * 0.16 + np.roll(creek, 389) * creek_g * 0.20
    return np.stack([l, r], axis=1)

def foley(dur, beats):
    out = np.zeros((int(dur * SR), 2))
    def add(t0, y, pan=0.5):
        a = int(t0 * SR); b = min(len(out), a + len(y))
        if a < len(out):
            out[a:b, 0] += y[:b - a] * (1 - pan); out[a:b, 1] += y[:b - a] * pan
    def plip(t0, f0=900, amp=0.25):
        n = int(0.28 * SR); tt = np.arange(n) / SR
        f = f0 * np.exp(-tt * 6) + 320
        ph = 2 * np.pi * np.cumsum(f) / SR
        add(t0, amp * np.sin(ph) * np.exp(-tt * 14))
    def whoosh(t0, amp=0.16, d=0.8):
        x = lowpass(noise(d + 0.1, int(t0 * 10) + 3), 1400)[:int(d * SR)]
        x /= np.max(np.abs(x)) + 1e-9
        tt = np.arange(len(x)) / SR
        add(t0, amp * x * np.sin(np.pi * tt / d) ** 2)
    def gurgle(t0, d=1.6):
        n = int(d * SR); tt = np.arange(n) / SR
        y = np.sin(2 * np.pi * (140 + 90 * np.sin(2 * np.pi * 3.1 * tt)) * tt) * 0.10
        y += lowpass(noise(d + 0.1, 21), 700)[:n] * 0.05
        add(t0, y * np.minimum(1, tt / 0.2) * np.minimum(1, (d - tt) / 0.3))
    plip(beats[1]['start'] + 0.15)                      # follow one raindrop
    plip(beats[1]['start'] + 0.55, 1150, 0.18)
    whoosh(beats[4]['start'] + 0.2)                     # driveway rain rush
    gurgle(beats[5]['start'])                           # into the drain
    whoosh(beats[6]['start'] + 0.3, 0.13, 1.2)          # pipe journey
    plip(beats[9]['start'] - 0.35, 700, 0.3)            # creek arrival splash
    whoosh(beats[9]['start'] - 0.3, 0.12, 0.6)
    plip(beats[MEMORY]['start'] + 0.05, 980, 0.14)      # memory line drop
    plip(dur - 1.15, 900, 0.2)                          # loop drop (matches hook)
    return out

def duck(mix_stereo, voice):
    # sidechain: gain dips ~ -7dB while voice active, smoothed
    env = np.abs(voice)
    a = 1 - math.exp(-2 * math.pi * 6 / SR)
    sm = np.empty_like(env); acc = 0.0
    for i, v in enumerate(env):
        acc += a * (v - acc); sm[i] = acc
    gain = 1 - 0.58 * np.clip(sm / 0.14, 0, 1)
    return mix_stereo * gain[:, None]

def main():
    os.makedirs('audio', exist_ok=True)
    clips = synth()
    voice, beats, dur = layout(clips)
    words = sum(len(b.split()) for b in BEATS)
    speech = beats[-1]['end'] - beats[0]['start']
    print(f'duration={dur:.1f}s words={words} pace={words/speech*60:.0f}wpm (speech span {speech:.1f}s)')
    mus = music(dur, beats)
    amb = ambience(dur, beats)
    fol = foley(dur, beats)
    bed = duck(mus + amb, voice)
    premaster = bed + fol + np.stack([voice, voice], axis=1) * 0.95
    peak = np.max(np.abs(premaster))
    premaster *= 0.89 / peak
    sf.write('audio/premaster.wav', premaster, SR, subtype='PCM_16')
    json.dump({'duration': dur, 'words': words, 'pace_wpm': round(words / speech * 60, 1),
               'beats': beats, 'voice': 'Kokoro am_michael speed 0.90',
               'music_amb_foley': 'procedural original (numpy), no samples'},
              open('audio/timing.json', 'w'), indent=1)
    # loudnorm two-pass to -14 LUFS, TP -1.5
    r = subprocess.run(['ffmpeg', '-i', 'audio/premaster.wav', '-af',
                        'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json',
                        '-f', 'null', '-'], capture_output=True, text=True)
    stats = json.loads(r.stderr[r.stderr.rindex('{'):r.stderr.rindex('}') + 1])
    print('measured:', stats)
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={stats['input_i']}"
          f":measured_TP={stats['input_tp']}:measured_LRA={stats['input_lra']}"
          f":measured_thresh={stats['input_thresh']}:offset={stats['target_offset']}:linear=true")
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/premaster.wav',
                    '-af', af, '-ar', str(SR), 'audio/master.wav'], check=True)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/master.wav',
                    '-c:a', 'aac', '-b:a', '192k', 'public/invisible-river-v2-master.m4a'], check=True)
    print('master done')

if __name__ == '__main__':
    main()
