// Cerpung BENCHMARK 30s "My Shadow Quit" — choreography + caption + particle
// data, SINGLE SOURCE OF TRUTH for scene + gate. Pure function of frame:
// no Math.random / wall clock anywhere (seeded PRNG only, inlined so this
// module imports cleanly in plain Node for the gate).
//
// Rules carried from v4/STYLE + pachinko findings, v2 fixes (user kritik):
//  - long take inside a set, cuts ONLY between sets, match-on-action
//    MID-MOVEMENT (run f218, stair climb f651, point->lead f836); camera
//    and character interpolation keep end velocity (no ease-to-stop lag);
//  - camera beat ~1.8s following the dialogue timeline, framing swings
//    wide/medium/CU/insert significantly (not v4's saturated drift);
//  - arms are 3-segment (shoulder/elbow/wrist) with lagged oscillation —
//    elbow is never a dead constant (gate measures variance);
//  - caption = 1 word (66 words, whisper timing), FIXED centre anchor
//    (540,1120) variance 0 — never follows the character (user rule);
//  - ONE lighting truth per set (LIGHTING): keyPos/keyColor derive rim
//    direction, rim colour and shadow direction;
//  - focus pull ONLY when subjects differ significantly in depth;
//    side-by-side at equal depth = both sharp, no pull (user rule).
//    Blur is proportional to dioptric depth error, pull arrives by
//    actionFrame-2 (arrival error in [-4,0], never late);
//  - FG occluders are declared AABBs (FG_OCCLUDERS) placed outside the
//    camera path; gate projects them every frame (anti-occlusion).

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoother = (t: number) => { const x = clamp01(t); return x * x * x * (x * (x * 6 - 15) + 10); };
const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
const ease = (f: number, a: number, b: number) => smoother(seg(f, a, b));
export const mulberry = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const BENCH_FPS = 30;
export const BENCH_FRAMES = 900; // 30.0 s
/** v2 retime warp: choreography authored on v1 dialogue timing, remapped
 *  piecewise-linearly to the v2 (66-word, slower) dialogue. Anchors are
 *  the set cuts: run-in 215->218, stair climb 628->651, loop 836 fixed. */
const WARP: [number, number][] = [[0, 0], [215, 218], [628, 651], [836, 836], [899, 899]];
export const warpFrame = (f: number): number => {
  for (let i = 0; i < WARP.length - 1; i++) {
    const [a, b] = WARP[i], [c, d] = WARP[i + 1];
    if (f <= c) return Math.round(b + ((f - a) / (c - a)) * (d - b));
  }
  return f;
};
export const CUT_FRAMES = [218, 651, 836];
/** ONE lighting truth per set: keyPos/keyColor derive rim direction,
 *  rim colour (= key colour) and shadow direction in scene + gate.
 *  key:fill >= 4:1, ACES exposure per condition, bloom threshold 1.0,
 *  glow cap day 0.05 / night-interior-dusk 0.18, point-lamp decay 2. */
export const LIGHTING: Record<SetId, {
  keyPos: Vec3; keyColor: string; keyIntensity: number;
  fillColor: string; fillIntensity: number; hemiIntensity: number;
  exposure: number; bloomThreshold: number; bloomStrength: number;
  glowCap: number; lampDecay: number; lampIntensity: number;
  contactCore: number; contactPenumbra: number; source: string;
}> = {
  1: {keyPos: [12, 16, 9], keyColor: '#fff0c4', keyIntensity: 3.2,
    fillColor: '#bfe6ff', fillIntensity: 0.25, hemiIntensity: 0.5,
    exposure: 1.0, bloomThreshold: 1.0, bloomStrength: 0.32, glowCap: 0.05,
    lampDecay: 2, lampIntensity: 0, contactCore: 0.45, contactPenumbra: 0.35,
    source: 'morning sun camera-right-high, no neon glow (day rule)'},
  2: {keyPos: [4.5, 5.2, 2.5], keyColor: '#ffab4a', keyIntensity: 2.2,
    fillColor: '#5f7fd6', fillIntensity: 0.18, hemiIntensity: 0.35,
    exposure: 1.05, bloomThreshold: 1.0, bloomStrength: 0.5, glowCap: 0.18,
    lampDecay: 2, lampIntensity: 42, contactCore: 0.45, contactPenumbra: 0.35,
    source: 'warm practical lamps camera-right/front (interior)'},
  3: {keyPos: [13, 6, 6], keyColor: '#ff9a5c', keyIntensity: 2.4,
    fillColor: '#7a6ad8', fillIntensity: 0.18, hemiIntensity: 0.4,
    exposure: 1.02, bloomThreshold: 1.0, bloomStrength: 0.46, glowCap: 0.18,
    lampDecay: 2, lampIntensity: 0, contactCore: 0.45, contactPenumbra: 0.35,
    source: 'low dusk sun camera-right, long shadows'},
};
/** Facade grammar (world building): bay module, floor height, gable roof. */
export const FACADE = {bay: 2.0, floorH: 2.6, roofPitchDeg: 30, roofOverhang: 0.35};
/** Declared FG occluders (AABB centre+size) — outside every camera path;
 *  gate projects them per frame: <=25% frame, never covering a subject.
 *  v1 bug: underpass right pillar at x5.8/z4.7 sat ON the dolly-back path
 *  (cam f545 [2.3,2.75,4.7] -> f598 z13.2) and covered ~70% at f~570. */
export const FG_OCCLUDERS: {set: SetId; name: string; pos: Vec3; size: Vec3}[] = [
  {set: 1, name: 'fg-post', pos: [-7.6, 2.6, 3.4], size: [0.34, 5.6, 0.34]},
  {set: 2, name: 'fg-pillar-l', pos: [-8.6, 3.2, 2.6], size: [0.9, 6.8, 0.9]},
  {set: 2, name: 'fg-pillar-r', pos: [9.4, 3.2, 2.6], size: [0.9, 6.8, 0.9]},
  {set: 2, name: 'tunnel-ceiling', pos: [0, 6.95, -0.2], size: [30, 0.35, 7.2]},
  {set: 3, name: 'fg-vent', pos: [8.8, 0.8, 3.2], size: [1.5, 1.6, 1.3]},
];
export type Vec3 = [number, number, number];
export type Who = 'theo' | 'pip' | 'alvarez';
export type SetId = 1 | 2 | 3;
export type Framing = 'wide' | 'medium' | 'cu' | 'insert';

/** Named expression library (>=12, pachinko gap #9). Scene maps each name
 *  to eyes x brows x mouth x blush; data only names the beat's expression. */
export const EXPRESSIONS = [
  'gasp', 'worried', 'reading', 'deadpan', 'sideeye', 'pointShock',
  'runCall', 'smugHurt', 'shySad', 'fallSad', 'teary', 'pleading',
  'halfLid', 'present', 'surprised', 'grinClosed', 'proud', 'laugh',
  'softSmile', 'determined', 'shrugSmile',
] as const;
export type Expr = (typeof EXPRESSIONS)[number];

/** 3-segment arm: angles rad from straight-down, outward positive.
 *  elbow/wrist are RELATIVE bends; residual bend is kept (never locked 0
 *  during action), wrist+fingerSpread lag the elbow (overlap). */
export type Arm = {shoulder: number; elbow: number; wrist: number; spread: number; grip: number};
const arm = (shoulder: number, elbow: number, wrist = 0, spread = 0.4, grip = 0): Arm =>
  ({shoulder, elbow, wrist, spread, grip});
const mixArm = (a: Arm, b: Arm, t: number): Arm => ({
  shoulder: lerp(a.shoulder, b.shoulder, t), elbow: lerp(a.elbow, b.elbow, t),
  wrist: lerp(a.wrist, b.wrist, t), spread: lerp(a.spread, b.spread, t),
  grip: lerp(a.grip, b.grip, t),
});

/* Card geometry shared with the scene renderer + gate clip check.
   Wider than v3/v4 (640) so spread arms never clip the card edge. */
export const CARD_W = 840;
export const CARD_H = 960;
export const SHOULDER = {L: {x: 318, y: 452}, R: {x: 522, y: 452}};
export const ARM_LEN = {upper: 120, fore: 106, hand: 62};
export function fkPoints(side: 'L' | 'R', a: Arm) {
  const sgn = side === 'L' ? -1 : 1;
  const s = SHOULDER[side];
  const dir = (ang: number, len: number) => ({x: sgn * Math.sin(ang) * len, y: Math.cos(ang) * len});
  const d1 = dir(a.shoulder, ARM_LEN.upper);
  const e = {x: s.x + d1.x, y: s.y + d1.y};
  const foreAng = a.shoulder + a.elbow;
  const d2 = dir(foreAng, ARM_LEN.fore);
  const w = {x: e.x + d2.x, y: e.y + d2.y};
  const handAng = foreAng + a.wrist;
  const d3 = dir(handAng, ARM_LEN.hand);
  const tip = {x: w.x + d3.x, y: w.y + d3.y};
  return {s, e, w, tip, foreAng, handAng};
}

export type CharState = {
  who: Who; pos: Vec3; height: number; turn: number; expr: Expr;
  mouth: number; // lip flap 0..1 while speaking
  bob: number; squash: number; lean: number; crouch: number; // crouch 0..1 kneel/bend
  walkAmt: number; walkPhase: number; runAmt: number;
  armL: Arm; armR: Arm; prop: 'none' | 'note' | 'paddle';
  azimuthDeg: number; rotY: number; residualYawDeg: number;
  blur: number; // DOF blur level 0..1 (arrives with action)
  alpha: number; // Pip materialises / shadow-flat states
  flat: number; // 1 = pressed flat like a wall shadow
};
export type FrameState = {
  frame: number; set: SetId; cut: boolean; beat: string; framing: Framing;
  camPos: Vec3; camLook: Vec3;
  chars: Record<Who, CharState | null>;
  focus: {target: Who; amount: number; actionFrame: number; dioptri: number; spread: number};
  shadow: {lightDir: Vec3; shadowDir: Vec3; source: string};
  caption: {word: string; speaker: Who; anchor: [number, number]; wordAge: number} | null;
  prop2d: boolean;
  fx: {
    noteGlow: number; flashFall: number; alvarezShadowWave: number;
    questionPop: number; burst: number; burstAge: number; echoRings: number;
    stairsGlow: number; pipTrail: number;
  };
};

/* ---------------- dialogue timeline (timeline.json, seconds) -------- */
export const LINES: {id: string; speaker: Who; set: SetId; start: number; end: number; text: string}[] = [
  {id: '01', speaker: 'theo', set: 1, start: 0.06, end: 1.63, text: 'My shadow quit this morning!'},
  {id: '02', speaker: 'theo', set: 1, start: 1.91, end: 3.98, text: 'It left a note: stop stepping on me!'},
  {id: '03', speaker: 'alvarez', set: 1, start: 4.3, end: 5.98, text: "Theo, shadows don't quit."},
  {id: '04', speaker: 'theo', set: 1, start: 6.22, end: 7.3, text: 'Why is yours waving?!'},
  {id: '05', speaker: 'theo', set: 2, start: 7.6, end: 9.61, text: "Pip! Wait! I'm sorry!"},
  {id: '06', speaker: 'pip', set: 2, start: 9.87, end: 11.83, text: 'You said stop following me!'},
  {id: '07', speaker: 'theo', set: 2, start: 12.11, end: 13.55, text: 'Kids laughed when I fell.'},
  {id: '08', speaker: 'pip', set: 2, start: 13.89, end: 16.05, text: 'I fell too. Every day.'},
  {id: '09', speaker: 'theo', set: 2, start: 16.35, end: 17.75, text: "I didn't know it hurt."},
  {id: '10', speaker: 'pip', set: 2, start: 18.05, end: 21.33, text: "Shadows feel everything. We can't cry."},
  {id: '11', speaker: 'theo', set: 3, start: 22.05, end: 23.64, text: 'Walk beside me. Side by side.'},
  {id: '12', speaker: 'pip', set: 3, start: 23.9, end: 24.84, text: 'Beside you?'},
  {id: '13', speaker: 'theo', set: 3, start: 25.06, end: 26.25, text: 'Beside me. Forever.'},
  {id: '14', speaker: 'pip', set: 3, start: 26.57, end: 29.02, text: 'Fine. Fridays, I lead!'},
];
/** 1-word captions: caption-words.json (faster-whisper small.en on the v2
 *  master, 64/66 detected; Pip!/Walk interpolated from phrase structure)
 *  = 66 script words. */
export const CAPTION_WORDS: [string, number, number][] = [
  ['My', 0.0, 0.18], ['shadow', 0.18, 0.4], ['quit', 0.4, 0.72], ['this', 1.12, 1.24],
  ['morning!', 1.24, 1.58], ['It', 1.92, 2.0], ['left', 2.0, 2.14], ['a', 2.14, 2.38],
  ['note:', 2.38, 2.58], ['stop', 3.16, 3.34], ['stepping', 3.34, 3.7], ['on', 3.7, 3.84],
  ['me!', 3.84, 4.1], ['Theo,', 4.6, 4.98], ['shadows', 4.98, 5.2], ["don't", 5.2, 5.58],
  ['quit.', 5.58, 5.82], ['Why', 6.26, 6.42], ['is', 6.42, 6.62], ['yours', 6.62, 6.76],
  ['waving?!', 6.76, 7.18], ['Pip!', 7.6, 7.84], ['Wait!', 8.21, 8.64], ["I'm", 8.9, 9.14],
  ['sorry!', 9.14, 9.5], ['You', 9.84, 10.02], ['said', 10.02, 10.34], ['stop', 10.8, 10.88],
  ['following', 10.88, 11.32], ['me!', 11.32, 11.8], ['Kids', 12.16, 12.28], ['laughed', 12.28, 12.56],
  ['when', 12.56, 13.04], ['I', 13.04, 13.22], ['fell.', 13.22, 13.48], ['I', 13.8, 14.06],
  ['fell', 14.06, 14.32], ['too.', 14.32, 14.74], ['Every', 15.14, 15.42], ['day.', 15.42, 15.8],
  ['I', 16.3, 16.46], ["didn't", 16.46, 16.68], ['know', 16.68, 16.9], ['it', 17.14, 17.38],
  ['hurt.', 17.38, 17.6], ['Shadows', 18.2, 18.44], ['feel', 18.44, 18.84], ['everything.', 18.84, 19.46],
  ['We', 20.04, 20.14], ["can't", 20.14, 20.62], ['cry.', 20.62, 21.18], ['Walk', 22.06, 22.26],
  ['beside', 22.26, 22.48], ['me.', 22.48, 22.7], ['Side', 22.7, 23.18], ['by', 23.18, 23.38],
  ['side.', 23.38, 23.66], ['Beside', 23.86, 24.38], ['you?', 24.38, 24.66], ['Beside', 25.04, 25.32],
  ['me.', 25.32, 25.58], ['Forever.', 25.9, 26.18], ['Fine.', 26.8, 27.0], ['Fridays,', 27.86, 28.12],
  ['I', 28.42, 28.46], ['lead!', 28.46, 28.8],
];
/** Caption display schedule: show time = round(spoken*30)/30 (never ceil),
 *  minimum dwell 4 frames borrowed from neighbours within +-3 frames. */
export const CAPTION_ANCHOR_PX: [number, number] = [540, 1120]; // fixed centre, variance 0
export const CAPTION_SCHEDULE: {word: string; spoken: number; show: number; hide: number}[] = (() => {
  const F = BENCH_FPS, MIN_DWELL_F = 4, MAX_SHIFT_F = 3;
  const starts = CAPTION_WORDS.map(([, s0]) => Math.round(s0 * F));
  for (let pass = 0; pass < 300; pass++) {
    let moved = false;
    for (let i = 0; i < starts.length - 1; i++) {
      const gap = starts[i + 1] - starts[i];
      if (gap >= MIN_DWELL_F) continue;
      const need = Math.ceil((MIN_DWELL_F - gap) / 2);
      const lo = Math.round(CAPTION_WORDS[i][1] * F) - MAX_SHIFT_F;
      const hi = Math.round(CAPTION_WORDS[i + 1][1] * F) + MAX_SHIFT_F;
      const a = Math.max(lo, starts[i] - need), b = Math.min(hi, starts[i + 1] + need);
      if (a !== starts[i] || b !== starts[i + 1]) moved = true;
      starts[i] = a; starts[i + 1] = b;
    }
    if (!moved) break;
  }
  return CAPTION_WORDS.map(([word, spoken], i) => ({
    word, spoken, show: starts[i] / F,
    hide: i + 1 < starts.length ? starts[i + 1] / F : 29.9,
  }));
})();
const speakerAt = (t: number): Who => {
  // the line whose start is the latest one at/before the word (words can
  // sit inside the previous line's tail window at a speaker change)
  let best: Who = 'theo'; let bestStart = -1;
  for (const l of LINES) if (t >= l.start - 0.25 && l.start > bestStart) { best = l.speaker; bestStart = l.start; }
  return best;
};

/** In-world signage specs (single source for scene + gate): text auto-fit
 *  <=84% canvas width, canvas aspect = plane aspect, non-emissive bg
 *  luminance <=0.72, fg/bg contrast >=4.5:1, emissive text 1.15-1.35,
 *  <=5 text signs visible per set. */
export type SignSpec = {
  id: string; set: SetId | 'loop'; text: string; sub?: string;
  bg: string; fg: string; border: string; aspect: number; emissive: number;
};
export const SIGN_SPECS: SignSpec[] = [
  {id: 'school-name', set: 1, text: 'MAPLEWOOD SCHOOL', bg: '#274a7a', fg: '#ffffff', border: '#ffd968', aspect: 8.2 / 1.35, emissive: 0},
  {id: 'go-owls', set: 1, text: 'GO\nOWLS!', bg: '#7a2a4a', fg: '#ffd968', border: '#ffd968', aspect: 1.7 / 0.95, emissive: 0},
  {id: 'school-xing', set: 1, text: 'SCHOOL\nXING', bg: '#d9b84a', fg: '#17142e', border: '#17142e', aspect: 1, emissive: 0},
  {id: 'school-bus', set: 1, text: 'SCHOOL BUS', bg: '#17142e', fg: '#ffd968', border: '#ffd968', aspect: 3.4 / 0.62, emissive: 0},
  {id: 'note', set: 1, text: 'I QUIT!', sub: 'stop stepping on me!! — PIP', bg: '#d8d2c2', fg: '#a11f31', border: '#17142e', aspect: 0.72 / 0.9, emissive: 0},
  {id: 'no-following', set: 2, text: 'NO FOLLOWING', bg: '#2e3554', fg: '#ffa8ec', border: '#17142e', aspect: 6.4 / 2.0, emissive: 1.25},
  {id: 'pip-was-here', set: 2, text: 'PIP WAS HERE', bg: '#3d4468', fg: '#7ae6f7', border: '#17142e', aspect: 4.4 / 1.4, emissive: 1.2},
  {id: 'exit', set: 2, text: 'EXIT ↑', sub: 'mind the gap', bg: '#1d7a4a', fg: '#ffffff', border: '#ffffff', aspect: 2.5 / 1.25, emissive: 1.25},
  {id: 'lost-shadow', set: 2, text: 'LOST\nSHADOW?', sub: 'reward: hugs', bg: '#d9b84a', fg: '#17142e', border: '#17142e', aspect: 1.5 / 2.0, emissive: 0},
  {id: 'no-shadows', set: 2, text: 'NO SHADOWS\nBEYOND HERE', bg: '#b8b4a8', fg: '#7d1424', border: '#7d1424', aspect: 1.7 / 1.1, emissive: 0},
  {id: 'tower-name', set: 3, text: 'MAPLEWOOD', bg: '#3a2a4a', fg: '#ffd98a', border: '#ffd98a', aspect: 2.3 / 0.85, emissive: 0},
  {id: 'friday', set: 3, text: 'FRIDAY →', sub: 'pip leads', bg: '#7a2a6e', fg: '#ffffff', border: '#ffd968', aspect: 3.0 / 1.2, emissive: 1.3},
  {id: 'roof-access', set: 3, text: 'ROOF ACCESS', bg: '#b8b4a8', fg: '#17142e', border: '#17142e', aspect: 2.1 / 0.62, emissive: 0},
];
export const SIGNAGE = SIGN_SPECS.map((x) => x.text.replace(/\n/g, ' '));
/** Approx glyph advance (em) for Noto Sans 900 caps — scene verify with
 *  measureText and shrinks further if needed; gate uses this model. */
export const glyphEm = (ch: string): number =>
  ch === ' ' ? 0.32 : 'Iijl.,:;!|'.includes(ch) ? 0.34 : 'MW'.includes(ch) ? 0.98
    : '→↑—'.includes(ch) ? 0.9 : ch >= 'a' && ch <= 'z' ? 0.58 : 0.72;
export const signFitRatio = (spec: SignSpec): number => {
  // font size chosen so longest line = 84% of canvas width; height must fit too
  const lines = spec.text.split('\n');
  const maxEm = Math.max(...lines.map((l) => [...l].reduce((a, c) => a + glyphEm(c), 0)));
  const subEm = spec.sub ? [...spec.sub].reduce((a, c) => a + glyphEm(c), 0) * 0.52 : 0;
  return Math.min(0.84, 0.84 * maxEm / Math.max(maxEm, subEm));
};

/* ---------------- camera: spline per set, cut between sets ---------- */
type CamKey = {f: number; pos: Vec3; look: Vec3; label: string; framing: Framing};
const CAM: Record<SetId, CamKey[]> = {
  1: [
    {f: 0, pos: [-0.5, 2.2, 5.7], look: [-0.62, 1.72, 0.2], label: 'CU Theo gasp (hook)', framing: 'cu'},
    {f: 34, pos: [0.1, 2.05, 4.3], look: [-0.35, 0.95, 0.6], label: 'insert note on sidewalk', framing: 'insert'},
    {f: 66, pos: [0.05, 2.1, 4.6], look: [-0.4, 1.05, 0.5], label: 'insert reading note', framing: 'insert'},
    {f: 92, pos: [0.45, 2.75, 9.6], look: [0.35, 1.72, 0.35], label: 'medium two-shot', framing: 'medium'},
    {f: 114, pos: [1.55, 2.95, 8.3], look: [1.25, 1.95, 0.55], label: 'medium Alvarez deadpan', framing: 'medium'},
    {f: 168, pos: [-0.15, 2.25, 6.0], look: [0.15, 1.55, 0.45], label: 'CU Theo point (re-hook)', framing: 'cu'},
    {f: 206, pos: [0.1, 3.6, 13.5], look: [0.3, 1.8, -0.4], label: 'wide pull, Theo bolts', framing: 'wide'},
    {f: 214, pos: [0.2, 3.8, 14.6], look: [0.3, 1.8, -0.4], label: 'wide (cut on run)', framing: 'wide'},
  ],
  2: [
    {f: 215, pos: [-1.2, 3.3, 12.6], look: [-1.0, 1.8, -1.0], label: 'wide tracking run-in', framing: 'wide'},
    {f: 268, pos: [0.2, 2.75, 9.9], look: [0.3, 1.85, -1.0], label: 'medium, Pip reveals', framing: 'medium'},
    {f: 314, pos: [1.65, 2.65, 2.7], look: [1.55, 2.35, -2.5], label: 'CU Pip arms crossed', framing: 'cu'},
    {f: 345, pos: [-0.75, 2.25, 5.5], look: [-0.9, 1.68, 0], label: 'CU Theo shy', framing: 'cu'},
    {f: 398, pos: [0.35, 2.85, 10.6], look: [0.4, 1.55, -1.2], label: 'medium Pip fall mimic', framing: 'medium'},
    {f: 492, pos: [0.15, 1.95, 6.1], look: [-0.05, 1.2, -0.2], label: 'CU Theo kneel reach', framing: 'cu'},
    {f: 545, pos: [2.3, 2.75, 4.7], look: [2.05, 2.25, -1.8], label: 'CU Pip half-lid', framing: 'cu'},
    {f: 598, pos: [2.6, 3.5, 13.2], look: [3.3, 2.5, -1.6], label: 'wide stairs to dusk light', framing: 'wide'},
    {f: 627, pos: [3.0, 3.7, 12.4], look: [3.8, 2.9, -1.8], label: 'push stairs (cut on step)', framing: 'wide'},
  ],
  3: [
    {f: 628, pos: [0, 3.9, 15.6], look: [0, 2.0, -1], label: 'wide roof dusk', framing: 'wide'},
    {f: 678, pos: [-0.35, 2.85, 9.7], look: [-0.1, 1.82, 0], label: 'medium present side-by-side', framing: 'medium'},
    {f: 700, pos: [1.4, 2.35, 5.5], look: [1.32, 1.88, 0], label: 'CU Pip surprised', framing: 'cu'},
    {f: 730, pos: [0.15, 2.75, 9.3], look: [0.1, 1.8, 0], label: 'medium grin + hop burst', framing: 'medium'},
    {f: 770, pos: [1.25, 2.45, 6.4], look: [1.1, 1.82, 0], label: 'CU Pip proud', framing: 'cu'},
    {f: 812, pos: [0.4, 2.9, 10.4], look: [0.3, 1.85, 0], label: 'medium point (cut on point)', framing: 'medium'},
    {f: 835, pos: [0.05, 2.8, 9.0], look: [0.2, 1.8, 0.2], label: 'medium pre-loop dolly-in', framing: 'medium'},
  ],
};
/** Loop tail reuses set 1 world (morning sidewalk), Pip leading. */
const CAM_LOOP: CamKey[] = [
  {f: 836, pos: [0.3, 3.1, 11.6], look: [0.25, 1.75, 0.5], label: 'loop wide Pip leads', framing: 'wide'},
  {f: 899, pos: [-0.55, 2.55, 8.2], look: [-0.25, 1.7, 0.7], label: 'loop push-in (still moving)', framing: 'medium'},
];
for (const set of [1, 2, 3] as SetId[]) for (const k of CAM[set]) k.f = warpFrame(k.f);
for (const k of CAM_LOOP) k.f = warpFrame(k.f);
const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
    + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
function camAt(keys: CamKey[], f: number) {
  let i = 0;
  while (i < keys.length - 2 && f >= keys[i + 1].f) i++;
  const k1 = keys[i], k2 = keys[Math.min(i + 1, keys.length - 1)];
  const k0 = keys[Math.max(0, i - 1)], k3 = keys[Math.min(keys.length - 1, i + 2)];
  const u = clamp01((f - k1.f) / Math.max(1, k2.f - k1.f));
  const t = 0.35 * u + 0.65 * smoother(u); // end velocity kept: no ease-to-stop lag at cuts
  const mix = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3 =>
    [0, 1, 2].map((j) => catmull(a[j], b[j], c[j], d[j], t)) as Vec3;
  return {pos: mix(k0.pos, k1.pos, k2.pos, k3.pos), look: mix(k0.look, k1.look, k2.look, k3.look),
    label: t < 0.5 ? k1.label : k2.label, framing: (t < 0.5 ? k1.framing : k2.framing) as Framing};
}

/** Visual beats (gambar baru) — gate: no gap > 2.6 s, avg ~1.8 s. */
export const BEATS: {f: number; what: string}[] = [
  {f: 0, what: 'hook CU gasp, empty shadow patch + ? pop'},
  {f: 34, what: 'insert resignation note, trembling hand'},
  {f: 74, what: 'medium two-shot, Alvarez enters frame right'},
  {f: 114, what: 'Alvarez deadpan, paddle lowers'},
  {f: 168, what: 're-hook: Alvarez shadow waves, Theo thrust-point'},
  {f: 206, what: 'wide pull, school bell, Theo bolts'},
  {f: 215, what: 'CUT match-on-action: underpass tracking run'},
  {f: 268, what: 'Pip materialises on wall, arms crossed'},
  {f: 302, what: 'CU Pip side-eye smug->hurt'},
  {f: 345, what: 'CU Theo shy + flash insert of the fall'},
  {f: 398, what: 'Pip mimics falling in slow motion'},
  {f: 452, what: 'Pip lying flat, hush (music dip)'},
  {f: 492, what: 'Theo kneels, reaches, teary'},
  {f: 545, what: 'CU Pip half-lid, push-in begins'},
  {f: 598, what: 'wide: Pip climbs stairs into dusk light'},
  {f: 628, what: 'CUT on step: roof wide, gold dust'},
  {f: 678, what: 'Theo two-arm present: side by side'},
  {f: 700, what: 'CU Pip surprised, head tilt'},
  {f: 730, what: 'grin + Pip hop beside + sparkle burst'},
  {f: 770, what: 'CU Pip proud hands-on-hips'},
  {f: 812, what: 'Pip points forward (match-on-action)'},
  {f: 836, what: 'CUT loop: morning sidewalk, Pip leads'},
  {f: 868, what: 'Theo laughing behind, sparkle trail, push-in'},
];
for (const b of BEATS) b.f = warpFrame(b.f);

/* ---------------- character keyframes ------------------------------- */
type CharKey = {
  f: number; pos: Vec3; turn: number; expr: Expr;
  armL: Arm; armR: Arm; walkAmt?: number; runAmt?: number; walkPhase?: number;
  crouch?: number; lean?: number; prop?: CharState['prop']; alpha?: number; flat?: number;
};
const DOWN_L = arm(0.32, -0.42, 0.12);
const DOWN_R = arm(0.32, -0.42, -0.12);
const KEYS: Record<Who, CharKey[]> = {
  theo: [
    // set 1 — hook, note, deadpan listen, point, bolt
    {f: 0, pos: [-0.72, 0, 0.2], turn: 0.25, expr: 'gasp', armL: arm(0.9, -0.7, 0.3, 0.9), armR: arm(1.55, -0.55, 0.35, 1)},
    {f: 30, pos: [-0.72, 0, 0.2], turn: 0.45, expr: 'worried', armL: arm(0.55, -0.9, 0.2), armR: arm(1.2, -0.8, 0.3, 0.8)},
    {f: 52, pos: [-0.55, 0, 0.45], turn: 0.3, expr: 'reading', crouch: 0.55, armL: arm(0.4, -0.6, 0.2), armR: arm(0.95, -0.35, 0.1, 0.3, 1), prop: 'note'},
    {f: 104, pos: [-0.62, 0, 0.3], turn: 0.15, expr: 'worried', crouch: 0.12, armL: arm(0.5, -1.15, 0.25, 0.5), armR: arm(1.05, -1.5, 0.2, 0.4, 1), prop: 'note'},
    {f: 130, pos: [-0.68, 0, 0.25], turn: 0.65, expr: 'worried', armL: DOWN_L, armR: arm(0.7, -1.35, 0.15, 0.4, 1), prop: 'note'},
    {f: 164, pos: [-0.68, 0, 0.25], turn: 0.8, expr: 'sideeye', armL: arm(0.45, -0.8, 0.2), armR: arm(0.7, -1.35, 0.15, 0.4, 1), prop: 'note'},
    {f: 172, pos: [-0.66, 0, 0.28], turn: 0.85, expr: 'pointShock', armL: arm(1.62, -0.28, 0.1, 0.2), armR: arm(0.7, -1.2, 0.15, 0.4, 1), prop: 'note'},
    {f: 204, pos: [-0.6, 0, 0.3], turn: 0.9, expr: 'determined', armL: arm(0.6, -0.9, 0.2), armR: arm(1.3, -0.7, 0.2, 0.6, 1), prop: 'note'},
    {f: 214, pos: [0.9, 0, 0.9], turn: 0.95, expr: 'runCall', runAmt: 1, walkPhase: 2.6, lean: -0.14, armL: DOWN_L, armR: arm(0.6, -1.2, 0.2, 0.4, 1), prop: 'note'},
    // set 2 — run in, stop, shy, kneel, follow
    {f: 215, pos: [-4.6, 0, 0.4], turn: 0.9, expr: 'runCall', runAmt: 1, walkPhase: 2.7, lean: -0.15, armL: DOWN_L, armR: arm(0.6, -1.2, 0.2, 0.4, 1), prop: 'note'},
    {f: 258, pos: [-1.15, 0, 0.1], turn: 0.75, expr: 'runCall', runAmt: 0.85, walkPhase: 7.4, lean: -0.1, armL: arm(0.8, -1.0, 0.3, 0.7), armR: arm(0.9, -1.1, 0.2, 0.6, 1), prop: 'note'},
    {f: 282, pos: [-0.95, 0, 0], turn: 0.7, expr: 'worried', walkPhase: 7.8, armL: arm(0.55, -1.2, 0.3, 0.6), armR: arm(0.65, -1.45, 0.2, 0.4, 1), prop: 'note'},
    {f: 338, pos: [-0.92, 0, 0], turn: 0.55, expr: 'shySad', crouch: 0.18, armL: arm(0.35, -0.55, 0.15), armR: arm(0.5, -1.1, 0.15, 0.4, 1), prop: 'note'},
    {f: 380, pos: [-0.9, 0, 0], turn: 0.6, expr: 'teary', crouch: 0.22, armL: arm(0.4, -0.7, 0.2), armR: arm(0.5, -1.1, 0.15, 0.4, 1), prop: 'note'},
    {f: 486, pos: [-0.55, 0, -0.1], turn: 0.65, expr: 'pleading', crouch: 0.72, armL: arm(1.15, -0.45, 0.35, 0.85), armR: arm(0.55, -1.0, 0.15, 0.4, 1), prop: 'note'},
    {f: 520, pos: [-0.5, 0, -0.1], turn: 0.6, expr: 'softSmile', crouch: 0.55, armL: arm(1.0, -0.6, 0.3, 0.7), armR: arm(0.55, -1.0, 0.15, 0.4, 1), prop: 'note'},
    {f: 575, pos: [0.6, 0, -0.5], turn: 0.7, expr: 'worried', walkAmt: 0.7, walkPhase: 9.6, armL: DOWN_L, armR: arm(0.6, -1.15, 0.2, 0.4, 1), prop: 'note'},
    {f: 627, pos: [4.35, 0.32, -1.9], turn: 0.75, expr: 'determined', walkAmt: 0.8, walkPhase: 12.4, armL: arm(0.7, -0.9, 0.3, 0.6), armR: arm(0.6, -1.15, 0.2, 0.4, 1), prop: 'note'},
    // set 3 — present, grin, watch proud Pip
    {f: 628, pos: [-1.25, 0, 0], turn: 0.55, expr: 'present', armL: arm(1.35, -0.5, 0.4, 0.95), armR: arm(1.35, -0.5, -0.4, 0.95)},
    {f: 676, pos: [-1.15, 0, 0.05], turn: 0.6, expr: 'present', armL: arm(1.5, -0.42, 0.45, 1), armR: arm(1.5, -0.42, -0.45, 1)},
    {f: 706, pos: [-1.1, 0, 0.05], turn: 0.65, expr: 'softSmile', armL: arm(0.85, -0.85, 0.3, 0.7), armR: arm(0.85, -0.85, -0.3, 0.7)},
    {f: 724, pos: [-1.05, 0, 0.05], turn: 0.35, expr: 'grinClosed', armL: arm(1.15, -0.65, 0.4, 0.9), armR: arm(1.15, -0.65, -0.4, 0.9)},
    {f: 762, pos: [-1.0, 0, 0.1], turn: 0.55, expr: 'laugh', armL: arm(0.9, -1.0, 0.35, 0.8), armR: arm(0.9, -1.0, -0.35, 0.8)},
    {f: 835, pos: [-1.1, 0, 0.35], turn: 0.6, expr: 'softSmile', walkAmt: 0.65, walkPhase: 13.2, armL: DOWN_L, armR: DOWN_R},
    // loop — following Pip, laughing
    {f: 836, pos: [1.25, 0, 0.1], turn: -0.55, expr: 'laugh', walkAmt: 0.85, walkPhase: 14.0, armL: DOWN_L, armR: DOWN_R},
    {f: 899, pos: [0.55, 0, 0.85], turn: -0.5, expr: 'laugh', walkAmt: 0.9, walkPhase: 17.6, armL: arm(0.8, -0.9, 0.3, 0.8), armR: arm(0.8, -0.9, -0.3, 0.8)},
  ],
  pip: [
    // absent set 1 (only note + footprints); wall shadow in set 2
    {f: 215, pos: [1.55, 1.05, -2.62], turn: -0.5, expr: 'smugHurt', alpha: 0.0, flat: 1, armL: arm(0.5, -2.05, 0.3, 0.2), armR: arm(0.5, -2.05, -0.3, 0.2)},
    {f: 266, pos: [1.55, 1.05, -2.62], turn: -0.55, expr: 'smugHurt', alpha: 0.25, flat: 1, armL: arm(0.5, -2.05, 0.3, 0.2), armR: arm(0.5, -2.05, -0.3, 0.2)},
    {f: 288, pos: [1.55, 0.95, -2.35], turn: -0.6, expr: 'smugHurt', alpha: 1, flat: 0.35, armL: arm(0.55, -2.1, 0.35, 0.2), armR: arm(0.55, -2.1, -0.35, 0.2)},
    {f: 332, pos: [1.5, 0.9, -2.2], turn: -0.45, expr: 'sideeye', flat: 0.2, armL: arm(0.55, -2.1, 0.35, 0.2), armR: arm(0.9, -1.7, -0.2, 0.5)},
    {f: 392, pos: [1.45, 0.75, -2.0], turn: -0.5, expr: 'fallSad', flat: 0.1, lean: 0.22, armL: arm(0.8, -0.8, 0.3, 0.7), armR: arm(0.8, -0.8, -0.3, 0.7)},
    {f: 452, pos: [1.15, 0.06, -1.55], turn: -0.35, expr: 'fallSad', lean: 1.18, crouch: 0.25, armL: arm(1.7, -0.5, 0.4, 0.9), armR: arm(0.35, -0.6, -0.2, 0.6)},
    {f: 486, pos: [1.25, 0.35, -1.7], turn: -0.5, expr: 'teary', lean: 0.35, crouch: 0.4, armL: arm(0.7, -1.1, 0.3, 0.5), armR: arm(0.7, -1.1, -0.3, 0.5)},
    {f: 535, pos: [1.9, 0.55, -1.95], turn: -0.45, expr: 'halfLid', crouch: 0.15, armL: arm(0.45, -0.9, 0.25, 0.5), armR: arm(0.45, -0.9, -0.25, 0.5)},
    {f: 585, pos: [3.9, 0.3, -2.1], turn: 0.55, expr: 'halfLid', walkAmt: 0.75, walkPhase: 4.2, armL: DOWN_L, armR: DOWN_R},
    {f: 627, pos: [5.6, 1.22, -2.15], turn: 0.6, expr: 'softSmile', walkAmt: 0.8, walkPhase: 6.8, armL: arm(0.7, -0.8, 0.3, 0.6), armR: DOWN_R},
    // set 3 — beside, surprised, hop, proud, point
    {f: 628, pos: [1.45, 0, -0.15], turn: -0.6, expr: 'worried', armL: arm(0.5, -1.3, 0.3, 0.5), armR: arm(0.5, -1.3, -0.3, 0.5)},
    {f: 678, pos: [1.35, 0, -0.05], turn: -0.65, expr: 'worried', lean: 0.06, armL: arm(0.6, -1.5, 0.35, 0.6), armR: arm(0.6, -1.5, -0.35, 0.6)},
    {f: 700, pos: [1.32, 0, 0], turn: -0.4, expr: 'surprised', lean: -0.1, armL: arm(1.0, -0.9, 0.4, 0.9), armR: arm(1.0, -0.9, -0.4, 0.9)},
    {f: 722, pos: [1.05, 0, 0.12], turn: -0.3, expr: 'grinClosed', armL: arm(1.65, -0.55, 0.45, 1), armR: arm(1.65, -0.55, -0.45, 1)},
    {f: 748, pos: [0.72, 0, 0.18], turn: -0.25, expr: 'laugh', armL: arm(1.2, -0.8, 0.4, 0.9), armR: arm(1.2, -0.8, -0.4, 0.9)},
    {f: 768, pos: [0.78, 0, 0.15], turn: 0.15, expr: 'proud', armL: arm(0.95, -1.95, 0.5, 0.3), armR: arm(0.95, -1.95, -0.5, 0.3)},
    {f: 808, pos: [0.8, 0, 0.15], turn: 0.3, expr: 'proud', armL: arm(0.95, -1.95, 0.5, 0.3), armR: arm(1.62, -0.3, -0.1, 0.2)},
    {f: 835, pos: [0.35, 0, 0.6], turn: 0.35, expr: 'proud', walkAmt: 0.85, walkPhase: 7.4, armL: arm(0.95, -1.95, 0.5, 0.3), armR: arm(1.66, -0.26, -0.1, 0.2)},
    // loop — leading in front
    {f: 836, pos: [-0.55, 0, 1.35], turn: -0.6, expr: 'proud', walkAmt: 0.9, walkPhase: 8.0, armL: arm(0.95, -1.9, 0.5, 0.3), armR: arm(1.55, -0.4, -0.15, 0.3)},
    {f: 899, pos: [-1.35, 0, 1.9], turn: -0.55, expr: 'grinClosed', walkAmt: 0.95, walkPhase: 11.8, armL: arm(0.9, -1.8, 0.5, 0.4), armR: arm(1.35, -0.7, -0.2, 0.6)},
  ],
  alvarez: [
    {f: 0, pos: [2.6, 0, -0.6], turn: -0.5, expr: 'deadpan', armL: arm(0.4, -0.7, 0.2), armR: arm(1.5, -0.35, 0.05, 0.3, 1), prop: 'paddle'},
    {f: 74, pos: [1.95, 0, 0.55], turn: -0.6, expr: 'deadpan', walkAmt: 0.4, walkPhase: 1.2, armL: arm(0.45, -0.85, 0.25, 0.6), armR: arm(1.45, -0.4, 0.05, 0.3, 1), prop: 'paddle'},
    {f: 114, pos: [1.85, 0, 0.6], turn: -0.55, expr: 'deadpan', armL: arm(0.85, -1.25, 0.3, 0.7), armR: arm(0.95, -0.75, 0.05, 0.3, 1), prop: 'paddle'},
    {f: 164, pos: [1.85, 0, 0.6], turn: -0.45, expr: 'deadpan', armL: arm(1.05, -0.9, 0.4, 0.85), armR: arm(0.8, -0.9, 0.05, 0.3, 1), prop: 'paddle'},
    {f: 188, pos: [1.88, 0, 0.6], turn: -0.5, expr: 'surprised', armL: arm(0.7, -1.1, 0.3, 0.7), armR: arm(1.1, -0.6, 0.05, 0.3, 1), prop: 'paddle'},
    {f: 214, pos: [1.9, 0, 0.6], turn: -0.35, expr: 'softSmile', armL: arm(0.6, -0.8, 0.3, 0.7), armR: arm(1.5, -0.4, 0.05, 0.3, 1), prop: 'paddle'},
    {f: 836, pos: [2.7, 0, -0.9], turn: -0.45, expr: 'softSmile', armL: arm(0.6, -0.8, 0.3, 0.7), armR: arm(1.5, -0.4, 0.05, 0.3, 1), prop: 'paddle'},
    {f: 899, pos: [2.7, 0, -0.9], turn: -0.45, expr: 'laugh', armL: arm(0.7, -0.9, 0.35, 0.8), armR: arm(1.5, -0.4, 0.05, 0.3, 1), prop: 'paddle'},
  ],
};
const HEIGHT: Record<Who, number> = {theo: 2.5, pip: 2.38, alvarez: 3.32};
for (const who of ['theo', 'pip', 'alvarez'] as Who[]) for (const k of KEYS[who]) k.f = warpFrame(k.f);

/** Wave windows (arm R unless noted): elbow/wrist oscillate with lag. */
const WAVES: {who: Who; side: 'L' | 'R'; a: number; b: number}[] = [
  {who: 'alvarez', side: 'L', a: 196, b: 214},
  {who: 'alvarez', side: 'L', a: 840, b: 899},
  {who: 'theo', side: 'R', a: 852, b: 899},
  {who: 'pip', side: 'L', a: 730, b: 752},
];
for (const w of WAVES) { w.a = warpFrame(w.a); w.b = warpFrame(w.b); }
const blinking = (frame: number, offset: number) => {
  const cycle = [83, 97, 71, 113, 89]; let t = frame + offset, i = 0;
  while (t >= cycle[i % cycle.length]) { t -= cycle[i % cycle.length]; i++; }
  return t < 4;
};
export const isBlinking = blinking;

function charAt(who: Who, f: number, camPos: Vec3): CharState | null {
  const keys = KEYS[who];
  if (who === 'pip' && f < CUT_FRAMES[0]) return null;
  if (who === 'alvarez' && f >= CUT_FRAMES[0] && f < CUT_FRAMES[2]) return null;
  let i = 0;
  while (i < keys.length - 2 && f >= keys[i + 1].f) i++;
  const k1 = keys[i], k2 = keys[Math.min(i + 1, keys.length - 1)];
  // never interpolate across a set cut
  const crossCut = CUT_FRAMES.some((c) => k1.f < c && k2.f >= c && f < c) && f >= k1.f;
  const u0 = k2.f === k1.f ? 0 : clamp01((f - k1.f) / (k2.f - k1.f));
  const t = crossCut ? 0 : 0.3 * u0 + 0.7 * smoother(u0); // keep end velocity (match-on-action)
  const num = (g: (k: CharKey) => number) => lerp(g(k1), g(k2), t);
  const pos: Vec3 = [num((k) => k.pos[0]), num((k) => k.pos[1]), num((k) => k.pos[2])];
  const walkAmt = num((k) => k.walkAmt ?? 0);
  const runAmt = num((k) => k.runAmt ?? 0);
  const walkPhase = num((k) => k.walkPhase ?? 0);
  const crouch = num((k) => k.crouch ?? 0);
  let armL = mixArm(k1.armL, k2.armL, t);
  let armR = mixArm(k1.armR, k2.armR, t);
  const phase0 = who === 'theo' ? 0 : who === 'pip' ? 2.2 : 4.1;
  // idle life: elbow + wrist always breathe with lag (no dead joints)
  const idle = (a: Arm, s: number): Arm => ({
    ...a,
    shoulder: a.shoulder + 0.022 * Math.sin(f * 0.09 + phase0 + s),
    elbow: a.elbow + 0.055 * Math.sin(f * 0.11 + phase0 + s - 0.7),
    wrist: a.wrist + 0.15 * Math.sin(f * 0.11 + phase0 + s - 1.5),
  });
  armL = idle(armL, 0); armR = idle(armR, 1.3);
  // run arm swing: shoulder drives, elbow pumps, wrist trails
  if (runAmt > 0.03 || walkAmt > 0.03) {
    const amp = runAmt > 0.03 ? 0.85 : 0.42;
    const ph = walkPhase * Math.PI * 2;
    const swing = (a: Arm, s: number): Arm => ({
      ...a,
      shoulder: lerp(a.shoulder, 0.25 + amp * Math.sin(ph + s), Math.max(runAmt, walkAmt)),
      elbow: lerp(a.elbow, -0.95 + 0.38 * Math.sin(ph + s - 1.0), Math.max(runAmt, walkAmt)),
      wrist: lerp(a.wrist, 0.3 * Math.sin(ph + s - 1.9), Math.max(runAmt, walkAmt)),
    });
    if (armL.grip < 0.5) armL = swing(armL, Math.PI);
    if (armR.grip < 0.5) armR = swing(armR, 0);
  }
  // wave overlay: shoulder oscillates, elbow follows lagged, wrist last
  for (const wv of WAVES) {
    if (wv.who !== who || f < wv.a - 8 || f > wv.b + 8) continue;
    const blend = ease(f, wv.a - 8, wv.a + 4) * (1 - ease(f, wv.b - 4, wv.b + 8));
    if (blend <= 0) continue;
    const w = f * 0.55;
    const waveArm = arm(
      2.32 + 0.3 * Math.sin(w),
      -0.62 + 0.42 * Math.sin(w - 0.95), // elbow 60-120deg bend range, oscillating
      0.38 * Math.sin(w - 1.9), 1, 0);
    if (wv.side === 'L') armL = mixArm(armL, waveArm, blend);
    else armR = mixArm(armR, waveArm, blend);
  }
  // point thrust overshoot (Theo re-hook, Pip lead): anticipation then spring
  const thrust = (center: number) => {
    const x = (f - center) / 9;
    return f >= center - 9 && f <= center + 27 ? Math.exp(-Math.abs(x) * 0.9) * Math.sin(x * 2.4) : 0;
  };
  if (who === 'theo') { const tc = warpFrame(172); armL = {...armL, shoulder: armL.shoulder + 0.16 * thrust(tc), elbow: armL.elbow - 0.2 * thrust(tc)}; }
  if (who === 'pip') { const tc = warpFrame(812); armR = {...armR, shoulder: armR.shoulder + 0.15 * thrust(tc), elbow: armR.elbow - 0.18 * thrust(tc)}; }
  // trembling note hand
  if (who === 'theo' && f >= warpFrame(40) && f <= warpFrame(110)) {
    armR = {...armR, wrist: armR.wrist + 0.07 * Math.sin(f * 1.7), elbow: armR.elbow + 0.04 * Math.sin(f * 1.7 - 0.8)};
  }
  const speaking = LINES.some((l) => l.speaker === who && f / BENCH_FPS >= l.start && f / BENCH_FPS <= l.end);
  const mouth = speaking ? Math.round(clamp01(0.25 + 0.75 * Math.abs(Math.sin(f * 0.62 + phase0))) * 5) / 5 : 0;
  const hop = who === 'pip' ? Math.sin(seg(f, warpFrame(718), warpFrame(748)) * Math.PI) * 0.34
    : who === 'theo' ? Math.sin(seg(f, 0, 22) * Math.PI) * 0.1 : 0;
  const bob = Math.abs(Math.sin(walkPhase * Math.PI)) * (0.05 * walkAmt + 0.11 * runAmt) + hop;
  const squash = 1 - 0.05 * Math.abs(Math.cos(walkPhase * Math.PI)) * Math.max(walkAmt, runAmt)
    - 0.06 * seg(f, warpFrame(712), warpFrame(720)) * (1 - seg(f, warpFrame(720), warpFrame(734)))
    + 0.035 * Math.sin(seg(f, warpFrame(718), warpFrame(748)) * Math.PI);
  const az = (Math.atan2(camPos[0] - pos[0], camPos[2] - pos[2]) * 180) / Math.PI;
  const rotY = Math.max(-0.38, Math.min(0.38, (az * 0.72 * Math.PI) / 180));
  return {
    who, pos, height: HEIGHT[who], turn: num((k) => k.turn),
    expr: t < 0.5 ? k1.expr : k2.expr, mouth, bob, squash,
    lean: num((k) => k.lean ?? 0) + Math.sin(f * 0.05 + phase0) * 0.012,
    crouch, walkAmt, walkPhase, runAmt, armL, armR,
    prop: (t < 0.5 ? k1.prop : k2.prop) ?? 'none',
    azimuthDeg: az, rotY, residualYawDeg: Math.abs(az * 0.28),
    blur: 0, alpha: num((k) => k.alpha ?? 1), flat: num((k) => k.flat ?? 0),
  };
}

/* ---------------- focus / DOF: pull ONLY on significant depth diff --
 * User rule: subjects side-by-side at equal depth = both sharp, NO pull.
 * When depths differ, focus distance interpolates in dioptri (1/z) with
 * smootherstep, starting 16f before the action and ARRIVING at
 * actionFrame-2 (arrival error [-4,0], never positive/late). Blur per
 * card is proportional to dioptric error vs the focus plane (not binary),
 * a pure function of frame. */
export const FOCUS_EVENTS: {action: number; target: Who}[] = [
  {action: 12, target: 'theo'},   // gasp
  {action: 62, target: 'theo'},   // note insert
  {action: 128, target: 'alvarez'}, // deadpan line
  {action: 180, target: 'theo'},  // point thrust lands
  {action: 285, target: 'pip'},   // Pip materialises
  {action: 352, target: 'theo'},  // shy CU
  {action: 452, target: 'pip'},   // fall lands flat
  {action: 500, target: 'theo'},  // kneel reach
  {action: 558, target: 'pip'},   // half-lid push
  {action: 668, target: 'theo'},  // present
  {action: 706, target: 'pip'},   // surprised
  {action: 730, target: 'pip'},   // hop burst
  {action: 786, target: 'pip'},   // proud
  {action: 850, target: 'pip'},   // leading loop
];
for (const e of FOCUS_EVENTS) e.action = warpFrame(e.action);
export const FOCUS_PULL_FRAMES = 16;
export const FOCUS_ARRIVE_BEFORE = 2;
export const FOCUS_DEPTH_EPS = 0.012; // dioptri; below = equal depth, all sharp
const depthOf = (c: CharState, camPos: Vec3) =>
  Math.hypot(c.pos[0] - camPos[0], c.pos[1] + c.height * 0.6 - camPos[1], c.pos[2] - camPos[2]);
function charsAt(f: number) {
  const set: SetId = f < CUT_FRAMES[0] ? 1 : f < CUT_FRAMES[1] ? 2 : f < CUT_FRAMES[2] ? 3 : 1;
  const cam = f >= CUT_FRAMES[2] ? camAt(CAM_LOOP, f) : camAt(CAM[set], f);
  return {cam, chars: {
    theo: charAt('theo', f, cam.pos), pip: charAt('pip', f, cam.pos),
    alvarez: charAt('alvarez', f, cam.pos),
  } as Record<Who, CharState | null>};
}
function focusAt(f: number, chars: Record<Who, CharState | null>, camPos: Vec3) {
  let idx = 0;
  for (let i = 0; i < FOCUS_EVENTS.length; i++)
    if (f >= FOCUS_EVENTS[i].action - FOCUS_PULL_FRAMES) idx = i;
  const ev = FOCUS_EVENTS[idx];
  const prev = FOCUS_EVENTS[Math.max(0, idx - 1)];
  const arrive = ev.action - FOCUS_ARRIVE_BEFORE;
  const target = chars[ev.target];
  const targetDioptri = target ? 1 / Math.max(depthOf(target, camPos), 0.5) : 0.15;
  let dioptri = targetDioptri;
  if (idx > 0 && f < arrive && prev.target !== ev.target) {
    // pull in progress: from prev target depth (at pull start) to new
    // target depth (at arrival), smootherstep, monotonic in dioptri
    const startF = ev.action - FOCUS_PULL_FRAMES;
    const atStart = charsAt(startF);
    const prevChar = atStart.chars[prev.target];
    const atArrive = charsAt(arrive);
    const newChar = atArrive.chars[ev.target];
    const d0 = prevChar ? 1 / Math.max(depthOf(prevChar, atStart.cam.pos), 0.5) : targetDioptri;
    const d1 = newChar ? 1 / Math.max(depthOf(newChar, atArrive.cam.pos), 0.5) : targetDioptri;
    dioptri = lerp(d0, d1, smoother((f - startF) / (arrive - startF)));
  }
  // significant depth difference among visible subjects?
  const visible = (['theo', 'pip', 'alvarez'] as Who[])
    .map((w) => chars[w]).filter((c): c is CharState => !!c && c.alpha > 0.5);
  const dioptries = visible.map((c) => 1 / Math.max(depthOf(c, camPos), 0.5));
  const spread = dioptries.length > 1 ? Math.max(...dioptries) - Math.min(...dioptries) : 0;
  const amount = spread < FOCUS_DEPTH_EPS ? 0 : 1;
  return {target: ev.target, amount, actionFrame: ev.action, dioptri, spread};
}

const norm2 = (x: number, z: number): Vec3 => { const l = Math.hypot(x, z); return [x / l, 0, z / l]; };
const SHADOWS: Record<SetId, {lightDir: Vec3; shadowDir: Vec3; source: string}> =
  ([1, 2, 3] as SetId[]).reduce((acc, set) => {
    const [kx, , kz] = LIGHTING[set].keyPos; // derived from the one key
    acc[set] = {lightDir: norm2(kx, kz), shadowDir: norm2(-kx, -kz), source: LIGHTING[set].source};
    return acc;
  }, {} as Record<SetId, {lightDir: Vec3; shadowDir: Vec3; source: string}>);

/** Project a world point to screen % (pinhole, FOV 46) for caption anchor. */
export function project(p: Vec3, camPos: Vec3, camLook: Vec3): [number, number] {
  const fwd = [camLook[0] - camPos[0], camLook[1] - camPos[1], camLook[2] - camPos[2]];
  const fl = Math.hypot(...fwd); const f3 = fwd.map((v) => v / fl);
  const right = [-f3[2], 0, f3[0]]; // cross(fwd, up) approx (y-up world)
  const rl = Math.hypot(right[0], right[2]) || 1;
  const r3 = [right[0] / rl, 0, right[2] / rl];
  const up = [r3[1] * f3[2] - r3[2] * f3[1], r3[2] * f3[0] - r3[0] * f3[2], r3[0] * f3[1] - r3[1] * f3[0]];
  const d = [p[0] - camPos[0], p[1] - camPos[1], p[2] - camPos[2]];
  const zc = d[0] * f3[0] + d[1] * f3[1] + d[2] * f3[2];
  const xc = d[0] * r3[0] + d[1] * r3[1] + d[2] * r3[2];
  const yc = d[0] * up[0] + d[1] * up[1] + d[2] * up[2];
  const tanV = Math.tan((46 * Math.PI) / 360);
  const xPct = 50 + (xc / Math.max(zc, 0.1) / (tanV * (1080 / 1920))) * 50;
  const yPct = 50 - (yc / Math.max(zc, 0.1) / tanV) * 50;
  return [xPct, yPct];
}

export function poseAt(frame: number): FrameState {
  const f = Math.max(0, Math.min(BENCH_FRAMES - 1, frame));
  const set: SetId = f < CUT_FRAMES[0] ? 1 : f < CUT_FRAMES[1] ? 2 : f < CUT_FRAMES[2] ? 3 : 1;
  const cam = f >= CUT_FRAMES[2] ? camAt(CAM_LOOP, f) : camAt(CAM[set], f);
  const chars: Record<Who, CharState | null> = {
    theo: charAt('theo', f, cam.pos),
    pip: charAt('pip', f, cam.pos),
    alvarez: charAt('alvarez', f, cam.pos),
  };
  const focus = focusAt(f, chars, cam.pos);
  for (const who of ['theo', 'pip', 'alvarez'] as Who[]) {
    const c = chars[who];
    if (!c) continue;
    // blur proportional to dioptric error; equal depth => amount 0 => sharp
    const err = Math.abs(1 / Math.max(depthOf(c, cam.pos), 0.5) - focus.dioptri);
    c.blur = focus.amount * Math.min(0.8, err * 14);
  }
  const t = f / BENCH_FPS;
  // hold the last word through the pause until the next word (pachinko rule)
  let wordIdx = -1;
  for (let i = 0; i < CAPTION_SCHEDULE.length; i++) {
    if (t >= CAPTION_SCHEDULE[i].show && t < CAPTION_SCHEDULE[i].hide) wordIdx = i;
  }
  let caption: FrameState['caption'] = null;
  if (wordIdx >= 0) {
    const {word, spoken: start, show} = CAPTION_SCHEDULE[wordIdx];
    const speaker = speakerAt(start);
    caption = {
      word, speaker, wordAge: f - Math.round(show * BENCH_FPS),
      // FIXED centre anchor (540,1120) in % — variance 0, never follows char
      anchor: [CAPTION_ANCHOR_PX[0] / 1080 * 100, CAPTION_ANCHOR_PX[1] / 1920 * 100],
    };
  }
  const beat = [...BEATS].reverse().find((b) => f >= b.f) ?? BEATS[0];
  return {
    frame: f, set, cut: CUT_FRAMES.includes(f), beat: beat.what, framing: cam.framing,
    camPos: cam.pos, camLook: cam.look, chars, focus,
    shadow: SHADOWS[set], caption, prop2d: true,
    fx: {
      noteGlow: f < CUT_FRAMES[0] ? 0.5 + 0.5 * Math.sin(f * 0.16) : 0,
      flashFall: ease(f, warpFrame(352), warpFrame(362)) * (1 - ease(f, warpFrame(374), warpFrame(386))),
      alvarezShadowWave: ease(f, warpFrame(164), warpFrame(180)) * (1 - ease(f, warpFrame(206), warpFrame(214))),
      questionPop: ease(f, 6, 14) * (1 - ease(f, 44, 56)),
      burst: seg(f, warpFrame(720), warpFrame(812)),
      burstAge: f - warpFrame(720),
      echoRings: f >= CUT_FRAMES[0] && f <= warpFrame(300) ? (f - CUT_FRAMES[0]) / 85 : 0,
      stairsGlow: ease(f, warpFrame(575), warpFrame(627)),
      pipTrail: f >= CUT_FRAMES[2] ? 1 : 0,
    },
  };
}

/* ---------------- particles (seeded fields, scene + gate) ----------- */
export type ParticleKind = 'leaf' | 'dust' | 'bokeh' | 'sparkle' | 'drip' | 'burst' | 'confetti';
export type BParticle = {
  x: number; y: number; z: number; size: number; alpha: number;
  speed: number; phase: number; vx: number; vy: number; vz: number;
};
export type BLayer = {
  name: string; set: SetId | 'loop'; kind: ParticleKind; particles: BParticle[];
  boxY: [number, number];
};
const makeLayer = (
  name: string, set: BLayer['set'], kind: ParticleKind, n: number, seed: number,
  box: {x: [number, number]; y: [number, number]; z: [number, number]},
  size: [number, number], alpha: [number, number],
): BLayer => {
  const rng = mulberry(seed);
  const particles: BParticle[] = Array.from({length: n}, () => {
    const th = rng() * Math.PI * 2, up = 0.35 + rng() * 0.95, sp = 0.035 + rng() * 0.075;
    return {
      x: lerp(box.x[0], box.x[1], rng()), y: lerp(box.y[0], box.y[1], rng()),
      z: lerp(box.z[0], box.z[1], rng()), size: lerp(size[0], size[1], rng()),
      alpha: lerp(alpha[0], alpha[1], rng()), speed: 0.6 + rng() * 0.9,
      phase: rng() * Math.PI * 2,
      vx: Math.cos(th) * sp * (0.5 + rng() * 0.7), vy: up * sp * 1.55, vz: Math.sin(th) * sp * 0.55,
    };
  });
  return {name, set, kind, particles, boxY: box.y};
};
/** Per-set living layers at/above the v4 floor spirit (v4 total 1780
 *  across 5 layers; here every set carries its own >=1400 + burst). */
export const PARTICLE_LAYERS: BLayer[] = [
  // set 1 morning: light dust, drifting leaves, FG bokeh, sidewalk sparkle
  makeLayer('s1-dust', 1, 'dust', 550, 1101, {x: [-8, 8], y: [0.2, 6], z: [-7, 4]}, [0.025, 0.06], [0.3, 0.8]),
  makeLayer('s1-leaves', 1, 'leaf', 500, 1202, {x: [-9, 9], y: [0, 7], z: [-6, 5]}, [0.045, 0.095], [0.35, 0.7]),
  makeLayer('s1-bokeh', 1, 'bokeh', 120, 1303, {x: [-7, 7], y: [0, 6], z: [3.5, 8]}, [0.22, 0.46], [0.1, 0.24]),
  makeLayer('s1-sparkle', 1, 'sparkle', 300, 1404, {x: [-7, 7], y: [0.03, 0.09], z: [-3, 5]}, [0.025, 0.055], [0.25, 0.7]),
  // set 2 underpass: shaft dust, drips, FG bokeh, puddle sparkle
  makeLayer('s2-dust', 2, 'dust', 780, 2101, {x: [-8, 8], y: [0.2, 5.4], z: [-3, 3.5]}, [0.025, 0.06], [0.35, 0.9]),
  makeLayer('s2-drips', 2, 'drip', 220, 2202, {x: [-7, 7], y: [0, 5.6], z: [-2.8, 1.5]}, [0.03, 0.055], [0.5, 0.95]),
  makeLayer('s2-bokeh', 2, 'bokeh', 110, 2303, {x: [-7, 7], y: [0, 5.5], z: [3.5, 8]}, [0.22, 0.46], [0.08, 0.2]),
  makeLayer('s2-sparkle', 2, 'sparkle', 360, 2404, {x: [-7, 7], y: [0.03, 0.09], z: [-2.8, 3]}, [0.03, 0.075], [0.4, 1]),
  // set 3 roof dusk: gold dust, embers/leaves, FG bokeh, payoff burst+confetti
  makeLayer('s3-gold', 3, 'dust', 600, 3101, {x: [-9, 9], y: [0.2, 6.5], z: [-7, 4]}, [0.025, 0.065], [0.35, 0.95]),
  makeLayer('s3-leaves', 3, 'leaf', 380, 3202, {x: [-9, 9], y: [0, 7], z: [-6, 5]}, [0.06, 0.13], [0.45, 0.9]),
  makeLayer('s3-bokeh', 3, 'bokeh', 120, 3303, {x: [-7, 7], y: [0, 6], z: [3.5, 8]}, [0.22, 0.46], [0.1, 0.26]),
  makeLayer('s3-sparkle', 3, 'sparkle', 300, 3404, {x: [-7, 7], y: [0.03, 0.09], z: [-4, 4]}, [0.03, 0.07], [0.4, 1]),
  makeLayer('payoff-burst', 3, 'burst', 520, 3505, {x: [0, 0], y: [0, 0], z: [0, 0]}, [0.035, 0.09], [0.55, 1]),
  makeLayer('payoff-confetti', 3, 'confetti', 240, 3606, {x: [0, 0], y: [0, 0], z: [0, 0]}, [0.05, 0.1], [0.6, 1]),
];
export const BURST_ORIGIN: Vec3 = [0.05, 1.7, 0.35];
export const BURST_START = warpFrame(720);
export function particlePos(layer: BLayer, p: BParticle, frame: number): Vec3 {
  const span = layer.boxY[1] - layer.boxY[0];
  switch (layer.kind) {
    case 'sparkle': return [p.x, p.y, p.z];
    case 'burst': case 'confetti': {
      const age = frame - BURST_START;
      if (age < 0) return [BURST_ORIGIN[0], -5, BURST_ORIGIN[2]];
      const g = layer.kind === 'burst' ? 0.0016 : 0.0007;
      const drag = layer.kind === 'burst' ? 1 : 1 - Math.min(0.55, age * 0.006);
      return [
        BURST_ORIGIN[0] + p.vx * age * drag + Math.sin(frame * 0.21 + p.phase) * 0.05 * (layer.kind === 'confetti' ? 1 : 0.2),
        BURST_ORIGIN[1] + p.vy * age - g * age * age,
        BURST_ORIGIN[2] + p.vz * age,
      ];
    }
    case 'drip': {
      const y = ((p.y - frame * 0.14 * p.speed) % span + span) % span;
      return [p.x, y + layer.boxY[0], p.z];
    }
    case 'leaf': {
      const y = ((p.y - frame * 0.021 * p.speed) % span + span) % span;
      return [
        p.x + frame * -0.008 * p.speed + Math.sin(frame * 0.07 + p.phase) * 0.55,
        y + layer.boxY[0],
        p.z + Math.cos(frame * 0.055 + p.phase) * 0.3,
      ];
    }
    default: { // dust / bokeh: slow float, never frozen
      const y = ((p.y - frame * 0.006 * p.speed) % span + span) % span;
      return [
        p.x + Math.sin(frame * 0.045 + p.phase) * 0.4 - frame * 0.0022 * p.speed,
        y + layer.boxY[0],
        p.z + Math.cos(frame * 0.038 + p.phase) * 0.18,
      ];
    }
  }
}
export const particleAlpha = (layer: BLayer, p: BParticle, frame: number): number => {
  if (layer.kind === 'burst' || layer.kind === 'confetti') {
    const age = frame - BURST_START;
    if (age < 0 || age > 110) return 0;
    return p.alpha * Math.min(1, age / 5) * (1 - seg(age, 70, 110));
  }
  if (layer.kind === 'leaf' || layer.kind === 'drip') return p.alpha;
  const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(frame * 0.22 + p.phase * 3), 2);
  return p.alpha * tw;
};
