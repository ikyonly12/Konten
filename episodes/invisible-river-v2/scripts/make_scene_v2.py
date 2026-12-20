#!/usr/bin/env python3
"""Transform v1 scene -> v2 (run once; output is the committed scene).
Composition: surface ~60% frame height, thin detailed strata, closer camera.
Palette: muted pastel world, ONE accent (cyan) for storm water/drop/keywords.
Humans removed (stiff in v1); dog + objects carry action. Labels move to DOM
safe-margin chips. Loop: last 0.9s crossfades to scene at t-D (periodic)."""
import re, sys
p = 'src/scenes/InvisibleRiver.tsx'
s = open(p).read()
def rep(old, new, n=1):
    global s
    assert old in s, f'NOT FOUND: {old[:90]}'
    s = s.replace(old, new, n)

rep('// "The Invisible River Under Your Street" — Under America Ep.1',
    '// "The Invisible River Under Your Street" v2 — Under America Ep.1\n'
    '// v2 fixes (audit 2026-12-20): surface ~60% frame, thin pastel strata, one cyan\n'
    '// accent, DOM safe-margin labels + living infographic, no stiff humans, moving\n'
    '// end + periodic loop crossfade, Kokoro voice, EPA-qualified script.')
rep('export const DURATION_S = 60.8;', 'export const DURATION_S = __DUR__;')

# ---- pastel palette ----
rep("const bands: [number, string][] = [[0, '#4a3421'], [0.10, '#5d4028'], [0.30, '#77522f'], [0.52, '#8a6136'], [0.72, '#6e4f33'], [0.88, '#54402e'], [1, '#3d2f24']];",
    "const bands: [number, string][] = [[0, '#b98f63'], [0.10, '#cda878'], [0.30, '#dec09a'], [0.52, '#e9d3ae'], [0.72, '#d8ba90'], [0.88, '#c4a37c'], [1, '#a98a68']];")
rep("g.fillStyle = '#2f4423';", "g.fillStyle = '#5d8a52';")
rep("speckle(g, w, h, rng, 2600, ['#2e2015', '#97744a', '#b08b57', '#6b4a2c', '#c2a173'], 1, 4.5, 0.55);",
    "speckle(g, w, h, rng, 3400, ['#9a7a52', '#e8d5b2', '#c9a87c', '#b08e6b', '#f2e4c4'], 1, 4.5, 0.55);")
rep("speckle(g, w, h, rng, 260, ['#8d8578', '#a39a89', '#6f675c'], 2.5, 7, 0.8); // stones",
    "speckle(g, w, h, rng, 420, ['#b8ae9c', '#cbc2ae', '#9a8f7c'], 2.5, 7, 0.8); // stones\n"
    "    g.strokeStyle = 'rgba(122,92,58,0.5)'; g.lineWidth = 3; // strata seams (detail, not empty dirt)\n"
    "    for (let i = 0; i < 26; i++) { const y = rng() * h; g.beginPath(); g.moveTo(0, y);\n"
    "      for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 4); g.stroke(); }")
rep("g.fillStyle = '#4d7c3a'; g.fillRect(0, 0, w, h);", "g.fillStyle = '#7fae6a'; g.fillRect(0, 0, w, h);")
rep("speckle(g, w, h, rng, 3200, ['#3c662c', '#63934a', '#7fae56', '#2f5524'], 1, 3.4, 0.6);",
    "speckle(g, w, h, rng, 3200, ['#63934a', '#93c07c', '#a8cc8e', '#548244'], 1, 3.4, 0.6);")
rep("g.fillStyle = '#33373d';", "g.fillStyle = '#6b7280';")
rep("speckle(g, w, h, rng, 2400, ['#24282e', '#454b53', '#565e68', '#1d2025'], 0.8, 2.6, 0.6);",
    "speckle(g, w, h, rng, 2400, ['#565e68', '#7d8590', '#8d95a0', '#4a5058'], 0.8, 2.6, 0.6);")
rep("grad.addColorStop(0, '#2e7fa8'); grad.addColorStop(0.5, '#1d6a94'); grad.addColorStop(1, '#155a80');",
    "grad.addColorStop(0, '#35c4ee'); grad.addColorStop(0.5, '#12a8dd'); grad.addColorStop(1, '#0e8fc4');")
rep("grad.addColorStop(0, '#7fb2d9'); grad.addColorStop(0.42, '#a8cbe4');\n    grad.addColorStop(0.72, '#f2d9a8'); grad.addColorStop(1, '#f7c98b');",
    "grad.addColorStop(0, '#a8d8f0'); grad.addColorStop(0.42, '#cfe9f4');\n    grad.addColorStop(0.72, '#fdeeda'); grad.addColorStop(1, '#ffd9b8');")

# ---- compressed strata / pipes ----
rep("""const STORM_PTS: P3[] = [[-0.4, -0.15, 2.3], [-0.4, -1.7, 2.35], [-0.15, -2.85, 2.4], [1.6, -3.25, 2.4],
  [4.5, -3.35, 2.4], [7.5, -3.3, 2.4], [10.5, -3.15, 2.35], [13, -2.75, 2.25], [14.6, -2.15, 2.1], [15.35, -1.75, 1.9]];
const SEWER_PTS: P3[] = [[-1.55, -0.35, 2.3], [-1.55, -3.4, 2.32], [-1.2, -5.15, 2.35], [1.5, -5.5, 2.35],
  [4.5, -5.55, 2.35], [7.5, -5.5, 2.35], [9.6, -5.2, 2.3], [10.35, -3.2, 2.1], [10.7, -0.9, 1.6]];""",
"""const STORM_PTS: P3[] = [[-0.4, -0.12, 2.3], [-0.4, -1.05, 2.35], [-0.1, -1.55, 2.4], [1.6, -1.75, 2.4],
  [4.5, -1.82, 2.4], [7.5, -1.8, 2.4], [10.5, -1.7, 2.35], [13, -1.45, 2.25], [14.6, -1.15, 2.1], [15.35, -0.92, 1.9]];
const SEWER_PTS: P3[] = [[-1.55, -0.3, 2.3], [-1.55, -2.15, 2.32], [-1.2, -2.85, 2.35], [1.5, -3.05, 2.35],
  [4.5, -3.08, 2.35], [7.5, -3.05, 2.35], [9.6, -2.85, 2.3], [10.35, -1.8, 2.1], [10.7, -0.55, 1.6]];""")
# rain retimed to fractions (filled after audio: __RAIN__)
rep("""const rainAt = (t: number) =>
  0.45 + 0.55 * ss(5.5, 9, t) - 0.35 * ss(26, 34, t) - 0.65 * ss(46, 52, t) + 0.45 * ss(57.5, 60.8, t);""",
"""const rainAt = (t: number) => __RAIN__;""")
# roots shallower
rep("[dx * 0.7, -0.95 - i * 0.14, 2.3 - z],\n          [dx * 1.25, -1.9 - (i % 2) * 0.55, 2.3 - z]]",
    "[dx * 0.7, -0.62 - i * 0.1, 2.3 - z],\n          [dx * 1.25, -1.25 - (i % 2) * 0.35, 2.3 - z]]")
# foundation
rep("<Box pos={[x, -0.55, 2.24]} size={[w - 0.3, 1.1, 0.1]} color=\"#7d766c\" />",
    "<Box pos={[x, -0.42, 2.24]} size={[w - 0.3, 0.84, 0.1]} color=\"#a89c8c\" />")
rep("<Box pos={[x - 0.9, -0.55, 2.31]} size={[0.7, 0.42, 0.05]} color=\"#3d4a4a\" emissive=\"#7fa8b8\" ei={0.35} />",
    "<Box pos={[x - 0.9, -0.42, 2.31]} size={[0.7, 0.36, 0.05]} color=\"#5a6a6a\" emissive=\"#9fc8d8\" ei={0.35} />")
# soil rocks range
rep("const x = -10.6 + rng() * 25.2, y = -8.7 + rng() * 8.2;\n    if (Math.abs(y + 3.32) < 0.95 || Math.abs(y + 5.52) < 0.75) return null;",
    "const x = -10.6 + rng() * 25.2, y = -4.35 + rng() * 4.05;\n    if (Math.abs(y + 1.8) < 0.78 || Math.abs(y + 3.06) < 0.62) return null;")
rep("c: ['#6e6255', '#7d7264', '#5d5044', '#75614c'][Math.floor(rng() * 4)]};",
    "c: ['#b8a88e', '#c9b898', '#a08a6e', '#d3c0a0'][Math.floor(rng() * 4)]};")
rep("const soilRocks = useMemo(() => seededItems(SEED + 21, 80,",
    "const soilRocks = useMemo(() => seededItems(SEED + 21, 130,")
# creek tufts/reeds/rocks levels
rep("const y = creek ? -1.42 : 0.02;", "const y = creek ? -0.88 : 0.02;")
rep("return {p: [x, -1.5 + hgt / 2, 2.18 + rng() * 0.3] as P3,",
    "return {p: [x, -0.92 + hgt / 2, 2.18 + rng() * 0.3] as P3,")
rep("return {p: [15 + rng() * 7.8, -1.58 + rng() * 0.24, 2.28 + rng() * 0.3] as P3,",
    "return {p: [15 + rng() * 7.8, -1.02 + rng() * 0.2, 2.28 + rng() * 0.3] as P3,")
# earth slabs
rep("""      <mesh position={[2, -6.2, -0.4]} receiveShadow>
        <boxGeometry args={[26, 12.4, 5.2]} />""",
"""      <mesh position={[2, -2.3, -0.4]} receiveShadow>
        <boxGeometry args={[26, 4.6, 5.2]} />""")
rep("""      <mesh position={[19, -7.1, -0.4]}>
        <boxGeometry args={[8.4, 10.4, 5.2]} />""",
"""      <mesh position={[19, -2.75, -0.4]}>
        <boxGeometry args={[8.4, 3.7, 5.2]} />""")
for a,b in [("color=\"#5d4630\"","color=\"#c9a87c\""),("color=\"#2e2118\"","color=\"#8a7358\""),
            ("color=\"#4a3826\"","color=\"#a98a68\"")]:
    s = s.replace(a,b)
# laterals
rep("points={[[x, -0.5, 2.28], [x, -3.2, 2.3], [x + 0.15, -5.45, 2.33]]}",
    "points={[[x, -0.5, 2.28], [x, -1.9, 2.3], [x + 0.15, -3.02, 2.33]]}")
rep("points={[[x, -0.55, 2.3], [x, -2.2, 2.34], [x + 0.1, -3.3, 2.38]]}",
    "points={[[x, -0.55, 2.3], [x, -1.35, 2.34], [x + 0.1, -1.8, 2.38]]}")
# pipe colours: accent cyan storm, muted clay sewer; halo lighter
s = s.replace('color="#2a1d12" opacity={0.62}','color="#8a7358" opacity={0.45}')
s = s.replace('color="#2a1d12" opacity={0.6}','color="#8a7358" opacity={0.42}')
rep('<Tube points={STORM_PTS} radius={0.5} color="#1d7fb8" opacity={0.4} emissive="#0e5a8a" ei={0.75} seg={72} rough={0.25} />',
    '<Tube points={STORM_PTS} radius={0.5} color="#35c4ee" opacity={0.38} emissive="#0e8fc4" ei={0.8} seg={72} rough={0.25} />')
rep('<Tube points={STORM_PTS} radius={0.29} color="#35b6e8" emissive="#1493d6" ei={1.45} seg={72} rough={0.2} />',
    '<Tube points={STORM_PTS} radius={0.29} color="#4fd2f7" emissive="#12a8dd" ei={1.6} seg={72} rough={0.2} />')
s = s.replace('color="#c96a24" emissive="#8a3d0e"','color="#c98a5e" emissive="#9a5f36"')
s = s.replace('color="#e8933c" emissive="#c96a24"','color="#dda06e" emissive="#c98a5e"')
s = s.replace('color="#1d7fb8" emissive="#0e5a8a"','color="#35c4ee" emissive="#0e8fc4"')
# remove 3D labels (DOM chips instead) + MAPLE ST sign label
s = re.sub(r'\n      \{/\* labels \*/\}.*?\n      \{/\* treatment plant \*/\}', '\n      {/* labels: DOM safe-margin chips (overlay), never 3D sprites */}\n      {/* treatment plant */}', s, flags=re.S)
rep('        <Label text="MAPLE ST" bg="#1e5a52" pos={[0, 2.05, 0.12]} scale={0.52} />',
    '        <Box pos={[0, 2.05, 0.1]} size={[1.15, 0.34, 0.06]} color="#7fae9a" />')
# creek levels
rep('<Box pos={[18.9, -1.62, 0.7]} size={[8.6, 0.18, 3.6]} color="#3d5a4a" />',
    '<Box pos={[18.9, -1.04, 0.7]} size={[8.6, 0.18, 3.6]} color="#6a8a72" />')
rep('<mesh position={[18.9, -1.5, 1.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>',
    '<mesh position={[18.9, -0.92, 1.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>')
rep('emissive="#155a80" emissiveIntensity={0.32}', 'emissive="#0e8fc4" emissiveIntensity={0.32}')
rep('<Box pos={[15.42, -1.72, 1.9]} size={[0.34, 0.62, 0.5]} color="#7fd4f2" map={tex.water}\n        emissive="#25a9e0" ei={0.9} opacity={0.75} rough={0.15} />',
    '<Box pos={[15.42, -1.0, 1.9]} size={[0.34, 0.5, 0.5]} color="#7fe0fa" map={tex.water}\n        emissive="#12a8dd" ei={0.9} opacity={0.8} rough={0.15} />')
rep('<Glow tex={tex.glow} pos={[15.5, -1.7, 2.15]} scale={1.6} color="#4fc3ee" opacity={0.5} />',
    '<Glow tex={tex.glow} pos={[15.5, -0.95, 2.15]} scale={1.6} color="#4fd2f7" opacity={0.5} />')
rep('<group key={i} position={[x, -1.05, 2.32]}>', '<group key={i} position={[x, -0.48, 2.32]}>')
rep('<mesh key={i} position={[x, -1.46, z]}', '<mesh key={i} position={[x, -0.88, z]}')
rep('<mesh position={[17.15, -1.44, 1.55]}', '<mesh position={[17.15, -0.86, 1.55]}')
rep("position={[19.9 + Math.sin(t * 0.32) * 0.7, -1.38 + Math.sin(t * 2.3) * 0.035, 0.35]}",
    "position={[19.9 + Math.sin(t * __W2__ ) * 0.7, -0.8 + Math.sin(t * __W3__) * 0.035, 0.35]}")
rep("rotation={[0, Math.cos(t * 0.32) * 0.7, 0]}", "rotation={[0, Math.cos(t * __W2__) * 0.7, 0]}")
open(p,'w').write(s)
print('phase1 ok')

# ---- people removed; dog stays by the drain (readable tail wag) ----
s = re.sub(r"      \{/\* people: kids at the creek, sweeper at the inlet \*/\}.*?      \{/\* hero drop",
           "      {/* no humans (v1 stiff); dog by the drain, tail wag = readable action */}\n      {/* hero drop", s, flags=re.S)
# dog block was inside removed range? check: dog came before hero drop, so re-add dog
rep("      {/* no humans (v1 stiff); dog by the drain, tail wag = readable action */}",
"""      {/* no humans (v1 stiff); dog by the drain, tail wag = readable action */}
      <group position={[1.15, 0.08, 1.3]}>
        <Sph pos={[0, 0.34, 0]} r={0.3} color="#d9b47e" scale={[1.35, 0.85, 0.8]} cast />
        <Sph pos={[-0.42, 0.52, 0]} r={0.21} color="#d9b47e" />
        <Sph pos={[-0.5, 0.66, 0.13]} r={0.1} color="#a87f4e" scale={[0.7, 1.15, 0.45]} />
        <Sph pos={[-0.5, 0.66, -0.13]} r={0.1} color="#a87f4e" scale={[0.7, 1.15, 0.45]} />
        <Cyl pos={[0.44, 0.52, 0]} r={[0.04, 0.055, 0.42, 7]} color="#d9b47e" rot={[0, 0, -0.8 + Math.sin(t * __W4__) * 0.35]} />
        {[[-0.26, 0.14], [0.26, 0.14], [-0.26, -0.14], [0.26, -0.14]].map(([lx, lz], i) => (
          <Cyl key={i} pos={[lx, 0.13, lz]} r={[0.055, 0.05, 0.3, 7]} color="#c9a06a" />
        ))}
      </group>""")
# sweep/leafPile/sheen/fish retime placeholders
rep("  const sweep = ss(47, 49.5, t);\n  const broomSwing = Math.sin(t * 3.4) * 0.34 * sweep;\n  const leafPile = 1 - ss(48, 57, t) * 0.75;\n  const sheenS = ss(42.5, 50, t);\n  const fishU = fract((t - 39) / 3.9);\n  const fishOn = t > 39.5 && t < 54;",
    "  const leafPile = 1;\n  const sheenS = ss(__SHEEN0__, __SHEEN1__, t) * (1 - ss(__DURM2__, __DUR__, t));\n  const fishU = fract(t / __FISHP__);\n  const fishOn = t > __FISH0__;")
rep("position={[17.9 + fishU * 1.1, -1.5 + Math.sin(fishU * Math.PI) * 0.85, 1.15]}",
    "position={[17.9 + fishU * 1.1, -0.92 + Math.sin(fishU * Math.PI) * 0.85, 1.15]}")
# followers float levels + join times placeholders
s = s.replace("floatPos={[16.7, -1.4, 1.85]}", "floatPos={[16.7, -0.82, 1.85]}")
s = s.replace("floatPos={[17.4, -1.4, 1.2]}", "floatPos={[17.4, -0.82, 1.2]}")
s = s.replace("floatPos={[17.15, -1.42, 1.55]}", "floatPos={[17.15, -0.84, 1.55]}")
s = s.replace("floatPos={[18.1, -1.44, 1.7]}", "floatPos={[18.1, -0.86, 1.7]}")
for a, b in [("joinT={21.5}", "joinT={__J1__}"), ("joinT={23}", "joinT={__J2__}"),
             ("joinT={24.5}", "joinT={__J3__}"), ("joinT={26}", "joinT={__J4__}")]:
    rep(a, b)
open(p, 'w').write(s)
print('phase2 ok')

# ---- hero drop retime + creek level ----
s = re.sub(r"const DROP_KEYS: \[number, P3\]\[\] = \[.*?\];",
"""const DROP_KEYS: [number, P3][] = [
  [0, [-3.0, 3.42, -0.9]], [__DK1__, [-3.0, 3.42, -0.9]], [__DK2__, [-0.3, 2.68, -0.35]],
  [__DK3__, [-0.3, 0.32, -0.35]], [__DK4__, [-0.38, 0.2, 0.95]], [__DK5__, [-0.4, 0.14, 2.0]],
  [__DK6__, [-0.4, -1.0, 2.62]],
];""", s, flags=re.S)
rep("const heroU = (t: number) => t < 17.6 ? -1 : lerp(0.035, 0.985, ss(17.6, 39.6, t));",
    "const heroU = (t: number) => t < __DK6__ ? -1 : lerp(0.035, 0.985, ss(__DK6__, __CREEK_T__, t));")
rep("""  if (t >= 56) return DROP_KEYS[0][1];
  if (t > 39.6) return [15.75, -1.32, 1.75];
  if (t >= 17.6)""",
"""  if (t >= __LOOP_T__) return DROP_KEYS[0][1];
  if (t > __CREEK_T__) return [15.75, -0.72, 1.75];
  if (t >= __DK6__)""")
rep("  const grow = t >= 56 ? ss(56, 59.5, t) : 1;\n  const merge = 1 - ss(40.2, 43, t) * (t < 56 ? 1 : 0);",
    "  const grow = t >= __LOOP_T__ ? ss(__LOOP_T__, __DUR__, t) : 1;\n  const merge = 1 - ss(__CREEK_T__ + 0.6, __CREEK_T__ + 3, t) * (t < __LOOP_T__ ? 1 : 0);")
rep("const s = Math.max(0.001, grow * merge) * (1 + Math.sin(t * 5.2) * 0.05);",
    "const s = Math.max(0.001, grow * merge) * (1 + Math.sin(t * __W5__) * 0.05);")
rep("        const u = fract((t - 39.8) / 2.6 + i / 3);\n        const on = t > 39.8 && t < 49 ? (1 - u) * 0.75 : 0;",
    "        const u = fract((t - __CREEK_T__) / 2.6 + i / 3);\n        const on = t > __CREEK_T__ && t < __CREEK_T__ + 9 ? (1 - u) * 0.75 : 0;")
rep("<mesh key={i} position={[15.75, -1.44, 1.75]}", "<mesh key={i} position={[15.75, -0.86, 1.75]}")
# periodic motion (periods divide DURATION; loop crossfade seals the rest)
s = s.replace("tex.water.offset.x = -t * 0.028;", "tex.water.offset.x = -t * (2 / DURATION_S);")
s = s.replace("const u = fract(smoke.base[i * 3] + t * 0.055);", "const u = fract(smoke.base[i * 3] + t * (3 / DURATION_S));")
s = s.replace("const sway = Math.sin(t * 0.9 + x * 1.7)", "const sway = Math.sin(t * __W1__ + x * 1.7)")
s = s.replace("rotation={[0, Math.sin(t * 2.4) * 0.16, Math.sin(t * 3.1) * 0.05]}",
              "rotation={[0, Math.sin(t * __W6__) * 0.16, Math.sin(t * __W7__) * 0.05]}")
s = s.replace("const x = -16 + fract((cx + 16) / 42 + t * 0.0022) * 42;",
              "const x = -16 + fract((cx + 16) / 42 + t / DURATION_S) * 42;")
s = s.replace("const bx = -15 + fract(t / 34 + i * 0.06) * 44, by = 7.6 + i * 0.55 + Math.sin(t * 1.3 + i * 2) * 0.22;",
              "const bx = -15 + fract(t / (DURATION_S / 2) + i * 0.06) * 44, by = 7.6 + i * 0.55 + Math.sin(t * __W8__ + i * 2) * 0.22;")
s = s.replace("const flap = Math.sin(t * 9 + i * 1.8) * 0.55;", "const flap = Math.sin(t * __W9__ + i * 1.8) * 0.55;")
s = s.replace("<group position={[0, 1.06, 0]} rotation={[0, t * 0.3, 0]}>",
              "<group position={[0, 1.06, 0]} rotation={[0, t * (4 * Math.PI / DURATION_S), 0]}>")
s = s.replace("speed={0.042}", "speed={2 / DURATION_S}")
s = s.replace("speed={0.026}", "speed={1 / DURATION_S}")
s = s.replace("const y = fract((base[i * 4 + 1] - t * 6.4 * base[i * 4 + 3]) / 11) * 11 - 0.4;",
              "const y = fract((base[i * 4 + 1] - t * __RAINV__ * base[i * 4 + 3]) / 11) * 11 - 0.4;")
# flow chevrons: drawn direction along storm pipe
rep("      <Rain t={t} tex={tex.streak} />",
"""      {[0, 1, 2, 3, 4, 5].map((i) => {
        const u = fract(t * (2 / DURATION_S) + i / 6);
        const p = stormCurve.getPointAt(0.06 + u * 0.88);
        return (
          <mesh key={`chev${i}`} position={[p.x, p.y, p.z + 0.58]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.17, 0.42, 4]} />
            <meshBasicMaterial color="#eafaff" transparent opacity={0.85} depthWrite={false} />
          </mesh>);
      })}
      <Rain t={t} tex={tex.streak} />""")
# ---- camera: closer, surface ~60%, explains scale/depth/context, moves to end ----
s = re.sub(r"const CAM_KEYS: \{t: number; pos: P3; tgt: P3; fov: number\}\[\] = \[.*?\];",
"""const CAM_KEYS: {t: number; pos: P3; tgt: P3; fov: number}[] = __CAM_KEYS__;""", s, flags=re.S)
rep("  if (t >= 55 || t <= 0.001) return {pos: V(...CAM_KEYS[0].pos), tgt: V(...CAM_KEYS[0].tgt), fov: CAM_KEYS[0].fov};",
    "  if (t <= 0.001) return {pos: V(...CAM_KEYS[0].pos), tgt: V(...CAM_KEYS[0].tgt), fov: CAM_KEYS[0].fov};")
# phases pastel brighter
s = re.sub(r"const PHASES: Phase\[\] = \[.*?\];", "const PHASES: Phase[] = __PHASES__;", s, flags=re.S)
# ---- replace captions+overlay+export with v2 overlay ----
idx = s.index('// ---------- captions')
s = s[:idx] + open('scripts/overlay_v2.txt').read()
open(p, 'w').write(s)
print('phase3 ok')

# ---- cleanup unused v1 components (3D labels, humans) ----
s = open(p).read()
s = re.sub(r"const labelTex = .*?const Label = memoEq\(LabelBase\);\n", "", s, flags=re.S)
s = re.sub(r"const PersonBase: .*?const Person = memoEq\(PersonBase\);\n", "", s, flags=re.S)
assert 'LabelBase' not in s and 'PersonBase' not in s
open(p, 'w').write(s)
print('cleanup ok')

# ---- phase4: still-review fixes (pastel roofs/sky, slab fills bottom, dog) ----
s = open(p).read()
s = s.replace("g.fillStyle = '#8a7668';", "g.fillStyle = '#c9b096';")
s = s.replace("['#9a8474', '#7d6a5c', '#a8907c', '#6e5c50']", "['#d8c2a8', '#bfa586', '#e2cdb2', '#b1987a']")
s = s.replace("grad.addColorStop(0, '#a8d8f0');", "grad.addColorStop(0, '#7fc0e6');")
s = s.replace("mesh position={[2, -2.3, -0.4]}", "mesh position={[2, -2.75, -0.4]}")
s = s.replace("<boxGeometry args={[26, 4.6, 5.2]} />", "<boxGeometry args={[26, 5.5, 5.2]} />")
s = s.replace("mesh position={[19, -2.75, -0.4]}", "mesh position={[19, -3.2, -0.4]}")
s = s.replace("<boxGeometry args={[8.4, 3.7, 5.2]} />", "<boxGeometry args={[8.4, 4.6, 5.2]} />")
s = re.sub(r"\n      <Box pos=\{\[x - 0\.9, -0\.42, 2\.31\]\}[^/]*/>", "", s)
s = s.replace('<group position={[1.15, 0.08, 1.3]}>', '<group position={[2.2, 0.08, 1.22]} rotation={[0, 0.45, 0]}>')
s = s.replace('color="#c98a5e" emissive="#9a5f36"', 'color="#d3a276" emissive="#a97a4e"')
open(p, 'w').write(s)
print('phase4 ok')

# ---- phase5: Neutral tone mapping (research: pastel hue preservation) ----
s = open(p).read()
s = s.replace("gl.toneMapping = THREE.ACESFilmicToneMapping;",
              "gl.toneMapping = THREE.NeutralToneMapping; // research §7.4: pastel/aksen hue terjaga")
open(p, 'w').write(s)
print('phase5 ok')

# ---- phase6: still-review 2 (remove crude birds, pastel hills/trees/brick) ----
s = open(p).read()
s = re.sub(r"      \{\[0, 1, 2\]\.map\(\(i\) => \{\n        const bx =.*?      \}\)\}\n", "", s, flags=re.S)
s = s.replace("'#7a9a8a'", "'#a8c4ae'").replace("'#6a8c7c'", "'#93b89e'")
s = s.replace("hue = '#3f6e35'", "hue = '#5d8a52'").replace("hue=\"#3f6e35\"", "hue=\"#5d8a52\"")
s = s.replace("['#9c5540', '#a86248', '#8d4b38', '#b06a4e']", "['#c98a72', '#d29a80', '#bd7f66', '#daa88c']")
open(p, 'w').write(s)
print('phase6 ok')

# ---- phase7: creek payoff framing (duck visible, lighter canopy) ----
s = open(p).read()
s = s.replace('hue="#4d7c3a"', 'hue="#6a9a58"')
s = s.replace("position={[19.9 + Math.sin(t * __W2__ ) * 0.7, -0.8 + Math.sin(t * __W3__) * 0.035, 0.35]}",
              "position={[18.6 + Math.sin(t * __W2__ ) * 0.7, -0.8 + Math.sin(t * __W3__) * 0.035, 1.3]}")
open(p, 'w').write(s)
print('phase7 ok')

# ---- phase8: creek trees grounded, slab fills frame ----
s = open(p).read()
s = s.replace("const TreeBase: React.FC<{x: number; z?: number; s?: number; t: number; hue?: string; roots?: boolean}> =\n  ({x, z = -0.25, s = 1, t, hue = '#5d8a52', roots = false}) => {",
              "const TreeBase: React.FC<{x: number; y?: number; z?: number; s?: number; t: number; hue?: string; roots?: boolean}> =\n  ({x, y = 0, z = -0.25, s = 1, t, hue = '#5d8a52', roots = false}) => {")
s = s.replace("<group position={[x, 0, z]} rotation={[0, 0, sway]}>",
              "<group position={[x, y, z]} rotation={[0, 0, sway]}>")
s = s.replace('<Tree x={20.9} z={-1.6} s={1.18} t={t} hue="#6a9a58" />',
              '<Tree x={20.9} y={-0.85} z={-1.6} s={1.0} t={t} hue="#6a9a58" />')
s = s.replace('<Tree x={17.7} z={-2.1} s={1.02} t={t} hue="#6a9a58" />',
              '<Tree x={17.7} y={-0.85} z={-2.1} s={0.88} t={t} hue="#6a9a58" />')
s = s.replace("mesh position={[19, -3.2, -0.4]}", "mesh position={[19, -3.6, -0.4]}")
s = s.replace("<boxGeometry args={[8.4, 4.6, 5.2]} />", "<boxGeometry args={[8.4, 5.4, 5.2]} />")
open(p, 'w').write(s)
print('phase8 ok')
