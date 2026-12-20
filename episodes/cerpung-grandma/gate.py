#!/usr/bin/env python3
"""Audio gate for "Grandma's Wi-Fi Password": whisper small.en verbatim
(stem + master), highlight triple correlate per line on the dry VO stem,
per-line wpm. Writes caption-words.json, gate.json, AUDIO-GATE.md and
highlight-post.json (accumulated local-post plan for failing highlights;
mix.py consumes it). Run: ~/workspace/.venv-fw/bin/python gate.py
"""
import difflib, json, math, os, re, wave
import numpy as np
from faster_whisper import WhisperModel

HERE = os.path.dirname(os.path.abspath(__file__))
F0_RANGE = {"LEO": (140, 430), "GRANDMA": (90, 330)}
# triple targets (VO-V3-RECIPE §2): ratio, dF0 st, dRMS dB
TARGETS = {"payoff": (1.8, 3.5, 4.0), "warm": (1.7, 1.5, 1.5),
           "default": (1.6, 3.0, 2.5)}

def read_wav(path):
    w = wave.open(path); sr = w.getframerate(); n = w.getnframes()
    x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float64)/32768
    if w.getnchannels() == 2: x = x.reshape(-1, 2).mean(1)
    return x, sr

def tokens(word):
    w = word.lower().strip(".,!?\"'“”")
    w = w.replace("’", "'").replace("'", "")
    if w in ("1962",): return ["nineteen", "sixty", "two"]
    if w in ("62",): return ["sixty", "two"]
    if w in ("wifi", "wi-fi"): return ["wi", "fi"]
    if w == "l-e-o": return ["l", "e", "o"]
    return [t for t in re.split(r"[-\s]", w) if t]

def transcribe(model, path):
    x, sr = read_wav(path)  # bypass PyAV decode (version mismatch in venv)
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
    """Token-level alignment; returns per-script-word heard span or None."""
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

def f0_median(a, sr, spk):
    lo, hi = F0_RANGE[spk]; win, hop = int(0.04*sr), int(0.01*sr); vals = []
    if len(a) < win: return None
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
    return float(np.median(vals)) if len(vals) >= 3 else None

def refine_segment(x, sr, span, line):
    """Energy-refine a highlight span (whisper stamps can be 0-0.04 s):
    expand +-0.3 s, take contiguous loud region around span centre."""
    c = (span["start"]+span["end"])/2
    a = max(line["start"], c-0.45); b = min(line["end"]+0.1, c+0.45)
    seg = x[int(a*sr):int(b*sr)]
    hop = int(0.01*sr)
    rms = np.array([np.sqrt(np.mean(seg[i:i+hop]**2))
                    for i in range(0, max(1, len(seg)-hop), hop)])
    if not len(rms) or rms.max() <= 0: return span
    loud = rms > 0.22*rms.max()
    ci = min(len(rms)-1, max(0, int((c-a)*100)))
    if not loud[ci]:
        near = np.where(loud)[0]
        ci = near[np.argmin(np.abs(near-ci))] if len(near) else ci
    i0 = ci
    while i0 > 0 and (loud[i0-1] or (i0 > 1 and loud[i0-2])): i0 -= 1
    i1 = ci
    while i1 < len(rms)-1 and (loud[i1+1] or (i1 < len(rms)-2 and loud[i1+2])): i1 += 1
    start, end = a+i0/100, a+(i1+1)/100
    if end-start > 0.85:  # keep centre 0.85 s max
        start, end = c-0.425, c+0.425
    return {"start": start, "end": end, "prob": span["prob"]}

def word_stats(x, sr, span, spk):
    a, b = int(span["start"]*sr), int(span["end"]*sr)
    seg = x[max(0, a):b]
    rms = float(np.sqrt(np.mean(seg**2))) if len(seg) else 0
    return {"dur": span["end"]-span["start"], "rms_db": 20*math.log10(rms+1e-9),
            "f0": f0_median(seg, sr, spk)}

def main():
    tl = json.load(open(os.path.join(HERE, "timeline.json")))["timeline"]
    script = []  # (line_id, word)
    for t in tl:
        for w in t["text"].replace('"', "").split():
            script.append((t["id"], w))
    script_words = [w for _, w in script]
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    stem_x, sr = read_wav(os.path.join(HERE, "vo-stem.wav"))
    heard_stem = transcribe(model, os.path.join(HERE, "vo-stem.wav"))
    heard_master = transcribe(model, os.path.join(HERE, "master-60s.wav"))
    spans, m_stem, n_tok = align(script_words, heard_stem)
    _, m_master, _ = align(script_words, heard_master)
    print(f"verbatim tokens stem {m_stem}/{n_tok} master {m_master}/{n_tok}")
    missing = [(lid, w) for (lid, w), sp in zip(script, spans) if not sp]
    print("stem missing words:", missing)
    print("stem heard:", " ".join(w["word"] for w in heard_stem))
    print("master heard:", " ".join(w["word"] for w in heard_master))

    # caption words (script form, stem timing; interpolate misses)
    caption, last_end = [], 0.0
    line_of = {t["id"]: t for t in tl}
    for (lid, w), sp in zip(script, spans):
        t = line_of[lid]
        if sp:
            st = min(max(sp["start"], t["start"]-0.05), t["end"])
            en = min(max(sp["end"], st+0.08), t["end"]+0.15)
        else:
            st, en = last_end, last_end+0.2
        caption.append({"word": w, "start": round(st, 3), "end": round(en, 3)})
        last_end = en
    # split identical shared spans (e.g. Nineteen/sixty-two from "1962")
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
    json.dump(caption, open(os.path.join(HERE, "caption-words.json"), "w"), indent=1)

    prev_plan = {}
    pp = os.path.join(HERE, "highlight-post.json")
    if os.path.exists(pp): prev_plan = json.load(open(pp))
    plan, rows, idx = {}, [], 0
    for t in tl:
        words = t["text"].replace('"', "").split()
        line_spans = spans[idx:idx+len(words)]; idx += len(words)
        stats = [word_stats(stem_x, sr, sp, t["speaker"]) if sp else None
                 for sp in line_spans]
        hl_idx = []
        for h in t["highlights"]:
            occ = [i for i, w in enumerate(words)
                   if w.lower().strip(".,!?\"") == h["word"].lower()]
            if len(occ) > h["occ"]: hl_idx.append(occ[h["occ"]])
        others = [s for i, s in enumerate(stats)
                  if s and i not in hl_idx and s["dur"] >= 0.08]
        med = {k: float(np.median([s[k] for s in others if s[k] is not None]))
               if others else None for k in ("dur", "rms_db", "f0")}
        tgt = TARGETS.get(t["gain_class"], TARGETS["default"])
        for i in hl_idx:
            sp = line_spans[i]
            if not sp: continue
            if sp["end"]-sp["start"] < 0.12:  # degenerate whisper stamp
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
            nonneg = (ratio or 0) >= 1.2 and (df0 or -9) >= 1 and drms >= 1
            ok = all(checks) if t["gain_class"] == "payoff" else \
                (sum(checks) >= 2 and nonneg)
            rows.append({"line": t["id"], "speaker": t["speaker"],
                         "word": words[i], "dur_s": round(s["dur"], 3),
                         "ratio": round(ratio, 2) if ratio else None,
                         "df0_st": round(df0, 2) if df0 is not None else None,
                         "drms_db": round(drms, 2), "prob": round(sp["prob"], 2),
                         "target": tgt, "pass": bool(ok)})
            if not ok:  # accumulate local-post plan (raw coordinates kept)
                prev = next((p for p in prev_plan.get(t["id"], [])
                             if p["word"] == words[i]), None)
                tempo_inc = min(0.97, max(0.88, (ratio or 1)/1.85)) \
                    if (ratio or 9) < tgt[0] else 1.0
                pitch_inc = min(1.0, max(0.0, (tgt[1]+0.7)-(df0 or 0))) \
                    if (df0 or 9) < tgt[1] else 0.0
                gain_inc = min(2.5, max(0.0, (tgt[2]+0.5)-drms)) \
                    if drms < tgt[2] else 0.0
                entry = {"word": words[i],
                         "start": prev["start"] if prev else round(sp["start"]-t["start"], 3),
                         "end": prev["end"] if prev else round(sp["end"]-t["start"], 3),
                         "tempo": round(max(0.88, (prev["tempo"] if prev else 1.0)*tempo_inc), 3),
                         "pitch_st": round(min(1.0, (prev["pitch_st"] if prev else 0)+pitch_inc), 2),
                         "gain_db": round(min(2.5, (prev["gain_db"] if prev else 0)+gain_inc), 2)}
                plan.setdefault(t["id"], []).append(entry)
                # contrast from both sides (recipe SS2): deaccent the line,
                # highlight segment post then stands out further
                if not any(e["word"] == "__line__" for e in plan[t["id"]]):
                    if t["speaker"] == "GRANDMA":
                        plan[t["id"]].append({"word": "__line__", "start": 0,
                                              "end": 999, "tempo": 1.0,
                                              "pitch_st": 0.0, "gain_db": -1.0})
                    elif t["gain_class"] == "payoff":
                        plan[t["id"]].append({"word": "__line__", "start": 0,
                                              "end": 999, "tempo": 1.0,
                                              "pitch_st": 0.0, "gain_db": -1.5})
        # wpm per line (span + speech-only)
        heard_spans = [sp for sp in line_spans if sp]
        if heard_spans:
            span_s = heard_spans[-1]["end"]-heard_spans[0]["start"]
            speech_s = sum(sp["end"]-sp["start"] for sp in heard_spans)
            rows_wpm = {"line": t["id"], "speaker": t["speaker"],
                        "words": len(words),
                        "wpm_span": round(len(words)/span_s*60),
                        "wpm_speech": round(len(words)/speech_s*60)}
            t["_wpm"] = rows_wpm
    # keep already-applied plan entries for lines now passing (mix starts raw)
    for lid, entries in prev_plan.items():
        for e in entries:
            if not any(p["word"] == e["word"] for p in plan.get(lid, [])):
                plan.setdefault(lid, []).append(e)
    json.dump(plan, open(pp, "w"), indent=1)
    gate = {"whisper": "small.en", "tokens": n_tok,
            "verbatim_stem": m_stem, "verbatim_master": m_master,
            "heard_stem": " ".join(w["word"] for w in heard_stem),
            "heard_master": " ".join(w["word"] for w in heard_master),
            "highlights": rows,
            "wpm": [t["_wpm"] for t in tl if "_wpm" in t],
            "highlight_post_plan": plan}
    json.dump(gate, open(os.path.join(HERE, "gate.json"), "w"), indent=1)
    md = ["# Audio Gate — Grandma's Wi-Fi Password", "",
          f"- Whisper small.en verbatim: stem **{m_stem}/{n_tok}** token, "
          f"master **{m_master}/{n_tok}** token.",
          f"- Stem heard: \"{gate['heard_stem']}\"",
          f"- Master heard: \"{gate['heard_master']}\"", "",
          "| Line | HL | dur s | ratio | ΔF0 st | ΔRMS dB | prob | pass |",
          "|---|---|---|---|---|---|---|---|"]
    for r in rows:
        md.append(f"| {r['line']} {r['speaker']} | {r['word']} | {r['dur_s']} | "
                  f"{r['ratio']} | {r['df0_st']} | {r['drms_db']} | {r['prob']} | "
                  f"{'PASS' if r['pass'] else 'FAIL'} |")
    md += ["", "| Line | speaker | words | wpm span | wpm speech |",
           "|---|---|---|---|---|"]
    for w in gate["wpm"]:
        md.append(f"| {w['line']} | {w['speaker']} | {w['words']} | "
                  f"{w['wpm_span']} | {w['wpm_speech']} |")
    md += ["", f"Highlight lolos: {sum(r['pass'] for r in rows)}/{len(rows)}. "
           f"Post lokal terpasang: {json.dumps(plan)}"]
    open(os.path.join(HERE, "AUDIO-GATE.md"), "w").write("\n".join(md)+"\n")
    for r in rows: print(r)
    print("wpm:", [(w["line"], w["wpm_span"], w["wpm_speech"]) for w in gate["wpm"]])
    print("plan:", json.dumps(plan))

if __name__ == "__main__":
    main()
