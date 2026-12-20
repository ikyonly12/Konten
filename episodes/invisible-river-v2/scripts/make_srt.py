#!/usr/bin/env python3
"""Chunk-level SRT identical to burned-in capsule chunking (overlay_v2)."""
import json, re
T = json.load(open('audio/timing.json'))
def ts(s):
    return f"{int(s//3600):02d}:{int(s%3600//60):02d}:{s%60:06.3f}".replace('.', ',')
cues = []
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
    weights = [len(' '.join(g)) + 7 for g in groups]
    acc = beat['start']
    for g, wt in zip(groups, weights):
        dur = (beat['end'] - beat['start']) * wt / sum(weights)
        cues.append((acc, acc + dur, ' '.join(g))); acc += dur
if cues: cues[-1] = (cues[-1][0], cues[-1][1] + 0.6, cues[-1][2])
out = []
for i, (s, e, text) in enumerate(cues, 1):
    out.append(f"{i}\n{ts(s)} --> {ts(e)}\n{text}\n")
open('episodes/invisible-river-v2/captions-en.srt', 'w').write('\n'.join(out))
for s, e, text in cues:
    w = len(text.split())
    print(f"{s:5.2f}-{e:5.2f} {e-s:.2f}s {len(text)/(e-s):4.1f}cps {(e-s)/w:.2f}s/w {text}")
