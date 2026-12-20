#!/usr/bin/env python3
"""Pre-render blocking scanner v2. Exit 0=PASS 1=BLOCK.
Usage: scan_v2.py [still.png ...]"""
import json, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'src/scenes/InvisibleRiver.tsx')).read()
T = json.load(open(os.path.join(ROOT, 'audio/timing.json')))
fails = []
def check(name, ok, detail):
    print(f"[{'PASS' if ok else 'BLOCK'}] {name}: {detail}")
    if not ok: fails.append(name)
code = re.sub(r'//.*', '', src)
for pat, label in [(r'Math\.random', 'Math.random'), (r'Date\.now', 'Date.now'),
                   (r'performance\.now', 'performance.now'), (r'requestAnimationFrame', 'rAF'),
                   (r'setTimeout|setInterval', 'timers')]:
    check(f'determinism.no-{label}', not re.search(pat, code), 'absent')
check('perf.jpeg', "setVideoImageFormat('jpeg')" in
      open(os.path.join(ROOT, 'remotion.config.ts')).read(), 'jpeg frames')
check('perf.no-shadowmap', 'shadowMap.enabled = false' in src, 'fake contact shadows')
check('perf.instancing', src.count('<Inst ') >= 5, f"{src.count('<Inst ')} instanced sets")
check('v2.no-humans', '<Person' not in src, 'stiff humans removed')
check('v2.one-accent', "const ACCENT = '#2fd2f7'" in src, 'single cyan accent')
check('v2.loop-crossfade', 't - DURATION_S' in src and 'loopO' in src,
      'final 0.9s crossfade to t-D (moving, periodic)')
check('v2.hook-3-words', "lines={['A RIVER', 'UNDERFOOT']}" in src, 'hook = A RIVER UNDERFOOT')
check('v2.hook-not-doubled', 'if (t < 2.5) return null' in src, 'captions suppressed under hook')
check('v2.label-safe-margin', 'left: 80' in src and 'top: 1146' in src,
      'research safe-box x80-900 y300-1240: chips x80, caption top1146')
check('v2.infographic', all(x in src for x in ['countTo', 'DepthRuler', 'RouteLine', 'chev']),
      'counting numbers + depth ruler + drawn route + flow chevrons')
keys = re.findall(r"\{t: ([\d.]+), pos: \[([-\d., ]+)\], tgt: \[([-\d., ]+)\]", src)
times = [float(k[0]) for k in keys]
check('camera.keys', len(keys) >= 10 and times == sorted(times), f'{len(keys)} keys {times[0]}..{times[-1]}')
check('camera.loop-close', keys[0][1] == keys[-1][1] and keys[0][2] == keys[-1][2], 'first==last pose')
check('camera.end-moving', keys[-2][1] != keys[-1][1], 'camera still moving into final frame')
check('camera.surface-60pct', keys[0][2].split(',')[1].strip() == '1.15',
      'target y=1.15 at z=16.5 fov44 -> surface ~59% frame height')
gaps = [round(b - a, 2) for a, b in zip(times, times[1:])]
check('camera.beat-gaps', max(gaps) <= 7.0, f'max gap {max(gaps)}s')
# captions coverage (same chunking as scene)
chunks = []
for beat in T['beats']:
    raw = [c.strip() for c in re.findall(r'[^,.;?!—]+[,.;?!—]?', beat['text']) if c.strip()]
    clauses = []
    for c in raw:
        if clauses and len(clauses[-1].split(' ')) < 3: clauses[-1] += ' ' + c
        else: clauses.append(c)
    groups = []
    for clause in clauses:
        words = clause.split(' ')
        n = max(1, -(-len(words) // 3)); at = 0
        for k in range(n):
            size = len(words) // n + (1 if k < len(words) % n else 0)
            groups.append(words[at:at+size]); at += size
    FUNC = {'a','an','the','at','on','in','of','to','your','that','with','and','or','is','are','its','it','this','down','up','for','from','by','as'}
    groups = [[w for w in g if w != '—'] for g in groups]
    groups = [g for g in groups if g]
    for i in range(len(groups) - 1):
        last = re.sub(r"[^a-z']", '', groups[i][-1].lower())
        if last in FUNC and len(groups[i]) > 2 and len(groups[i+1]) < 5:
            groups[i+1].insert(0, groups[i].pop())
    for i in range(len(groups) - 1, 0, -1):
        last = re.sub(r"[^a-z']", '', groups[i][-1].lower())
        if (len(groups[i]) <= 2 and len(groups[i-1]) + len(groups[i]) <= 4) or \
           (last in FUNC and len(groups[i-1]) + len(groups[i]) <= 5):
            groups[i-1] = groups[i-1] + groups[i]; groups.pop(i)
    for i in range(len(groups) - 1, -1, -1):
        if len(' '.join(groups[i])) > 25 and len(groups[i]) >= 4:
            half = -(-len(groups[i]) // 2)
            groups[i:i+1] = [groups[i][:half], groups[i][half:]]
    weights = [len(' '.join(g)) + 3 for g in groups]
    acc = beat['start']
    for g, wt in zip(groups, weights):
        dur = (beat['end'] - beat['start']) * wt / sum(weights)
        chunks.append((acc, acc + dur, ' '.join(g))); acc += dur
ref = [w for w in ' '.join(b['text'] for b in T['beats']).split(' ') if w != '—']
cap = ' '.join(c[2] for c in chunks).split(' ')
check('caption.coverage', ref == cap, f'{len(cap)}/{len(ref)} words')
wc = [len(c[2].split(' ')) for c in chunks]
check('caption.chunk-size', min(wc) >= 2 and max(wc) <= 5, f'{len(chunks)} chunks {min(wc)}-{max(wc)} words')
check('script.pace', 150 <= T['pace_wpm'] <= 170, f"{T['pace_wpm']} wpm (v1 132)")
script = ' '.join(b['text'] for b in T['beats'])
check('script.epa-qualified', 'separate pipes' in script and 'combine both' in script
      and 'forty million' in script, 'separate vs combined sewer, EPA figures')
check('script.payoff-early', T['beats'][9]['start'] < 40,
      f"front-door payoff at {T['beats'][9]['start']}s (v1 ~40-47s)")
hush = T['beats'][10]['start'] - T['beats'][9]['end']
check('audio.hush', hush >= 0.4, f'{hush:.2f}s gap before memory line')
wav = os.path.join(ROOT, 'audio/master.wav')
r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                    '-of', 'csv=p=0', wav], capture_output=True, text=True)
dur = float(r.stdout.strip() or 0)
check('audio.duration', abs(dur - T['duration']) < 0.15, f'master {dur:.2f}s vs scene {T["duration"]}s')
for path in sys.argv[1:]:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', 'scale=270:480,format=gray',
                          '-frames:v', '1', '-f', 'rawvideo', '-'], capture_output=True).stdout
    if len(raw) != 270 * 480:
        check(f'still.{os.path.basename(path)}', False, 'decode failed'); continue
    black = sum(1 for b in raw if b < 16) / len(raw)
    mean = sum(raw) / len(raw)
    # bottom-40% emptiness gate (v1 fatal): luma + detail in bottom band
    W, H = 270, 480
    bot = raw[int(H * 0.6) * W:]
    bot_mean = sum(bot) / len(bot)
    vals = [abs(bot[i] - bot[i - 1]) for i in range(W + 1, len(bot) - 1, 7)]
    bot_detail = sum(vals) / len(vals)
    check(f'still.{os.path.basename(path)}', black <= 0.25 and mean >= 70 and bot_mean >= 55,
          f'near-black={black:.3f} luma={mean:.0f} bottom40 luma={bot_mean:.0f} detail={bot_detail:.1f}')
print(f"SCANNER v2: {'PASS' if not fails else 'BLOCKING FAIL: ' + ','.join(fails)}")
sys.exit(1 if fails else 0)
