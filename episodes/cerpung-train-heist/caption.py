#!/usr/bin/env python3
"""Whisper word timestamps on vo-stem -> caption-words.json aligned to
script words (113). Also verbatim token score. Run with upgrade-venv."""
import json, os, re
from faster_whisper import WhisperModel

HERE = os.path.dirname(os.path.abspath(__file__))
timeline = json.load(open(os.path.join(HERE, "timeline.json")))
script = []  # (line_id, speaker, display_word, norm)
for t in timeline:
    for w in t["text"].split():
        script.append((t["id"], t["speaker"], w,
                       re.sub(r"[^a-z0-9]", "", w.lower())))
try:
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    print("model small.en")
except Exception as e:
    print("small.en unavailable", e, "-> base.en")
    model = WhisperModel("base.en", device="cpu", compute_type="int8")
segs, info = model.transcribe(os.path.join(HERE, "vo-stem.wav"),
                              word_timestamps=True, language="en",
                              beam_size=5, vad_filter=False)
heard = []
for s in segs:
    for w in (s.words or []):
        heard.append((w.word.strip(), round(w.start, 3), round(w.end, 3),
                      round(w.probability, 3)))
print("heard", len(heard), "words:", " ".join(h[0] for h in heard))
# align script->heard by DP on normalized tokens (hyphen split tolerant)
NUM = {"40": ["forty"], "1000": ["one", "thousand"], "1": ["one"],
       "000": ["thousand"], "25": ["twenty", "five"], "47": ["forty", "seven"],
       "100": ["one", "hundred"], "12": ["twelve"], "10": ["ten"],
       "10000": ["ten", "thousand"], "86": ["eighty", "six"],
       "241": ["two", "hundred", "forty", "one"],
       "460": ["four", "hundred", "sixty"],
       "1986": ["nineteen", "eighty", "six"],
       "500": ["five", "hundred"], "480": ["four", "hundred", "eighty"],
       "200": ["two", "hundred"], "11": ["eleven"]}
def norm_tokens(s):
    out = []
    for x in re.split(r"[^a-z0-9]+", s.lower()):
        if x: out.extend(NUM.get(x, [x]))
    return out
H = []
for w, a, b, p in heard:
    for tok in norm_tokens(w):
        H.append((tok, a, b, p))
S = []
for i, (lid, spk, disp, _) in enumerate(script):
    for tok in norm_tokens(disp):
        S.append((tok, i))
# LCS alignment
n, m = len(S), len(H)
dp = [[0]*(m+1) for _ in range(n+1)]
for i in range(n-1, -1, -1):
    for j in range(m-1, -1, -1):
        dp[i][j] = dp[i+1][j+1]+1 if S[i][0] == H[j][0] else max(dp[i+1][j], dp[i][j+1])
match = {}
i = j = 0
while i < n and j < m:
    if S[i][0] == H[j][0]:
        match.setdefault(S[i][1], []).append(H[j]); i += 1; j += 1
    elif dp[i+1][j] >= dp[i][j+1]: i += 1
    else: j += 1
matched_tokens = sum(len(v) for v in match.values())
print(f"verbatim tokens {matched_tokens}/{len(S)} = {matched_tokens/len(S):.1%}")
words = []
for idx, (lid, spk, disp, _) in enumerate(script):
    hl = any(h["word"].lower().strip(".,?!") in disp.lower()
             for t in timeline if t["id"] == lid for h in t["highlights"])
    if idx in match:
        a = match[idx][0][1]; b = match[idx][-1][2]; p = match[idx][0][3]
    else:  # interpolate inside line window
        t = next(t for t in timeline if t["id"] == lid)
        line_words = [k for k, s in enumerate(script) if s[0] == lid]
        frac = line_words.index(idx)/max(1, len(line_words))
        a = t["start"] + frac*(t["end"]-t["start"]); b = a + 0.25; p = 0.0
        print("interpolated", lid, disp, round(a, 2))
    tl = next(t for t in timeline if t["id"] == lid)
    a = max(a, tl["start"] - 0.02)  # whisper can timestamp before VO placement
    b = max(b, a + 0.08)
    words.append({"line": lid, "speaker": spk, "word": disp,
                  "start": round(a, 3), "end": round(b, 3),
                  "prob": p, "highlight": hl})
json.dump({"words": words, "verbatim_tokens": matched_tokens,
           "script_tokens": len(S),
           "heard": " ".join(h[0] for h in heard)},
          open(os.path.join(HERE, "caption-words.json"), "w"), indent=1)
print("caption-words.json", len(words), "words; first:", words[0], words[1])
