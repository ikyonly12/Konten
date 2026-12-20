#!/usr/bin/env python3
"""Sync caption + VO envelope into the scene data (overnight audit
2026-12-21). Fixes the 131/135 caption bug: cerpungTvReturnData.ts
derived WORDS proportionally from beat text, which wrote the price as
"two ninety-nine" four times, dropping "hundred" x4. WORDS now comes
verbatim from caption-words.json (135 words, whisper timing), with
degenerate whisper spans refined against the VO envelope, and
VO_ENVELOPE is filled from vo-envelope.json (mix.py) instead of {}.

Steps: (1) refine degenerate caption spans (dur<=0.10 s or next word
starts <0.12 s later -- those words were shadowed/never displayed at
30 fps) using envelope onsets/offsets and energy minima; write back
caption-words.json. (2) Inject WORDS + VO_ENVELOPE between markers in
src/scenes/cerpungTvReturnData.ts. (3) Refresh
public/cerpung-tv-return-60s.m4a.b64 from master-60s.m4a if present.
Run after mix.py/gate.py: ~/workspace/tools/tts-torch-venv/bin/python
sync_scene_data.py
"""
import base64, json, math, os, re
import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", ".."))
DATA_TS = os.path.join(REPO, "src", "scenes", "cerpungTvReturnData.ts")
SPEAKER = {"DAN": "hank", "MAYA": "clerk"}
# line -> beat ids (09/10 split into sub-beats by time in the scene)
LINE_BEATS = {"01": ["b01"], "02": ["b02"], "03": ["b03"], "04": ["b04"],
              "05": ["b05"], "06": ["b06"], "07": ["b07"], "08": ["b08"],
              "09": ["b09a", "b09b", "b09c", "b09d"],
              "10": ["b10a", "b10b"], "11": ["b11"], "12": ["b12"],
              "13": ["b13"], "14": ["b14"], "15": ["b15"], "16": ["b16"],
              "17": ["b17"]}
BEAT_SPAN = {"b09a": (27.92, 29.25), "b09b": (29.25, 30.35),
             "b09c": (30.35, 31.45), "b09d": (31.45, 32.7),
             "b10a": (32.7, 34.15), "b10b": (34.15, 37.02)}


def beat_id(word):
    beats = LINE_BEATS[word["line"]]
    if len(beats) == 1:
        return beats[0]
    for b in beats:
        lo, hi = BEAT_SPAN[b]
        if lo <= word["start"] < hi:
            return b
    return beats[-1]


def refine_caption(cap, vo, sr):
    """Envelope-refine degenerate whisper spans. Returns change list."""
    hop = sr // 100  # 10 ms frames
    n = len(vo) // hop
    rms = np.sqrt(np.mean(vo[:n * hop].reshape(n, hop) ** 2, axis=1))

    def onset_before(t, earliest):
        """Speech onset after a >=60 ms silence ending before t."""
        hi = int(t * 100)
        lo = max(0, int(earliest * 100))
        i = hi
        while i > lo:
            if rms[i - 1] < 0.012:
                j = i
                while j > lo and rms[j - 1] < 0.012:
                    j -= 1
                if i - j >= 6:  # silence run found; onset after it
                    k = i
                    while k < min(n, hi + 30) and rms[k] < 0.018:
                        k += 1
                    return k / 100 if k < n else None
                i = j
            else:
                i -= 1
        return None

    def speech_offset(t, latest):
        hi = min(n, int(latest * 100))
        k = int(t * 100)
        last = k
        while k < hi:
            if rms[k] > 0.02:
                last = k
            elif k - last > 25:
                break
            k += 1
        return (last + 1) / 100

    def energy_min(t0, t1):
        a, b = max(0, int(t0 * 100)), min(n, int(t1 * 100))
        return (a + int(np.argmin(rms[a:b]))) / 100 if b > a else t0

    changes = []
    i = 0
    while i < len(cap):
        w = cap[i]
        nxt = cap[i + 1] if i + 1 < len(cap) else None
        spacing = (nxt["start"] - w["start"]) if nxt else 9
        if w["end"] - w["start"] > 0.10 and spacing >= 0.115:
            i += 1
            continue
        # degenerate cluster: w plus successor if it shadows w
        cluster = [w]
        if nxt and spacing < 0.115 and nxt["line"] == w["line"]:
            cluster.append(nxt)
        prev = cap[i - 1] if i else None
        start = w["start"]
        onset = onset_before(start, max(prev["start"] + 0.12 if prev else 0,
                                        start - 0.7))
        if onset and onset < start - 0.03:
            start = onset
        end = max(c["end"] for c in cluster)
        after = cap[i + len(cluster)] if i + len(cluster) < len(cap) else None
        if not after or after["line"] != w["line"]:
            end = max(end, speech_offset(end, end + 0.6))
        if len(cluster) == 1:
            new = [(start, end)]
        else:
            weights = [math.sqrt(len(c["word"].strip(".,!?"))) for c in cluster]
            total = sum(weights)
            bounds = [start]
            acc = start
            for wt in weights[:-1]:
                acc += (end - start) * wt / total
                bounds.append(min(max(energy_min(acc - 0.08, acc + 0.08),
                                bounds[-1] + 0.12), end - 0.12))
            bounds.append(end)
            new = list(zip(bounds[:-1], bounds[1:]))
        for c, (st, en) in zip(cluster, new):
            if abs(st - c["start"]) > 0.005 or abs(en - c["end"]) > 0.005:
                changes.append(f"{c['line']} {c['word']}: "
                               f"{c['start']:.2f}-{c['end']:.2f} -> "
                               f"{st:.2f}-{en:.2f}")
            c["start"], c["end"] = round(st, 3), round(en, 3)
        i += len(cluster)
    return changes


def main():
    cap = json.load(open(os.path.join(HERE, "caption-words.json")))
    vo, sr = sf.read(os.path.join(HERE, "vo-stem.wav"))
    changes = refine_caption(cap, vo.astype(np.float64), sr)
    for c in changes:
        print("caption refined:", c)
    json.dump(cap, open(os.path.join(HERE, "caption-words.json"), "w"),
              indent=1)
    assert len(cap) == 135, len(cap)
    spacings = [cap[i + 1]["start"] - cap[i]["start"]
                for i in range(len(cap) - 1)]
    assert min(spacings) >= 0.10, f"min caption spacing {min(spacings)}"

    env = json.load(open(os.path.join(HERE, "vo-envelope.json")))
    assert env["frames"] == 1800
    words_ts = []
    for k in range(0, len(cap), 3):
        words_ts.append("  " + ", ".join(
            "{word: %s, start: %.3f, end: %.3f, speaker: '%s', beatId: '%s'}"
            % (json.dumps(c["word"]), c["start"], c["end"],
               SPEAKER[c["speaker"]], beat_id(c)) for c in cap[k:k + 3]) + ",")
    env_ts = []
    for spk, who in (("DAN", "hank"), ("MAYA", "clerk")):
        vals = env["speakers"][spk]
        assert len(vals) == 1800
        rows = [",".join(f"{v:.3f}" for v in vals[k:k + 20])
                for k in range(0, 1800, 20)]
        env_ts.append(f"  {who}: [\n" + ",\n".join("    " + r for r in rows)
                      + "],")
    ts = open(DATA_TS).read()
    ts = re.sub(r"(// __WORDS_START__\n).*?(// __WORDS_END__)",
                lambda m: m.group(1) + "\n".join(words_ts) + "\n" + m.group(2),
                ts, flags=re.S)
    ts = re.sub(r"(// __ENVELOPE_START__\n).*?(// __ENVELOPE_END__)",
                lambda m: m.group(1) + "\n".join(env_ts) + "\n" + m.group(2),
                ts, flags=re.S)
    open(DATA_TS, "w").write(ts)
    print(f"scene data synced: {len(cap)} words, envelope "
          f"{ {k: sum(v > 0.06 for v in vals) for k, vals in env['speakers'].items()} } "
          "active frames")

    m4a = os.path.join(HERE, "master-60s.m4a")
    if os.path.exists(m4a):
        b64 = base64.b64encode(open(m4a, "rb").read()).decode()
        out = os.path.join(REPO, "public", "cerpung-tv-return-60s.m4a.b64")
        open(out, "w").write(b64)
        print(f"public b64 refreshed: {len(b64)} chars")


if __name__ == "__main__":
    main()
