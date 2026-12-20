// Cerpung BENCHMARK 30s "My Shadow Quit" — choreography + caption + particle
// data, SINGLE SOURCE OF TRUTH for scene + gate. Pure function of frame:
// no Math.random / wall clock anywhere (seeded PRNG only, inlined so this
// module imports cleanly in plain Node for the gate).
//
// Rules carried from v4/STYLE + pachinko findings:
//  - long take inside a set, cuts ONLY between sets, match-on-action
//    (run f215, stair climb f628, point->lead f836);
//  - camera beat ~1.8s following the dialogue timeline, framing swings
//    wide/medium/CU/insert significantly (not v4's saturated drift);
//  - arms are 3-segment (shoulder/elbow/wrist) with lagged oscillation —
//    elbow is never a dead constant (gate measures variance);
//  - caption = 1 word, synced to caption-words.json (80 words, whisper
//    misses corrected per SCRIPT.md), anchored to the speaker's projected
//    head position, not a fixed capsule zone;
//  - contact/cast shadow falls opposite the declared dominant light
//    per set; DOF rack arrives WITH the action frame.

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
  focus: {target: Who; amount: number; actionFrame: number};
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
  {id: '01', speaker: 'theo', set: 1, start: 0.06, end: 1.064, text: 'My shadow quit this morning!'},
  {id: '02', speaker: 'theo', set: 1, start: 1.222, end: 3.485, text: 'It left me a note. Stop stepping on me!'},
  {id: '03', speaker: 'alvarez', set: 1, start: 3.687, end: 5.481, text: "Theo, honey, shadows don't quit."},
  {id: '04', speaker: 'theo', set: 1, start: 5.611, end: 6.862, text: 'Then why is yours waving at me?!'},
  {id: '05', speaker: 'theo', set: 2, start: 7.165, end: 8.898, text: "Pip! Wait for me! I'm sorry!"},
  {id: '06', speaker: 'pip', set: 2, start: 9.057, end: 11.067, text: 'You said, stop following me!'},
  {id: '07', speaker: 'theo', set: 2, start: 11.298, end: 12.513, text: 'The other kids laughed when I fell.'},
  {id: '08', speaker: 'pip', set: 2, start: 12.715, end: 15.98, text: 'I tripped too. Every single day.'},
  {id: '09', speaker: 'theo', set: 2, start: 16.326, end: 17.147, text: "I didn't know it hurt you?"},
  {id: '10', speaker: 'pip', set: 2, start: 17.378, end: 20.461, text: "Shadows feel everything. We just can't cry."},
  {id: '11', speaker: 'theo', set: 3, start: 20.93, end: 22.573, text: 'Walk with me. Side by side.'},
  {id: '12', speaker: 'pip', set: 3, start: 22.775, end: 23.673, text: 'Beside you?'},
  {id: '13', speaker: 'theo', set: 3, start: 23.832, end: 25.059, text: 'Beside me. Forever.'},
  {id: '14', speaker: 'pip', set: 3, start: 25.362, end: 28.55, text: 'Fine. But on Fridays, I lead!'},
];
/** 1-word captions: caption-words.json (faster-whisper) with SCRIPT.md
 *  corrections (It / Pip! / stepping / Walk with me.) = 80 script words. */
export const CAPTION_WORDS: [string, number, number][] = [
  ['My', 0.0, 0.22], ['shadow', 0.22, 0.42], ['quit', 0.42, 0.64], ['this', 0.64, 0.76],
  ['morning!', 0.76, 1.0], ['It', 1.26, 1.36], ['left', 1.36, 1.5], ['me', 1.5, 1.66],
  ['a', 1.66, 1.74], ['note.', 1.74, 1.88], ['Stop', 2.54, 2.7], ['stepping', 2.7, 3.02],
  ['on', 3.02, 3.14], ['me!', 3.14, 3.4], ['Theo,', 3.92, 4.2], ['honey,', 4.26, 4.38],
  ['shadows', 4.7, 4.9], ["don't", 4.9, 5.12], ['quit.', 5.12, 5.32], ['Then', 5.68, 5.76],
  ['why', 5.76, 5.96], ['is', 5.96, 6.08], ['yours', 6.08, 6.16], ['waving', 6.16, 6.44],
  ['at', 6.44, 6.66], ['me?!', 6.66, 6.86], ['Pip!', 7.26, 7.46], ['Wait', 7.6, 7.8],
  ['for', 7.8, 7.94], ['me!', 7.94, 8.12], ["I'm", 8.3, 8.48], ['sorry!', 8.48, 8.72],
  ['You', 9.1, 9.22], ['said,', 9.22, 9.5], ['stop', 10.1, 10.22], ['following', 10.22, 10.56],
  ['me!', 10.56, 11.02], ['The', 11.28, 11.4], ['other', 11.4, 11.52], ['kids', 11.52, 11.66],
  ['laughed', 11.66, 11.94], ['when', 11.94, 12.14], ['I', 12.14, 12.24], ['fell.', 12.24, 12.42],
  ['I', 12.74, 12.9], ['tripped', 12.9, 13.26], ['too.', 13.26, 13.62], ['Every', 14.74, 15.02],
  ['single', 15.02, 15.36], ['day.', 15.36, 15.78], ['I', 16.36, 16.46], ["didn't", 16.46, 16.58],
  ['know', 16.58, 16.74], ['it', 16.74, 16.78], ['hurt', 16.78, 16.94], ['you?', 16.94, 17.12],
  ['Shadows', 17.52, 17.72], ['feel', 17.72, 17.98], ['everything.', 17.98, 18.42],
  ['We', 18.92, 19.24], ['just', 19.24, 19.46], ["can't", 19.46, 19.92], ['cry.', 19.92, 20.24],
  ['Walk', 20.95, 21.2], ['with', 21.2, 21.42], ['me.', 21.42, 21.62], ['Side', 21.66, 22.14],
  ['by', 22.14, 22.28], ['side.', 22.28, 22.5], ['Beside', 22.76, 23.2], ['you?', 23.2, 23.5],
  ['Beside', 23.82, 24.08], ['me.', 24.08, 24.36], ['Forever.', 24.68, 24.84],
  ['Fine.', 25.42, 25.72], ['But', 26.92, 27.06], ['on', 27.06, 27.26], ['Fridays,', 27.26, 27.62],
  ['I', 27.86, 27.98], ['lead!', 27.98, 28.28],
];
/** Caption display schedule: script words (SCRIPT.md verbatim) on whisper
 *  timing, relaxed so every word stays readable (>=0.13 s on screen) while
 *  the show-time offset vs the spoken word stays <=0.15 s (pachinko
 *  measured standard is +/-0.2 s). Fast clusters borrow from neighbours. */
export const CAPTION_SCHEDULE: {word: string; spoken: number; show: number; hide: number}[] = (() => {
  const MIN = 0.13, MAX_OFF = 0.15;
  const starts = CAPTION_WORDS.map(([, s]) => s);
  for (let pass = 0; pass < 300; pass++) {
    let moved = false;
    for (let i = 0; i < starts.length - 1; i++) {
      const gap = starts[i + 1] - starts[i];
      if (gap >= MIN) continue;
      const need = (MIN - gap) / 2;
      const lo = CAPTION_WORDS[i][1] - MAX_OFF, hi = CAPTION_WORDS[i + 1][1] + MAX_OFF;
      const a = Math.max(lo, starts[i] - need), b = Math.min(hi, starts[i + 1] + need);
      if (a !== starts[i] || b !== starts[i + 1]) moved = true;
      starts[i] = a; starts[i + 1] = b;
    }
    if (!moved) break;
  }
  return CAPTION_WORDS.map(([word, spoken], i) => ({
    word, spoken, show: starts[i],
    hide: i + 1 < starts.length ? starts[i + 1] : 29.85,
  }));
})();
const speakerAt = (t: number): Who => {
  // the line whose start is the latest one at/before the word (words can
  // sit inside the previous line's tail window at a speaker change)
  let best: Who = 'theo'; let bestStart = -1;
  for (const l of LINES) if (t >= l.start - 0.25 && l.start > bestStart) { best = l.speaker; bestStart = l.start; }
  return best;
};

/** In-world signage (story exposition, pachinko gap #4 / E17). */
export const SIGNAGE = [
  'STOP (paddle)', 'SCHOOL XING', 'MAPLEWOOD SCHOOL', 'SPEED LIMIT 15',
  'NO PARKING', 'I QUIT! — PIP (note)', 'NO FOLLOWING (graffiti)',
  'PIP WAS HERE', 'MIND THE GAP', 'EXIT ↑', 'FRIDAY →', 'ROOF ACCESS',
  'NO SHADOWS BEYOND THIS POINT',
];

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
    {f: 835, pos: [0.5, 3.0, 11.0], look: [0.35, 1.85, 0], label: 'medium pre-loop', framing: 'medium'},
  ],
};
/** Loop tail reuses set 1 world (morning sidewalk), Pip leading. */
const CAM_LOOP: CamKey[] = [
  {f: 836, pos: [0.3, 3.1, 11.6], look: [0.25, 1.75, 0.5], label: 'loop wide Pip leads', framing: 'wide'},
  {f: 899, pos: [-0.55, 2.55, 8.2], look: [-0.25, 1.7, 0.7], label: 'loop push-in (still moving)', framing: 'medium'},
];
export const CUT_FRAMES = [215, 628, 836];
const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
    + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
function camAt(keys: CamKey[], f: number) {
  let i = 0;
  while (i < keys.length - 2 && f >= keys[i + 1].f) i++;
  const k1 = keys[i], k2 = keys[Math.min(i + 1, keys.length - 1)];
  const k0 = keys[Math.max(0, i - 1)], k3 = keys[Math.min(keys.length - 1, i + 2)];
  const t = smoother((f - k1.f) / Math.max(1, k2.f - k1.f));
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
    {f: 835, pos: [-0.95, 0, 0.1], turn: 0.6, expr: 'softSmile', armL: DOWN_L, armR: DOWN_R},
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
    {f: 835, pos: [0.82, 0, 0.18], turn: 0.35, expr: 'proud', armL: arm(0.95, -1.95, 0.5, 0.3), armR: arm(1.66, -0.26, -0.1, 0.2)},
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

/** Wave windows (arm R unless noted): elbow/wrist oscillate with lag. */
const WAVES: {who: Who; side: 'L' | 'R'; a: number; b: number}[] = [
  {who: 'alvarez', side: 'L', a: 196, b: 214},
  {who: 'alvarez', side: 'L', a: 840, b: 899},
  {who: 'theo', side: 'R', a: 852, b: 899},
  {who: 'pip', side: 'L', a: 730, b: 752},
];
const blinking = (frame: number, offset: number) => {
  const cycle = [83, 97, 71, 113, 89]; let t = frame + offset, i = 0;
  while (t >= cycle[i % cycle.length]) { t -= cycle[i % cycle.length]; i++; }
  return t < 4;
};
export const isBlinking = blinking;

function charAt(who: Who, f: number, camPos: Vec3): CharState | null {
  const keys = KEYS[who];
  if (who === 'pip' && f < 215) return null;
  if (who === 'alvarez' && f >= 215 && f < 836) return null;
  let i = 0;
  while (i < keys.length - 2 && f >= keys[i + 1].f) i++;
  const k1 = keys[i], k2 = keys[Math.min(i + 1, keys.length - 1)];
  // never interpolate across a set cut
  const crossCut = CUT_FRAMES.some((c) => k1.f < c && k2.f >= c && f < c) && f >= k1.f;
  const t = crossCut || k2.f === k1.f ? 0 : smoother((f - k1.f) / (k2.f - k1.f));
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
  if (who === 'theo') armL = {...armL, shoulder: armL.shoulder + 0.16 * thrust(172), elbow: armL.elbow - 0.2 * thrust(172)};
  if (who === 'pip') armR = {...armR, shoulder: armR.shoulder + 0.15 * thrust(812), elbow: armR.elbow - 0.18 * thrust(812)};
  // trembling note hand
  if (who === 'theo' && f >= 40 && f <= 110) {
    armR = {...armR, wrist: armR.wrist + 0.07 * Math.sin(f * 1.7), elbow: armR.elbow + 0.04 * Math.sin(f * 1.7 - 0.8)};
  }
  const speaking = LINES.some((l) => l.speaker === who && f / BENCH_FPS >= l.start && f / BENCH_FPS <= l.end);
  const mouth = speaking ? Math.round(clamp01(0.25 + 0.75 * Math.abs(Math.sin(f * 0.62 + phase0))) * 5) / 5 : 0;
  const hop = who === 'pip' ? Math.sin(seg(f, 718, 748) * Math.PI) * 0.34
    : who === 'theo' ? Math.sin(seg(f, 0, 22) * Math.PI) * 0.1 : 0;
  const bob = Math.abs(Math.sin(walkPhase * Math.PI)) * (0.05 * walkAmt + 0.11 * runAmt) + hop;
  const squash = 1 - 0.05 * Math.abs(Math.cos(walkPhase * Math.PI)) * Math.max(walkAmt, runAmt)
    - 0.06 * seg(f, 712, 720) * (1 - seg(f, 720, 734)) // anticipation before payoff hop
    + 0.035 * Math.sin(seg(f, 718, 748) * Math.PI);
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

/* ---------------- focus / DOF: rack arrives WITH the action -------- */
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
function focusAt(f: number) {
  let ev = FOCUS_EVENTS[0];
  for (const e of FOCUS_EVENTS) if (f >= e.action - 20) ev = e;
  const amount = Math.pow(ease(f, ev.action - 20, ev.action), 1.4);
  return {target: ev.target, amount, actionFrame: ev.action};
}

const norm2 = (x: number, z: number): Vec3 => { const l = Math.hypot(x, z); return [x / l, 0, z / l]; };
const SHADOWS: Record<SetId, {lightDir: Vec3; shadowDir: Vec3; source: string}> = {
  1: {lightDir: norm2(0.82, 0.42), shadowDir: norm2(-0.82, -0.42), source: 'morning sun camera-right, no neon glow (day rule)'},
  2: {lightDir: norm2(0.55, 0.75), shadowDir: norm2(-0.55, -0.75), source: 'warm practical lamps camera-right/front (interior)'},
  3: {lightDir: norm2(0.92, 0.3), shadowDir: norm2(-0.92, -0.3), source: 'low dusk sun camera-right, long shadows'},
};

/** Project a world point to screen % (pinhole, FOV 46) for caption anchor. */
function project(p: Vec3, camPos: Vec3, camLook: Vec3): [number, number] {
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
  const set: SetId = f < 215 ? 1 : f < 628 ? 2 : f < 836 ? 3 : 1;
  const cam = f >= 836 ? camAt(CAM_LOOP, f) : camAt(CAM[set], f);
  const chars: Record<Who, CharState | null> = {
    theo: charAt('theo', f, cam.pos),
    pip: charAt('pip', f, cam.pos),
    alvarez: charAt('alvarez', f, cam.pos),
  };
  const focus = focusAt(f);
  for (const who of ['theo', 'pip', 'alvarez'] as Who[]) {
    const c = chars[who];
    if (c) c.blur = who === focus.target ? 0 : focus.amount;
  }
  const t = f / BENCH_FPS;
  // hold the last word through the pause until the next word (pachinko rule)
  let wordIdx = -1;
  for (let i = 0; i < CAPTION_SCHEDULE.length; i++) {
    if (t >= CAPTION_SCHEDULE[i].show && t < CAPTION_SCHEDULE[i].hide) wordIdx = i;
  }
  let caption: FrameState['caption'] = null;
  if (wordIdx >= 0) {
    const {word, spoken: start} = CAPTION_SCHEDULE[wordIdx];
    const speaker = speakerAt(start);
    const c = chars[speaker];
    const head: Vec3 = c ? [c.pos[0], c.pos[1] + c.height * 0.82 + c.bob, c.pos[2]] : [0, 2, 0];
    const [hx, hy] = project(head, cam.pos, cam.look);
    caption = {
      word, speaker, wordAge: f - Math.round(start * BENCH_FPS),
      anchor: [Math.max(20, Math.min(80, hx)), Math.max(56, Math.min(80, hy + 26))],
    };
  }
  const beat = [...BEATS].reverse().find((b) => f >= b.f) ?? BEATS[0];
  return {
    frame: f, set, cut: CUT_FRAMES.includes(f), beat: beat.what, framing: cam.framing,
    camPos: cam.pos, camLook: cam.look, chars, focus,
    shadow: SHADOWS[set], caption, prop2d: true,
    fx: {
      noteGlow: f < 215 ? 0.5 + 0.5 * Math.sin(f * 0.16) : 0,
      flashFall: ease(f, 352, 362) * (1 - ease(f, 374, 386)),
      alvarezShadowWave: ease(f, 164, 180) * (1 - ease(f, 206, 214)),
      questionPop: ease(f, 6, 14) * (1 - ease(f, 44, 56)),
      burst: seg(f, 720, 812),
      burstAge: f - 720,
      echoRings: f >= 215 && f <= 300 ? (f - 215) / 85 : 0,
      stairsGlow: ease(f, 575, 627),
      pipTrail: f >= 836 ? 1 : 0,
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
export const BURST_START = 720;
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
