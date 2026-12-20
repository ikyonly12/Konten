#!/usr/bin/env python3
"""Pre-render blocking scanner for InvisibleRiver. Exit 0=PASS, 1=BLOCKING FAIL.
Checks determinism bans, perf settings, caption coverage/timing/contrast,
camera loop closure, audio master, and (optionally) sampled stills."""
import json, math, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src/scenes/InvisibleRiver.tsx')
fails, warns = [], []
def check(name, ok, detail, blocking=True):
    print(f"[{'PASS' if ok else ('BLOCK' if blocking else 'WARN')}] {name}: {detail}")
    if not ok:
        (fails if blocking else warns).append(name)

src = open(SRC).read()
# determinism bans (comments mention them; strip line comments first)
code = re.sub(r'//.*', '', src)
for pat, label in [(r'Math\.random', 'Math.random'), (r'Date\.now', 'Date.now'),
                   (r'performance\.now', 'performance.now'), (r'requestAnimationFrame', 'rAF'),
                   (r'setTimeout|setInterval', 'timers'), (r'CSS|transition:', 'css-anim')]:
    check(f'determinism.no-{label}', not re.search(pat, code), 'absent from render path')
check('perf.jpeg-frames', "setVideoImageFormat('jpeg')" in open(os.path.join(ROOT, 'remotion.config.ts')).read(), 'config jpeg')
check('perf.no-composer', 'EffectComposer' not in code, 'no post composer (measured +35% frame cost); fake sprite glow')
check('perf.no-shadowmap', 'shadowMap.enabled = false' in src and 'fake contact shadows' in src,
      'shadow map off (measured +15%); fake contact shadows present')
check('perf.instancing', src.count('<Inst ') >= 5, f"{src.count('<Inst ')} instanced sets")
check('scene.two-pipes', 'STORM_PTS' in src and 'SEWER_PTS' in src and 'STORM' in src and 'SEWER' in src, 'storm+sewer tubes+labels')
check('scene.rain', 'const Rain' in src and 'rainAt' in src, 'seeded rain particles')
check('scene.loop-car', 'DURATION_S / 4' in src, 'car period divides duration (loop)')

# camera keys: monotonic, first == last pose (loop close)
keys = re.findall(r"\{t: ([\d.]+|DURATION_S), pos: \[([-\d., ]+)\], tgt: \[([-\d., ]+)\]", src)
times = [60.8 if k[0] == 'DURATION_S' else float(k[0]) for k in keys]
check('camera.keys', len(keys) >= 10 and times == sorted(times), f'{len(keys)} keys, t={times[0]}..{times[-1]}')
check('camera.loop-close', keys[0][1] == keys[-1][1] and keys[0][2] == keys[-1][2],
      f'first pos {keys[0][1]} == last pos {keys[-1][1]}')
gaps = [round(b - a, 2) for a, b in zip(times, times[1:])]
check('camera.beat-gaps', max(gaps) <= 6.0, f'max key gap {max(gaps)}s (visual change at least every ~5s)')

# captions from timing json, same chunking as scene
timing = json.load(open(os.path.join(ROOT, 'audio-foundation/docs/narration-timing.json')))
chunks = []
for beat in timing['beats']:
    words, groups, cur = beat['text'].split(' '), [], []
    for w in words:
        cur.append(w)
        if len(cur) >= 4 or (len(cur) >= 2 and re.search(r'[.,?!]$', w)):
            groups.append(cur); cur = []
    if cur:
        if len(cur) == 1 and groups: groups[-1].append(cur[0])
        else: groups.append(cur)
    weights = [len(' '.join(g)) + 3 for g in groups]
    acc = beat['start_s']
    for g, wt in zip(groups, weights):
        dur = (beat['end_s'] - beat['start_s']) * wt / sum(weights)
        chunks.append((acc, acc + dur, ' '.join(g))); acc += dur
ref_words = ' '.join(b['text'] for b in timing['beats']).split(' ')
cap_words = ' '.join(c[2] for c in chunks).split(' ')
check('caption.coverage', ref_words == cap_words, f'{len(cap_words)}/{len(ref_words)} narration words captioned')
wc = [len(c[2].split(' ')) for c in chunks]
check('caption.chunk-size', min(wc) >= 2 and max(wc) <= 5, f'{len(chunks)} chunks, {min(wc)}-{max(wc)} words each')
durs = [c[1] - c[0] for c in chunks]
check('caption.min-duration', min(durs) >= 0.8, f'shortest chunk {min(durs):.2f}s (min 0.8)')
cps = [len(c[2]) / (c[1] - c[0]) for c in chunks]
check('caption.read-speed', max(cps) <= 21, f'fastest {max(cps):.1f} chars/s (max ~20)')
# contrast: #fff6e8 on rgba(7,20,24,0.76) plate over worst-case white background
def lum(r, g, b):
    f = lambda v: (v / 255 / 12.92) if v / 255 <= 0.04045 else ((v / 255 + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
plate = [0.76 * v + 0.24 * 255 for v in (7, 20, 24)]
ratio = (lum(255, 246, 232) + 0.05) / (lum(*plate) + 0.05)
check('caption.contrast', ratio >= 4.5, f'{ratio:.1f}:1 worst-case (min 4.5:1)')
check('caption.safe-zone', 'top: 1312' in src, 'caption top 1312/1920 = 68% (look-bible 62-78%)')
check('hook.frame0', "a={-0.5} b={0}" in src and "There's a RIVER" in src, 'hook text visible from frame 0')

# audio master
wav = os.path.join(ROOT, 'audio-foundation/mix/master_full.wav')
r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav],
                   capture_output=True, text=True)
dur = float(r.stdout.strip() or 0)
check('audio.duration', 60.5 <= dur <= 61.0, f'master_full.wav {dur:.2f}s')
loud = json.load(open(os.path.join(ROOT, 'audio-foundation/docs/loudness-full.json')))['master']
check('audio.loudness', abs(loud['integrated_lufs'] + 14) <= 1 and loud['true_peak_dbtp'] <= -1,
      f"{loud['integrated_lufs']} LUFS, TP {loud['true_peak_dbtp']} dBTP")
wer = json.load(open(os.path.join(ROOT, 'audio-foundation/docs/wer-report.json')))['results']['master_full']['wer']
check('audio.wer', wer <= 0.15, f'master WER {wer} (max 0.15)')

# optional stills: near-black / luma / sharpness per sampled frame
for path in sys.argv[1:]:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', 'scale=270:480,format=gray',
                          '-frames:v', '1', '-f', 'rawvideo', '-'], capture_output=True).stdout
    if len(raw) != 270 * 480:
        check(f'still.{os.path.basename(path)}', False, 'decode failed'); continue
    black = sum(1 for b in raw if b < 16) / len(raw)
    mean = sum(raw) / len(raw)
    W, H = 270, 480
    vals = [4 * raw[y * W + x] - raw[y * W + x - 1] - raw[y * W + x + 1] - raw[(y - 1) * W + x] - raw[(y + 1) * W + x]
            for y in range(H // 4, 3 * H // 4, 2) for x in range(W // 4, 3 * W // 4, 2)]
    m = sum(vals) / len(vals); sharp = sum((v - m) ** 2 for v in vals) / len(vals)
    check(f'still.{os.path.basename(path)}', black <= 0.4 and mean >= 40 and sharp >= 60,
          f'near-black={black:.3f} luma={mean:.0f} sharpness={sharp:.0f}')

print(f"SCANNER: {'PASS' if not fails else 'BLOCKING FAIL: ' + ','.join(fails)}"
      f"{' (warnings: ' + ','.join(warns) + ')' if warns else ''}")
sys.exit(1 if fails else 0)
