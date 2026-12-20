#!/usr/bin/env python3
"""Post: atempo-stretch premaster x1.08 (pace 171->158wpm, pitch preserved),
phase gain automation for dynamics arc (hook quiet -> creek/memory bloom,
hush dip before memory line), loudnorm 2-pass to -14 LUFS TP-1.5.
Updates audio/timing.json (scaled beats, duration padded to whole 0.5s)."""
import json, math, subprocess
import numpy as np
import soundfile as sf
STRETCH = 1.0  # voice synth at final pace, no atempo artifact
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/premaster.wav',
                '-filter:a', f'atempo={1/STRETCH:.6f}', 'audio/premaster_slow.wav'], check=True)
x, sr = sf.read('audio/premaster_slow.wav')
if x.ndim == 1: x = np.stack([x, x], axis=1)
T = json.load(open('audio/timing.json'))
k = 1 if 'atempo' in T.get('voice','') else STRETCH  # idempotent re-runs
beats = [{'start': round(b['start'] * k, 3), 'end': round(b['end'] * k, 3),
          'text': b['text']} for b in T['beats']]
dur = 44.5  # gate pace 112w/44.5s=151wpm; research durasi 32-45s
pad = int(dur * sr) - len(x)
if pad < 0:
    fade = int(0.4 * sr); x = x[:int(dur*sr)].copy()
    x[-fade:] *= np.linspace(1, 0.05, fade)[:, None]; pad = 0
if pad > 0:
    # extend tail with fading loop of last 0.5s ambience
    tail = x[-sr // 2:]
    reps = np.tile(tail, (pad // len(tail) + 1, 1))[:pad]
    reps *= np.linspace(1, 0.15, pad)[:, None]
    x = np.vstack([x, reps])
b = lambda i: beats[i]['start']
pts = [(0, -3.6), (b(2), -2.4), (b(4), -1.0), (b(6), 0.0), (b(8), 0.9),
       (b(9), 1.6), (b(10) - 0.42, 0.6), (b(10) - 0.18, -6.5), (b(10) + 0.12, 2.9),
       (b(11), 0.6), (dur - 2.2, 0.2), (dur - 0.05, -9.0)]
t = np.arange(len(x)) / sr
gain_db = np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
# smooth gain (one-pole, ~80ms) except keep hush dip shape
a = 1 - math.exp(-2 * math.pi * 4 / sr)
sm = np.empty_like(gain_db); acc = gain_db[0]
for i, v in enumerate(gain_db):
    acc += a * (v - acc); sm[i] = acc
x = x * (10 ** (sm / 20))[:, None]
# soft peak control so loudnorm can stay linear
x = np.tanh(x * 1.9) / np.tanh(1.9) * 0.86  # peak control -> linear loudnorm, keep LRA
sf.write('audio/premaster2.wav', x, sr, subtype='PCM_16')
words = T['words']; speech = beats[-1]['end'] - beats[0]['start']
T.update({'duration': dur, 'beats': beats, 'pace_wpm': round(words / speech * 60, 1),
          'voice': 'Kokoro am_michael speed 0.90'})
json.dump(T, open('audio/timing.json', 'w'), indent=1)
print(f"duration={dur} pace={T['pace_wpm']}wpm")
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/premaster2.wav', '-af',
                'highpass=f=80,equalizer=f=3200:width_type=o:width=1.6:gain=3.5,'
                'equalizer=f=6500:width_type=o:width=1.2:gain=2,alimiter=limit=0.72:level=false',
                '-ar', str(sr), 'audio/premaster3.wav'], check=True)
r = subprocess.run(['ffmpeg', '-i', 'audio/premaster3.wav', '-af',
                    'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json',
                    '-f', 'null', '-'], capture_output=True, text=True)
stats = json.loads(r.stderr[r.stderr.rindex('{'):r.stderr.rindex('}') + 1])
print('measured:', stats)
af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={stats['input_i']}"
      f":measured_TP={stats['input_tp']}:measured_LRA={stats['input_lra']}"
      f":measured_thresh={stats['input_thresh']}:offset={stats['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/premaster3.wav',
                '-af', af, '-ar', str(sr), 'audio/master.wav'], check=True)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/master.wav',
                '-c:a', 'aac', '-b:a', '192k', 'public/invisible-river-v2-master.m4a'], check=True)
print('master done')
