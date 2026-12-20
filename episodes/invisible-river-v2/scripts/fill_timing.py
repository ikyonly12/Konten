#!/usr/bin/env python3
"""Fill __TOKENS__ in scene from audio/timing.json. Camera explains:
zoom to house scale -> descend to pipe depth -> pull back creek/context ->
return home still moving (loop crossfade seals frame 0)."""
import json, math
T = json.load(open('audio/timing.json'))
D, B = T['duration'], T['beats']
b = lambda i: B[i]['start']; e = lambda i: B[i]['end']
r2 = lambda x: round(x, 2)
cam = [
    (0, [-2.2, 2.6, 16.5], [0.2, 1.15, 0], 44),
    (0.7, [-2.35, 2.65, 14.9], [-0.1, 1.25, 0], 44),  # pattern-interrupt punch-in
    (b(1), [-2.6, 2.7, 14.5], [-0.6, 1.3, 0], 44),
    (b(2) + 1, [-3.6, 3.0, 10.8], [-1.7, 2.0, -0.3], 43),
    (b(4), [-1.4, 1.7, 11.5], [-0.7, 0.8, 0.4], 44),
    (b(5) + 0.8, [0.4, 0.1, 12.8], [2.0, -0.85, 0.8], 44),
    ((b(6) + e(6)) / 2, [4.8, -0.3, 12.2], [6.6, -1.0, 0.8], 44),
    ((b(7) + e(7)) / 2, [7.6, 1.6, 14.8], [9.2, -0.1, 0.5], 44),
    (b(9), [13.2, 2.8, 15.0], [16.8, -0.6, 0.7], 44),
    (b(10) - 0.7, [13.5, 3.0, 15.3], [16.8, -0.55, 0.7], 44),  # hold creek payoff
    (b(11), [6.5, 2.8, 17.5], [6.0, 0.8, 0], 45),
    (b(11) + 1, [1.5, 2.7, 16.8], [1.2, 1.05, 0], 44),
    (D, [-2.2, 2.6, 16.5], [0.2, 1.15, 0], 44),
]
assert all(cam[i][0] < cam[i + 1][0] for i in range(len(cam) - 1)), cam
cam_s = '[\n' + ',\n'.join(
    f"  {{t: {r2(t)}, pos: {p}, tgt: {g}, fov: {f}}}" for t, p, g, f in cam) + ',\n]'
phases = [
    (0, '#ffe2b8', 2.7, [-14, 16, 12], 0.95, '#f2ddc0', 1.1),
    (b(4), '#ffe6c4', 2.6, [-13, 15, 12], 0.9, '#ecdcc4', 1.08),
    (b(7), '#ffe9cc', 2.35, [-10, 13, 13], 0.78, '#dfe4cc', 1.03),
    (b(9), '#ffd9a0', 3.0, [-19, 8, 10], 0.98, '#f6d9ae', 1.14),
    (b(11), '#ffe2b8', 2.7, [-14, 16, 12], 0.95, '#f2ddc0', 1.1),
    (D, '#ffe2b8', 2.7, [-14, 16, 12], 0.95, '#f2ddc0', 1.1),
]
ph_s = '[\n' + ',\n'.join(
    f"  {{t: {r2(t)}, key: '{k}', keyI: {ki}, keyPos: {kp}, hemiI: {h}, fog: '{fog}', expo: {ex}}}"
    for t, k, ki, kp, h, fog, ex in phases) + ',\n]'
def W(freq):
    k = max(1, round(freq * D / (2 * math.pi)))
    return round(2 * math.pi * k / D, 4)
vals = {
    '__DUR__': D, '__DURM2__': r2(D - 2), '__CAM_KEYS__': cam_s, '__PHASES__': ph_s,
    '__BEATS__': json.dumps([{'start': x['start'], 'end': x['end'], 'text': x['text']} for x in B]),
    '__RAIN__': (f"0.45 + 0.55 * ss({r2(b(4))}, {r2(b(5))}, t) - 0.3 * ss({r2(b(7))}, {r2(b(8))}, t)"
                 f" - 0.55 * ss({r2(b(10))}, {r2(b(11))}, t) + 0.3 * ss({r2(D - 2.5)}, {D}, t)"),
    '__DK1__': r2(b(1)), '__DK2__': r2(b(1) + 1.1), '__DK3__': r2(b(2) + 0.6),
    '__DK4__': r2(b(4) + 0.4), '__DK5__': r2(b(5) - 0.4), '__DK6__': r2(b(5) + 0.9),
    '__CREEK_T__': r2(b(9) - 0.4), '__LOOP_T__': r2(D - 1.6),
    '__J1__': r2(b(5) + 0.7), '__J2__': r2(b(5) + 1.5), '__J3__': r2(b(5) + 2.3),
    '__J4__': r2(b(6) + 0.6),
    '__SHEEN0__': r2(b(9)), '__SHEEN1__': r2(b(10)), '__FISH0__': r2(b(9)),
    '__FISHP__': r2(D / 12), '__RAINV__': round(11 * 26 / D, 3),
    '__HOOK_C__': 2.0, '__HOOK_END__': 2.5,
    '__MEM_A__': r2(b(10)), '__MEM_C__': r2(b(11) + 1.2),
    '__CHIP2_A__': r2(b(2)), '__CHIP2_C__': r2(e(3)),
    '__CHIP0_A__': r2(b(4) + (e(4) - b(4)) * 0.55), '__CHIP0_C__': r2(b(5) + 0.1),
    '__LEGEND_A__': r2(b(5) + 0.8), '__LEGEND_C__': r2(b(6) - 0.7),
    '__EPA_A__': r2(b(6)), '__EPA_C__': r2(b(7) - 0.6),
    '__COMB_A__': r2(b(7) + 0.4), '__COMB_C__': r2(e(8)),
    '__RULER_A__': r2(b(4)), '__RULER_C__': r2(b(9)),
    '__ROUTE_A__': r2(b(1)), '__ROUTE_C__': r2(b(9) + 1.2),
    '__DEPTH_KEYS__': json.dumps([[0, 0], [r2(b(4)), 0], [r2(b(5)), -4], [r2(e(5)), -6],
                                  [r2((b(7) + e(7)) / 2), -10], [r2(b(9)), -3],
                                  [r2(b(10)), 0], [D, 0]]),
}
for i, f in enumerate([0.9, 0.32, 2.3, 7, 5.2, 2.4, 3.1, 1.3, 9], 1):
    vals[f'__W{i}__'] = W(f)
p = 'src/scenes/InvisibleRiver.tsx'
s = open(p).read()
for k, v in vals.items():
    s = s.replace(k, str(v))
import re
left = re.findall(r'__[A-Z0-9_]+__', s)
assert not left, f'unfilled tokens: {set(left)}'
open(p, 'w').write(s)
print(f'filled: D={D} pace={T["pace_wpm"]}wpm beats={[x["start"] for x in B]}')
