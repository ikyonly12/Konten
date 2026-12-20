#!/usr/bin/env python3
"""Measure a rendered episode: format, loudness, frame-diff (all pairs,
180x320 gray), last-5s motion, first-vs-last loop diff, bottom-40% luma."""
import json, re, subprocess, sys
import numpy as np
path = sys.argv[1]
info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams',
    '-show_format', '-of', 'json', path], capture_output=True, text=True).stdout)
v = next(s for s in info['streams'] if s['codec_type'] == 'video')
a = next((s for s in info['streams'] if s['codec_type'] == 'audio'), None)
dur = float(info['format']['duration']); size = int(info['format']['size'])
print(f"format: {v['width']}x{v['height']} {v['codec_name']} fps={eval(v['avg_frame_rate']):.0f} "
      f"dur={dur:.2f}s size={size/1e6:.1f}MB bitrate={size*8/dur/1e6:.2f}Mbps "
      f"audio={a['codec_name'] if a else 'none'} {int(a['bit_rate'])//1000 if a else 0}kbps")
r = subprocess.run(['ffmpeg', '-i', path, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                   capture_output=True, text=True)
lufs = re.findall(r'I:\s*(-?[\d.]+) LUFS', r.stderr)
lra = re.findall(r'LRA:\s*(-?[\d.]+) LU', r.stderr)
tp = re.findall(r'True peak:\s*\n\s*Peak:\s*(-?[\d.]+) dBFS', r.stderr)
print(f"loudness: {lufs[-1]} LUFS  LRA {lra[-1]} LU  TP {tp[-1]} dBTP")
W, H = 180, 320
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'scale={W}:{H},format=gray',
                      '-f', 'rawvideo', '-'], capture_output=True).stdout
n = len(raw) // (W * H)
frames = np.frombuffer(raw[:n * W * H], dtype=np.uint8).reshape(n, H, W).astype(np.int16)
diffs = np.abs(np.diff(frames, axis=0)).mean(axis=(1, 2))
fps = n / dur
last5 = diffs[int((dur - 5) * fps):]
print(f"frames={n} frame-diff mean={diffs.mean():.2f} median={np.median(diffs):.2f} "
      f"near-static(<0.5)={100*(diffs<0.5).mean():.1f}%")
print(f"last-5s diff mean={last5.mean():.2f} near-static={100*(last5<0.5).mean():.0f}% "
      f"(v1: 0.14 / 97%)")
loop = np.abs(frames[0] - frames[-1])
print(f"loop first-vs-last mean-abs-diff={loop.mean():.2f} similar-pixels(<16)="
      f"{100*(loop<16).mean():.1f}% (v1: 16.89 / 66%)")
for tsec in [2, 10, 20, 30, dur - 8]:
    i = min(n - 1, int(tsec * fps))
    f = frames[i]
    print(f" t={tsec:.0f}s luma={f.mean():.0f} bottom40={f[int(H*0.6):].mean():.0f} "
          f"near-black={100*(f<16).mean():.1f}%")
# RMS per 5s (dynamics arc)
r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vn', '-ac', '1', '-ar', '16000',
                    '-f', 'f32le', '-'], capture_output=True).stdout
x = np.frombuffer(r, dtype=np.float32)
seg = 5 * 16000
rms = [20 * np.log10(np.sqrt((x[i:i+seg]**2).mean()) + 1e-9) for i in range(0, len(x) - seg, seg)]
print('RMS/5s dB:', ' '.join(f'{v:.1f}' for v in rms))
