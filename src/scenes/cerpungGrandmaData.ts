// Cerpung GRANDMA 60s "Grandma's Wi-Fi Password" — choreography +
// caption + particle data, SINGLE SOURCE OF TRUTH for scene + gate.
// Pure function of frame (seeded PRNG only). Visual quality basis =
// benchmark v2 (locked): rim cards, 3-segment arms, one lighting truth
// per set, living particles, readable signage, 1-word centre caption,
// focus only on depth difference, match-on-action cuts between rooms,
// declared FG occluders projected by the gate.
// FINAL AUDIO INTEGRATION (episodes/cerpung-grandma/timeline.json +
// caption-words.json): 17 lines, 137 caption words, password LEO1962!
// Choreography was authored as 4x450f sets; warpFrame() retimes it
// piecewise-linearly onto the dialogue (cuts at 10.7/20.3/34.9 s,
// match-on-action mid-walk), so camera/keys keep their authored
// shapes while every set matches what is being said:
//   living 0-10.7 (hook/locked/hid it) -> kitchen 10.7-20.3 (fridge
//   recipe note, LEO) -> hallway 20.3-34.9 (photo 1962, Mochi tag !)
//   -> living 34.9-60 (typing leo1962! fails, Caps-lock sticker,
//   LEO1962!, green at 49.3 s). Captions/mouth/waves/burst run in
// real time; only keyframe interpolation runs in authored time.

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

export const GRANDMA_FPS = 30;
export const GRANDMA_FRAMES = 1800; // 60.0 s
/** Real (audio) frame -> authored choreography frame, per set.
 *  Anchors are the set cuts: living 0-321f/10.7s, kitchen 321-609f/
 *  20.3s, hallway 609-1047f/34.9s, living payoff 1047-1800f/60s.
 *  Inside a set the warp is linear, which lands the authored inserts
 *  just before their dialogue: fridge-note insert ~13.9s (read 14.6),
 *  L-E-O point ~18.7s (spoken 18.56), photo insert ~25.1s (1962 read
 *  24.45), Mochi wide ~27.6s (named 27.8), typing pose ~37s. */
const WARP: [number, number][] = [[0, 0], [321, 450], [609, 900], [1047, 1350], [1800, 1800]];
const warpWith = (anchors: [number, number][], f: number): number => {
  const x = Math.max(anchors[0][0], Math.min(anchors[anchors.length - 1][0], f));
  for (let i = 0; i < anchors.length - 1; i++) {
    const [a, b] = anchors[i], [c, d] = anchors[i + 1];
    if (x <= c) return b + (d - b) * ((x - a) / (c - a));
  }
  return anchors[anchors.length - 1][1];
};
export const warpFrame = (f: number): number => warpWith(WARP, f);
export const unwarpFrame = (f: number): number =>
  warpWith(WARP.map(([a, b]) => [b, a] as [number, number]), f);
export const CUT_FRAMES = [321, 609, 1047]; // real: 10.7 / 20.3 / 34.9 s
const AUTHORED_CUTS = [450, 900, 1350];
/** Green light / burst / ONLINE: "Green light!" starts at 49.3 s. */
export const PAYOFF_FRAME = 1479; // 49.3 s * 30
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
  1: {keyPos: [-9, 11, 8], keyColor: '#ffe3b0', keyIntensity: 3.0,
    fillColor: '#bfe0ff', fillIntensity: 0.25, hemiIntensity: 0.5,
    exposure: 1.0, bloomThreshold: 1.0, bloomStrength: 0.34, glowCap: 0.12,
    lampDecay: 2, lampIntensity: 26, contactCore: 0.45, contactPenumbra: 0.35,
    source: 'afternoon window camera-left + warm table lamp (living room)'},
  2: {keyPos: [8, 12, 7], keyColor: '#fff3d0', keyIntensity: 3.1,
    fillColor: '#cfe8ff', fillIntensity: 0.27, hemiIntensity: 0.5,
    exposure: 1.02, bloomThreshold: 1.0, bloomStrength: 0.32, glowCap: 0.1,
    lampDecay: 2, lampIntensity: 18, contactCore: 0.45, contactPenumbra: 0.35,
    source: 'bright kitchen window camera-right, fridge practical glow'},
  3: {keyPos: [5, 9, 6], keyColor: '#ffab4a', keyIntensity: 2.4,
    fillColor: '#8a7ad8', fillIntensity: 0.18, hemiIntensity: 0.38,
    exposure: 1.04, bloomThreshold: 1.0, bloomStrength: 0.46, glowCap: 0.18,
    lampDecay: 2, lampIntensity: 34, contactCore: 0.45, contactPenumbra: 0.35,
    source: 'warm hallway sconces camera-right (photo corridor)'},
  4: {keyPos: [-10, 7, 7], keyColor: '#ff9a5c', keyIntensity: 2.7,
    fillColor: '#7a6ad8', fillIntensity: 0.2, hemiIntensity: 0.42,
    exposure: 1.03, bloomThreshold: 1.0, bloomStrength: 0.48, glowCap: 0.18,
    lampDecay: 2, lampIntensity: 30, contactCore: 0.45, contactPenumbra: 0.35,
    source: 'golden-hour window camera-left + router/lamp practicals (payoff)'},
};
/** Facade grammar (world building): bay module, floor height, gable roof. */
export const FACADE = {bay: 2.0, floorH: 2.6, roofPitchDeg: 30, roofOverhang: 0.35};
/** Declared FG occluders (AABB centre+size) — outside every camera path;
 *  gate projects them per frame: <=25% frame, never covering a subject.
 *  v1 bug: underpass right pillar at x5.8/z4.7 sat ON the dolly-back path
 *  (cam f545 [2.3,2.75,4.7] -> f598 z13.2) and covered ~70% at f~570. */
export const FG_OCCLUDERS: {set: SetId; name: string; pos: Vec3; size: Vec3}[] = [
  {set: 1, name: 'doorframe-l', pos: [-9.7, 3.0, 2.4], size: [0.7, 6.4, 0.7]},
  {set: 1, name: 'ceiling-1', pos: [0, 6.6, -0.4], size: [30, 0.35, 7.0]},
  {set: 2, name: 'doorframe-r', pos: [9.7, 3.0, 2.4], size: [0.7, 6.4, 0.7]},
  {set: 2, name: 'ceiling-2', pos: [0, 6.6, -0.4], size: [30, 0.35, 7.0]},
  {set: 3, name: 'hall-pillar-l', pos: [-9.7, 3.0, 2.4], size: [0.8, 6.4, 0.8]},
  {set: 3, name: 'ceiling-3', pos: [0, 6.6, -0.4], size: [30, 0.35, 7.0]},
  {set: 4, name: 'doorframe-l4', pos: [-9.7, 3.0, 2.4], size: [0.7, 6.4, 0.7]},
  {set: 4, name: 'ceiling-4', pos: [0, 6.6, -0.4], size: [30, 0.35, 7.0]},
];
export type Vec3 = [number, number, number];
export type Who = 'leo' | 'mochi' | 'rose';
export type SetId = 1 | 2 | 3 | 4;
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
  armL: Arm; armR: Arm; prop: 'none' | 'note' | 'tablet';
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
    tabletGlow: number; fridgeGlow: number; photoGlow: number;
    routerGlow: number; questionPop: number; burst: number;
    burstAge: number; heartPop: number;
  };
};

/* FINAL LINES — verbatim from episodes/cerpung-grandma/timeline.json
 * (speaker GRANDMA maps to Who 'rose'; set = room at line start). */
export const LINES: {id: string; speaker: Who; set: SetId; start: number; end: number; text: string}[] = [
  {id: "01", speaker: "leo", set: 1, start: 0.2, end: 3.319, text: "Grandma! My homework video call starts in five minutes!"},
  {id: "02", speaker: "leo", set: 1, start: 3.95, end: 6.681, text: "Please, what's the Wi-Fi password? The screen is locked!"},
  {id: "03", speaker: "rose", set: 1, start: 6.9, end: 10.46, text: "Oh dear. I hid that password from burglars... and from myself."},
  {id: "04", speaker: "rose", set: 2, start: 10.85, end: 14.381, text: "But I left myself clues. Start with the fridge, sweetheart."},
  {id: "05", speaker: "leo", set: 2, start: 14.6, end: 17.29, text: "On the recipe note: \"First, my favorite grandson.\""},
  {id: "06", speaker: "leo", set: 2, start: 17.75, end: 20.279, text: "That's me! L-E-O! One clue down."},
  {id: "07", speaker: "rose", set: 3, start: 20.5, end: 24.1, text: "Now the old photo. The year I married your grandpa."},
  {id: "08", speaker: "leo", set: 3, start: 24.45, end: 27.415, text: "Nineteen sixty-two! So far: LEO, nineteen sixty-two."},
  {id: "09", speaker: "rose", set: 3, start: 27.8, end: 31.2, text: "Mochi guards the ending. Check the tag on her collar."},
  {id: "10", speaker: "leo", set: 3, start: 31.55, end: 34.71, text: "Her tag says... wait, an exclamation mark? Really?"},
  {id: "11", speaker: "leo", set: 4, start: 35.1, end: 38.431, text: "Okay: leo, nineteen sixty-two, exclamation mark. Typing..."},
  {id: "12", speaker: "leo", set: 4, start: 38.65, end: 41.67, text: "It failed? Grandma, the router is blinking red!"},
  {id: "13", speaker: "rose", set: 4, start: 42.0, end: 45.423, text: "Read the little router sticker, dear. \"Caps lock, Grandma!\""},
  {id: "14", speaker: "leo", set: 4, start: 45.75, end: 49.081, text: "Capital L-E-O, nineteen sixty-two, exclamation mark!"},
  {id: "15", speaker: "leo", set: 4, start: 49.3, end: 52.04, text: "Green light! It worked! I'm in, Grandma!"},
  {id: "16", speaker: "rose", set: 4, start: 52.45, end: 55.81, text: "Of course, sweetheart. You are simply unforgettable."},
  {id: "17", speaker: "leo", set: 4, start: 56.2, end: 58.271, text: "Plus punctuation, Grandma. Plus punctuation!"},
];
/** FINAL captions — verbatim from caption-words.json (137 words,
 *  whisper timings). 1-word, fixed centre anchor. */
export const CAPTION_WORDS: [string, number, number][] = [
  ["Grandma!", 0.15, 0.64], ["My", 0.92, 1.12], ["homework", 1.12, 1.4], ["video", 1.4, 1.72],
  ["call", 1.72, 2.0], ["starts", 2.0, 2.26], ["in", 2.26, 2.54], ["five", 2.54, 2.84],
  ["minutes!", 2.84, 3.16], ["Please,", 3.9, 4.16], ["what's", 4.4, 4.6], ["the", 4.6, 4.76],
  ["Wi-Fi", 4.76, 5.14], ["password?", 5.14, 5.54], ["The", 5.74, 5.82], ["screen", 5.74, 5.98],
  ["is", 5.98, 6.16], ["locked!", 6.16, 6.5], ["Oh", 7.06, 7.14], ["dear.", 7.06, 7.22],
  ["I", 7.64, 7.8], ["hid", 7.8, 7.96], ["that", 7.96, 8.16], ["password", 8.16, 8.54],
  ["from", 8.54, 8.78], ["burglars...", 8.78, 9.28], ["and", 9.28, 9.68], ["from", 9.68, 9.88],
  ["myself.", 9.88, 10.3], ["But", 10.8, 10.98], ["I", 10.98, 11.1], ["left", 11.1, 11.26],
  ["myself", 11.26, 11.64], ["clues.", 11.64, 11.94], ["Start", 12.44, 12.6], ["with", 12.6, 12.78],
  ["the", 12.78, 13.04], ["fridge,", 13.04, 13.52], ["sweetheart.", 13.92, 14.22], ["On", 14.62, 14.72],
  ["the", 14.72, 14.84], ["recipe", 14.84, 15.16], ["note:", 15.16, 15.36], ["First,", 15.92, 16.0],
  ["my", 16.46, 16.58], ["favorite", 16.58, 16.86], ["grandson.", 16.86, 17.24], ["That's", 17.76, 17.98],
  ["me!", 17.98, 18.16], ["L-E-O!", 18.56, 19.32], ["One", 19.72, 19.8], ["clue", 19.76, 19.96],
  ["down.", 19.96, 20.26], ["Now", 20.74, 20.82], ["the", 20.74, 20.94], ["old", 20.94, 21.24],
  ["photo.", 21.24, 21.64], ["The", 22.04, 22.12], ["year", 22.1, 22.4], ["I", 22.4, 22.8],
  ["married", 22.8, 23.36], ["your", 23.36, 23.54], ["grandpa.", 23.54, 23.96], ["Nineteen", 24.54, 24.72],
  ["sixty-two!", 24.72, 24.9], ["So", 25.7, 25.78], ["far:", 25.78, 25.98], ["LEO,", 26.44, 26.52],
  ["nineteen", 26.66, 26.95], ["sixty-two.", 26.95, 27.24], ["Mochi", 27.75, 28.14], ["guards", 28.14, 28.4],
  ["the", 28.4, 28.6], ["ending.", 28.6, 28.98], ["Check", 29.34, 29.48], ["the", 29.48, 29.7],
  ["tag", 29.7, 30.02], ["on", 30.02, 30.46], ["her", 30.46, 30.64], ["collar.", 30.64, 31.22],
  ["Her", 31.56, 31.64], ["tag", 31.64, 31.88], ["says...", 31.88, 32.18], ["wait,", 32.48, 32.62],
  ["an", 32.62, 32.82], ["exclamation", 33.42, 33.56], ["mark?", 33.56, 33.98], ["Really?", 34.26, 34.5],
  ["Okay:", 34.5, 34.7], ["leo,", 35.8, 35.88], ["nineteen", 35.8, 36.12], ["sixty-two,", 36.12, 36.44],
  ["exclamation", 37.26, 37.52], ["mark.", 37.52, 37.92], ["Typing...", 37.98, 38.32], ["It", 38.64, 38.78],
  ["failed?", 38.78, 39.12], ["Grandma,", 39.42, 39.82], ["the", 40.12, 40.2], ["router", 40.2, 40.38],
  ["is", 40.38, 40.76], ["blinking", 40.76, 41.12], ["red!", 41.12, 41.5], ["Read", 42.08, 42.18],
  ["the", 42.18, 42.34], ["little", 42.34, 42.52], ["router", 42.52, 42.8], ["sticker,", 42.8, 43.12],
  ["dear.", 43.38, 43.46], ["Caps", 44.08, 44.16], ["lock,", 44.14, 44.48], ["Grandma!", 45.08, 45.4],
  ["Capital", 46.02, 46.1], ["L-E-O,", 46.02, 47.28], ["nineteen", 47.52, 47.72], ["sixty-two,", 47.72, 47.92],
  ["exclamation", 48.34, 48.68], ["mark!", 48.68, 49.06], ["Green", 49.3, 49.52], ["light!", 49.52, 49.78],
  ["It", 50.14, 50.28], ["worked!", 50.28, 50.62], ["I'm", 51.0, 51.36], ["in,", 51.36, 51.54],
  ["Grandma!", 51.68, 51.98], ["Of", 52.46, 52.56], ["course,", 52.56, 52.84], ["sweetheart.", 53.1, 53.62],
  ["You", 54.02, 54.16], ["are", 54.16, 54.32], ["simply", 54.32, 54.7], ["unforgettable.", 54.7, 55.22],
  ["Plus", 56.15, 56.34], ["punctuation,", 56.34, 56.94], ["Grandma.", 57.06, 57.38], ["Plus", 57.6, 57.68],
  ["punctuation!", 57.66, 58.22],
];
/** Caption display schedule: show time = round(spoken*30)/30 (never ceil),
 *  minimum dwell 4 frames borrowed from neighbours within +-3 frames. */
export const CAPTION_ANCHOR_PX: [number, number] = [540, 1120]; // fixed centre, variance 0
export const CAPTION_SCHEDULE: {word: string; spoken: number; show: number; hide: number}[] = (() => {
  const F = GRANDMA_FPS, MIN_DWELL_F = 4, MAX_SHIFT_F = 3;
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
    hide: i + 1 < starts.length ? starts[i + 1] / F : 59.9,
  }));
})();
const speakerAt = (t: number): Who => {
  // nearest line interval: caption words can sit just outside their
  // line's window ("down." 20.26 ends line 06, line 07 starts 20.5;
  // "Okay:" 34.5 precedes line 11) — distance, not latest-start, wins
  let best: Who = 'leo'; let bestDist = 1e9;
  for (const l of LINES) {
    const d = t < l.start ? l.start - t : t > l.end ? t - l.end : 0;
    if (d < bestDist) { bestDist = d; best = l.speaker; }
  }
  return best;
};

/** In-world signage specs (single source for scene + gate): text auto-fit
 *  <=84% canvas width, canvas aspect = plane aspect, non-emissive bg
 *  luminance <=0.72, fg/bg contrast >=4.5:1, emissive text 1.15-1.35,
 *  <=5 text signs visible per set. */
export type SignSpec = {
  id: string; set: SetId; text: string; sub?: string;
  bg: string; fg: string; border: string; aspect: number; emissive: number;
};
export const SIGN_SPECS: SignSpec[] = [
  {id: 'home', set: 1, text: 'HOME\nSWEET HOME', sub: 'rose cottage', bg: '#7a2a4a', fg: '#ffd968', border: '#ffd968', aspect: 1.9/1.5, emissive: 0},
  {id: 'wifi-q', set: 1, text: 'WI-FI ?', sub: 'password?', bg: '#274a7a', fg: '#ffffff', border: '#ffd968', aspect: 1.9/1.1, emissive: 0},
  {id: 'tea', set: 1, text: 'TEA TIME', sub: 'always', bg: '#d9b84a', fg: '#17142e', border: '#17142e', aspect: 1.7/1.0, emissive: 0},
  {id: 'fridge', set: 2, text: 'FRIDGE NOTES', sub: 'clue one', bg: '#2e7a6e', fg: '#ffffff', border: '#ffffff', aspect: 2.6/1.1, emissive: 0},
  {id: 'cookies', set: 2, text: 'COOKIES', sub: 'help yourself', bg: '#a11f31', fg: '#ffffff', border: '#ffd968', aspect: 1.9/1.0, emissive: 0},
  {id: 'milk', set: 2, text: 'RECIPE', sub: 'favorite grandson', bg: '#d8d2c2', fg: '#33406e', border: '#17142e', aspect: 1.5/1.1, emissive: 0},
  {id: 'family', set: 3, text: 'FAMILY', sub: 'since forever', bg: '#3d4468', fg: '#ffd98a', border: '#ffd98a', aspect: 2.2/1.1, emissive: 0},
  {id: 'mochi-sign', set: 3, text: 'TAG: !', sub: 'mochi guards it', bg: '#7a2a6e', fg: '#ffffff', border: '#ffd968', aspect: 1.9/1.05, emissive: 0},
  {id: 'est', set: 3, text: 'EST. 1962', sub: 'rose + grandpa', bg: '#b8b4a8', fg: '#7d1424', border: '#7d1424', aspect: 1.9/1.05, emissive: 0},
  {id: 'connected', set: 4, text: 'CONNECTED!', sub: 'LEO1962!', bg: '#1d7a4a', fg: '#ffffff', border: '#ffffff', aspect: 2.7/1.15, emissive: 1.3},
  {id: 'router-sign', set: 4, text: 'WI-FI', sub: 'Caps lock, Grandma!', bg: '#274a7a', fg: '#7ae6f7', border: '#7ae6f7', aspect: 1.9/1.1, emissive: 1.25},
  {id: 'friday', set: 4, text: 'PLUS', sub: 'punctuation!', bg: '#7a2a6e', fg: '#ffffff', border: '#ffd968', aspect: 2.0/1.1, emissive: 0},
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
  // Keys retimed by warpFrame; pos/look re-aimed at the speaker/clue
  // each key lands on in final dialogue (still check 2026-12-20:
  // fridge note, wedding photo, cat tag, tablet, sticker in frame).
  1: [
    {f: 0, pos: [-1.05, 2.1, 4.6], look: [-1.9, 1.75, -0.4], label: 'CU Leo tablet locked, hook', framing: 'cu'},
    {f: 40, pos: [-0.95, 2.2, 5.4], look: [-1.75, 1.75, -0.4], label: 'CU Leo holds hook', framing: 'cu'},
    {f: 75, pos: [0.1, 2.7, 8.6], look: [0.2, 1.75, -0.4], label: 'medium Leo asks password, Rose ensemble', framing: 'medium'},
    {f: 150, pos: [2.4, 2.7, 4.2], look: [3.4, 2.5, -2.0], label: 'insert router shelf red LED, screen locked', framing: 'insert'},
    {f: 225, pos: [0.11, 3.1, 13.2], look: [0.2, 1.75, -0.4], label: 'wide living room', framing: 'wide'},
    {f: 300, pos: [0.6, 2.7, 8.6], look: [1.1, 1.75, -0.4], label: 'medium Rose hid it from burglars', framing: 'medium'},
    {f: 375, pos: [0.2, 2.1, 4.6], look: [1.35, 1.75, -0.4], label: 'CU Rose shrug, and from myself', framing: 'cu'},
    {f: 449, pos: [0.8, 3.1, 13.2], look: [1.4, 1.75, -0.4], label: 'wide walk to kitchen', framing: 'wide'},
  ],
  2: [
    {f: 450, pos: [0.7, 3.1, 13.0], look: [1.3, 2.0, -0.6], label: 'wide kitchen, fridge right, walk-in', framing: 'wide'},
    {f: 525, pos: [-0.8, 2.7, 8.6], look: [-1.4, 1.75, -0.4], label: 'medium Rose start with the fridge', framing: 'medium'},
    {f: 600, pos: [3.4, 3.4, 3.6], look: [4.45, 3.7, -1.9], label: 'insert fridge recipe note favorite grandson', framing: 'insert'},
    {f: 675, pos: [0.3, 3.1, 13.2], look: [1.0, 1.9, -0.6], label: 'wide kitchen Leo reads note', framing: 'wide'},
    {f: 750, pos: [1.8, 2.7, 8.4], look: [0.1, 1.7, -0.2], label: 'medium Leo thats me', framing: 'medium'},
    {f: 825, pos: [-0.3, 2.1, 4.8], look: [-0.85, 1.7, 0.2], label: 'CU Leo L-E-O point', framing: 'cu'},
    {f: 899, pos: [-0.2, 3.1, 13.2], look: [-0.4, 1.75, -0.4], label: 'wide walk to hallway', framing: 'wide'},
  ],
  3: [
    {f: 900, pos: [-1.2, 2.6, 5.2], look: [-1.9, 2.6, -1.0], label: 'CU Leo under wedding photo', framing: 'cu'},
    {f: 940, pos: [-1.1, 2.5, 5.6], look: [-1.8, 2.5, -1.0], label: 'CU old photo named', framing: 'cu'},
    {f: 975, pos: [0.0, 2.8, 8.8], look: [-0.4, 2.2, -0.8], label: 'medium Rose married your grandpa', framing: 'medium'},
    {f: 1050, pos: [-1.2, 3.6, 2.8], look: [-1.9, 3.9, -3.0], label: 'insert wedding photo 1962', framing: 'insert'},
    {f: 1125, pos: [0.3, 3.1, 13.2], look: [0.5, 1.75, -0.4], label: 'wide hallway Mochi guards ending', framing: 'wide'},
    {f: 1200, pos: [0.7, 2.4, 8.4], look: [1.2, 1.3, -0.6], label: 'medium Mochi collar tag', framing: 'medium'},
    {f: 1275, pos: [3.2, 2.2, 6.2], look: [1.8, 1.2, -0.3], label: 'medium Leo and Mochi tag exclamation', framing: 'medium'},
    {f: 1349, pos: [0.44, 3.1, 13.2], look: [0.8, 1.75, -0.4], label: 'wide run to living room', framing: 'wide'},
  ],
  4: [
    {f: 1350, pos: [1.5, 2.3, 5.2], look: [2.2, 1.9, -0.8], label: 'CU Leo typing, router red right', framing: 'cu'},
    {f: 1425, pos: [0.3, 2.7, 8.6], look: [0.6, 1.7, -0.4], label: 'medium Leo typing leo1962 fails', framing: 'medium'},
    {f: 1500, pos: [1.1, 2.7, 8.2], look: [1.6, 2.0, -0.8], label: 'medium router sticker Caps lock', framing: 'medium'},
    {f: 1575, pos: [0.1, 3.1, 13.2], look: [0.3, 1.75, -0.4], label: 'wide capital LEO1962 retype', framing: 'wide'},
    {f: 1650, pos: [1.6, 2.7, 8.4], look: [0.0, 1.7, -0.2], label: 'medium green light ensemble', framing: 'medium'},
    {f: 1725, pos: [0.7, 2.2, 5.4], look: [0.15, 1.75, -0.2], label: 'CU Rose unforgettable, Leo beside', framing: 'cu'},
    {f: 1799, pos: [0.00, 3.1, 13.2], look: [0.0, 1.75, -0.4], label: 'wide final walk, still moving', framing: 'wide'},
  ],
};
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

/** Visual beats in REAL frames (authored beats warped + dialogue
 *  beats for the long payoff set) — gate: no gap > 2.6 s. */
export const BEATS: {f: number; what: string}[] = [
  {f: 0, what: 'hook CU Leo tablet locked, video call in five minutes, ? pop'},
  {f: 60, what: 'Rose in armchair, Leo asks the Wi-Fi password'},
  {f: 114, what: 'insert router shelf, red LED, screen locked'},
  {f: 171, what: 'wide living room: hid it from burglars... and myself'},
  {f: 240, what: 'CU Rose shrug, walk to kitchen begins'},
  {f: 300, what: 'doorway to kitchen, still moving (match-on-action)'},
  {f: 340, what: 'kitchen: clues, start with the fridge'},
  {f: 417, what: 'insert fridge recipe note: First, my favorite grandson'},
  {f: 480, what: 'wide kitchen, Leo reads the note'},
  {f: 540, what: 'Leo points at himself: That is me, L-E-O'},
  {f: 590, what: 'walk to hallway, still moving (match-on-action)'},
  {f: 630, what: 'hallway photo wall reveal, old photo named'},
  {f: 700, what: 'medium Rose: the year I married your grandpa'},
  {f: 750, what: 'insert wedding photo 1962, frame wobbles'},
  {f: 820, what: 'Leo: so far LEO, nineteen sixty-two'},
  {f: 880, what: 'wide hallway, Mochi guards the ending'},
  {f: 940, what: 'medium Mochi collar tag glints'},
  {f: 1000, what: 'CU exclamation mark on the tag, run to living room'},
  {f: 1053, what: 'typing leo1962! lowercase on tablet'},
  {f: 1110, what: 'medium Leo types, router blinking red'},
  {f: 1160, what: 'it failed, FAILED on tablet, red router'},
  {f: 1220, what: 'insert tablet/router, Grandma points at sticker'},
  {f: 1290, what: 'Caps lock, Grandma! sticker read'},
  {f: 1335, what: 'Leo reads sticker: Caps lock, Grandma'},
  {f: 1373, what: 'capital L-E-O retype begins'},
  {f: 1420, what: 'wide living room, LEO1962! typed'},
  {f: 1479, what: 'GREEN light, burst, confetti, hearts, ONLINE'},
  {f: 1540, what: 'Leo in the video call, Mochi celebration'},
  {f: 1600, what: 'Rose: you are simply unforgettable'},
  {f: 1660, what: 'side by side, Rose wave'},
  {f: 1710, what: 'Leo waves at call: plus punctuation!'},
  {f: 1760, what: 'final walk toward camera, still moving (loop)'},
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
  leo: [
    {f: 0, pos: [-2.00, 0, 0.3], turn: 0.65, expr: 'gasp', walkAmt: 0, walkPhase: 1.1, armL: arm(0.55, -1.15, 0.25, 0.5), armR: arm(1.05, -1.5, 0.2, 0.4, 1), prop: 'tablet'},
    {f: 75, pos: [-1.30, 0, 0.3], turn: 0.65, expr: 'worried', walkAmt: 0, walkPhase: 2.2, armL: arm(0.55, -1.15, 0.25, 0.5), armR: arm(1.05, -1.5, 0.2, 0.4, 1), prop: 'tablet'},
    {f: 150, pos: [-0.60, 0, 0.3], turn: 0.65, expr: 'pointShock', walkAmt: 0, walkPhase: 3.3, armL: arm(1.62, -0.28, 0.1, 0.2), armR: arm(0.7, -1.2, 0.15, 0.4, 1), prop: 'tablet'},
    {f: 225, pos: [0.10, 0, 0.3], turn: 0.65, expr: 'reading', walkAmt: 0.3, walkPhase: 4.4, armL: arm(0.55, -1.15, 0.25, 0.5), armR: arm(1.05, -1.5, 0.2, 0.4, 1), prop: 'tablet'},
    {f: 300, pos: [0.80, 0, 0.3], turn: 0.65, expr: 'worried', walkAmt: 0, walkPhase: 5.5, armL: arm(1.15, -0.45, 0.35, 0.85), armR: arm(0.55, -1.0, 0.15, 0.4, 1), prop: 'tablet'},
    {f: 375, pos: [1.50, 0, 0.3], turn: 0.65, expr: 'determined', walkAmt: 0, walkPhase: 6.6, armL: arm(1.35, -0.5, 0.4, 0.95), armR: arm(1.35, -0.5, -0.4, 0.95), prop: 'tablet'},
    {f: 449, pos: [2.20, 0, 0.3], turn: 0.65, expr: 'runCall', walkAmt: 0.85, walkPhase: 7.7, armL: DOWN_L, armR: DOWN_R, prop: 'tablet'},
    {f: 450, pos: [2.40, 0, 0.2], turn: -0.65, expr: 'reading', walkAmt: 0.55, walkPhase: 8.8, armL: arm(1.15, -0.45, 0.35, 0.85), armR: arm(0.55, -1.0, 0.15, 0.4, 1), prop: 'tablet'},
    {f: 525, pos: [1.73, 0, 0.2], turn: -0.65, expr: 'worried', walkAmt: 0, walkPhase: 9.9, armL: arm(0.55, -1.15, 0.25, 0.5), armR: arm(1.05, -1.5, 0.2, 0.4, 1), prop: 'tablet'},
    {f: 600, pos: [1.07, 0, 0.2], turn: -0.65, expr: 'pointShock', walkAmt: 0, walkPhase: 11.0, armL: arm(1.62, -0.28, 0.1, 0.2), armR: arm(0.7, -1.2, 0.15, 0.4, 1), prop: 'tablet'},
    {f: 675, pos: [0.40, 0, 0.2], turn: -0.65, expr: 'deadpan', walkAmt: 0.3, walkPhase: 12.1, armL: arm(0.55, -2.1, 0.35, 0.2), armR: arm(0.55, -2.1, -0.35, 0.2), prop: 'tablet'},
    {f: 750, pos: [-0.27, 0, 0.2], turn: -0.65, expr: 'worried', walkAmt: 0, walkPhase: 13.2, armL: arm(0.7, -1.3, 0.3, 0.5), armR: arm(0.85, -1.35, -0.2, 0.5, 1), prop: 'tablet'},
    {f: 825, pos: [-0.93, 0, 0.2], turn: -0.65, expr: 'surprised', walkAmt: 0, walkPhase: 14.3, armL: arm(1.62, -0.28, 0.1, 0.2), armR: arm(0.7, -1.2, 0.15, 0.4, 1), prop: 'tablet'},
    {f: 899, pos: [-1.60, 0, 0.2], turn: -0.65, expr: 'runCall', walkAmt: 0.85, walkPhase: 15.4, armL: DOWN_L, armR: DOWN_R, prop: 'tablet'},
    {f: 900, pos: [-2.20, 0, 0.2], turn: 0.65, expr: 'worried', walkAmt: 0.55, walkPhase: 16.5, armL: DOWN_L, armR: DOWN_R, prop: 'note'},
    {f: 975, pos: [-1.43, 0, 0.2], turn: 0.65, expr: 'surprised', walkAmt: 0, walkPhase: 17.6, armL: arm(1.62, -0.28, 0.1, 0.2), armR: arm(0.7, -1.2, 0.15, 0.4, 1), prop: 'note'},
    {f: 1050, pos: [-0.67, 0, 0.2], turn: 0.65, expr: 'reading', walkAmt: 0, walkPhase: 18.7, armL: arm(0.55, -1.15, 0.25, 0.5), armR: arm(1.05, -1.5, 0.2, 0.4, 1), prop: 'note'},
    {f: 1125, pos: [0.10, 0, 0.2], turn: 0.65, expr: 'pointShock', walkAmt: 0.3, walkPhase: 19.8, armL: arm(1.15, -0.45, 0.35, 0.85), armR: arm(0.55, -1.0, 0.15, 0.4, 1), prop: 'note'},
    {f: 1200, pos: [0.87, 0, 0.2], turn: 0.65, expr: 'gasp', walkAmt: 0, walkPhase: 20.9, armL: arm(1.62, -0.28, 0.1, 0.2), armR: arm(0.7, -1.2, 0.15, 0.4, 1), prop: 'note'},
    {f: 1275, pos: [1.63, 0, 0.2], turn: 0.65, expr: 'determined', walkAmt: 0, walkPhase: 22.0, armL: arm(1.5, -0.42, 0.45, 1), armR: arm(1.5, -0.42, -0.45, 1), prop: 'note'},
    {f: 1349, pos: [2.40, 0, 0.2], turn: 0.65, expr: 'runCall', walkAmt: 0.85, walkPhase: 23.1, armL: DOWN_L, armR: DOWN_R, prop: 'note'},
    {f: 1350, pos: [1.60, 0, 0.3], turn: -0.65, expr: 'determined', walkAmt: 0.55, walkPhase: 24.2, armL: arm(1.62, -0.28, 0.1, 0.2), armR: arm(0.7, -1.2, 0.15, 0.4, 1), prop: 'tablet'},
    {f: 1425, pos: [1.23, 0, 0.3], turn: -0.65, expr: 'reading', walkAmt: 0, walkPhase: 25.3, armL: arm(0.7, -1.3, 0.3, 0.5), armR: arm(0.85, -1.35, -0.2, 0.5, 1), prop: 'tablet'},
    {f: 1500, pos: [0.87, 0, 0.3], turn: -0.65, expr: 'worried', walkAmt: 0, walkPhase: 26.4, armL: arm(0.55, -1.15, 0.25, 0.5), armR: arm(1.05, -1.5, 0.2, 0.4, 1), prop: 'tablet'},
    {f: 1575, pos: [0.50, 0, 0.3], turn: -0.65, expr: 'gasp', walkAmt: 0.3, walkPhase: 27.5, armL: arm(1.15, -0.45, 0.35, 0.85), armR: arm(0.55, -1.0, 0.15, 0.4, 1), prop: 'tablet'},
    {f: 1650, pos: [0.13, 0, 0.3], turn: -0.65, expr: 'grinClosed', walkAmt: 0, walkPhase: 28.6, armL: arm(1.5, -0.42, 0.45, 1), armR: arm(1.5, -0.42, -0.45, 1), prop: 'tablet'},
    {f: 1725, pos: [-0.23, 0, 0.3], turn: -0.65, expr: 'laugh', walkAmt: 0, walkPhase: 29.7, armL: arm(1.5, -0.42, 0.45, 1), armR: arm(1.5, -0.42, -0.45, 1), prop: 'tablet'},
    {f: 1799, pos: [-0.60, 0, 0.3], turn: -0.65, expr: 'laugh', walkAmt: 0.85, walkPhase: 30.8, armL: DOWN_L, armR: DOWN_R, prop: 'tablet'},
  ],
  rose: [
    {f: 0, pos: [2.00, 0, -0.5], turn: -0.65, expr: 'softSmile', walkAmt: 0, walkPhase: 1.1, crouch: 0.32, armL: arm(1.35, -0.5, 0.4, 0.95), armR: arm(1.35, -0.5, -0.4, 0.95)},
    {f: 75, pos: [1.87, 0, -0.5], turn: -0.65, expr: 'present', walkAmt: 0, walkPhase: 2.2, crouch: 0.32, armL: arm(1.5, -0.42, 0.45, 1), armR: arm(1.5, -0.42, -0.45, 1)},
    {f: 150, pos: [1.73, 0, -0.5], turn: -0.65, expr: 'deadpan', walkAmt: 0, walkPhase: 3.3, crouch: 0.32, armL: DOWN_L, armR: DOWN_R},
    {f: 225, pos: [1.60, 0, -0.5], turn: -0.65, expr: 'softSmile', walkAmt: 0.3, walkPhase: 4.4, crouch: 0.32, armL: arm(0.55, -1.15, 0.25, 0.5), armR: arm(1.05, -1.5, 0.2, 0.4, 1)},
    {f: 300, pos: [1.47, 0, -0.5], turn: -0.65, expr: 'shrugSmile', walkAmt: 0, walkPhase: 5.5, armL: arm(1.35, -0.5, 0.4, 0.95), armR: arm(1.35, -0.5, -0.4, 0.95)},
    {f: 375, pos: [1.33, 0, -0.5], turn: -0.65, expr: 'determined', walkAmt: 0, walkPhase: 6.6, armL: arm(1.62, -0.28, 0.1, 0.2), armR: arm(0.7, -1.2, 0.15, 0.4, 1)},
    {f: 449, pos: [1.20, 0, -0.5], turn: -0.65, expr: 'softSmile', walkAmt: 0.85, walkPhase: 7.7, armL: DOWN_L, armR: DOWN_R},
    {f: 450, pos: [-2.00, 0, -0.4], turn: 0.65, expr: 'present', walkAmt: 0.55, walkPhase: 8.8, armL: arm(1.5, -0.42, 0.45, 1), armR: arm(1.5, -0.42, -0.45, 1), prop: 'note'},
    {f: 525, pos: [-1.57, 0, -0.4], turn: 0.65, expr: 'softSmile', walkAmt: 0, walkPhase: 9.9, armL: arm(0.55, -1.15, 0.25, 0.5), armR: arm(1.05, -1.5, 0.2, 0.4, 1), prop: 'note'},
    {f: 600, pos: [-1.13, 0, -0.4], turn: 0.65, expr: 'grinClosed', walkAmt: 0, walkPhase: 11.0, armL: arm(1.35, -0.5, 0.4, 0.95), armR: arm(1.35, -0.5, -0.4, 0.95), prop: 'note'},
    {f: 675, pos: [-0.70, 0, -0.4], turn: 0.65, expr: 'deadpan', walkAmt: 0.3, walkPhase: 12.1, armL: arm(0.95, -1.95, 0.5, 0.3), armR: arm(0.95, -1.95, -0.5, 0.3), prop: 'note'},
    {f: 750, pos: [-0.27, 0, -0.4], turn: 0.65, expr: 'softSmile', walkAmt: 0, walkPhase: 13.2, armL: arm(0.55, -1.15, 0.25, 0.5), armR: arm(1.05, -1.5, 0.2, 0.4, 1), prop: 'note'},
    {f: 825, pos: [0.17, 0, -0.4], turn: 0.65, expr: 'pointShock', walkAmt: 0, walkPhase: 14.3, armL: arm(1.62, -0.28, 0.1, 0.2), armR: arm(0.7, -1.2, 0.15, 0.4, 1), prop: 'note'},
    {f: 899, pos: [0.60, 0, -0.4], turn: 0.65, expr: 'determined', walkAmt: 0.85, walkPhase: 15.4, armL: DOWN_L, armR: DOWN_R, prop: 'note'},
    {f: 900, pos: [1.40, 0, -0.5], turn: -0.65, expr: 'softSmile', walkAmt: 0.55, walkPhase: 16.5, armL: DOWN_L, armR: DOWN_R},
    {f: 975, pos: [1.03, 0, -0.5], turn: -0.65, expr: 'grinClosed', walkAmt: 0, walkPhase: 17.6, armL: arm(1.5, -0.42, 0.45, 1), armR: arm(1.5, -0.42, -0.45, 1)},
    {f: 1050, pos: [0.67, 0, -0.5], turn: -0.65, expr: 'present', walkAmt: 0, walkPhase: 18.7, armL: arm(1.35, -0.5, 0.4, 0.95), armR: arm(1.35, -0.5, -0.4, 0.95)},
    {f: 1125, pos: [0.30, 0, -0.5], turn: -0.65, expr: 'worried', walkAmt: 0.3, walkPhase: 19.8, armL: arm(1.15, -0.45, 0.35, 0.85), armR: arm(0.55, -1.0, 0.15, 0.4, 1)},
    {f: 1200, pos: [-0.07, 0, -0.5], turn: -0.65, expr: 'surprised', walkAmt: 0, walkPhase: 20.9, armL: arm(1.62, -0.28, 0.1, 0.2), armR: arm(0.7, -1.2, 0.15, 0.4, 1)},
    {f: 1275, pos: [-0.43, 0, -0.5], turn: -0.65, expr: 'pointShock', walkAmt: 0, walkPhase: 22.0, armL: arm(1.5, -0.42, 0.45, 1), armR: arm(1.5, -0.42, -0.45, 1)},
    {f: 1349, pos: [-0.80, 0, -0.5], turn: -0.65, expr: 'determined', walkAmt: 0.85, walkPhase: 23.1, armL: DOWN_L, armR: DOWN_R},
    {f: 1350, pos: [-1.60, 0, -0.4], turn: 0.65, expr: 'softSmile', walkAmt: 0.55, walkPhase: 24.2, armL: arm(0.55, -1.15, 0.25, 0.5), armR: arm(1.05, -1.5, 0.2, 0.4, 1), prop: 'note'},
    {f: 1425, pos: [-1.18, 0, -0.4], turn: 0.65, expr: 'worried', walkAmt: 0, walkPhase: 25.3, armL: arm(0.55, -1.15, 0.25, 0.5), armR: arm(1.05, -1.5, 0.2, 0.4, 1), prop: 'note'},
    {f: 1500, pos: [-0.77, 0, -0.4], turn: 0.65, expr: 'pleading', walkAmt: 0, walkPhase: 26.4, armL: arm(1.15, -0.45, 0.35, 0.85), armR: arm(0.55, -1.0, 0.15, 0.4, 1), prop: 'note'},
    {f: 1575, pos: [-0.35, 0, -0.4], turn: 0.65, expr: 'surprised', walkAmt: 0.3, walkPhase: 27.5, armL: arm(1.62, -0.28, 0.1, 0.2), armR: arm(0.7, -1.2, 0.15, 0.4, 1), prop: 'note'},
    {f: 1650, pos: [0.07, 0, -0.4], turn: 0.65, expr: 'grinClosed', walkAmt: 0, walkPhase: 28.6, armL: arm(1.5, -0.42, 0.45, 1), armR: arm(1.5, -0.42, -0.45, 1), prop: 'note'},
    {f: 1725, pos: [0.48, 0, -0.4], turn: 0.65, expr: 'laugh', walkAmt: 0, walkPhase: 29.7, armL: arm(1.35, -0.5, 0.4, 0.95), armR: arm(1.35, -0.5, -0.4, 0.95), prop: 'note'},
    {f: 1799, pos: [0.90, 0, -0.4], turn: 0.65, expr: 'softSmile', walkAmt: 0.85, walkPhase: 30.8, armL: DOWN_L, armR: DOWN_R, prop: 'note'},
  ],
  mochi: [
    {f: 0, pos: [0.20, 0.85, -1.2], turn: 0.6, expr: 'halfLid', walkAmt: 0.35, walkPhase: 0.9, armL: DOWN_L, armR: DOWN_R},
    {f: 75, pos: [0.60, 0.85, -1.2], turn: 0.6, expr: 'surprised', walkAmt: 0.35, walkPhase: 1.8, armL: arm(1.2, -0.7, 0.4, 0.8), armR: arm(0.5, -0.9, -0.2, 0.5)},
    {f: 150, pos: [1.00, 0.85, -1.2], turn: 0.6, expr: 'softSmile', walkAmt: 0.35, walkPhase: 2.7, armL: DOWN_L, armR: DOWN_R},
    {f: 225, pos: [1.40, 0.85, -1.2], turn: 0.6, expr: 'proud', walkAmt: 0.35, walkPhase: 3.6, armL: arm(1.2, -0.7, 0.4, 0.8), armR: arm(0.5, -0.9, -0.2, 0.5)},
    {f: 300, pos: [1.80, 0.85, -1.2], turn: 0.6, expr: 'grinClosed', walkAmt: 0.35, walkPhase: 4.5, armL: DOWN_L, armR: DOWN_R},
    {f: 375, pos: [2.20, 0.42, -1.2], turn: 0.6, expr: 'proud', walkAmt: 0.85, walkPhase: 5.4, armL: arm(1.2, -0.7, 0.4, 0.8), armR: arm(0.5, -0.9, -0.2, 0.5)},
    {f: 449, pos: [2.60, 0.00, -1.2], turn: 0.6, expr: 'grinClosed', walkAmt: 0.85, walkPhase: 6.3, armL: DOWN_L, armR: DOWN_R},
    {f: 450, pos: [1.20, 1.05, -1.6], turn: -0.6, expr: 'proud', walkAmt: 0.35, walkPhase: 7.2, armL: DOWN_L, armR: DOWN_R},
    {f: 525, pos: [0.63, 1.05, -1.6], turn: -0.6, expr: 'halfLid', walkAmt: 0.35, walkPhase: 8.1, armL: arm(1.2, -0.7, 0.4, 0.8), armR: arm(0.5, -0.9, -0.2, 0.5)},
    {f: 600, pos: [0.07, 1.05, -1.6], turn: -0.6, expr: 'surprised', walkAmt: 0.35, walkPhase: 9.0, armL: DOWN_L, armR: DOWN_R},
    {f: 675, pos: [-0.50, 1.05, -1.6], turn: -0.6, expr: 'softSmile', walkAmt: 0.35, walkPhase: 9.9, armL: arm(1.2, -0.7, 0.4, 0.8), armR: arm(0.5, -0.9, -0.2, 0.5)},
    {f: 750, pos: [-1.07, 1.05, -1.6], turn: -0.6, expr: 'proud', walkAmt: 0.35, walkPhase: 10.8, armL: DOWN_L, armR: DOWN_R},
    {f: 825, pos: [-1.63, 0.53, -1.6], turn: -0.6, expr: 'grinClosed', walkAmt: 0.85, walkPhase: 11.7, armL: arm(1.2, -0.7, 0.4, 0.8), armR: arm(0.5, -0.9, -0.2, 0.5)},
    {f: 899, pos: [-2.20, 0.00, -1.6], turn: -0.6, expr: 'proud', walkAmt: 0.85, walkPhase: 12.6, armL: DOWN_L, armR: DOWN_R},
    {f: 900, pos: [-0.60, 0.00, -0.9], turn: 0.6, expr: 'proud', walkAmt: 0.35, walkPhase: 13.5, armL: DOWN_L, armR: DOWN_R},
    {f: 975, pos: [-0.03, 0.00, -0.9], turn: 0.6, expr: 'softSmile', walkAmt: 0.35, walkPhase: 14.4, armL: arm(1.2, -0.7, 0.4, 0.8), armR: arm(0.5, -0.9, -0.2, 0.5)},
    {f: 1050, pos: [0.53, 0.00, -0.9], turn: 0.6, expr: 'halfLid', walkAmt: 0.35, walkPhase: 15.3, armL: DOWN_L, armR: DOWN_R},
    {f: 1125, pos: [1.10, 0.00, -0.9], turn: 0.6, expr: 'surprised', walkAmt: 0.35, walkPhase: 16.2, armL: arm(1.2, -0.7, 0.4, 0.8), armR: arm(0.5, -0.9, -0.2, 0.5)},
    {f: 1200, pos: [1.67, 0.00, -0.9], turn: 0.6, expr: 'proud', walkAmt: 0.35, walkPhase: 17.1, armL: DOWN_L, armR: DOWN_R},
    {f: 1275, pos: [2.23, 0.00, -0.9], turn: 0.6, expr: 'grinClosed', walkAmt: 0.85, walkPhase: 18.0, armL: arm(1.2, -0.7, 0.4, 0.8), armR: arm(0.5, -0.9, -0.2, 0.5)},
    {f: 1349, pos: [2.80, 0.00, -0.9], turn: 0.6, expr: 'proud', walkAmt: 0.85, walkPhase: 18.9, armL: DOWN_L, armR: DOWN_R},
    {f: 1350, pos: [2.40, 0.85, -1.1], turn: -0.6, expr: 'proud', walkAmt: 0.35, walkPhase: 19.8, armL: DOWN_L, armR: DOWN_R},
    {f: 1425, pos: [1.70, 0.85, -1.1], turn: -0.6, expr: 'halfLid', walkAmt: 0.35, walkPhase: 20.7, armL: arm(1.2, -0.7, 0.4, 0.8), armR: arm(0.5, -0.9, -0.2, 0.5)},
    {f: 1500, pos: [1.00, 0.85, -1.1], turn: -0.6, expr: 'surprised', walkAmt: 0.35, walkPhase: 21.6, armL: DOWN_L, armR: DOWN_R},
    {f: 1575, pos: [0.30, 0.85, -1.1], turn: -0.6, expr: 'proud', walkAmt: 0.35, walkPhase: 22.5, armL: arm(1.2, -0.7, 0.4, 0.8), armR: arm(0.5, -0.9, -0.2, 0.5)},
    {f: 1650, pos: [-0.40, 0.85, -1.1], turn: -0.6, expr: 'grinClosed', walkAmt: 0.35, walkPhase: 23.4, armL: DOWN_L, armR: DOWN_R},
    {f: 1725, pos: [-1.10, 0.42, -1.1], turn: -0.6, expr: 'proud', walkAmt: 0.85, walkPhase: 24.3, armL: arm(1.2, -0.7, 0.4, 0.8), armR: arm(0.5, -0.9, -0.2, 0.5)},
    {f: 1799, pos: [-1.80, 0.00, -1.1], turn: -0.6, expr: 'grinClosed', walkAmt: 0.85, walkPhase: 25.2, armL: DOWN_L, armR: DOWN_R},
  ],
};
const HEIGHT: Record<Who, number> = {leo: 2.45, mochi: 1.12, rose: 2.95};

/** Wave windows (arm R unless noted): elbow/wrist oscillate with lag. */
const WAVES: {who: Who; side: 'L' | 'R'; a: number; b: number}[] = [
  {who: 'rose', side: 'L', a: 36, b: 110}, // greeting while Leo hooks
  {who: 'mochi', side: 'L', a: PAYOFF_FRAME, b: PAYOFF_FRAME + 81}, // green paw celebration
  {who: 'rose', side: 'L', a: 1575, b: 1675}, // unforgettable (52.45-55.81s)
  {who: 'leo', side: 'R', a: 1686, b: 1799}, // waves at video call (56.2s+)
];
const blinking = (frame: number, offset: number) => {
  const cycle = [83, 97, 71, 113, 89]; let t = frame + offset, i = 0;
  while (t >= cycle[i % cycle.length]) { t -= cycle[i % cycle.length]; i++; }
  return t < 4;
};
export const isBlinking = blinking;

function charAt(who: Who, f: number, camPos: Vec3, realF: number = unwarpFrame(f)): CharState | null {
  const keys = KEYS[who];
  let i = 0;
  while (i < keys.length - 2 && f >= keys[i + 1].f) i++;
  const k1 = keys[i], k2 = keys[Math.min(i + 1, keys.length - 1)];
  // never interpolate across a set cut
  const crossCut = AUTHORED_CUTS.some((c) => k1.f < c && k2.f >= c && f < c) && f >= k1.f;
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
  const phase0 = who === 'leo' ? 0 : who === 'mochi' ? 2.2 : 4.1;
  // idle life: elbow + wrist always breathe with lag (no dead joints)
  const idle = (a: Arm, s: number): Arm => ({
    ...a,
    shoulder: a.shoulder + 0.022 * Math.sin(realF * 0.09 + phase0 + s),
    elbow: a.elbow + 0.055 * Math.sin(realF * 0.11 + phase0 + s - 0.7),
    wrist: a.wrist + 0.15 * Math.sin(realF * 0.11 + phase0 + s - 1.5),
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
    if (wv.who !== who || realF < wv.a - 8 || realF > wv.b + 8) continue;
    const blend = ease(realF, wv.a - 8, wv.a + 4) * (1 - ease(realF, wv.b - 4, wv.b + 8));
    if (blend <= 0) continue;
    const w = realF * 0.55;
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
  if (who === 'leo') for (const tc of [160, 1060, 1360]) armL = {...armL, shoulder: armL.shoulder + 0.16 * thrust(tc), elbow: armL.elbow - 0.2 * thrust(tc)};
  if (who === 'rose') { const tc = 1180; armL = {...armL, shoulder: armL.shoulder + 0.15 * thrust(tc), elbow: armL.elbow - 0.18 * thrust(tc)}; }
  // trembling note hand
  if (who === 'leo' && ((realF >= 1053 && realF <= 1149) || (realF >= 1373 && realF < PAYOFF_FRAME))) {
    // typing tremble: lowercase attempt 35.1-38.3s, capital retype 45.75-49.3s
    armR = {...armR, wrist: armR.wrist + 0.07 * Math.sin(realF * 1.7), elbow: armR.elbow + 0.04 * Math.sin(realF * 1.7 - 0.8)};
  }
  const speaking = LINES.some((l) => l.speaker === who && realF / GRANDMA_FPS >= l.start && realF / GRANDMA_FPS <= l.end);
  const mouth = speaking ? Math.round(clamp01(0.25 + 0.75 * Math.abs(Math.sin(realF * 0.62 + phase0))) * 5) / 5 : 0;
  const hop = who === 'mochi'
    ? Math.abs(Math.sin(realF * 0.14)) * 0.07 + Math.sin(seg(realF, PAYOFF_FRAME, PAYOFF_FRAME + 61) * Math.PI) * 0.3
    : who === 'leo' ? Math.sin(seg(realF, 0, 22) * Math.PI) * 0.08 : 0;
  const bob = Math.abs(Math.sin(walkPhase * Math.PI)) * (0.05 * walkAmt + 0.11 * runAmt) + hop;
  const squash = 1 - 0.05 * Math.abs(Math.cos(walkPhase * Math.PI)) * Math.max(walkAmt, runAmt)
    + (who === 'mochi' ? 0.04 * Math.sin(realF * 0.28) : 0);
  const az = (Math.atan2(camPos[0] - pos[0], camPos[2] - pos[2]) * 180) / Math.PI;
  const rotY = Math.max(-0.38, Math.min(0.38, (az * 0.72 * Math.PI) / 180));
  return {
    who, pos, height: HEIGHT[who], turn: num((k) => k.turn),
    expr: t < 0.5 ? k1.expr : k2.expr, mouth, bob, squash,
    lean: num((k) => k.lean ?? 0) + Math.sin(realF * 0.05 + phase0) * 0.012,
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
  // authored frames = warpFrame(dialogue moment): focus follows the
  // speaker/clue, pull arrives 2 authored frames before the action
  {action: 21, target: 'leo'},    // 0.5s hook
  {action: 294, target: 'rose'},  // 7.0s hid that password
  {action: 464, target: 'rose'},  // 11.0s start with the fridge
  {action: 642, target: 'leo'},   // 14.8s recipe note
  {action: 792, target: 'leo'},   // 18.0s thats me L-E-O
  {action: 915, target: 'rose'},  // 20.8s old photo
  {action: 1036, target: 'leo'},  // 24.7s nineteen sixty-two
  {action: 1137, target: 'mochi'},// 28.0s Mochi guards the ending
  {action: 1254, target: 'leo'},  // 31.8s her tag says
  {action: 1359, target: 'leo'},  // 35.4s typing lowercase
  {action: 1483, target: 'rose'}, // 42.3s read the router sticker
  {action: 1549, target: 'leo'},  // 46.0s capital L-E-O
  {action: 1669, target: 'rose'}, // 52.7s simply unforgettable
  {action: 1737, target: 'leo'},  // 56.5s plus punctuation
];
export const FOCUS_PULL_FRAMES = 16;
export const FOCUS_ARRIVE_BEFORE = 2;
export const FOCUS_DEPTH_EPS = 0.012; // dioptri; below = equal depth, all sharp
const depthOf = (c: CharState, camPos: Vec3) =>
  Math.hypot(c.pos[0] - camPos[0], c.pos[1] + c.height * 0.6 - camPos[1], c.pos[2] - camPos[2]);
const setAt = (f: number): SetId => f < AUTHORED_CUTS[0] ? 1 : f < AUTHORED_CUTS[1] ? 2 : f < AUTHORED_CUTS[2] ? 3 : 4; // authored frame
function charsAt(f: number) {
  const set = setAt(f);
  const cam = camAt(CAM[set], f);
  return {cam, chars: {
    leo: charAt('leo', f, cam.pos), mochi: charAt('mochi', f, cam.pos),
    rose: charAt('rose', f, cam.pos),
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
  const visible = (['leo', 'mochi', 'rose'] as Who[])
    .map((w) => chars[w]).filter((c): c is CharState => !!c && c.alpha > 0.5);
  const dioptries = visible.map((c) => 1 / Math.max(depthOf(c, camPos), 0.5));
  const spread = dioptries.length > 1 ? Math.max(...dioptries) - Math.min(...dioptries) : 0;
  const amount = spread < FOCUS_DEPTH_EPS ? 0 : 1;
  return {target: ev.target, amount, actionFrame: ev.action, dioptri, spread};
}

const norm2 = (x: number, z: number): Vec3 => { const l = Math.hypot(x, z); return [x / l, 0, z / l]; };
const SHADOWS: Record<SetId, {lightDir: Vec3; shadowDir: Vec3; source: string}> =
  ([1, 2, 3, 4] as SetId[]).reduce((acc, set) => {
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
  const realF = Math.max(0, Math.min(GRANDMA_FRAMES - 1, frame));
  const f = warpFrame(realF); // authored choreography frame
  const set = setAt(f);
  const cam = camAt(CAM[set], f);
  const chars: Record<Who, CharState | null> = {
    leo: charAt('leo', f, cam.pos, realF),
    mochi: charAt('mochi', f, cam.pos, realF),
    rose: charAt('rose', f, cam.pos, realF),
  };
  const focus = focusAt(f, chars, cam.pos);
  for (const who of ['leo', 'mochi', 'rose'] as Who[]) {
    const c = chars[who];
    if (!c) continue;
    // blur proportional to dioptric error; equal depth => amount 0 => sharp
    const err = Math.abs(1 / Math.max(depthOf(c, cam.pos), 0.5) - focus.dioptri);
    c.blur = focus.amount * Math.min(0.8, err * 14);
  }
  const t = realF / GRANDMA_FPS;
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
      word, speaker, wordAge: realF - Math.round(show * GRANDMA_FPS),
      // FIXED centre anchor (540,1120) in % — variance 0, never follows char
      anchor: [CAPTION_ANCHOR_PX[0] / 1080 * 100, CAPTION_ANCHOR_PX[1] / 1920 * 100],
    };
  }
  const beat = [...BEATS].reverse().find((b) => realF >= b.f) ?? BEATS[0];
  return {
    frame: realF, set, cut: CUT_FRAMES.includes(realF), beat: beat.what, framing: cam.framing,
    camPos: cam.pos, camLook: cam.look, chars, focus,
    shadow: SHADOWS[set], caption, prop2d: true,
    fx: {
      tabletGlow: set === 1 || set === 4 ? 0.5 + 0.5 * Math.sin(realF * 0.16) : 0.25,
      fridgeGlow: set === 2 ? ease(f, 450, 520) * (1 - ease(f, 820, 900)) : 0,
      photoGlow: set === 3 ? ease(f, 900, 980) * (1 - ease(f, 1280, 1350)) : 0,
      // red-alert glow builds through fail/caps, full at green 49.3s
      routerGlow: set === 4 ? ease(realF, 1160, PAYOFF_FRAME) : set === 1 ? 0.12 : 0,
      questionPop: ease(realF, 6, 14) * (1 - ease(realF, 70, 90)),
      burst: seg(realF, PAYOFF_FRAME, PAYOFF_FRAME + 120),
      burstAge: realF - PAYOFF_FRAME,
      heartPop: ease(realF, PAYOFF_FRAME, PAYOFF_FRAME + 40) * (1 - ease(realF, 1740, 1799)),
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
  name: string; set: SetId; kind: ParticleKind; particles: BParticle[];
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
  // set 1 living: window dust motes, drifting steam/leaves, FG bokeh, sparkle
  makeLayer('s1-dust', 1, 'dust', 650, 1101, {x: [-8, 8], y: [0.2, 6], z: [-3, 4]}, [0.025, 0.06], [0.3, 0.8]),
  makeLayer('s1-motes', 1, 'leaf', 350, 1202, {x: [-8, 8], y: [0, 6], z: [-3, 4]}, [0.04, 0.08], [0.25, 0.55]),
  makeLayer('s1-bokeh', 1, 'bokeh', 120, 1303, {x: [-7, 7], y: [0, 6], z: [3.5, 8]}, [0.22, 0.46], [0.1, 0.24]),
  makeLayer('s1-sparkle', 1, 'sparkle', 300, 1404, {x: [-7, 7], y: [0.03, 0.09], z: [-3, 4]}, [0.025, 0.055], [0.25, 0.7]),
  // set 2 kitchen: steam dust, flour motes, bokeh, tile sparkle
  makeLayer('s2-dust', 2, 'dust', 700, 2101, {x: [-8, 8], y: [0.2, 5.6], z: [-3, 3.5]}, [0.025, 0.06], [0.35, 0.9]),
  makeLayer('s2-motes', 2, 'leaf', 320, 2202, {x: [-7, 7], y: [0, 5.6], z: [-2.8, 3]}, [0.035, 0.07], [0.3, 0.6]),
  makeLayer('s2-bokeh', 2, 'bokeh', 110, 2303, {x: [-7, 7], y: [0, 5.5], z: [3.5, 8]}, [0.22, 0.46], [0.08, 0.2]),
  makeLayer('s2-sparkle', 2, 'sparkle', 320, 2404, {x: [-7, 7], y: [0.03, 0.09], z: [-2.8, 3]}, [0.03, 0.07], [0.4, 1]),
  // set 3 hallway: sconce dust, motes, bokeh, floor sparkle
  makeLayer('s3-dust', 3, 'dust', 680, 3101, {x: [-8, 8], y: [0.2, 5.8], z: [-3, 3.5]}, [0.025, 0.06], [0.35, 0.95]),
  makeLayer('s3-motes', 3, 'leaf', 330, 3202, {x: [-8, 8], y: [0, 6], z: [-3, 4]}, [0.04, 0.085], [0.3, 0.65]),
  makeLayer('s3-bokeh', 3, 'bokeh', 120, 3303, {x: [-7, 7], y: [0, 6], z: [3.5, 8]}, [0.22, 0.46], [0.1, 0.26]),
  makeLayer('s3-sparkle', 3, 'sparkle', 300, 3404, {x: [-7, 7], y: [0.03, 0.09], z: [-3, 4]}, [0.03, 0.07], [0.4, 1]),
  // set 4 living golden hour + payoff burst/confetti
  makeLayer('s4-dust', 4, 'dust', 650, 4101, {x: [-8, 8], y: [0.2, 6], z: [-3, 4]}, [0.025, 0.065], [0.35, 0.95]),
  makeLayer('s4-motes', 4, 'leaf', 350, 4202, {x: [-8, 8], y: [0, 6], z: [-3, 4]}, [0.045, 0.09], [0.35, 0.7]),
  makeLayer('s4-bokeh', 4, 'bokeh', 120, 4303, {x: [-7, 7], y: [0, 6], z: [3.5, 8]}, [0.22, 0.46], [0.1, 0.26]),
  makeLayer('s4-sparkle', 4, 'sparkle', 300, 4404, {x: [-7, 7], y: [0.03, 0.09], z: [-3, 4]}, [0.03, 0.07], [0.4, 1]),
  makeLayer('payoff-burst', 4, 'burst', 520, 4505, {x: [0, 0], y: [0, 0], z: [0, 0]}, [0.035, 0.09], [0.55, 1]),
  makeLayer('payoff-confetti', 4, 'confetti', 240, 4606, {x: [0, 0], y: [0, 0], z: [0, 0]}, [0.05, 0.1], [0.6, 1]),
];
export const BURST_ORIGIN: Vec3 = [0.2, 2.2, 0.2];
export const BURST_START = PAYOFF_FRAME; // real frame: green light 49.3s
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
