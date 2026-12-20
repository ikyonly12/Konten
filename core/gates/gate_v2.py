#!/usr/bin/env python3
"""Gate v2 Under America — checks the failure points found in the 2026-12-20
audit of episode 1 (see styles/under-america/UPGRADE-V2.md).
Exit 0 = PASS (MANUAL/SKIP allowed), 1 = FAIL, 2 = usage error.

Usage:
  gate_v2.py <file.mp4> [--script narration.txt] [--transcript stt.txt]
             [--payoff "exact payoff line"] [--cta "exact CTA line"]
             [--key-line "exact line"]...        # repeatable, extra verbatim lines
             [--stills-dir DIR] [--labels-ok] [--strict]

Checks:
  visual.bottom_empty   mean luma of the bottom 40% of frame, sampled every 2 s.
                        Median >= 75 and 25th percentile >= 65 (no dead brown
                        third; surface composition sits at 55-65% height).
  visual.last5_motion   frame-diff over the final 5 s (10 fps sampling):
                        mean diff >= 1.2 and near-static (<0.5) share <= 40%.
                        The ending must keep moving until the last frame.
  visual.loop_content   first frame vs last frame: mean abs diff <= 8 and
                        >= 88% pixels within 10 luma. Loop must match in
                        content (actors, text), not only camera pose.
  pace.wpm              script words / duration in 150-170 wpm.
  audio.verbatim        payoff / CTA / key lines appear verbatim (normalized)
                        in the STT transcript. Per-line, not total WER.
  audio.dynamics        loudnorm: integrated -15..-13 LUFS, TP <= -1 dBTP,
                        LRA >= 4 LU (emotion arc, not flat).
  encode.master         1080x1920 h264, overall bitrate >= 8 Mbps.
  labels.safe_margin    MANUAL: stills are extracted every ~5 s for eyeballing
                        label safe-margins / subtitle overlap. Pass
                        --labels-ok after a human/agent has inspected them.

Thresholds overridable via env GATE2_* (e.g. GATE2_BOTTOM_MEDIAN_MIN).
--strict turns MANUAL/SKIP into FAIL (use for final upload sign-off).
Requires: ffmpeg + ffprobe on PATH. No other dependencies.
"""
import argparse, json, os, re, statistics, subprocess, sys

W, H = 180, 320
RESULTS = []  # (name, status, detail) status in PASS/FAIL/SKIP/MANUAL


def envf(k, d):
    return float(os.environ.get(k, d))


def report(name, status, detail):
    RESULTS.append((name, status, detail))
    print(f"[{status}] {name}: {detail}")


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def probe(path):
    r = run(["ffprobe", "-v", "error", "-show_streams", "-show_format",
             "-of", "json", path])
    return json.loads(r.stdout) if r.returncode == 0 else None


def gray_frame(path, t):
    r = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", path,
         "-frames:v", "1", "-vf", f"scale={W}:{H},format=gray",
         "-f", "rawvideo", "-"], capture_output=True)
    return r.stdout if len(r.stdout) == W * H else None


def gray_clip(path, start, fps):
    r = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", f"{start:.3f}", "-i", path,
         "-vf", f"fps={fps},scale={W}:{H},format=gray",
         "-f", "rawvideo", "-"], capture_output=True)
    d = r.stdout
    return [d[i:i + W * H] for i in range(0, len(d) - W * H + 1, W * H)]


def decode_pass(path, stills_dir):
    """One decode pass (seek-per-frame is far slower on long-GOP masters):
    gray 180x320 frames every 2 s to stdout + color stills every 5 s to disk.
    Returns (gray_frames, still_count)."""
    os.makedirs(stills_dir, exist_ok=True)
    for old in os.listdir(stills_dir):
        if old.startswith("still-") and old.endswith(".jpg"):
            os.remove(os.path.join(stills_dir, old))
    r = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-filter_complex",
         f"[0:v]split=2[a][b];[a]fps=1/2,scale={W}:{H},format=gray[g];"
         "[b]fps=1/5,scale=540:960[s]",
         "-map", "[g]", "-f", "rawvideo", "-",
         "-map", "[s]", "-q:v", "3",
         os.path.join(stills_dir, "still-%03d.jpg")],
        capture_output=True)
    d = r.stdout
    frames = [d[i:i + W * H] for i in range(0, len(d) - W * H + 1, W * H)]
    stills = [f for f in os.listdir(stills_dir)
              if f.startswith("still-") and f.endswith(".jpg")]
    return frames, len(stills)


def check_bottom_empty(frames):
    samples = []
    for f in frames:
        bottom = f[int(H * 0.6) * W:]
        samples.append(sum(bottom) / len(bottom))
    if len(samples) < 5:
        report("visual.bottom_empty", "FAIL",
               f"only {len(samples)} frames decoded")
        return
    med = statistics.median(samples)
    p25 = sorted(samples)[len(samples) // 4]
    med_min = envf("GATE2_BOTTOM_MEDIAN_MIN", 75)
    p25_min = envf("GATE2_BOTTOM_P25_MIN", 65)
    report("visual.bottom_empty",
           "PASS" if med >= med_min and p25 >= p25_min else "FAIL",
           f"bottom-40% luma median={med:.1f} (min {med_min:.0f}), "
           f"p25={p25:.1f} (min {p25_min:.0f}), min={min(samples):.1f}, "
           f"n={len(samples)} samples/2s")


def check_last5_motion(path, dur):
    frames = gray_clip(path, max(0.0, dur - 5.0), fps=10)
    if len(frames) < 10:
        report("visual.last5_motion", "FAIL",
               f"only {len(frames)} frames in last 5s")
        return
    diffs = [sum(abs(x - y) for x, y in zip(a, b)) / len(a)
             for a, b in zip(frames, frames[1:])]
    mean = sum(diffs) / len(diffs)
    static_share = sum(1 for d in diffs if d < 0.5) / len(diffs)
    mean_min = envf("GATE2_LAST5_DIFF_MIN", 1.2)
    static_max = envf("GATE2_LAST5_STATIC_MAX", 0.40)
    report("visual.last5_motion",
           "PASS" if mean >= mean_min and static_share <= static_max else "FAIL",
           f"last-5s frame-diff mean={mean:.2f} (min {mean_min}), "
           f"near-static share={static_share:.0%} (max {static_max:.0%})")


def check_loop_content(path, dur):
    # true first frame via seek: fps sampling in decode_pass starts ~1s in
    first = gray_frame(path, 0.0)
    last = gray_frame(path, max(0.0, dur - 0.1))
    if not first or not last:
        report("visual.loop_content", "FAIL", "could not decode first/last frame")
        return
    mad = sum(abs(x - y) for x, y in zip(first, last)) / len(first)
    similar = sum(1 for x, y in zip(first, last) if abs(x - y) <= 10) / len(first)
    mad_max = envf("GATE2_LOOP_MAD_MAX", 8)
    sim_min = envf("GATE2_LOOP_SIMILAR_MIN", 0.88)
    report("visual.loop_content",
           "PASS" if mad <= mad_max and similar >= sim_min else "FAIL",
           f"first-vs-last mean abs diff={mad:.2f} (max {mad_max:.0f}), "
           f"similar pixels={similar:.1%} (min {sim_min:.0%})")


def check_pace(script, dur):
    if not script:
        report("pace.wpm", "SKIP", "no --script given")
        return
    words = len(re.findall(r"[\w']+", open(script).read()))
    wpm = words / dur * 60
    lo, hi = envf("GATE2_WPM_MIN", 150), envf("GATE2_WPM_MAX", 170)
    report("pace.wpm", "PASS" if lo <= wpm <= hi else "FAIL",
           f"{words} words / {dur:.1f}s = {wpm:.0f} wpm (want {lo:.0f}-{hi:.0f})")


def normalize(text):
    return " ".join(re.findall(r"[\w']+", text.lower()))


def check_verbatim(transcript, key_lines):
    if not key_lines:
        report("audio.verbatim", "SKIP",
               "no --payoff/--cta/--key-line given")
        return
    if not transcript:
        report("audio.verbatim", "SKIP",
               "no --transcript given (run STT on the master, save text, "
               "pass --transcript)")
        return
    heard = normalize(open(transcript).read())
    for label, line in key_lines:
        ok = normalize(line) in heard
        report(f"audio.verbatim.{label}", "PASS" if ok else "FAIL",
               f'"{line}" {"heard verbatim" if ok else "NOT heard verbatim in transcript"}')


def check_audio_dynamics(path, has_audio):
    if not has_audio:
        report("audio.dynamics", "FAIL", "no audio stream")
        return
    r = run(["ffmpeg", "-i", path, "-vn", "-af",
             "loudnorm=print_format=json", "-f", "null", "-"])
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr, re.S)
    if not m:
        report("audio.dynamics", "FAIL", "loudnorm produced no measurements")
        return
    d = json.loads(m.group(0))
    lufs, tp, lra = float(d["input_i"]), float(d["input_tp"]), float(d["input_lra"])
    lra_min = envf("GATE2_LRA_MIN", 4.0)
    ok = -15 <= lufs <= -13 and tp <= -1.0 and lra >= lra_min
    report("audio.dynamics", "PASS" if ok else "FAIL",
           f"integrated={lufs:.2f} LUFS (want -15..-13), TP={tp:.2f} dBTP "
           f"(max -1), LRA={lra:.1f} LU (min {lra_min})")


def check_encode(info):
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    if not v:
        report("encode.master", "FAIL", "no video stream")
        return
    bitrate = int(info["format"].get("bit_rate", 0)) / 1e6
    br_min = envf("GATE2_BITRATE_MIN_MBPS", 8)
    ok = (v["width"], v["height"]) == (1080, 1920) \
        and v["codec_name"] == "h264" and bitrate >= br_min
    report("encode.master", "PASS" if ok else "FAIL",
           f"{v['width']}x{v['height']} {v['codec_name']}, "
           f"bitrate={bitrate:.2f} Mbps (min {br_min:.0f})")


def check_labels(stills_dir, n, labels_ok):
    detail = (f"{n} stills (every ~5s) in {stills_dir} — eyeball: every label fully inside "
              f"safe-margin (>=48px sides, clear of subtitle capsule + platform "
              f"UI zones), no label covered by subtitle, no ghost/half-faded label")
    if labels_ok:
        report("labels.safe_margin", "PASS", detail + " [confirmed --labels-ok]")
    else:
        report("labels.safe_margin", "MANUAL",
               detail + " [re-run with --labels-ok after inspecting]")


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("mp4")
    ap.add_argument("--script")
    ap.add_argument("--transcript")
    ap.add_argument("--payoff")
    ap.add_argument("--cta")
    ap.add_argument("--key-line", action="append", default=[])
    ap.add_argument("--stills-dir")
    ap.add_argument("--labels-ok", action="store_true")
    ap.add_argument("--strict", action="store_true",
                    help="MANUAL/SKIP count as FAIL (final sign-off)")
    args = ap.parse_args()

    if not os.path.isfile(args.mp4) or os.path.getsize(args.mp4) == 0:
        report("format.exists", "FAIL", f"missing/empty: {args.mp4}")
        print("GATE V2: FAIL")
        return 1
    info = probe(args.mp4)
    if not info:
        report("format.ffprobe", "FAIL", "ffprobe failed (corrupt?)")
        print("GATE V2: FAIL")
        return 1
    dur = float(info["format"].get("duration", 0))
    has_audio = any(s["codec_type"] == "audio" for s in info["streams"])
    stem = os.path.splitext(os.path.basename(args.mp4))[0]
    stills_dir = args.stills_dir or f"/tmp/gate-v2-stills/{stem}"

    frames, n_stills = decode_pass(args.mp4, stills_dir)
    check_bottom_empty(frames)
    check_last5_motion(args.mp4, dur)
    check_loop_content(args.mp4, dur)
    check_pace(args.script, dur)
    key_lines = ([("payoff", args.payoff)] if args.payoff else []) \
        + ([("cta", args.cta)] if args.cta else []) \
        + [(f"key{i + 1}", line) for i, line in enumerate(args.key_line)]
    check_verbatim(args.transcript, key_lines)
    check_audio_dynamics(args.mp4, has_audio)
    check_encode(info)
    check_labels(stills_dir, n_stills, args.labels_ok)

    failed = [n for n, s, _ in RESULTS if s == "FAIL"]
    pending = [n for n, s, _ in RESULTS if s in ("MANUAL", "SKIP")]
    if args.strict:
        failed += pending
    verdict = "FAIL " + ",".join(failed) if failed else "PASS"
    if pending and not args.strict:
        verdict += f" (pending manual/skip: {','.join(pending)})"
    print(f"GATE V2: {verdict} ({args.mp4})")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
