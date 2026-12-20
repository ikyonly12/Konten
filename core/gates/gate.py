#!/usr/bin/env python3
"""Quality gate for deterministic 3D shorts. Exit 0 = PASS, 1 = FAIL, 2 = usage.
Usage:
  gate.py pre   <file> [--script text.txt]   # format+visual+audio (pre-render assets / rough cut)
  gate.py final <file> [--script text.txt] [--transcript words.txt]
Checks: ffprobe format (1080x1920/30fps/h264/aac/duration), near-black ratio,
focal sharpness (Laplacian variance on center crop, sampled frames),
frame-diff near-static detection, loudness LUFS + true-peak (ebur128),
WER vs script when a transcript is supplied (from STT tool) or whisper CLI exists.
Thresholds overridable via env GATE_* (see README)."""
import json, os, re, subprocess, sys, shutil

def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)
def envf(k, d): return float(os.environ.get(k, d))

CHECKS = []
def check(name, ok, detail):
    CHECKS.append((name, bool(ok), detail))
    print(f"[{'PASS' if ok else 'FAIL'}] {name}: {detail}")

def probe(path):
    r = run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path])
    if r.returncode != 0:
        return None
    return json.loads(r.stdout)

def sample_frames(path, dur, n=6):
    """Extract n evenly-spaced frames as raw gray 270x480 via ffmpeg pipe."""
    frames = []
    for i in range(n):
        t = dur * (i + 0.5) / n
        r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', path,
                            '-frames:v', '1', '-vf', 'scale=270:480,format=gray',
                            '-f', 'rawvideo', '-'], capture_output=True)
        if len(r.stdout) == 270 * 480:
            frames.append(r.stdout)
    return frames

def visual_checks(path, dur):
    frames = sample_frames(path, dur)
    if len(frames) < 3:
        check('visual.samples', False, f'only {len(frames)} frames decoded'); return
    # near-black: fraction pixels < 16 luma, worst frame
    worst = max(sum(1 for b in f if b < 16) / len(f) for f in frames)
    mean_luma = sum(sum(f) / len(f) for f in frames) / len(frames)
    check('visual.near_black', worst <= envf('GATE_MAX_BLACK_RATIO', 0.55),
          f'worst-frame near-black ratio={worst:.3f} (max {envf("GATE_MAX_BLACK_RATIO",0.55)}), mean luma={mean_luma:.1f}')
    check('visual.mean_luma', mean_luma >= envf('GATE_MIN_LUMA', 28), f'mean luma={mean_luma:.1f}')
    # focal sharpness: Laplacian variance, center crop (focal zone), median frame
    W, H = 270, 480
    def lap_var(f):
        vals = []
        for y in range(H // 4, 3 * H // 4, 2):
            row = y * W
            for x in range(W // 4, 3 * W // 4, 2):
                i = row + x
                vals.append(4 * f[i] - f[i - 1] - f[i + 1] - f[i - W] - f[i + W])
        m = sum(vals) / len(vals)
        return sum((v - m) ** 2 for v in vals) / len(vals)
    sharp = sorted(lap_var(f) for f in frames)[len(frames) // 2]
    check('visual.focal_sharpness', sharp >= envf('GATE_MIN_SHARPNESS', 60),
          f'center-crop Laplacian variance median={sharp:.1f} (min {envf("GATE_MIN_SHARPNESS",60)})')
    # frame-diff / near-static: mean abs diff between consecutive sampled frames
    diffs = []
    for a, b in zip(frames, frames[1:]):
        diffs.append(sum(abs(x - y) for x, y in zip(a[::37], b[::37])) / len(a[::37]))
    md = sum(diffs) / len(diffs) if diffs else 0
    check('visual.frame_diff', md >= envf('GATE_MIN_FRAME_DIFF', 1.2),
          f'mean sampled frame-diff={md:.2f} (min {envf("GATE_MIN_FRAME_DIFF",1.2)}; near-static if below)')

def audio_checks(path, has_audio):
    if not has_audio:
        check('audio.present', False, 'no audio stream'); return
    r = run(['ffmpeg', '-i', path, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'])
    m = re.findall(r'I:\s*(-?[\d.]+) LUFS', r.stderr)
    tp = re.findall(r'True peak:\s*\n\s*Peak:\s*(-?[\d.]+|-inf) dBFS', r.stderr)
    if not m:
        check('audio.loudness', False, 'ebur128 produced no integrated loudness'); return
    lufs = float(m[-1]); peak = float(tp[-1]) if tp and tp[-1] != '-inf' else -99.0
    lo, hi = envf('GATE_LUFS_MIN', -19), envf('GATE_LUFS_MAX', -12)
    check('audio.loudness', lo <= lufs <= hi, f'integrated={lufs:.1f} LUFS (target -16, range {lo}..{hi})')
    check('audio.true_peak', peak <= envf('GATE_MAX_TP', -1.0), f'true-peak={peak:.1f} dBFS (max {envf("GATE_MAX_TP",-1.0)})')

def wer(ref, hyp):
    r, h = ref.lower().split(), hyp.lower().split()
    d = [[0] * (len(h) + 1) for _ in range(len(r) + 1)]
    for i in range(len(r) + 1): d[i][0] = i
    for j in range(len(h) + 1): d[0][j] = j
    for i in range(1, len(r) + 1):
        for j in range(1, len(h) + 1):
            d[i][j] = min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (r[i-1] != h[j-1]))
    return d[len(r)][len(h)] / max(1, len(r))

def wer_check(path, script, transcript):
    if not script:
        print('[SKIP] audio.wer: no --script given'); return
    ref = open(script).read()
    if transcript:
        hyp = open(transcript).read()
    elif shutil.which('whisper'):
        r = run(['whisper', path, '--model', 'small', '--output_format', 'txt',
                  '--output_dir', '/tmp/gate-whisper'])
        base = '/tmp/gate-whisper/' + os.path.splitext(os.path.basename(path))[0] + '.txt'
        hyp = open(base).read() if os.path.exists(base) else ''
    else:
        print('[SKIP] audio.wer: no --transcript and no local whisper CLI '
              '(use ElevenLabs creative_transcribe_audio, save text, pass --transcript)')
        return
    w = wer(re.sub(r'[^\w\s]', '', ref), re.sub(r'[^\w\s]', '', hyp))
    check('audio.wer', w <= envf('GATE_MAX_WER', 0.15), f'WER={w:.3f} (max {envf("GATE_MAX_WER",0.15)})')

def main():
    if len(sys.argv) < 3 or sys.argv[1] not in ('pre', 'final'):
        print(__doc__); return 2
    mode, path = sys.argv[1], sys.argv[2]
    script = transcript = None
    args = sys.argv[3:]
    while args:
        if args[0] == '--script': script = args[1]; args = args[2:]
        elif args[0] == '--transcript': transcript = args[1]; args = args[2:]
        else: print('unknown arg', args[0]); return 2
    if not os.path.isfile(path) or os.path.getsize(path) == 0:
        check('format.exists', False, f'missing/empty: {path}'); print('GATE: FAIL'); return 1
    info = probe(path)
    if not info:
        check('format.ffprobe', False, 'ffprobe failed (corrupt?)'); print('GATE: FAIL'); return 1
    v = next((s for s in info['streams'] if s['codec_type'] == 'video'), None)
    a = next((s for s in info['streams'] if s['codec_type'] == 'audio'), None)
    dur = float(info['format'].get('duration', 0))
    if not v:
        check('format.video', False, 'no video stream'); print('GATE: FAIL'); return 1
    fps = eval(v.get('avg_frame_rate', '0/1')) if '/' in v.get('avg_frame_rate', '') else 0
    check('format.resolution', (v['width'], v['height']) == (1080, 1920), f"{v['width']}x{v['height']} (want 1080x1920)")
    check('format.fps', abs(fps - 30) < 0.6, f'fps={fps:.2f} (want 30)')
    check('format.vcodec', v['codec_name'] == 'h264', f"vcodec={v['codec_name']}")
    check('format.duration', dur >= envf('GATE_MIN_DUR', 2.5), f'duration={dur:.2f}s')
    if mode == 'final':
        check('format.acodec', a is not None and a['codec_name'] == 'aac',
              f"acodec={a['codec_name'] if a else 'none'} (want aac)")
    visual_checks(path, dur)
    audio_checks(path, a is not None)
    wer_check(path, script, transcript)
    failed = [n for n, ok, _ in CHECKS if not ok]
    print(f"GATE {mode}: {'PASS' if not failed else 'FAIL ' + ','.join(failed)} ({path})")
    return 0 if not failed else 1

if __name__ == '__main__':
    sys.exit(main())
