#!/usr/bin/env python3
"""Gate v2 Under America — checks the failure points found in the 2026-12-20
audit of episode 1 (see styles/under-america/UPGRADE-V2.md).
Exit 0 = PASS (MANUAL/SKIP allowed), 1 = FAIL, 2 = usage error.

Usage:
  gate_v2.py <file.mp4> [--script narration.txt] [--transcript stt.txt]
             [--payoff "exact payoff line"] [--cta "exact CTA line"]
             [--key-line "exact line"]...        # repeatable, extra verbatim lines
             [--srt captions.srt] [--text-boxes boxes.json]
             [--stills-dir DIR] [--labels-ok] [--strict]

  --text-boxes: JSON list of on-screen text boxes in 1080x1920 coordinates,
  exported by the scene/layout code, e.g.
  [{"label":"SEWER","kind":"label","x":120,"y":700,"w":300,"h":80,
    "fg":"#ffffff","bg":"#10202e"}, ...]
  kind is label|subtitle|hook|number. fg/bg (hex) enable the contrast check.

Checks (48-findings upgrade, 2026-12-20; see UPGRADE-V2.md):
  visual.bottom_empty   mean luma of the bottom 40% of frame, sampled every 2 s.
                        Median >= 75 and 25th percentile >= 65 (no dead brown
                        third; surface composition sits at 55-65% height).
  visual.near_black     share of pixels with luma < 16, sampled every 2 s:
                        whole-frame median <= 5%, bottom-40% median <= 10%
                        (no large dead near-black area; v1 payoff ~22%).
  visual.accent_share   highly saturated pixels (max-min channel > 80,
                        max > 80) median share <= 25%: pastel base with one
                        accent, not a saturated-everywhere frame.
  visual.hook_frame     first frame is a real moving-hook still, not blank/
                        black: luma std >= 20, near-black <= 20%.
  visual.frame_diff     whole-video frame-diff at 5 fps: near-static (<0.5)
                        share <= 15%, longest near-static run <= 1.0 s, and
                        no dead 2.5 s window (mean diff < 0.6). Visual change
                        must be felt every ~1.5-2.5 s; no frozen poster.
  visual.last5_motion   frame-diff over the final 5 s (10 fps sampling):
                        mean diff >= 1.2 and near-static (<0.5) share <= 40%.
                        The ending must keep moving until the last frame.
  visual.loop_content   first frame vs last frame: mean abs diff <= 8 and
                        >= 88% pixels within 10 luma. Loop must match in
                        content (actors, text), not only camera pose.
  format.duration       PASS <= 45 s (default test range 32-45 s), MANUAL
                        45-65 s (needs written justification in the episode
                        report), FAIL outside 20-65 s.
  pace.wpm              script words / duration in 150-170 wpm (body target
                        160-170; hook faster, reveal slower).
  audio.verbatim        payoff / CTA / key lines appear verbatim (normalized)
                        in the STT transcript. Per-line, not total WER.
  audio.wer             script vs transcript word error rate <= 2% (total
                        WER alone never passes a wrong payoff/CTA: see above).
  audio.dead_air        silencedetect (-35 dB): no silence > 0.7 s except
                        at most one planned micro-silence, and first sound
                        starts <= 0.5 s in (hook audio starts mid-energy).
  audio.dynamics        loudnorm: integrated -15..-13 LUFS, TP <= -1 dBTP,
                        LRA >= 4 LU (target 5-8; emotion arc, not flat).
  subtitle.chunk        SRT cues: 1-6 words/cue, <= 25 chars/line, and
                        <= 5% of cues end on a function word (a/the/at/on/
                        your/that/...) i.e. cut mid-phrase. Phrase-natural
                        chunks of 3-6 words are the standard.
  subtitle.cps          SRT reading speed: every cue <= 20 chars/s
                        (target <= 17), cue duration >= 0.25 s/word.
  subtitle.timing       first cue starts <= 0.5 s, cues do not overlap,
                        last cue ends within the final 2 s (CTA captioned).
  text.safe_zone        --text-boxes all inside the shared Shorts+Reels work
                        box x80-900, y300-1240 (hook text y300-450), and no
                        two boxes overlap by > 10% of the smaller box.
  text.contrast         fg/bg pairs from --text-boxes meet WCAG >= 4.5:1.
  encode.master         1080x1920 h264, overall bitrate >= 8 Mbps
                        (target 10-14, test 12 vs 16).
  encode.platform       30 fps CFR, High profile, yuv420p, BT.709 tagged,
                        AAC-LC 48 kHz audio >= 128 kbps.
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
    rgb 180x320 frames every 2 s to stdout + color stills every 5 s to disk.
    Returns (gray_frames, rgb_frames, diff_frames, still_count);
    diff_frames are 90x160 gray at 5 fps for the global frame-diff check,
    decoded in the same pass (a second full decode is the slow path)."""
    os.makedirs(stills_dir, exist_ok=True)
    for old in os.listdir(stills_dir):
        if old.startswith("still-") and old.endswith(".jpg"):
            os.remove(os.path.join(stills_dir, old))
    r = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-filter_complex",
         f"[0:v]split=3[a][b][c];[a]fps=1/2,scale={W}:{H},format=rgb24[g];"
         "[b]fps=1/5,scale=540:960[s];[c]fps=5,scale=90:160,format=gray[d]",
         "-map", "[g]", "-f", "rawvideo", "-",
         "-map", "[s]", "-q:v", "3",
         os.path.join(stills_dir, "still-%03d.jpg"),
         "-map", "[d]", "-f", "rawvideo",
         os.path.join(stills_dir, "diff.raw")],
        capture_output=True)
    d = r.stdout
    sz = W * H * 3
    rgb = [d[i:i + sz] for i in range(0, len(d) - sz + 1, sz)]
    gray = [bytes((f[i] * 299 + f[i + 1] * 587 + f[i + 2] * 114) // 1000
                  for i in range(0, sz, 3)) for f in rgb]
    stills = [f for f in os.listdir(stills_dir)
              if f.startswith("still-") and f.endswith(".jpg")]
    diff = []
    diff_path = os.path.join(stills_dir, "diff.raw")
    if os.path.isfile(diff_path):
        d = open(diff_path, "rb").read()
        dsz = 90 * 160
        diff = [d[i:i + dsz] for i in range(0, len(d) - dsz + 1, dsz)]
    return gray, rgb, diff, len(stills)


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


def check_near_black(frames):
    if len(frames) < 5:
        report("visual.near_black", "FAIL", f"only {len(frames)} frames decoded")
        return
    thr = int(envf("GATE2_NEAR_BLACK_LUMA", 16))
    whole = [sum(1 for x in f if x < thr) / len(f) for f in frames]
    bottom = []
    for f in frames:
        b = f[int(H * 0.6) * W:]
        bottom.append(sum(1 for x in b if x < thr) / len(b))
    med, bmed = statistics.median(whole), statistics.median(bottom)
    med_max = envf("GATE2_NEAR_BLACK_MEDIAN_MAX", 0.05)
    bmed_max = envf("GATE2_NEAR_BLACK_BOTTOM_MAX", 0.10)
    report("visual.near_black",
           "PASS" if med <= med_max and bmed <= bmed_max else "FAIL",
           f"luma<{thr} share median={med:.1%} (max {med_max:.0%}), "
           f"bottom-40% median={bmed:.1%} (max {bmed_max:.0%}), "
           f"worst frame={max(whole):.1%}")


def check_accent_share(rgb_frames):
    if len(rgb_frames) < 5:
        report("visual.accent_share", "FAIL",
               f"only {len(rgb_frames)} frames decoded")
        return
    shares = []
    for f in rgb_frames:
        c = 0
        for i in range(0, len(f), 3):
            mx = max(f[i], f[i + 1], f[i + 2])
            mn = min(f[i], f[i + 1], f[i + 2])
            if mx > 80 and mx - mn > 80:
                c += 1
        shares.append(c / (W * H))
    med = statistics.median(shares)
    med_max = envf("GATE2_ACCENT_SHARE_MAX", 0.25)
    report("visual.accent_share", "PASS" if med <= med_max else "FAIL",
           f"highly-saturated pixel share median={med:.1%} "
           f"(max {med_max:.0%}), max={max(shares):.1%} "
           f"(pastel base + one accent)")


def check_hook_frame(path):
    first = gray_frame(path, 0.0)
    if not first:
        report("visual.hook_frame", "FAIL", "could not decode first frame")
        return
    mean = sum(first) / len(first)
    std = statistics.pstdev(first)
    nb = sum(1 for x in first if x < 16) / len(first)
    ok = std >= envf("GATE2_HOOK_STD_MIN", 20) and nb <= 0.20
    report("visual.hook_frame", "PASS" if ok else "FAIL",
           f"first frame luma mean={mean:.1f}, std={std:.1f} (min 20), "
           f"near-black={nb:.1%} (max 20%)")


def check_frame_diff_global(frames):
    if len(frames) < 25:
        report("visual.frame_diff", "FAIL",
               f"only {len(frames)} frames at 5 fps")
        return
    diffs = [sum(abs(x - y) for x, y in zip(a, b)) / len(a)
             for a, b in zip(frames, frames[1:])]
    static_share = sum(1 for d in diffs if d < 0.5) / len(diffs)
    run = longest = 0
    for d in diffs:
        run = run + 1 if d < 0.5 else 0
        longest = max(longest, run)
    dead_windows = []
    win = 12  # 2.5 s at 5 fps (12 steps)
    for i in range(0, len(diffs) - win + 1, win):
        m = sum(diffs[i:i + win]) / win
        if m < envf("GATE2_DEAD_WINDOW_DIFF", 0.6):
            dead_windows.append((i / 5, m))
    static_max = envf("GATE2_STATIC_SHARE_MAX", 0.15)
    run_max_s = envf("GATE2_STATIC_RUN_MAX_S", 1.0)
    ok = static_share <= static_max and longest / 5 <= run_max_s \
        and not dead_windows
    dw = ",".join(f"{t:.0f}s:{m:.2f}" for t, m in dead_windows) or "none"
    report("visual.frame_diff", "PASS" if ok else "FAIL",
           f"5fps frame-diff median={statistics.median(diffs):.2f}, "
           f"near-static share={static_share:.1%} (max {static_max:.0%}), "
           f"longest near-static run={longest / 5:.1f}s (max {run_max_s:.1f}s), "
           f"dead 2.5s windows: {dw}")


def check_duration(dur):
    if dur < 20 or dur > 65:
        report("format.duration", "FAIL",
               f"{dur:.1f}s outside 20-65s (default test range 32-45s)")
    elif dur > 45:
        report("format.duration", "MANUAL",
               f"{dur:.1f}s: longer than the 32-45s default; episode report "
               f"must justify every 5s past 35s (payoff needs the time)")
    else:
        report("format.duration", "PASS",
               f"{dur:.1f}s within default 32-45s test range"
               if dur >= 32 else f"{dur:.1f}s (short; hook+payoff must fit)")


def check_wer(script, transcript):
    if not script or not transcript:
        report("audio.wer", "SKIP", "needs both --script and --transcript")
        return
    ref = re.findall(r"[\w']+", open(script).read().lower())
    hyp = re.findall(r"[\w']+", open(transcript).read().lower())
    # Levenshtein over words (scripts are ~100-200 words: trivial DP)
    prev = list(range(len(hyp) + 1))
    for i, rw in enumerate(ref, 1):
        cur = [i]
        for j, hw in enumerate(hyp, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1,
                           prev[j - 1] + (rw != hw)))
        prev = cur
    wer = prev[-1] / max(1, len(ref))
    wer_max = envf("GATE2_WER_MAX", 0.02)
    report("audio.wer", "PASS" if wer <= wer_max else "FAIL",
           f"WER={wer:.2%} ({prev[-1]} edits / {len(ref)} script words, "
           f"max {wer_max:.0%}); verbatim key lines are gated separately")


def check_dead_air(path, has_audio, dur):
    if not has_audio:
        report("audio.dead_air", "FAIL", "no audio stream")
        return
    r = run(["ffmpeg", "-i", path, "-vn", "-af",
             "silencedetect=noise=-35dB:d=0.5", "-f", "null", "-"])
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    ends = [(float(a), float(b)) for a, b in
            re.findall(r"silence_end: ([\d.]+) \| silence_duration: ([\d.]+)",
                       r.stderr)]
    long_gaps = [(e - d, d) for e, d in ends if d > 0.7]
    trailing = [(t, d) for t, d in long_gaps if t >= dur - 2]
    long_gaps = [(t, d) for t, d in long_gaps if t < dur - 2]
    first_sound = 0.0
    if starts and starts[0] <= 0.05 and ends:
        first_sound = ends[0][0]
    ok = len(long_gaps) <= 1 and not trailing and first_sound <= 0.5
    gaps = ",".join(f"{t:.1f}s+{d:.1f}s" for t, d in long_gaps) or "none"
    report("audio.dead_air", "PASS" if ok else "FAIL",
           f"silences >0.7s at -35dB: {gaps} (max 1 planned micro-silence "
           f"0.2-0.4s before payoff), trailing silence: "
           f"{','.join(f'{t:.1f}s+{d:.1f}s' for t, d in trailing) or 'none'}, "
           f"first sound at {first_sound:.2f}s (max 0.50s)")


FUNCTION_WORDS = {"a", "an", "the", "at", "on", "in", "of", "to", "your",
                  "that", "with", "and", "or", "is", "are", "its", "it",
                  "this", "down", "up", "for", "from", "by", "as"}


def parse_srt(path):
    cues = []
    for block in re.split(r"\n\s*\n", open(path).read().strip()):
        lines = [ln.strip() for ln in block.strip().splitlines() if ln.strip()]
        m = None
        for idx, ln in enumerate(lines):
            m = re.match(r"(\d+):(\d+):([\d,]+)\s*-->\s*(\d+):(\d+):([\d,]+)", ln)
            if m:
                text_lines = lines[idx + 1:]
                break
        if not m or not text_lines:
            continue
        g = m.groups()
        t = lambda h, mi, s: int(h) * 3600 + int(mi) * 60 + float(s.replace(",", "."))
        cues.append((t(*g[:3]), t(*g[3:]), text_lines))
    return cues


def check_subtitles(srt, dur):
    if not srt:
        for name in ("subtitle.chunk", "subtitle.cps", "subtitle.timing"):
            report(name, "SKIP", "no --srt given (export SRT from the same "
                                 "timing as the burned-in capsule)")
        return
    cues = parse_srt(srt)
    if not cues:
        for name in ("subtitle.chunk", "subtitle.cps", "subtitle.timing"):
            report(name, "FAIL", f"no cues parsed from {srt}")
        return
    bad_words, bad_line, mid_phrase = [], [], []
    for s, e, lines in cues:
        text = " ".join(lines)
        words = re.findall(r"[\w']+", text)
        if not 1 <= len(words) <= 6:
            bad_words.append(f"{s:.1f}s:{len(words)}w")
        if any(len(ln) > 25 for ln in lines):
            bad_line.append(f"{s:.1f}s")
        if words and words[-1].lower() in FUNCTION_WORDS:
            mid_phrase.append(f"{s:.1f}s:...{words[-1]}")
    share = len(mid_phrase) / len(cues)
    share_max = envf("GATE2_MID_PHRASE_MAX", 0.05)
    ok = not bad_words and not bad_line and share <= share_max
    report("subtitle.chunk", "PASS" if ok else "FAIL",
           f"{len(cues)} cues; >6-word cues: {','.join(bad_words) or 'none'}; "
           f">25-char lines at: {','.join(bad_line) or 'none'}; "
           f"mid-phrase cuts {len(mid_phrase)}/{len(cues)}={share:.0%} "
           f"(max {share_max:.0%}): {','.join(mid_phrase[:8]) or 'none'}")
    cps = [(len(" ".join(lines)) / max(0.01, e - s), s)
           for s, e, lines in cues]
    slow = [f"{s:.1f}s" for s, e, lines in cues
            if (e - s) / max(1, len(re.findall(r"[\w']+", " ".join(lines))))
            < 0.25]
    cps_max = envf("GATE2_CPS_MAX", 20)
    worst = max(cps)
    report("subtitle.cps",
           "PASS" if worst[0] <= cps_max and not slow else "FAIL",
           f"max cps={worst[0]:.1f} at {worst[1]:.1f}s (max {cps_max:.0f}, "
           f"target <=17), median cps={statistics.median([c for c, _ in cps]):.1f}, "
           f"cues <0.25s/word: {','.join(slow) or 'none'}")
    overlaps = [f"{cues[i][0]:.1f}s" for i in range(1, len(cues))
                if cues[i][0] < cues[i - 1][1] - 0.01]
    ok = cues[0][0] <= 0.5 and not overlaps and cues[-1][1] >= dur - 2
    report("subtitle.timing", "PASS" if ok else "FAIL",
           f"first cue at {cues[0][0]:.2f}s (max 0.50s), overlaps: "
           f"{','.join(overlaps) or 'none'}, last cue ends {cues[-1][1]:.1f}s "
           f"of {dur:.1f}s (CTA must stay captioned)")


def _hex_rgb(v):
    v = v.lstrip("#")
    if len(v) == 3:
        v = "".join(c * 2 for c in v)
    return tuple(int(v[i:i + 2], 16) / 255 for i in (0, 2, 4))


def _contrast(fg, bg):
    def lum(rgb):
        def f(c):
            return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
        r, g, b = (f(c) for c in rgb)
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
    l1, l2 = sorted((lum(_hex_rgb(fg)), lum(_hex_rgb(bg))), reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)


def check_text_boxes(path):
    if not path:
        report("text.safe_zone", "SKIP",
               "no --text-boxes given (export label/subtitle/hook boxes "
               "from layout code to check the x80-900/y300-1240 work box)")
        report("text.contrast", "SKIP",
               "no --text-boxes given (fg/bg hex pairs enable WCAG check)")
        return
    try:
        boxes = json.load(open(path))
    except Exception as exc:
        report("text.safe_zone", "FAIL", f"cannot parse {path}: {exc}")
        report("text.contrast", "FAIL", f"cannot parse {path}: {exc}")
        return
    outside, overlaps = [], []
    for b in boxes:
        x, y, w, h = b["x"], b["y"], b["w"], b["h"]
        kind = b.get("kind", "label")
        y_max = 450 if kind == "hook" else 1240
        if x < 80 or x + w > 900 or y < 300 or y + h > y_max:
            outside.append(f"{b.get('label', kind)}@({x},{y},{w}x{h})")
    for i in range(len(boxes)):
        for j in range(i + 1, len(boxes)):
            a, b = boxes[i], boxes[j]
            ox = max(0, min(a["x"] + a["w"], b["x"] + b["w"])
                     - max(a["x"], b["x"]))
            oy = max(0, min(a["y"] + a["h"], b["y"] + b["h"])
                     - max(a["y"], b["y"]))
            smaller = min(a["w"] * a["h"], b["w"] * b["h"])
            if smaller and ox * oy / smaller > 0.10:
                overlaps.append(f"{a.get('label', '?')}x{b.get('label', '?')}")
    report("text.safe_zone",
           "PASS" if not outside and not overlaps else "FAIL",
           f"{len(boxes)} boxes; outside work box x80-900/y300-1240 "
           f"(hook y300-450): {','.join(outside) or 'none'}; "
           f"overlaps >10%: {','.join(overlaps) or 'none'}")
    pairs = [(b.get("label", b.get("kind", "?")), _contrast(b["fg"], b["bg"]))
             for b in boxes if b.get("fg") and b.get("bg")]
    if not pairs:
        report("text.contrast", "SKIP", "boxes carry no fg/bg hex pairs")
        return
    worst = min(pairs, key=lambda p: p[1])
    report("text.contrast", "PASS" if worst[1] >= 4.5 else "FAIL",
           f"worst fg/bg contrast {worst[1]:.2f}:1 ({worst[0]}, min 4.5:1), "
           f"{len(pairs)} pairs checked")


def check_encode_platform(info):
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    if not v:
        report("encode.platform", "FAIL", "no video stream")
        return
    fps = 0.0
    rate = v.get("avg_frame_rate", "0/1")
    if "/" in rate and int(rate.split("/")[1]) != 0:
        fps = int(rate.split("/")[0]) / int(rate.split("/")[1])
    problems = []
    if abs(fps - 30) > 0.1:
        problems.append(f"fps={fps:.2f}!=30")
    if v.get("profile") != "High":
        problems.append(f"profile={v.get('profile')}!=High")
    if v.get("pix_fmt") != "yuv420p":
        problems.append(f"pix_fmt={v.get('pix_fmt')}!=yuv420p")
    if v.get("color_space") != "bt709":
        problems.append(f"color_space={v.get('color_space')}!=bt709")
    if not a:
        problems.append("no audio stream")
    else:
        if a.get("codec_name") != "aac":
            problems.append(f"audio={a.get('codec_name')}!=aac")
        if int(a.get("sample_rate", 0)) != 48000:
            problems.append(f"sample_rate={a.get('sample_rate')}!=48000")
        abr = int(a.get("bit_rate", 0)) / 1000
        if abr and abr < 128:
            problems.append(f"audio bitrate={abr:.0f}kbps<128")
    report("encode.platform", "PASS" if not problems else "FAIL",
           f"{fps:.0f}fps {v.get('profile')} {v.get('pix_fmt')} "
           f"{v.get('color_space')}, audio "
           f"{a.get('codec_name') if a else '-'} "
           f"{a.get('sample_rate') if a else '-'}Hz"
           + (f"; problems: {', '.join(problems)}" if problems else
              " (GOP15/B2/faststart set at encode time)"))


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
    ap.add_argument("--srt", help="captions SRT (same timing as burned-in)")
    ap.add_argument("--text-boxes",
                    help="JSON list of text boxes {label,kind,x,y,w,h,fg,bg} "
                         "in 1080x1920 coordinates")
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

    frames, rgb_frames, diff_frames, n_stills = decode_pass(args.mp4, stills_dir)
    check_duration(dur)
    check_bottom_empty(frames)
    check_near_black(frames)
    check_accent_share(rgb_frames)
    check_hook_frame(args.mp4)
    check_frame_diff_global(diff_frames)
    check_last5_motion(args.mp4, dur)
    check_loop_content(args.mp4, dur)
    check_pace(args.script, dur)
    key_lines = ([("payoff", args.payoff)] if args.payoff else []) \
        + ([("cta", args.cta)] if args.cta else []) \
        + [(f"key{i + 1}", line) for i, line in enumerate(args.key_line)]
    check_verbatim(args.transcript, key_lines)
    check_wer(args.script, args.transcript)
    check_dead_air(args.mp4, has_audio, dur)
    check_audio_dynamics(args.mp4, has_audio)
    check_subtitles(args.srt, dur)
    check_text_boxes(args.text_boxes)
    check_encode(info)
    check_encode_platform(info)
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
