#!/usr/bin/env python3
"""Audio gate for "He Returned the Same TV 47 Times": faster-whisper
small.en verbatim (stem + master, >=95% tokens), absolute F0 casting gate
per speaker (median/p25/p75 on the dry VO stem + direction ratio), RMS
parity, highlight triple correlate per line, per-line wpm, loudness.
Writes caption-words.json, gate.json, AUDIO-GATE.md and
highlight-post.json (accumulated local-post plan for failing highlights;
mix.py consumes it). Run: ~/workspace/.venv-fw/bin/python gate.py
"""
import difflib, json, math, os, re, subprocess, wave
import numpy as np
from faster_whisper import WhisperModel

HERE = os.path.dirname(os.path.abspath(__file__))
F0_RANGE = {"DAN": (70, 230), "MAYA": (130, 350)}
F0_TARGET = {"DAN": (100, 140), "MAYA": (180, 230)}  # absolute casting gate
# triple targets: duration ratio, dF0 st, dRMS dB (2/3 + none negative)
TARGETS = {"payoff": (1.4, 1.2, 1.8), "default": (1.3, 1.0, 1.5)}
NUM = {"24": ["twenty", "four"], "32": ["thirty", "two"],
       "43": ["forty", "three"], "47": ["forty", "seven"],
       "47th": ["forty", "seventh"], "55": ["fifty", "five"],
       "65": ["sixty", "five"], "75": ["seventy", "five"],
       "85": ["eighty", "five"], "98": ["ninety", "eight"],
       "299": ["two", "hundred", "ninety", "nine"]}

def read_wav(path):
    w = wave.open(path); sr = w.getframerate(); n = w.getnframes()
    x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float64)/32768
    if w.getnchannels() == 2: x = x.reshape(-1, 2).mean(1)
    return x, sr

def tokens(word):
    w = word.lower().strip(".,!?\"'“”$").replace("’", "'").replace("'", "")
    if w in NUM: return NUM[w]
    return [t for t in re.split(r"[-\s]", w) if t]

def transcribe(model, path):
    x, sr = read_wav(path)
    assert sr == 48000
    audio = x[:len(x)//3*3].reshape(-1, 3).mean(1).astype(np.float32)
    segs, _ = model.transcribe(audio, language="en", beam_size=5,
                               word_timestamps=True, vad_filter=False,
                               condition_on_previous_text=False)
    words = []
    for s in segs:
        for w in (s.words or []):
            words.append({"word": w.word.strip(), "start": w.start,
                          "end": w.end, "prob": w.probability})
    return words

def align(script_words, heard):
    s_tok, s_owner = [], []
    for i, w in enumerate(script_words):
        for t in tokens(w): s_tok.append(t); s_owner.append(i)
    h_tok, h_owner = [], []
    for j, w in enumerate(heard):
        for t in tokens(w["word"]): h_tok.append(t); h_owner.append(j)
    sm = difflib.SequenceMatcher(a=s_tok, b=h_tok, autojunk=False)
    matched_s, heard_for = set(), {}
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2-i1):
                matched_s.add(i1+k)
                heard_for.setdefault(s_owner[i1+k], []).append(h_owner[j1+k])
    spans = []
    for i in range(len(script_words)):
        js = heard_for.get(i)
        if js:
            spans.append({"start": min(heard[j]["start"] for j in js),
                          "end": max(heard[j]["end"] for j in js),
                          "prob": min(heard[j]["prob"] for j in js),
                          "heard": " ".join(heard[j]["word"] for j in js)})
        else:
            spans.append(None)
    return spans, len(matched_s), len(s_tok)

def f0_frames(a, sr, spk):
    lo, hi = F0_RANGE[spk]; win, hop = int(0.04*sr), int(0.01*sr); vals = []
    if len(a) < win: return vals
    for s in range(0, max(1, len(a)-win), hop):
        x = a[s:s+win].copy(); x -= x.mean()
        if np.sqrt(np.mean(x**2)) < 0.008: continue
        ac = np.correlate(x, x, "full")[len(x)-1:]
        if ac[0] <= 0: continue
        ac /= ac[0]
        lmin, lmax = int(sr/hi), min(int(sr/lo), len(ac)-1)
        if lmax <= lmin: continue
        lag = lmin+int(np.argmax(ac[lmin:lmax]))
        for cand in range(lmin, lag):
            if ac[cand] > 0.92*ac[lag] and ac[cand] >= ac[cand-1] and ac[cand] >= ac[cand+1]:
                lag = cand; break
        if ac[lag] > 0.45 and lag > lmin+1: vals.append(sr/lag)
    return vals

def f0_median(a, sr, spk):
    vals = f0_frames(a, sr, spk)
    return float(np.median(vals)) if len(vals) >= 3 else None

def word_stats(x, sr, span, spk):
    a, b = int(span["start"]*sr), int(span["end"]*sr)
    seg = x[max(0, a):b]
    rms = float(np.sqrt(np.mean(seg**2))) if len(seg) else 0
    return {"dur": span["end"]-span["start"], "rms_db": 20*math.log10(rms+1e-9),
            "f0": f0_median(seg, sr, spk)}

def loudness(path):
    out = subprocess.run(["ffmpeg", "-i", path, "-af",
                          "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(out[out.rindex("{"):out.rindex("}")+1])
    return {"lufs_i": float(m["input_i"]), "true_peak_dbtp": float(m["input_tp"]),
            "lra": float(m["input_lra"])}

def main():
    tl_doc = json.load(open(os.path.join(HERE, "timeline.json")))
    tl = tl_doc["timeline"]
    script = []
    for t in tl:
        for w in t["text"].replace('"', " ").split():
            script.append((t["id"], w))
    script_words = [w for _, w in script]
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    stem_x, sr = read_wav(os.path.join(HERE, "vo-stem.wav"))
    heard_stem = transcribe(model, os.path.join(HERE, "vo-stem.wav"))
    heard_master = transcribe(model, os.path.join(HERE, "master-60s.wav"))
    spans, m_stem, n_tok = align(script_words, heard_stem)
    _, m_master, _ = align(script_words, heard_master)
    print(f"verbatim tokens stem {m_stem}/{n_tok} master {m_master}/{n_tok}")
    print("stem missing:", [(lid, w) for (lid, w), sp in zip(script, spans) if not sp])
    print("stem heard:", " ".join(w["word"] for w in heard_stem))
    print("master heard:", " ".join(w["word"] for w in heard_master))

    # caption words (script form, stem timing; interpolate misses)
    hl_words = {(t["id"], h["word"].lower().strip(".,!?\"")) for t in tl
                for h in t["highlights"]}
    caption, last_end = [], 0.0
    line_of = {t["id"]: t for t in tl}
    for (lid, w), sp in zip(script, spans):
        t = line_of[lid]
        if sp:
            st = min(max(sp["start"], t["start"]-0.05), t["end"])
            en = min(max(sp["end"], st+0.08), t["end"]+0.15)
        else:
            st, en = last_end, last_end+0.2
        caption.append({"word": w, "start": round(st, 3), "end": round(en, 3),
                        "speaker": t["speaker"], "line": lid,
                        "highlight": (lid, w.lower().strip(".,!?:\"")) in hl_words})
        last_end = en
    i = 0
    while i < len(caption):
        j = i
        while j+1 < len(caption) and caption[j+1]["start"] == caption[i]["start"] \
                and caption[j+1]["end"] == caption[i]["end"]:
            j += 1
        if j > i:
            st, en = caption[i]["start"], caption[i]["end"]
            for k in range(i, j+1):
                caption[k]["start"] = round(st+(en-st)*(k-i)/(j-i+1), 3)
                caption[k]["end"] = round(st+(en-st)*(k-i+1)/(j-i+1), 3)
        i = j+1
    # monotonic starts, min 0.12 s spacing (overnight audit: whisper
    # near-identical spans shadowed "I"/"first" at 30 fps -- a word
    # whose successor starts at the same instant is never displayed).
    # Borrow from the previous word's span first, push later only if
    # there is no room; sync_scene_data.py then refines degenerate
    # onsets against the VO envelope.
    for i in range(1, len(caption)):
        gap = caption[i]["start"]-caption[i-1]["start"]
        if gap < 0.12:
            need = 0.12-gap
            room = caption[i-1]["start"]-(caption[i-2]["start"]+0.12) \
                if i >= 2 else caption[i-1]["start"]
            back = min(need, max(0.0, room))
            caption[i-1]["start"] = round(caption[i-1]["start"]-back, 3)
            caption[i]["start"] = round(
                min(caption[i]["start"]+(need-back),
                    caption[i]["end"]-0.04), 3)
    for i in range(len(caption)-1):
        if caption[i]["end"] > caption[i+1]["start"]:
            caption[i]["end"] = round(max(caption[i]["start"]+0.04,
                                          caption[i+1]["start"]), 3)
    json.dump(caption, open(os.path.join(HERE, "caption-words.json"), "w"), indent=1)

    # absolute casting gate: F0 distribution + RMS parity per speaker on stem
    casting = {}
    for spk in ("DAN", "MAYA"):
        vals, line_rms = [], []
        for t in tl:
            if t["speaker"] != spk: continue
            seg = stem_x[int(t["start"]*sr):int(t["end"]*sr)]
            vals += f0_frames(seg, sr, spk)
            loud = seg[np.abs(seg) > 0.015]
            if len(loud): line_rms.append(float(np.sqrt(np.mean(loud**2))))
        v = np.array(vals)
        lo, hi = F0_TARGET[spk]
        casting[spk] = {
            "f0_median_hz": round(float(np.median(v)), 1),
            "f0_p25_hz": round(float(np.percentile(v, 25)), 1),
            "f0_p75_hz": round(float(np.percentile(v, 75)), 1),
            "f0_frames": len(v), "target_median_hz": [lo, hi],
            "pass": bool(lo <= np.median(v) <= hi),
            "line_rms_median": round(float(np.median(line_rms)), 4)}
    ratio_st = 12*math.log2(casting["MAYA"]["f0_median_hz"] /
                            casting["DAN"]["f0_median_hz"])
    casting["direction"] = {"maya_minus_dan_semitones": round(ratio_st, 2),
                            "pass": bool(ratio_st >= 4)}
    print("casting:", json.dumps(casting))

    prev_plan = {}
    pp = os.path.join(HERE, "highlight-post.json")
    if os.path.exists(pp): prev_plan = json.load(open(pp))
    plan, rows, wpm_rows, idx = {}, [], [], 0
    for t in tl:
        words = t["text"].replace('"', " ").split()
        line_spans = spans[idx:idx+len(words)]; idx += len(words)
        stats = [word_stats(stem_x, sr, sp, t["speaker"]) if sp else None
                 for sp in line_spans]
        hl_idx = []
        for h in t["highlights"]:
            occ = [i for i, w in enumerate(words)
                   if w.lower().strip(".,!?:\"") == h["word"].lower()]
            if len(occ) > h["occ"]: hl_idx.append(occ[h["occ"]])
        others = [s for i, s in enumerate(stats)
                  if s and i not in hl_idx and s["dur"] >= 0.08]
        med = {k: float(np.median([s[k] for s in others if s[k] is not None]))
               if others else None for k in ("dur", "rms_db", "f0")}
        tgt = TARGETS.get(t["gain_class"], TARGETS["default"])
        for i in hl_idx:
            sp = line_spans[i]
            if not sp: continue
            if sp["end"]-sp["start"] < 0.12:
                c = (sp["start"]+sp["end"])/2
                sp = {"start": max(t["start"], c-0.18),
                      "end": min(t["end"]+0.1, c+0.18), "prob": sp["prob"]}
            s = word_stats(stem_x, sr, sp, t["speaker"])
            ratio = s["dur"]/med["dur"] if med["dur"] else None
            df0 = 12*math.log2(s["f0"]/med["f0"]) if s["f0"] and med["f0"] else None
            drms = s["rms_db"]-med["rms_db"]
            checks = [ratio is not None and ratio >= tgt[0],
                      df0 is not None and tgt[1] <= df0 <= 6,
                      tgt[2] <= drms <= 5.5]
            nonneg = (ratio or 0) >= 1.0 and (df0 or -9) >= 0 and drms >= 0
            ok = sum(checks) >= 2 and nonneg
            rows.append({"line": t["id"], "speaker": t["speaker"],
                         "word": words[i], "dur_s": round(s["dur"], 3),
                         "ratio": round(ratio, 2) if ratio else None,
                         "df0_st": round(df0, 2) if df0 is not None else None,
                         "drms_db": round(drms, 2), "prob": round(sp["prob"], 2),
                         "target": tgt, "pass": bool(ok)})
            if not ok:
                prev = next((p for p in prev_plan.get(t["id"], [])
                             if p["word"] == words[i]), None)
                tempo_inc = min(0.97, max(0.88, (ratio or 1)/1.5)) \
                    if (ratio or 9) < tgt[0] else 1.0
                pitch_inc = min(1.2, max(0.0, (tgt[1]+0.5)-(df0 or 0))) \
                    if (df0 or 9) < tgt[1] else 0.0
                gain_inc = min(2.0, max(0.0, (tgt[2]+0.5)-drms)) \
                    if drms < tgt[2] else 0.0
                entry = {"word": words[i],
                         "start": prev["start"] if prev else round(sp["start"]-t["start"], 3),
                         "end": prev["end"] if prev else round(sp["end"]-t["start"], 3),
                         "tempo": round(max(0.88, (prev["tempo"] if prev else 1.0)*tempo_inc), 3),
                         "pitch_st": round(min(1.2, (prev["pitch_st"] if prev else 0)+pitch_inc), 2),
                         "gain_db": round(min(2.0, (prev["gain_db"] if prev else 0)+gain_inc), 2)}
                plan.setdefault(t["id"], []).append(entry)
                if not any(e["word"] == "__line__" for e in plan[t["id"]]):
                    plan[t["id"]].append({"word": "__line__", "start": 0,
                                          "end": 999, "tempo": 1.0,
                                          "pitch_st": 0.0, "gain_db": -0.8})
        heard_spans = [sp for sp in line_spans if sp]
        if heard_spans:
            span_s = heard_spans[-1]["end"]-heard_spans[0]["start"]
            speech_s = sum(sp["end"]-sp["start"] for sp in heard_spans)
            wpm_rows.append({"line": t["id"], "speaker": t["speaker"],
                             "words": len(words),
                             "wpm_span": round(len(words)/span_s*60),
                             "wpm_speech": round(len(words)/speech_s*60)})
    for lid, entries in prev_plan.items():
        for e in entries:
            if not any(p["word"] == e["word"] for p in plan.get(lid, [])):
                plan.setdefault(lid, []).append(e)
    json.dump(plan, open(pp, "w"), indent=1)

    loud = loudness(os.path.join(HERE, "master-60s.wav"))
    master_x, _ = read_wav(os.path.join(HERE, "master-60s.wav"))
    gate = {"whisper": "small.en", "tokens": n_tok,
            "verbatim_stem": m_stem, "verbatim_master": m_master,
            "verbatim_stem_pct": round(100*m_stem/n_tok, 1),
            "verbatim_master_pct": round(100*m_master/n_tok, 1),
            "heard_stem": " ".join(w["word"] for w in heard_stem),
            "heard_master": " ".join(w["word"] for w in heard_master),
            "casting_f0": casting, "highlights": rows, "wpm": wpm_rows,
            "loudness": loud, "master_duration_s": round(len(master_x)/sr, 3),
            "highlight_post_plan": plan}
    json.dump(gate, open(os.path.join(HERE, "gate.json"), "w"), indent=1)

    md = ["# Audio Gate — He Returned the Same TV 47 Times", "",
          f"- Whisper small.en verbatim: stem **{m_stem}/{n_tok}** token "
          f"({gate['verbatim_stem_pct']}%), master **{m_master}/{n_tok}** "
          f"({gate['verbatim_master_pct']}%). Target >=95%.",
          f"- Stem heard: \"{gate['heard_stem']}\"",
          f"- Master heard: \"{gate['heard_master']}\"", "",
          "## Casting absolut (F0 stem VO, gate AUDIT-2026-12-20 #6)", "",
          "| Speaker | Voice blend | F0 median | p25 | p75 | Target | RMS median | Pass |",
          "|---|---|---:|---:|---:|---|---:|---|"]
    blends = {"DAN": "am_michael 0.7 + am_fenrir 0.3",
              "MAYA": "af_heart 0.7 + af_bella 0.3"}
    for spk in ("DAN", "MAYA"):
        c = casting[spk]
        md.append(f"| {spk} | {blends[spk]} | {c['f0_median_hz']} Hz | "
                  f"{c['f0_p25_hz']} | {c['f0_p75_hz']} | "
                  f"{c['target_median_hz'][0]}-{c['target_median_hz'][1]} Hz | "
                  f"{c['line_rms_median']} | {'PASS' if c['pass'] else 'FAIL'} |")
    md += [f"- Arah register: MAYA - DAN = {ratio_st:.2f} semitone "
           f"(perempuan di atas pria; bug Grandma terbalik tidak terulang).",
           "", "## Highlight triple (durasi ratio / dF0 st / dRMS dB vs median kata lain sebaris)",
           "", "| Line | HL | dur s | ratio | dF0 st | dRMS dB | prob | pass |",
           "|---|---|---:|---:|---:|---:|---:|---|"]
    for r in rows:
        md.append(f"| {r['line']} {r['speaker']} | {r['word']} | {r['dur_s']} | "
                  f"{r['ratio']} | {r['df0_st']} | {r['drms_db']} | {r['prob']} | "
                  f"{'PASS' if r['pass'] else 'FAIL'} |")
    md += ["", "| Line | speaker | words | wpm span | wpm speech |",
           "|---|---|---:|---:|---:|"]
    for w in wpm_rows:
        md.append(f"| {w['line']} | {w['speaker']} | {w['words']} | "
                  f"{w['wpm_span']} | {w['wpm_speech']} |")
    md += ["", f"Highlight lolos: {sum(r['pass'] for r in rows)}/{len(rows)} "
           f"(target per baris ratio/dF0/dRMS: default {TARGETS['default']}, "
           f"payoff {TARGETS['payoff']}; lolos = >=2/3 korelat + tidak ada yang negatif).",
           f"Master: {gate['master_duration_s']} dtk, {loud['lufs_i']} LUFS-I, "
           f"TP {loud['true_peak_dbtp']} dBTP, LRA {loud['lra']} LU.",
           f"Post lokal highlight terpasang: {json.dumps(plan)}"]
    open(os.path.join(HERE, "AUDIO-GATE.md"), "w").write("\n".join(md)+"\n")
    for r in rows: print(r)
    print("wpm:", [(w["line"], w["wpm_span"], w["wpm_speech"]) for w in wpm_rows])
    print("loudness:", loud, "duration:", gate["master_duration_s"])
    print("plan:", json.dumps(plan))

if __name__ == "__main__":
    main()
