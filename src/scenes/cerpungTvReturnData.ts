// Cerpung TV RETURN 60s "He Returned the Same TV 47 Times" —
// BEAT-BASED choreography, SINGLE SOURCE OF TRUTH for scene + gate.
// Built directly on the Grandma audit (episodes/cerpung-grandma/
// AUDIT-2026-12-20.md): there is ONE beat sheet. Every dialogue beat
// declares {speaker, partner, gaze targets, stop positions, shot,
// anchor word, speaker/listener expressions}; positions, eyeline,
// mouth, camera and focus are all DERIVED from the beat, never from
// independent tables. Consequences enforced by construction + gate:
//  - velocity is exactly 0 while a line is spoken (travel happens in
//    action beats / beat lead-ins, arriving before lineStart);
//  - pupil + turn + pointing arm aim at the declared gaze target and
//    arrive by the anchor word;
//  - mouth is driven by the VO envelope when the audio child fills
//    VO_ENVELOPE, else by word timings; flap is visible on 100% of
//    speaking frames and the non-speaker's mouth is neutral;
//  - camera shot is anchored to the clue word: it arrives 0.15 s
//    before the word and dwells through the beat end (>=0.8 s);
//  - signage never leaks a reveal early (counter value is beat data).
// Visual basis = locked benchmark v2 / Grandma quality: rim cards,
// 3-segment arms, one lighting truth per zone, living particles,
// readable signage, 1-word centre caption, focus only on depth
// difference, match-on-action cuts between zones, declared FG
// occluders. Pure function of frame (seeded PRNG only).
// NOTE for coordinator/audio: line timings below are the authored
// placeholder grid (no episodes/cerpung-tv-return/timeline.json yet
// at authoring time). When the real timeline lands, retime BEATS
// start/end + fill VO_ENVELOPE; everything else derives.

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

export const TVRET_FPS = 30;
export const TVRET_FRAMES = 1800; // 60.0 s
export type Vec3 = [number, number, number];
export type Who = 'hank' | 'clerk' | 'manager';
export type ZoneId = 1 | 2 | 3 | 4; // 1 counter-now 2 flashback 3 aisle montage 4 counter payoff
export type Framing = 'wide' | 'medium' | 'cu' | 'insert';
export const WHOS: Who[] = ['hank', 'clerk', 'manager'];
export const HEIGHT: Record<Who, number> = {hank: 2.95, clerk: 2.8, manager: 3.0};

/** ONE lighting truth per zone: keyPos/keyColor derive rim direction,
 *  rim colour (= key colour) and shadow direction in scene + gate.
 *  Interior store: key = ceiling light panels camera-left (visible
 *  practicals), fill = cool TV-wall bounce. key:fill >= 4:1, ACES,
 *  bloom threshold 1.0, glow cap interior 0.12. */
export const LIGHTING: Record<ZoneId, {
  keyPos: Vec3; keyColor: string; keyIntensity: number;
  fillColor: string; fillIntensity: number; hemiIntensity: number;
  exposure: number; bloomThreshold: number; bloomStrength: number;
  glowCap: number; lampDecay: number; lampIntensity: number;
  contactCore: number; contactPenumbra: number; source: string;
}> = {
  1: {keyPos: [-7, 12, 7], keyColor: '#fff1d6', keyIntensity: 3.0,
    fillColor: '#9fd8ff', fillIntensity: 0.25, hemiIntensity: 0.78,
    exposure: 1.1, bloomThreshold: 1.0, bloomStrength: 0.34, glowCap: 0.12,
    lampDecay: 2, lampIntensity: 22, contactCore: 0.45, contactPenumbra: 0.35,
    source: 'ceiling light panels camera-left + TV-wall cool bounce (counter, present)'},
  2: {keyPos: [-7, 12, 7], keyColor: '#ffd9a0', keyIntensity: 2.8,
    fillColor: '#ffd0b8', fillIntensity: 0.22, hemiIntensity: 0.7,
    exposure: 1.08, bloomThreshold: 1.0, bloomStrength: 0.3, glowCap: 0.12,
    lampDecay: 2, lampIntensity: 20, contactCore: 0.45, contactPenumbra: 0.35,
    source: 'same ceiling panels, warmer flashback grade (first return, years ago)'},
  3: {keyPos: [6, 12, 7], keyColor: '#fff1d6', keyIntensity: 3.0,
    fillColor: '#9fd8ff', fillIntensity: 0.25, hemiIntensity: 0.78,
    exposure: 1.1, bloomThreshold: 1.0, bloomStrength: 0.36, glowCap: 0.12,
    lampDecay: 2, lampIntensity: 22, contactCore: 0.45, contactPenumbra: 0.35,
    source: 'ceiling panels camera-right down the TV aisle + screen glow'},
  4: {keyPos: [-7, 12, 7], keyColor: '#ffe9c4', keyIntensity: 3.1,
    fillColor: '#9fd8ff', fillIntensity: 0.26, hemiIntensity: 0.8,
    exposure: 1.1, bloomThreshold: 1.0, bloomStrength: 0.44, glowCap: 0.12,
    lampDecay: 2, lampIntensity: 26, contactCore: 0.45, contactPenumbra: 0.35,
    source: 'ceiling panels camera-left, payoff receipt burst (counter)'},
};
/** Declared FG occluders (AABB centre+size) — shelf uprights / ceiling
 *  at frame edges, outside every camera path; gate projects them per
 *  frame: <=25% frame, never covering a subject. */
export const FG_OCCLUDERS: {zone: ZoneId; name: string; pos: Vec3; size: Vec3}[] = [
  {zone: 1, name: 'shelf-edge-l', pos: [-8.6, 3.0, 2.2], size: [0.8, 6.4, 0.8]},
  {zone: 1, name: 'ceiling-1', pos: [0, 6.9, -0.4], size: [30, 0.35, 7.0]},
  {zone: 2, name: 'shelf-edge-l2', pos: [-8.6, 3.0, 2.2], size: [0.8, 6.4, 0.8]},
  {zone: 2, name: 'ceiling-2', pos: [0, 6.9, -0.4], size: [30, 0.35, 7.0]},
  {zone: 3, name: 'aisle-upright-l', pos: [-8.2, 3.0, 2.6], size: [0.8, 6.4, 0.8]},
  {zone: 3, name: 'aisle-upright-r', pos: [8.2, 3.0, 2.6], size: [0.8, 6.4, 0.8]},
  {zone: 3, name: 'ceiling-3', pos: [0, 6.9, -0.4], size: [30, 0.35, 7.0]},
  {zone: 4, name: 'shelf-edge-l4', pos: [-8.6, 3.0, 2.2], size: [0.8, 6.4, 0.8]},
  {zone: 4, name: 'ceiling-4', pos: [0, 6.9, -0.4], size: [30, 0.35, 7.0]},
];

/** Named expression library (>=12). Scene maps each name to
 *  eyes x brows x mouth x blush; the beat names speaker + listener
 *  expressions separately (listener never mirrors the speaker). */
export const EXPRESSIONS = [
  'gasp', 'worried', 'reading', 'deadpan', 'sideeye', 'pointShock',
  'smug', 'pleading', 'halfLid', 'present', 'surprised', 'grinClosed',
  'proud', 'laugh', 'softSmile', 'determined', 'shrugSmile', 'zombie',
  'surrender', 'patient', 'hopeful', 'defeated',
] as const;
export type Expr = (typeof EXPRESSIONS)[number];

/** 3-segment arm: angles rad from straight-down, outward positive.
 *  elbow/wrist are RELATIVE bends; residual bend kept (never locked
 *  during action), wrist lags elbow (overlap). */
export type Arm = {shoulder: number; elbow: number; wrist: number; spread: number; grip: number};
const arm = (shoulder: number, elbow: number, wrist = 0, spread = 0.4, grip = 0): Arm =>
  ({shoulder, elbow, wrist, spread, grip});
const mixArm = (a: Arm, b: Arm, t: number): Arm => ({
  shoulder: lerp(a.shoulder, b.shoulder, t), elbow: lerp(a.elbow, b.elbow, t),
  wrist: lerp(a.wrist, b.wrist, t), spread: lerp(a.spread, b.spread, t),
  grip: lerp(a.grip, b.grip, t),
});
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

/* ================= world anchors (gaze / insert targets) ========== */
/** Fixed world points beats can look at / point at / insert on.
 *  Character heads are resolved per frame from stop positions. */
export const ANCHORS = {
  banner: [0, 4.85, -3.35] as Vec3,        // NO QUESTIONS. NO DEADLINE. EVER.
  counterSign: [0.55, 0.92, -0.56] as Vec3, // RETURN #47 display on counter front
  policySign: [-3.1, 3.1, -3.35] as Vec3,   // policy board on back wall
  priceWall: [3.2, 3.3, -3.35] as Vec3,     // price signage / TV wall
  receipt: [0.55, 1.75, -1.05] as Vec3,     // receipt printer on counter
  tvBox: [-1.05, 1.35, 0.15] as Vec3,       // held/standing TV box (holder-relative in scene)
  queue: [1.9, 1.9, 1.7] as Vec3,           // the line behind Hank
  door: [4.6, 2.2, -2.6] as Vec3,           // manager office door
};
export type AnchorId = keyof typeof ANCHORS;
export type GazeTarget = Who | AnchorId;

/* ================= signage specs (scene + gate) =================== */
export type SignSpec = {
  id: string; zone: ZoneId; text: string; sub?: string;
  bg: string; fg: string; border: string; aspect: number; emissive: number;
};
export const SIGN_SPECS: SignSpec[] = [
  {id: 'banner', zone: 1, text: 'NO QUESTIONS.\nNO DEADLINE. EVER.', sub: 'our promise since 1998', bg: '#123a7a', fg: '#ffd968', border: '#ffd968', aspect: 5.6/1.5, emissive: 1.2},
  {id: 'returns', zone: 1, text: 'RETURNS', sub: 'service desk', bg: '#a11f31', fg: '#ffffff', border: '#ffffff', aspect: 2.6/1.0, emissive: 1.25},
  {id: 'policy', zone: 1, text: 'RETURN POLICY', sub: 'no questions · no deadline · ever', bg: '#d8d2c2', fg: '#123a7a', border: '#17142e', aspect: 2.2/1.35, emissive: 0},
  {id: 'sale', zone: 1, text: 'TV SALE', sub: 'up to 40% off', bg: '#e85d16', fg: '#ffffff', border: '#ffd968', aspect: 2.0/1.05, emissive: 1.2},
  {id: 'price98', zone: 1, text: '98" 4K', sub: 'SALE $299', bg: '#17142e', fg: '#7ae6f7', border: '#7ae6f7', aspect: 1.9/1.05, emissive: 1.3},
  {id: 'banner-old', zone: 2, text: 'NO QUESTIONS.\nNO DEADLINE. EVER.', sub: 'our promise since 1998', bg: '#7a3a12', fg: '#ffe9b0', border: '#ffe9b0', aspect: 5.6/1.5, emissive: 1.15},
  {id: 'returns-old', zone: 2, text: 'RETURNS', sub: 'service desk', bg: '#7a2a4a', fg: '#ffffff', border: '#ffffff', aspect: 2.6/1.0, emissive: 1.15},
  {id: 'policy-old', zone: 2, text: 'RETURN POLICY', sub: 'no questions · no deadline · ever', bg: '#d8d2c2', fg: '#7a3a12', border: '#17142e', aspect: 2.2/1.35, emissive: 0},
  {id: 'price32', zone: 2, text: '24" HD', sub: '$299', bg: '#3d2a12', fg: '#ffd98a', border: '#ffd98a', aspect: 1.9/1.05, emissive: 1.15},
  {id: 'aisle', zone: 3, text: 'BIG SCREENS', sub: 'aisle 7', bg: '#123a7a', fg: '#ffffff', border: '#7ae6f7', aspect: 3.0/1.05, emissive: 1.25},
  {id: 'price65', zone: 3, text: '65" 4K', sub: 'SALE $299', bg: '#17142e', fg: '#7ae6f7', border: '#7ae6f7', aspect: 1.9/1.05, emissive: 1.3},
  {id: 'price85', zone: 3, text: '85" 4K', sub: 'SALE $299', bg: '#17142e', fg: '#ffd968', border: '#ffd968', aspect: 1.9/1.05, emissive: 1.3},
  {id: 'banner4', zone: 4, text: 'NO QUESTIONS.\nNO DEADLINE. EVER.', sub: 'our promise since 1998', bg: '#123a7a', fg: '#ffd968', border: '#ffd968', aspect: 5.6/1.5, emissive: 1.25},
  {id: 'returns4', zone: 4, text: 'RETURNS', sub: 'service desk', bg: '#a11f31', fg: '#ffffff', border: '#ffffff', aspect: 2.6/1.0, emissive: 1.25},
  {id: 'policy4', zone: 4, text: 'RETURN POLICY', sub: 'no questions · no deadline · ever', bg: '#d8d2c2', fg: '#123a7a', border: '#17142e', aspect: 2.2/1.35, emissive: 0},
  {id: 'approved', zone: 4, text: 'REFUND\nAPPROVED', sub: 'full amount', bg: '#1d7a4a', fg: '#ffffff', border: '#ffffff', aspect: 2.4/1.3, emissive: 1.3},
];
export const glyphEm = (ch: string): number =>
  ch === ' ' ? 0.32 : 'Iijl.,:;!|'.includes(ch) ? 0.34 : 'MW'.includes(ch) ? 0.98
    : '→↑—"'.includes(ch) ? 0.5 : ch >= 'a' && ch <= 'z' ? 0.58 : 0.72;
export const signFitRatio = (spec: SignSpec): number => {
  const lines = spec.text.split('\n');
  const maxEm = Math.max(...lines.map((l) => [...l].reduce((a, c) => a + glyphEm(c), 0)));
  const subEm = spec.sub ? [...spec.sub].reduce((a, c) => a + glyphEm(c), 0) * 0.52 : 0;
  return Math.min(0.84, 0.84 * maxEm / Math.max(maxEm, subEm));
};

/* ================= THE BEAT SHEET =================================
 * One record per beat. stop = where each character stands for the
 * whole line (velocity 0). Travel into the stop happens during
 * [start, lineStart] (lead-in) or in a preceding action beat.
 * gaze: who/what each present character looks at (pupil+turn+point
 * derive from it). shot: camera framing that must be ARRIVED by
 * anchorTime-0.15s and held to beat end. anchorWord = clue word the
 * shot/highlight is timed to. counter = RETURN #n display value.
 * tvInches = held TV size (0 = none in hands; box rests on counter). */
export type Pose = 'idle' | 'holdTv' | 'point' | 'shrug' | 'handsUp' | 'readPolicy'
  | 'scan' | 'receipt' | 'wave' | 'present' | 'armsCross' | 'walk' | 'facepalm';
export type Beat = {
  id: string; zone: ZoneId; start: number; end: number;
  kind: 'dialog' | 'action';
  speaker?: Who; partner?: Who; text?: string;
  lineStart?: number; lineEnd?: number; // defaults start+0.25 / end-0.35
  stop: Partial<Record<Who, Vec3>>;
  gaze: Partial<Record<Who, GazeTarget>>;
  expr: Partial<Record<Who, Expr>>;
  pose: Partial<Record<Who, Pose>>;
  shot: {framing: Framing; pos: Vec3; look: Vec3; label: string};
  anchorWord?: string; // clue word; camera arrives 0.15s before it
  counter: number; tvInches: number; tvHolder?: Who;
  cutAtStart?: boolean; // match-on-action cut into this beat (mid-move)
  enterFrom?: Partial<Record<Who, Vec3>>; // travel origin (door/aisle) for lead-in
  exitTo?: Partial<Record<Who, Vec3>>; // walk-off after the line (manager, callback)
  note: string;
};
const HANK_COUNTER: Vec3 = [-1.05, 0, 0.35];
const CLERK_COUNTER: Vec3 = [0.55, 0, -1.75];
const MGR_COUNTER: Vec3 = [2.05, 0, -1.75];
const TWO_SHOT = {framing: 'medium' as Framing, pos: [-0.2, 2.35, 6.9] as Vec3, look: [-0.2, 1.75, -0.7] as Vec3, label: 'two-shot counter, hank left clerk right'};
export const BEATS: Beat[] = [
  // Aligned to episodes/cerpung-tv-return/timeline.json (17 lines,
  // Dan='hank', Maya='clerk'): exact line windows + highlight anchor
  // words. Receipt chain: same $299 receipt, TV grows 24in -> 98in.
  // ---- ZONE 1: hook, present day, return #47, 85in box ----
  {id: 'b01', zone: 1, start: 0, end: 4.185, kind: 'dialog', speaker: 'hank', partner: 'clerk',
   text: "Morning, Maya. I'm returning this TV for the forty-seventh time.",
   lineStart: 0.2, lineEnd: 4.185,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER},
   gaze: {hank: 'clerk', clerk: 'hank'}, expr: {hank: 'patient', clerk: 'halfLid'},
   pose: {hank: 'receipt', clerk: 'idle'},
   shot: {framing: 'cu', pos: [-1.9, 2.35, 6.4], look: [-0.45, 1.85, -0.5], label: 'CU Dan + 85in box, Maya edge, hook push-in'},
   anchorWord: 'forty-seventh', counter: 47, tvInches: 85, tvHolder: 'hank',
   note: 'hook: RETURN #47 display + receipt readable before forty-seventh'},
  {id: 'b02', zone: 1, start: 4.185, end: 6.62, kind: 'dialog', speaker: 'clerk', partner: 'hank',
   text: 'Dan, that screen is bigger than my car.', lineStart: 4.48, lineEnd: 6.62,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER},
   gaze: {clerk: 'tvBox', hank: 'clerk'}, expr: {clerk: 'pointShock', hank: 'proud'},
   pose: {clerk: 'present', hank: 'idle'},
   shot: {framing: 'medium', pos: [-0.35, 2.3, 7.2], look: [-0.3, 1.8, -0.6], label: 'two-shot, 85in label readable'},
   anchorWord: 'bigger', counter: 47, tvInches: 85, tvHolder: 'hank',
   note: 'Maya measures box width, eyeline to box on bigger'},
  {id: 'b03', zone: 1, start: 6.62, end: 10.11, kind: 'dialog', speaker: 'hank', partner: 'clerk',
   text: 'Same TV. Well, same receipt: two ninety-nine.', lineStart: 7.0, lineEnd: 10.11,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER},
   gaze: {hank: 'receipt', clerk: 'receipt'}, expr: {hank: 'deadpan', clerk: 'sideeye'},
   pose: {hank: 'point', clerk: 'armsCross'},
   shot: {framing: 'insert', pos: [-0.45, 2.2, 5.4], look: [0.05, 1.75, -0.85], label: 'insert receipt $299.00 between them'},
   anchorWord: 'receipt', counter: 47, tvInches: 85, tvHolder: 'hank',
   note: 'both eyelines to receipt; insert dwell on the $299 clue'},
  // ---- ZONE 2: flashback 47 Fridays ago (match cut on stamp) ----
  {id: 'b04', zone: 2, start: 10.11, end: 13.88, kind: 'dialog', speaker: 'clerk', partner: 'hank',
   text: 'Forty-seven Fridays ago, that bought our smallest TV.',
   lineStart: 10.49, lineEnd: 13.88, cutAtStart: true,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER}, enterFrom: {hank: [-1.75, 0, 0.75]},
   gaze: {clerk: 'tvBox', hank: 'clerk'}, expr: {clerk: 'softSmile', hank: 'hopeful'},
   pose: {clerk: 'present', hank: 'holdTv'},
   shot: {framing: 'medium', pos: [-0.2, 2.35, 6.9], look: [-0.2, 1.75, -0.7], label: 'flashback two-shot, small 24in TV, warm grade'},
   anchorWord: 'smallest', counter: 1, tvInches: 24, tvHolder: 'hank',
   note: 'match cut mid-step; 24in $299 label before smallest'},
  {id: 'b05', zone: 2, start: 13.88, end: 18.0, kind: 'dialog', speaker: 'hank', partner: 'clerk',
   text: 'Your sign promised: "No questions. No deadline. Ever."',
   lineStart: 14.25, lineEnd: 18.0,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER},
   gaze: {hank: 'banner', clerk: 'banner'}, expr: {hank: 'determined', clerk: 'worried'},
   pose: {hank: 'point', clerk: 'idle'},
   shot: {framing: 'medium', pos: [-0.3, 2.9, 7.6], look: [-0.2, 2.6, -1.2], label: 'banner NO QUESTIONS NO DEADLINE EVER first fully readable'},
   anchorWord: 'Ever', counter: 1, tvInches: 24, tvHolder: 'hank',
   note: 'Dan points at sign (target side); banner dwell >=1.2s'},
  {id: 'b06', zone: 2, start: 18.0, end: 21.3, kind: 'dialog', speaker: 'clerk', partner: 'hank',
   text: 'Every Friday since, a bigger TV went on sale...',
   lineStart: 18.38, lineEnd: 21.3,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER},
   gaze: {clerk: 'priceWall', hank: 'clerk'}, expr: {clerk: 'shrugSmile', hank: 'softSmile'},
   pose: {clerk: 'point', hank: 'holdTv'},
   shot: {framing: 'medium', pos: [0.1, 2.6, 7.8], look: [0.3, 2.0, -0.9], label: 'TV wall row, SALE $299 tags'},
   anchorWord: 'bigger', counter: 4, tvInches: 32, tvHolder: 'hank',
   note: 'Maya points along growing TV row'},
  {id: 'b07', zone: 2, start: 21.3, end: 25.15, kind: 'dialog', speaker: 'hank', partner: 'clerk',
   text: "For exactly two ninety-nine. I returned last week's,",
   lineStart: 21.68, lineEnd: 25.15,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER},
   gaze: {hank: 'receipt', clerk: 'hank'}, expr: {hank: 'smug', clerk: 'halfLid'},
   pose: {hank: 'present', clerk: 'idle'},
   shot: TWO_SHOT, anchorWord: 'exactly', counter: 6, tvInches: 43, tvHolder: 'hank',
   note: 'price tag $299 beside receipt $299.00'},
  {id: 'b08', zone: 2, start: 25.15, end: 27.92, kind: 'dialog', speaker: 'clerk', partner: 'hank',
   text: "bought this week's, and never spent another cent.",
   lineStart: 25.53, lineEnd: 27.92,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER},
   gaze: {clerk: 'hank', hank: 'clerk'}, expr: {clerk: 'gasp', hank: 'shrugSmile'},
   pose: {clerk: 'present', hank: 'shrug'},
   shot: TWO_SHOT, anchorWord: 'never', counter: 7, tvInches: 43, tvHolder: 'hank',
   note: 're-hook: never spent another cent; Dan shrugs'},
  // ---- ZONE 3: escalation montage, aisle (match cuts per size) ----
  {id: 'b09a', zone: 3, start: 27.92, end: 29.25, kind: 'dialog', speaker: 'hank', partner: 'clerk',
   text: 'Thirty-two inches.', lineStart: 28.3, lineEnd: 29.25, cutAtStart: true,
   stop: {hank: [-0.9, 0, 0.3], clerk: [1.15, 0, -0.9]},
   enterFrom: {hank: [-1.6, 0, 0.8], clerk: [1.9, 0, -1.2]},
   gaze: {hank: 'clerk', clerk: 'hank'}, expr: {hank: 'proud', clerk: 'halfLid'},
   pose: {hank: 'holdTv', clerk: 'scan'},
   shot: {framing: 'wide', pos: [0.1, 2.7, 9.6], look: [0.1, 1.9, -1.0], label: 'aisle montage 32in, counter #8'},
   anchorWord: 'Thirty-two', counter: 8, tvInches: 32, tvHolder: 'hank',
   note: 'montage match cut mid-walk, stops for the size call'},
  {id: 'b09b', zone: 3, start: 29.25, end: 30.35, kind: 'dialog', speaker: 'hank', partner: 'clerk',
   text: 'Forty-three.', lineStart: 29.5, lineEnd: 30.35,
   stop: {hank: [-0.75, 0, 0.3], clerk: [1.15, 0, -0.9]},
   gaze: {hank: 'clerk', clerk: 'hank'}, expr: {hank: 'proud', clerk: 'deadpan'},
   pose: {hank: 'holdTv', clerk: 'scan'},
   shot: {framing: 'medium', pos: [0.2, 2.5, 8.6], look: [0.2, 1.9, -0.7], label: 'aisle 43in, counter #19'},
   anchorWord: 'Forty-three', counter: 19, tvInches: 43, tvHolder: 'hank',
   note: 'size + counter climb, Maya tireder'},
  {id: 'b09c', zone: 3, start: 30.35, end: 31.45, kind: 'dialog', speaker: 'hank', partner: 'clerk',
   text: 'Fifty-five.', lineStart: 30.6, lineEnd: 31.45,
   stop: {hank: [-0.6, 0, 0.3], clerk: [1.15, 0, -0.9]},
   gaze: {hank: 'clerk', clerk: 'hank'}, expr: {hank: 'grinClosed', clerk: 'zombie'},
   pose: {hank: 'holdTv', clerk: 'scan'},
   shot: {framing: 'medium', pos: [0.3, 2.5, 8.2], look: [0.3, 1.9, -0.7], label: 'aisle 55in, counter #31'},
   anchorWord: 'Fifty-five', counter: 31, tvInches: 55, tvHolder: 'hank',
   note: 'box dwarfs Dan more each cut'},
  {id: 'b09d', zone: 3, start: 31.45, end: 32.7, kind: 'dialog', speaker: 'hank', partner: 'clerk',
   text: 'Sixty-five inches.', lineStart: 31.7, lineEnd: 32.7,
   stop: {hank: [-0.5, 0, 0.3], clerk: [1.15, 0, -0.9]},
   gaze: {hank: 'priceWall', clerk: 'hank'}, expr: {hank: 'laugh', clerk: 'defeated'},
   pose: {hank: 'holdTv', clerk: 'facepalm'},
   shot: {framing: 'medium', pos: [0.35, 2.6, 8.6], look: [0.35, 1.95, -0.8], label: 'aisle 65in SALE $299, counter #40'},
   anchorWord: 'Sixty-five', counter: 40, tvInches: 65, tvHolder: 'hank',
   note: 'highlight size; Maya facepalm reaction'},
  {id: 'b10a', zone: 3, start: 32.7, end: 34.15, kind: 'dialog', speaker: 'clerk', partner: 'hank',
   text: 'Seventy-five.', lineStart: 33.13, lineEnd: 34.15,
   stop: {hank: [-0.45, 0, 0.3], clerk: [1.15, 0, -0.9], manager: [2.9, 0, -1.9]},
   enterFrom: {manager: [4.8, 0, -2.6]},
   gaze: {clerk: 'hank', hank: 'clerk', manager: 'hank'},
   expr: {clerk: 'zombie', hank: 'proud', manager: 'determined'},
   pose: {clerk: 'scan', hank: 'holdTv', manager: 'idle'},
   shot: {framing: 'wide', pos: [0.4, 2.8, 10.2], look: [0.4, 2.0, -0.9], label: 'aisle 75in, counter #44, queue'},
   anchorWord: 'Seventy-five', counter: 44, tvInches: 75, tvHolder: 'hank',
   note: 'Maya calls sizes now, exhausted'},
  {id: 'b10b', zone: 3, start: 34.15, end: 37.02, kind: 'dialog', speaker: 'clerk', partner: 'hank',
   text: 'Eighty-five. Our manager tried to stop you.',
   lineStart: 34.4, lineEnd: 37.02,
   stop: {hank: [-0.4, 0, 0.3], clerk: [1.15, 0, -0.9], manager: [2.9, 0, -1.9]},
   gaze: {clerk: 'manager', hank: 'manager', manager: 'hank'},
   expr: {clerk: 'zombie', hank: 'patient', manager: 'determined'},
   pose: {clerk: 'point', hank: 'holdTv', manager: 'handsUp'},
   shot: {framing: 'wide', pos: [0.6, 2.9, 11.0], look: [0.5, 2.0, -0.8], label: 'widest aisle 85in #46, manager steps in, stopping hand'},
   anchorWord: 'manager', counter: 46, tvInches: 85, tvHolder: 'hank',
   note: 'manager enters during lead-in, stopped before anchor'},
  // ---- ZONE 4: manager reads sign, present payoff, callback ----
  {id: 'b11', zone: 4, start: 37.02, end: 39.85, kind: 'dialog', speaker: 'hank', partner: 'clerk',
   text: 'He read your sign, then quietly walked away.',
   lineStart: 37.4, lineEnd: 39.85, cutAtStart: true,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER, manager: MGR_COUNTER},
   enterFrom: {hank: [-1.7, 0, 0.7], manager: [3.6, 0, -2.2]},
   exitTo: {manager: [5.2, 0, -2.6]},
   gaze: {hank: 'banner', clerk: 'manager', manager: 'banner'},
   expr: {hank: 'deadpan', clerk: 'shrugSmile', manager: 'surrender'},
   pose: {hank: 'point', clerk: 'idle', manager: 'readPolicy'},
   shot: {framing: 'medium', pos: [0.4, 2.9, 8.4], look: [0.3, 2.5, -1.1], label: 'counter banner insert, manager reads then walks away'},
   anchorWord: 'quietly', counter: 46, tvInches: 85, tvHolder: 'hank',
   note: 'manager lowers hand, exits after line; sign dwell'},
  {id: 'b12', zone: 4, start: 39.85, end: 43.98, kind: 'dialog', speaker: 'clerk', partner: 'hank',
   text: 'Today makes forty-seven returns. Refund: two ninety-nine.',
   lineStart: 40.23, lineEnd: 43.98,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER},
   gaze: {clerk: 'receipt', hank: 'receipt'}, expr: {clerk: 'defeated', hank: 'patient'},
   pose: {clerk: 'receipt', hank: 'idle'},
   shot: {framing: 'insert', pos: [-0.45, 2.2, 5.4], look: [0.05, 1.75, -0.85], label: 'insert RETURN #47 stamp + register REFUND $299.00'},
   anchorWord: 'forty-seven', counter: 47, tvInches: 85, tvHolder: 'hank',
   note: 'receipt prints; ~0.95s pre-payoff hush after line'},
  {id: 'b13', zone: 4, start: 43.98, end: 47.521, kind: 'dialog', speaker: 'hank', partner: 'clerk',
   text: "Then I'll take the biggest TV in the store.",
   lineStart: 44.93, lineEnd: 47.521,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER},
   gaze: {hank: 'priceWall', clerk: 'hank'}, expr: {hank: 'determined', clerk: 'gasp'},
   pose: {hank: 'point', clerk: 'idle'},
   shot: {framing: 'medium', pos: [0.2, 2.7, 8.2], look: [0.5, 2.1, -1.0], label: 'push toward biggest TV wall, price not yet readable'},
   anchorWord: 'biggest', counter: 47, tvInches: 85, tvHolder: 'hank',
   note: 'Dan points at 98in wall TV on biggest'},
  {id: 'b14', zone: 4, start: 47.521, end: 51.22, kind: 'dialog', speaker: 'clerk', partner: 'hank',
   text: 'The ninety-eight-inch? It finally dropped to two ninety-nine.',
   lineStart: 47.9, lineEnd: 51.22,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER},
   gaze: {clerk: 'priceWall', hank: 'priceWall'}, expr: {clerk: 'pointShock', hank: 'smug'},
   pose: {clerk: 'point', hank: 'idle'},
   shot: {framing: 'medium', pos: [0.5, 2.8, 8.6], look: [0.7, 2.3, -1.2], label: '98in label + SALE $299 tag readable, dwell>=1s'},
   anchorWord: 'ninety-eight-inch', counter: 47, tvInches: 98, tvHolder: 'hank',
   note: 'payoff reveal: biggest TV finally $299'},
  {id: 'b15', zone: 4, start: 51.22, end: 54.7, kind: 'dialog', speaker: 'hank', partner: 'clerk',
   text: 'Perfect. My first TV just bought my last one.',
   lineStart: 51.6, lineEnd: 54.7,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER},
   gaze: {hank: 'receipt', clerk: 'hank'}, expr: {hank: 'laugh', clerk: 'laugh'},
   pose: {hank: 'present', clerk: 'receipt'},
   shot: {framing: 'medium', pos: [-0.2, 2.4, 7.4], look: [-0.1, 1.85, -0.7], label: 'two-shot receipt $299 + 98in box, burst'},
   anchorWord: 'first', counter: 47, tvInches: 98, tvHolder: 'hank',
   note: 'payoff burst at Perfect; first TV bought the last'},
  {id: 'b16', zone: 4, start: 54.7, end: 57.02, kind: 'dialog', speaker: 'clerk', partner: 'hank',
   text: 'No questions. No deadline.', lineStart: 55.08, lineEnd: 57.02,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER},
   gaze: {clerk: 'banner', hank: 'clerk'}, expr: {clerk: 'shrugSmile', hank: 'patient'},
   pose: {clerk: 'point', hank: 'idle'},
   shot: {framing: 'medium', pos: [-0.3, 2.9, 7.6], look: [-0.2, 2.6, -1.2], label: 'banner framing, Maya quotes policy'},
   anchorWord: 'deadline', counter: 47, tvInches: 98, tvHolder: 'hank',
   note: 'callback setup: Maya thumbs at sign'},
  {id: 'b17', zone: 4, start: 57.02, end: 60.0, kind: 'dialog', speaker: 'hank', partner: 'clerk',
   text: 'Ever. See you next Friday, Maya.', lineStart: 57.4, lineEnd: 59.257,
   stop: {hank: HANK_COUNTER, clerk: CLERK_COUNTER},
   exitTo: {hank: [-3.4, 0, 1.6]},
   gaze: {hank: 'clerk', clerk: 'hank'}, expr: {hank: 'grinClosed', clerk: 'defeated'},
   pose: {hank: 'wave', clerk: 'idle'},
   shot: {framing: 'cu', pos: [-1.9, 2.35, 6.4], look: [-0.45, 1.85, -0.5], label: 'hook composition echo, Dan waves, walks out still moving'},
   anchorWord: 'Ever', counter: 47, tvInches: 98, tvHolder: 'hank',
   note: 'loop echo: same counter/receipt, far bigger TV'},
];
export const CUT_FRAMES = BEATS.filter((b) => b.cutAtStart).map((b) => Math.round(b.start * TVRET_FPS));
export const PAYOFF_FRAME = Math.round(51.6 * TVRET_FPS); // "Perfect." payoff burst
export const beatAt = (t: number): Beat =>
  BEATS.find((b) => t >= b.start && t < b.end) ?? BEATS[BEATS.length - 1];
const lineWindow = (b: Beat): [number, number] =>
  [b.lineStart ?? b.start + 0.25, b.lineEnd ?? b.end - 0.35];

/* ---- word timings derived from the beat line (placeholder grid;
 * audio child replaces with whisper timings via timeline.json) ---- */
export type WordTiming = {word: string; start: number; end: number; speaker: Who; beatId: string};
export const WORDS: WordTiming[] = BEATS.flatMap((b) => {
  if (!b.text || !b.speaker) return [];
  const [ls, le] = lineWindow(b);
  const words = b.text.split(/\s+/);
  const weights = words.map((w) => 0.6 + w.replace(/[^A-Za-z0-9]/g, '').length * 0.16
    + (w.includes('...') ? 0.9 : 0));
  const total = weights.reduce((a, x) => a + x, 0);
  let t = ls;
  return words.map((word, i) => {
    const dur = (le - ls) * (weights[i] / total);
    const w = {word, start: t, end: t + dur * 0.82, speaker: b.speaker!, beatId: b.id};
    t += dur;
    return w;
  });
});
export const anchorTime = (b: Beat): number => {
  if (!b.anchorWord) return lineWindow(b)[0];
  const w = WORDS.find((x) => x.beatId === b.id
    && x.word.replace(/[^A-Za-z-]/g, '').toLowerCase() === b.anchorWord!.toLowerCase());
  return w ? w.start : lineWindow(b)[0];
};
export const CAPTION_ANCHOR_PX: [number, number] = [540, 1120]; // fixed centre, variance 0

/** VO envelope per speaker, one value per frame 0..1. Filled by the
 *  audio child from the real VO stem; empty = word-timing fallback. */
export const VO_ENVELOPE: Partial<Record<Who, number[]>> = {};
const speakingWord = (who: Who, t: number): WordTiming | undefined =>
  WORDS.find((w) => w.speaker === who && t >= w.start && t <= w.end);
/** Mouth flap 0..1. Envelope first; fallback flaps inside word
 *  windows and closes in gaps >0.2 s. Always >=0.3 while a word is
 *  active so the flap is VISIBLE on 100% of speaking frames (the
 *  renderer also lets flap override every expression mouth). */
export function mouthAt(who: Who, frame: number): number {
  const env = VO_ENVELOPE[who];
  if (env && env.length >= TVRET_FRAMES) {
    const v = env[Math.max(0, Math.min(TVRET_FRAMES - 1, frame))] ?? 0;
    return v < 0.06 ? 0 : Math.min(1, 0.3 + v * 0.85);
  }
  const t = frame / TVRET_FPS;
  const w = speakingWord(who, t);
  if (!w) return 0;
  const phase = who === 'hank' ? 0 : who === 'clerk' ? 2.2 : 4.1;
  return Math.round((0.38 + 0.62 * Math.abs(Math.sin(frame * 0.62 + phase))) * 5) / 5;
}
export const isSpeaking = (who: Who, frame: number): boolean =>
  !!speakingWord(who, frame / TVRET_FPS);

/* ================= character state derived from beats ============= */
export type CharState = {
  who: Who; pos: Vec3; height: number; turn: number; expr: Expr;
  pupil: {x: number; y: number}; // -1..1, aimed at gaze target
  gazeTarget: GazeTarget; gazePoint: Vec3;
  mouth: number; speaking: boolean;
  bob: number; squash: number; lean: number; crouch: number;
  walkAmt: number; walkPhase: number; runAmt: number;
  armL: Arm; armR: Arm; pose: Pose; prop: 'none' | 'policy' | 'receipt' | 'scanner';
  azimuthDeg: number; rotY: number; residualYawDeg: number;
  blur: number; alpha: number; flat: number; speed: number; // units/sec
};
export type FrameState = {
  frame: number; zone: ZoneId; cut: boolean; beat: Beat; framing: Framing;
  camPos: Vec3; camLook: Vec3;
  chars: Record<Who, CharState | null>;
  focus: {target: Who; amount: number; actionFrame: number; dioptri: number; spread: number};
  shadow: {lightDir: Vec3; shadowDir: Vec3; source: string};
  caption: {word: string; speaker: Who; anchor: [number, number]; wordAge: number} | null;
  counter: number; tvInches: number; tvHolder: Who | null; prop2d: boolean;
  fx: {bannerGlow: number; counterGlow: number; burst: number; burstAge: number; receiptGrow: number};
};

/** Stop position of a character in a beat (carry forward last stop). */
function stopOf(who: Who, beatIdx: number): Vec3 | null {
  for (let i = beatIdx; i >= 0; i--) {
    const s = BEATS[i].stop[who];
    if (s) return s;
  }
  return null;
}
const presentIn = (who: Who, beatIdx: number): boolean => {
  // manager only exists from his entrance beat on
  if (who === 'manager') {
    const first = BEATS.findIndex((b) => b.stop.manager);
    const last = BEATS.map((b, i) => (b.stop.manager ? i : -1)).filter((i) => i >= 0).pop() ?? -1;
    return beatIdx >= first && beatIdx <= last;
  }
  return true;
};
/** Position: travel during [beat.start, lineStart] from previous stop
 *  to this stop (smootherstep, zero end velocity), then EXACTLY the
 *  stop for the rest of the beat. Dialog velocity is therefore 0 by
 *  construction. Cut beats keep end velocity (match-on-action):
 *  travel window starts before the cut visually via walkAmt. */
function posAt(who: Who, beatIdx: number, t: number): {pos: Vec3; speed: number; walkAmt: number} {
  const beat = BEATS[beatIdx];
  const stop = stopOf(who, beatIdx);
  if (!stop) return {pos: [0, 0, -9], speed: 0, walkAmt: 0};
  const prev = beat.enterFrom?.[who] ?? (beatIdx > 0 ? stopOf(who, beatIdx - 1) : stop);
  const [ls] = lineWindow(beat);
  const travelEnd = Math.max(beat.start + 0.01, ls - 0.12); // settled before the line
  if (!prev || (prev[0] === stop[0] && prev[2] === stop[2]) || t >= travelEnd) {
    const exit = beat.exitTo?.[who];
    if (exit && t > lineWindow(beat)[1]) {
      const u = seg(t, lineWindow(beat)[1], beat.end + 0.4);
      return {pos: [lerp(stop[0], exit[0], u), 0, lerp(stop[2], exit[2], u)], speed: 1.1, walkAmt: 0.8};
    }
    return {pos: stop, speed: 0, walkAmt: 0};
  }
  const u = seg(t, beat.start, travelEnd);
  const e = beat.cutAtStart ? 0.35 * u + 0.65 * smoother(u) : smoother(u);
  const pos: Vec3 = [lerp(prev[0], stop[0], e), 0, lerp(prev[2], stop[2], e)];
  const dist = Math.hypot(stop[0] - prev[0], stop[2] - prev[2]);
  const speed = dist * (beat.cutAtStart ? 0.35 : 1.6 * u * (1 - u) * 2.2) / Math.max(travelEnd - beat.start, 0.01);
  return {pos, speed, walkAmt: Math.min(1, speed * 0.9)};
}
const headOf = (who: Who, pos: Vec3): Vec3 => [pos[0], HEIGHT[who] * 0.86, pos[2]];
function gazePointOf(target: GazeTarget, beatIdx: number, t: number): Vec3 {
  if ((WHOS as string[]).includes(target)) {
    const who = target as Who;
    return headOf(who, posAt(who, beatIdx, t).pos);
  }
  return ANCHORS[target as AnchorId];
}

/* Arm poses per beat pose; pointing arm side is chosen by the gaze
 * target direction (audit fix: never point left at a right target). */
function armsFor(pose: Pose, pointSide: 'L' | 'R', frame: number, who: Who): {armL: Arm; armR: Arm} {
  const DOWN = arm(0.32, -0.42, 0.12);
  const DOWN_R = arm(0.32, -0.42, -0.12);
  const wob = Math.sin(frame * 0.32 + (who === 'hank' ? 0 : 2)) * 0.06;
  switch (pose) {
    case 'holdTv': return {armL: arm(1.28, -0.85 + wob, 0.3, 0.2, 1), armR: arm(1.28, -0.85 - wob, -0.3, 0.2, 1)};
    case 'present': return {armL: arm(1.5, -0.42, 0.45, 1), armR: arm(1.5, -0.42, -0.45, 1)};
    case 'shrug': return {armL: arm(1.35, -0.5 + wob, 0.4, 0.95), armR: arm(1.35, -0.5 - wob, -0.4, 0.95)};
    case 'handsUp': return {armL: arm(2.5, -0.55 + wob, 0.35, 1), armR: arm(2.5, -0.55 - wob, -0.35, 1)};
    case 'point': {
      const p = arm(1.62, -0.3 + wob, 0.12, 0.15);
      return pointSide === 'L' ? {armL: p, armR: DOWN_R} : {armL: DOWN, armR: p};
    }
    case 'readPolicy': return {armL: arm(0.72, -1.45, 0.3, 0.4, 1), armR: arm(0.72, -1.45, -0.3, 0.4, 1)};
    case 'scan': return {armL: DOWN, armR: arm(1.05, -1.1 + wob, -0.2, 0.3, 1)};
    case 'receipt': return {armL: arm(1.15, -0.7, 0.4, 0.8), armR: arm(1.3, -0.85 + wob, -0.3, 0.3, 1)};
    case 'armsCross': return {armL: arm(0.55, -2.1, 0.35, 0.2), armR: arm(0.55, -2.1, -0.35, 0.2)};
    case 'facepalm': return {armL: DOWN, armR: arm(0.5, -2.55, -0.4, 0.5)};
    case 'wave': return {armL: DOWN, armR: arm(2.32 + 0.3 * Math.sin(frame * 0.55),
      -0.62 + 0.42 * Math.sin(frame * 0.55 - 0.95), 0.38 * Math.sin(frame * 0.55 - 1.9), 1)};
    default: return {armL: DOWN, armR: DOWN_R};
  }
}
export const isBlinking = (frame: number, offset: number) => {
  const cycle = [83, 97, 71, 113, 89]; let t = frame + offset, i = 0;
  while (t >= cycle[i % cycle.length]) { t -= cycle[i % cycle.length]; i++; }
  return t < 4;
};

function charAt(who: Who, beatIdx: number, t: number, frame: number, camPos: Vec3): CharState | null {
  if (!presentIn(who, beatIdx)) return null;
  const beat = BEATS[beatIdx];
  const {pos, speed, walkAmt} = posAt(who, beatIdx, t);
  const gazeTarget: GazeTarget = beat.gaze[who] ?? beat.partner ?? 'banner';
  const gazePoint = gazePointOf(gazeTarget, beatIdx, t);
  const head = headOf(who, pos);
  const dx = gazePoint[0] - head[0], dy = gazePoint[1] - head[1];
  // pupil + turn aimed at the declared target (arrives with the beat,
  // held through the anchor word; small saccade life on top)
  const pupil = {
    x: Math.max(-1, Math.min(1, dx / 1.6)) + 0.05 * Math.sin(frame * 0.23 + dx),
    y: Math.max(-1, Math.min(1, -dy / 1.8)),
  };
  const turn = Math.max(-0.85, Math.min(0.85, dx * 0.42));
  const pose: Pose = speed > 0.25 ? 'walk' : (beat.pose[who] ?? 'idle');
  const pointSide: 'L' | 'R' = dx >= 0 ? 'R' : 'L';
  let {armL, armR} = armsFor(pose === 'walk' ? 'idle' : pose, pointSide, frame, who);
  const phase0 = who === 'hank' ? 0 : who === 'clerk' ? 2.2 : 4.1;
  const walkPhase = t * (1.6 + walkAmt) + phase0;
  // idle life: elbow + wrist always breathe with lag (no dead joints)
  const idle = (a: Arm, s: number): Arm => ({
    ...a,
    shoulder: a.shoulder + 0.022 * Math.sin(frame * 0.09 + phase0 + s),
    elbow: a.elbow + 0.055 * Math.sin(frame * 0.11 + phase0 + s - 0.7),
    wrist: a.wrist + 0.15 * Math.sin(frame * 0.11 + phase0 + s - 1.5),
  });
  armL = idle(armL, 0); armR = idle(armR, 1.3);
  if (walkAmt > 0.03) { // walk swing: shoulder drives, elbow pumps, wrist trails
    const ph = walkPhase * Math.PI * 2;
    const swing = (a: Arm, s: number): Arm => a.grip > 0.5 ? a : ({
      ...a,
      shoulder: lerp(a.shoulder, 0.25 + 0.42 * Math.sin(ph + s), walkAmt),
      elbow: lerp(a.elbow, -0.95 + 0.38 * Math.sin(ph + s - 1.0), walkAmt),
      wrist: lerp(a.wrist, 0.3 * Math.sin(ph + s - 1.9), walkAmt),
    });
    armL = swing(armL, Math.PI); armR = swing(armR, 0);
  }
  const speaking = isSpeaking(who, frame);
  const bob = Math.abs(Math.sin(walkPhase * Math.PI)) * 0.05 * walkAmt;
  const az = (Math.atan2(camPos[0] - pos[0], camPos[2] - pos[2]) * 180) / Math.PI;
  const rotY = Math.max(-0.38, Math.min(0.38, (az * 0.72 * Math.PI) / 180));
  return {
    who, pos, height: HEIGHT[who], turn,
    expr: beat.expr[who] ?? 'softSmile', pupil, gazeTarget, gazePoint,
    mouth: mouthAt(who, frame), speaking,
    bob, squash: 1 - 0.05 * Math.abs(Math.cos(walkPhase * Math.PI)) * walkAmt,
    lean: Math.sin(frame * 0.05 + phase0) * 0.012, crouch: 0,
    walkAmt, walkPhase, runAmt: 0, armL, armR, pose,
    prop: pose === 'readPolicy' ? 'policy' : pose === 'receipt' ? 'receipt'
      : pose === 'scan' ? 'scanner' : 'none',
    azimuthDeg: az, rotY, residualYawDeg: Math.abs(az * 0.28),
    blur: 0, alpha: 1, flat: 0, speed,
  };
}

/* ================= camera derived from beat shots =================
 * Keys: arrive at beat.shot by anchorTime-0.15, hold to beat.end,
 * travel to next shot. Highlight therefore never arrives late and
 * dwells >=0.8 s (gate-checked). Cut beats: camera snaps with the
 * zone cut while the subject is mid-move (match-on-action). */
type CamKey = {t: number; pos: Vec3; look: Vec3; framing: Framing; beatId: string};
const CAM_KEYS: CamKey[] = (() => {
  const keys: CamKey[] = [];
  const arriveOf = (b: Beat) => b.cutAtStart ? b.start
    : Math.max(b.start - 0.6, anchorTime(b) - 0.15);
  BEATS.forEach((b, i) => {
    // travel during the pause / early line (every shot keeps both
    // characters in frame, gate-checked), arrive by anchorWord-0.15,
    // dwell >=0.85s past the anchor before travelling on
    const arrive = arriveOf(b);
    if (i === 0) keys.push({t: 0, pos: b.shot.pos, look: b.shot.look, framing: b.shot.framing, beatId: b.id});
    keys.push({t: arrive, pos: b.shot.pos, look: b.shot.look, framing: b.shot.framing, beatId: b.id});
    const next = BEATS[i + 1];
    const holdCap = next ? arriveOf(next) - 0.05 : 60;
    keys.push({t: Math.min(holdCap, Math.max(lineWindow(b)[1], anchorTime(b) + 0.85)), pos: b.shot.pos, look: b.shot.look, framing: b.shot.framing, beatId: b.id});
  });
  return keys;
})();
function camAt(t: number): {pos: Vec3; look: Vec3; framing: Framing} {
  let i = 0;
  while (i < CAM_KEYS.length - 2 && t >= CAM_KEYS[i + 1].t) i++;
  const k1 = CAM_KEYS[i], k2 = CAM_KEYS[Math.min(i + 1, CAM_KEYS.length - 1)];
  const beat = BEATS.find((b) => b.id === k2.beatId);
  if (beat?.cutAtStart && t < beat.start) {
    // hold previous shot until the cut frame, then snap (match-on-action)
    return {pos: k1.pos, look: k1.look, framing: k1.framing};
  }
  const u = seg(t, k1.t, Math.max(k2.t, k1.t + 0.001));
  const e = smoother(u);
  const mix = (a: Vec3, b: Vec3): Vec3 => [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)];
  return {pos: mix(k1.pos, k2.pos), look: mix(k1.look, k2.look),
    framing: e < 0.5 ? k1.framing : k2.framing};
}

/* ================= focus: pull ONLY on depth difference =========== */
export const FOCUS_PULL_FRAMES = 16;
export const FOCUS_ARRIVE_BEFORE = 2;
export const FOCUS_DEPTH_EPS = 0.012; // dioptri; below = equal depth, all sharp
const depthOf = (c: CharState, camPos: Vec3) =>
  Math.hypot(c.pos[0] - camPos[0], c.pos[1] + c.height * 0.6 - camPos[1], c.pos[2] - camPos[2]);

const norm2 = (x: number, z: number): Vec3 => { const l = Math.hypot(x, z); return [x / l, 0, z / l]; };
const SHADOWS: Record<ZoneId, {lightDir: Vec3; shadowDir: Vec3; source: string}> =
  ([1, 2, 3, 4] as ZoneId[]).reduce((acc, zone) => {
    const [kx, , kz] = LIGHTING[zone].keyPos;
    acc[zone] = {lightDir: norm2(kx, kz), shadowDir: norm2(-kx, -kz), source: LIGHTING[zone].source};
    return acc;
  }, {} as Record<ZoneId, {lightDir: Vec3; shadowDir: Vec3; source: string}>);

/** Project a world point to screen % (pinhole, FOV 46). */
export function project(p: Vec3, camPos: Vec3, camLook: Vec3): [number, number] {
  const fwd = [camLook[0] - camPos[0], camLook[1] - camPos[1], camLook[2] - camPos[2]];
  const fl = Math.hypot(...fwd); const f3 = fwd.map((v) => v / fl);
  const right = [-f3[2], 0, f3[0]];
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
  const realF = Math.max(0, Math.min(TVRET_FRAMES - 1, frame));
  const t = realF / TVRET_FPS;
  const beat = beatAt(t);
  const beatIdx = BEATS.indexOf(beat);
  const cam = camAt(t);
  const chars: Record<Who, CharState | null> = {
    hank: charAt('hank', beatIdx, t, realF, cam.pos),
    clerk: charAt('clerk', beatIdx, t, realF, cam.pos),
    manager: charAt('manager', beatIdx, t, realF, cam.pos),
  };
  // focus follows the speaker; pull only if depth spread is real
  const target: Who = beat.speaker ?? 'hank';
  const visible = WHOS.map((w) => chars[w]).filter((c): c is CharState => !!c);
  const dioptries = visible.map((c) => 1 / Math.max(depthOf(c, cam.pos), 0.5));
  const spread = dioptries.length > 1 ? Math.max(...dioptries) - Math.min(...dioptries) : 0;
  const amount = spread < FOCUS_DEPTH_EPS ? 0 : 1;
  const tc = chars[target];
  const dioptri = tc ? 1 / Math.max(depthOf(tc, cam.pos), 0.5) : 0.15;
  for (const c of visible) {
    const err = Math.abs(1 / Math.max(depthOf(c, cam.pos), 0.5) - dioptri);
    c.blur = amount * Math.min(0.8, err * 14);
  }
  // caption: 1 word, fixed centre, hold through the pause
  let caption: FrameState['caption'] = null;
  for (let i = 0; i < WORDS.length; i++) {
    const w = WORDS[i];
    const hide = i + 1 < WORDS.length ? WORDS[i + 1].start : 59.9;
    if (t >= w.start && t < hide) {
      caption = {word: w.word, speaker: w.speaker,
        wordAge: realF - Math.round(w.start * TVRET_FPS),
        anchor: [CAPTION_ANCHOR_PX[0] / 1080 * 100, CAPTION_ANCHOR_PX[1] / 1920 * 100]};
    }
  }
  return {
    frame: realF, zone: beat.zone, cut: CUT_FRAMES.includes(realF), beat,
    framing: cam.framing, camPos: cam.pos, camLook: cam.look, chars,
    focus: {target, amount, actionFrame: Math.round(anchorTime(beat) * TVRET_FPS), dioptri, spread},
    shadow: SHADOWS[beat.zone], caption, prop2d: true,
    counter: beat.counter, tvInches: beat.tvInches, tvHolder: beat.tvHolder ?? null,
    fx: {
      bannerGlow: beat.gaze.hank === 'banner' || beat.gaze.manager === 'banner'
        ? ease(t, anchorTime(beat) - 0.3, anchorTime(beat) + 0.2) : 0.25,
      counterGlow: beat.gaze.clerk === 'counterSign'
        ? ease(t, anchorTime(beat) - 0.3, anchorTime(beat) + 0.2) : 0.25,
      burst: seg(realF, PAYOFF_FRAME, PAYOFF_FRAME + 120),
      burstAge: realF - PAYOFF_FRAME,
      receiptGrow: ease(t, 41.2, 43.8),
    },
  };
}

/* ================= particles (seeded fields, scene + gate) ======== */
export type ParticleKind = 'dust' | 'bokeh' | 'sparkle' | 'burst' | 'confetti';
export type BParticle = {
  x: number; y: number; z: number; size: number; alpha: number;
  speed: number; phase: number; vx: number; vy: number; vz: number;
};
export type BLayer = {
  name: string; zone: ZoneId; kind: ParticleKind; particles: BParticle[];
  boxY: [number, number];
};
const makeLayer = (
  name: string, zone: ZoneId, kind: ParticleKind, n: number, seed: number,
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
  return {name, zone, kind, particles, boxY: box.y};
};
/** Per-zone living layers at the v4 floor spirit: light dust in the
 *  ceiling-panel shafts, floor sparkle, FG bokeh, payoff burst. */
export const PARTICLE_LAYERS: BLayer[] = [
  makeLayer('z1-dust', 1, 'dust', 650, 1101, {x: [-8, 8], y: [0.2, 6], z: [-3, 4]}, [0.025, 0.06], [0.3, 0.8]),
  makeLayer('z1-bokeh', 1, 'bokeh', 120, 1303, {x: [-7, 7], y: [0, 6], z: [3.5, 8]}, [0.22, 0.46], [0.1, 0.24]),
  makeLayer('z1-sparkle', 1, 'sparkle', 300, 1404, {x: [-7, 7], y: [0.03, 0.09], z: [-3, 4]}, [0.025, 0.055], [0.25, 0.7]),
  makeLayer('z2-dust', 2, 'dust', 650, 2101, {x: [-8, 8], y: [0.2, 6], z: [-3, 4]}, [0.025, 0.06], [0.3, 0.85]),
  makeLayer('z2-bokeh', 2, 'bokeh', 120, 2303, {x: [-7, 7], y: [0, 6], z: [3.5, 8]}, [0.22, 0.46], [0.1, 0.24]),
  makeLayer('z2-sparkle', 2, 'sparkle', 300, 2404, {x: [-7, 7], y: [0.03, 0.09], z: [-3, 4]}, [0.025, 0.055], [0.25, 0.7]),
  makeLayer('z3-dust', 3, 'dust', 700, 3101, {x: [-8, 8], y: [0.2, 6], z: [-3, 4]}, [0.025, 0.06], [0.35, 0.9]),
  makeLayer('z3-bokeh', 3, 'bokeh', 120, 3303, {x: [-7, 7], y: [0, 6], z: [3.5, 8]}, [0.22, 0.46], [0.1, 0.26]),
  makeLayer('z3-sparkle', 3, 'sparkle', 320, 3404, {x: [-7, 7], y: [0.03, 0.09], z: [-3, 4]}, [0.03, 0.07], [0.4, 1]),
  makeLayer('z4-dust', 4, 'dust', 650, 4101, {x: [-8, 8], y: [0.2, 6], z: [-3, 4]}, [0.025, 0.065], [0.35, 0.95]),
  makeLayer('z4-bokeh', 4, 'bokeh', 120, 4303, {x: [-7, 7], y: [0, 6], z: [3.5, 8]}, [0.22, 0.46], [0.1, 0.26]),
  makeLayer('z4-sparkle', 4, 'sparkle', 300, 4404, {x: [-7, 7], y: [0.03, 0.09], z: [-3, 4]}, [0.03, 0.07], [0.4, 1]),
  makeLayer('payoff-burst', 4, 'burst', 520, 4505, {x: [0, 0], y: [0, 0], z: [0, 0]}, [0.035, 0.09], [0.55, 1]),
  makeLayer('payoff-confetti', 4, 'confetti', 240, 4606, {x: [0, 0], y: [0, 0], z: [0, 0]}, [0.05, 0.1], [0.6, 1]),
];
export const BURST_ORIGIN: Vec3 = [0.55, 2.0, -0.9]; // receipt printer
export const BURST_START = PAYOFF_FRAME;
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
    default: { // dust / bokeh: slow float in the light, never frozen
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
  const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(frame * 0.22 + p.phase * 3), 2);
  return p.alpha * tw;
};
