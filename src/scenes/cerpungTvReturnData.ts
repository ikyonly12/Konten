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
// Audio sync (overnight audit 2026-12-21): WORDS = caption-words.json
// verbatim (135 words, whisper + VO-envelope refined) and VO_ENVELOPE
// is filled from the real VO stem; both injected by
// episodes/cerpung-tv-return/sync_scene_data.py between markers.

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
   text: 'Same TV. Well, same receipt: two hundred ninety-nine.', lineStart: 7.0, lineEnd: 10.11,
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
   text: "For exactly two hundred ninety-nine. I returned last week's,",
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
   text: 'Today makes forty-seven returns. Refund: two hundred ninety-nine.',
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
   text: 'The ninety-eight-inch? It finally dropped to two hundred ninety-nine.',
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

/* ---- word timings: caption-words.json verbatim (135 words,
 * faster-whisper small.en on the VO stem, degenerate spans refined
 * against the VO envelope; injected by sync_scene_data.py -- do not
 * hand-edit between the markers). Previously derived proportionally
 * from beat text, which dropped "hundred" x4 = 131/135 shown. ---- */
export type WordTiming = {word: string; start: number; end: number; speaker: Who; beatId: string};
export const WORDS: WordTiming[] = [
// __WORDS_START__
  {word: "Morning,", start: 0.150, end: 0.480, speaker: 'hank', beatId: 'b01'}, {word: "Maya.", start: 0.480, end: 0.860, speaker: 'hank', beatId: 'b01'}, {word: "I'm", start: 1.040, end: 1.400, speaker: 'hank', beatId: 'b01'},
  {word: "returning", start: 1.400, end: 1.700, speaker: 'hank', beatId: 'b01'}, {word: "this", start: 1.700, end: 1.960, speaker: 'hank', beatId: 'b01'}, {word: "TV", start: 1.960, end: 2.320, speaker: 'hank', beatId: 'b01'},
  {word: "for", start: 2.320, end: 2.600, speaker: 'hank', beatId: 'b01'}, {word: "the", start: 2.600, end: 2.840, speaker: 'hank', beatId: 'b01'}, {word: "forty-seventh", start: 2.840, end: 3.720, speaker: 'hank', beatId: 'b01'},
  {word: "time.", start: 3.720, end: 4.100, speaker: 'hank', beatId: 'b01'}, {word: "Dan,", start: 4.430, end: 4.720, speaker: 'clerk', beatId: 'b02'}, {word: "that", start: 4.720, end: 4.980, speaker: 'clerk', beatId: 'b02'},
  {word: "screen", start: 4.980, end: 5.240, speaker: 'clerk', beatId: 'b02'}, {word: "is", start: 5.240, end: 5.520, speaker: 'clerk', beatId: 'b02'}, {word: "bigger", start: 5.520, end: 5.840, speaker: 'clerk', beatId: 'b02'},
  {word: "than", start: 5.840, end: 6.060, speaker: 'clerk', beatId: 'b02'}, {word: "my", start: 6.060, end: 6.240, speaker: 'clerk', beatId: 'b02'}, {word: "car.", start: 6.240, end: 6.680, speaker: 'clerk', beatId: 'b02'},
  {word: "Same", start: 6.950, end: 7.260, speaker: 'hank', beatId: 'b03'}, {word: "TV.", start: 7.260, end: 7.720, speaker: 'hank', beatId: 'b03'}, {word: "Well,", start: 7.720, end: 8.160, speaker: 'hank', beatId: 'b03'},
  {word: "same", start: 8.160, end: 8.360, speaker: 'hank', beatId: 'b03'}, {word: "receipt:", start: 8.720, end: 9.040, speaker: 'hank', beatId: 'b03'}, {word: "two", start: 9.040, end: 9.393, speaker: 'hank', beatId: 'b03'},
  {word: "hundred", start: 9.393, end: 9.747, speaker: 'hank', beatId: 'b03'}, {word: "ninety-nine.", start: 9.747, end: 10.100, speaker: 'hank', beatId: 'b03'}, {word: "Forty-seven", start: 10.440, end: 10.960, speaker: 'clerk', beatId: 'b04'},
  {word: "Fridays", start: 10.960, end: 11.420, speaker: 'clerk', beatId: 'b04'}, {word: "ago,", start: 11.420, end: 11.760, speaker: 'clerk', beatId: 'b04'}, {word: "that", start: 11.760, end: 12.240, speaker: 'clerk', beatId: 'b04'},
  {word: "bought", start: 12.240, end: 12.440, speaker: 'clerk', beatId: 'b04'}, {word: "our", start: 12.440, end: 12.720, speaker: 'clerk', beatId: 'b04'}, {word: "smallest", start: 12.720, end: 13.260, speaker: 'clerk', beatId: 'b04'},
  {word: "TV.", start: 13.260, end: 13.760, speaker: 'clerk', beatId: 'b04'}, {word: "Your", start: 14.200, end: 14.400, speaker: 'hank', beatId: 'b05'}, {word: "sign", start: 14.400, end: 14.700, speaker: 'hank', beatId: 'b05'},
  {word: "promised:", start: 14.700, end: 14.900, speaker: 'hank', beatId: 'b05'}, {word: "No", start: 15.160, end: 15.680, speaker: 'hank', beatId: 'b05'}, {word: "questions.", start: 15.680, end: 16.180, speaker: 'hank', beatId: 'b05'},
  {word: "No", start: 16.180, end: 16.700, speaker: 'hank', beatId: 'b05'}, {word: "deadline.", start: 16.700, end: 17.200, speaker: 'hank', beatId: 'b05'}, {word: "Ever.", start: 17.200, end: 17.820, speaker: 'hank', beatId: 'b05'},
  {word: "Every", start: 18.330, end: 18.600, speaker: 'clerk', beatId: 'b06'}, {word: "Friday", start: 18.600, end: 18.880, speaker: 'clerk', beatId: 'b06'}, {word: "since,", start: 18.880, end: 19.260, speaker: 'clerk', beatId: 'b06'},
  {word: "a", start: 19.260, end: 19.600, speaker: 'clerk', beatId: 'b06'}, {word: "bigger", start: 19.600, end: 20.020, speaker: 'clerk', beatId: 'b06'}, {word: "TV", start: 20.020, end: 20.360, speaker: 'clerk', beatId: 'b06'},
  {word: "went", start: 20.360, end: 20.640, speaker: 'clerk', beatId: 'b06'}, {word: "on", start: 20.640, end: 20.840, speaker: 'clerk', beatId: 'b06'}, {word: "sale...", start: 20.840, end: 21.300, speaker: 'clerk', beatId: 'b06'},
  {word: "For", start: 21.630, end: 22.000, speaker: 'hank', beatId: 'b07'}, {word: "exactly", start: 22.000, end: 22.680, speaker: 'hank', beatId: 'b07'}, {word: "two", start: 22.680, end: 22.960, speaker: 'hank', beatId: 'b07'},
  {word: "hundred", start: 22.960, end: 23.240, speaker: 'hank', beatId: 'b07'}, {word: "ninety-nine.", start: 23.240, end: 24.000, speaker: 'hank', beatId: 'b07'}, {word: "I", start: 24.120, end: 24.240, speaker: 'hank', beatId: 'b07'},
  {word: "returned", start: 24.240, end: 24.500, speaker: 'hank', beatId: 'b07'}, {word: "last", start: 24.500, end: 24.840, speaker: 'hank', beatId: 'b07'}, {word: "week's,", start: 24.840, end: 25.460, speaker: 'hank', beatId: 'b07'},
  {word: "bought", start: 25.540, end: 25.700, speaker: 'clerk', beatId: 'b08'}, {word: "this", start: 25.700, end: 25.860, speaker: 'clerk', beatId: 'b08'}, {word: "week's,", start: 25.860, end: 26.200, speaker: 'clerk', beatId: 'b08'},
  {word: "and", start: 26.200, end: 26.400, speaker: 'clerk', beatId: 'b08'}, {word: "never", start: 26.400, end: 26.860, speaker: 'clerk', beatId: 'b08'}, {word: "spent", start: 26.860, end: 27.160, speaker: 'clerk', beatId: 'b08'},
  {word: "another", start: 27.160, end: 27.500, speaker: 'clerk', beatId: 'b08'}, {word: "cent.", start: 27.500, end: 27.800, speaker: 'clerk', beatId: 'b08'}, {word: "Thirty-two", start: 28.380, end: 28.780, speaker: 'hank', beatId: 'b09a'},
  {word: "inches.", start: 28.780, end: 29.100, speaker: 'hank', beatId: 'b09a'}, {word: "Forty-three.", start: 29.680, end: 30.160, speaker: 'hank', beatId: 'b09b'}, {word: "Fifty-five.", start: 30.520, end: 31.180, speaker: 'hank', beatId: 'b09c'},
  {word: "Sixty-five", start: 31.540, end: 32.180, speaker: 'hank', beatId: 'b09d'}, {word: "inches.", start: 32.180, end: 32.560, speaker: 'hank', beatId: 'b09d'}, {word: "Seventy-five.", start: 33.140, end: 33.920, speaker: 'clerk', beatId: 'b10a'},
  {word: "Eighty-five.", start: 34.240, end: 34.720, speaker: 'clerk', beatId: 'b10b'}, {word: "Our", start: 35.080, end: 35.200, speaker: 'clerk', beatId: 'b10b'}, {word: "manager", start: 35.200, end: 35.580, speaker: 'clerk', beatId: 'b10b'},
  {word: "tried", start: 35.580, end: 36.140, speaker: 'clerk', beatId: 'b10b'}, {word: "to", start: 36.140, end: 36.280, speaker: 'clerk', beatId: 'b10b'}, {word: "stop", start: 36.280, end: 36.540, speaker: 'clerk', beatId: 'b10b'},
  {word: "you.", start: 36.540, end: 36.860, speaker: 'clerk', beatId: 'b10b'}, {word: "He", start: 37.350, end: 37.500, speaker: 'hank', beatId: 'b11'}, {word: "read", start: 37.500, end: 37.680, speaker: 'hank', beatId: 'b11'},
  {word: "your", start: 37.680, end: 37.840, speaker: 'hank', beatId: 'b11'}, {word: "sign,", start: 37.840, end: 38.100, speaker: 'hank', beatId: 'b11'}, {word: "then", start: 38.100, end: 38.440, speaker: 'hank', beatId: 'b11'},
  {word: "quietly", start: 38.600, end: 39.040, speaker: 'hank', beatId: 'b11'}, {word: "walked", start: 39.040, end: 39.360, speaker: 'hank', beatId: 'b11'}, {word: "away.", start: 39.360, end: 39.720, speaker: 'hank', beatId: 'b11'},
  {word: "Today", start: 40.260, end: 40.460, speaker: 'clerk', beatId: 'b12'}, {word: "makes", start: 40.460, end: 40.880, speaker: 'clerk', beatId: 'b12'}, {word: "forty-seven", start: 40.880, end: 41.660, speaker: 'clerk', beatId: 'b12'},
  {word: "returns.", start: 41.660, end: 42.180, speaker: 'clerk', beatId: 'b12'}, {word: "Refund:", start: 42.180, end: 42.380, speaker: 'clerk', beatId: 'b12'}, {word: "two", start: 42.960, end: 43.300, speaker: 'clerk', beatId: 'b12'},
  {word: "hundred", start: 43.300, end: 43.540, speaker: 'clerk', beatId: 'b12'}, {word: "ninety-nine.", start: 43.540, end: 44.160, speaker: 'clerk', beatId: 'b12'}, {word: "Then", start: 44.880, end: 45.120, speaker: 'hank', beatId: 'b13'},
  {word: "I'll", start: 45.120, end: 45.380, speaker: 'hank', beatId: 'b13'}, {word: "take", start: 45.380, end: 45.580, speaker: 'hank', beatId: 'b13'}, {word: "the", start: 45.580, end: 45.880, speaker: 'hank', beatId: 'b13'},
  {word: "biggest", start: 45.880, end: 46.340, speaker: 'hank', beatId: 'b13'}, {word: "TV", start: 46.340, end: 46.700, speaker: 'hank', beatId: 'b13'}, {word: "in", start: 46.700, end: 46.960, speaker: 'hank', beatId: 'b13'},
  {word: "the", start: 46.960, end: 47.080, speaker: 'hank', beatId: 'b13'}, {word: "store.", start: 47.080, end: 47.380, speaker: 'hank', beatId: 'b13'}, {word: "The", start: 47.900, end: 48.080, speaker: 'clerk', beatId: 'b14'},
  {word: "ninety-eight-inch?", start: 48.080, end: 48.980, speaker: 'clerk', beatId: 'b14'}, {word: "It", start: 49.270, end: 49.460, speaker: 'clerk', beatId: 'b14'}, {word: "finally", start: 49.460, end: 49.760, speaker: 'clerk', beatId: 'b14'},
  {word: "dropped", start: 49.760, end: 50.080, speaker: 'clerk', beatId: 'b14'}, {word: "to", start: 50.080, end: 50.320, speaker: 'clerk', beatId: 'b14'}, {word: "two", start: 50.320, end: 50.480, speaker: 'clerk', beatId: 'b14'},
  {word: "hundred", start: 50.480, end: 50.680, speaker: 'clerk', beatId: 'b14'}, {word: "ninety-nine.", start: 50.680, end: 50.880, speaker: 'clerk', beatId: 'b14'}, {word: "Perfect.", start: 51.550, end: 51.940, speaker: 'hank', beatId: 'b15'},
  {word: "My", start: 52.220, end: 52.360, speaker: 'hank', beatId: 'b15'}, {word: "first", start: 52.670, end: 52.960, speaker: 'hank', beatId: 'b15'}, {word: "TV", start: 52.960, end: 53.260, speaker: 'hank', beatId: 'b15'},
  {word: "just", start: 53.260, end: 53.580, speaker: 'hank', beatId: 'b15'}, {word: "bought", start: 53.580, end: 53.880, speaker: 'hank', beatId: 'b15'}, {word: "my", start: 53.880, end: 54.140, speaker: 'hank', beatId: 'b15'},
  {word: "last", start: 54.140, end: 54.420, speaker: 'hank', beatId: 'b15'}, {word: "one.", start: 54.420, end: 54.720, speaker: 'hank', beatId: 'b15'}, {word: "No", start: 55.090, end: 55.330, speaker: 'clerk', beatId: 'b16'},
  {word: "questions.", start: 55.330, end: 55.640, speaker: 'clerk', beatId: 'b16'}, {word: "No", start: 56.200, end: 56.360, speaker: 'clerk', beatId: 'b16'}, {word: "deadline.", start: 56.580, end: 57.140, speaker: 'clerk', beatId: 'b16'},
  {word: "Ever.", start: 57.480, end: 57.620, speaker: 'hank', beatId: 'b17'}, {word: "See", start: 58.080, end: 58.220, speaker: 'hank', beatId: 'b17'}, {word: "you", start: 58.220, end: 58.380, speaker: 'hank', beatId: 'b17'},
  {word: "next", start: 58.380, end: 58.500, speaker: 'hank', beatId: 'b17'}, {word: "Friday,", start: 58.500, end: 58.820, speaker: 'hank', beatId: 'b17'}, {word: "Maya.", start: 59.060, end: 59.170, speaker: 'hank', beatId: 'b17'},
// __WORDS_END__
];
export const anchorTime = (b: Beat): number => {
  if (!b.anchorWord) return lineWindow(b)[0];
  const w = WORDS.find((x) => x.beatId === b.id
    && x.word.replace(/[^A-Za-z-]/g, '').toLowerCase() === b.anchorWord!.toLowerCase());
  return w ? w.start : lineWindow(b)[0];
};
export const CAPTION_ANCHOR_PX: [number, number] = [540, 1120]; // fixed centre, variance 0
/** Caption display schedule (same construction as Grandma): show =
 * round(spoken*30)/30, minimum dwell 4 frames borrowed from
 * neighbours within +-3 frames, so every one of the 135 words is
 * actually displayed >=4 frames and never shadowed by its successor. */
export const CAPTION_SCHEDULE: {word: string; speaker: Who; spoken: number; show: number; hide: number}[] = (() => {
  const F = TVRET_FPS, MIN_DWELL_F = 4, MAX_SHIFT_F = 3;
  const starts = WORDS.map((w) => Math.round(w.start * F));
  for (let pass = 0; pass < 300; pass++) {
    let moved = false;
    for (let i = 0; i < starts.length - 1; i++) {
      const gap = starts[i + 1] - starts[i];
      if (gap >= MIN_DWELL_F) continue;
      const need = Math.ceil((MIN_DWELL_F - gap) / 2);
      const lo = Math.round(WORDS[i].start * F) - MAX_SHIFT_F;
      const hi = Math.round(WORDS[i + 1].start * F) + MAX_SHIFT_F;
      const a = Math.max(lo, starts[i] - need), b = Math.min(hi, starts[i + 1] + need);
      if (a !== starts[i] || b !== starts[i + 1]) moved = true;
      starts[i] = a; starts[i + 1] = b;
    }
    if (!moved) break;
  }
  return WORDS.map((w, i) => ({
    word: w.word, speaker: w.speaker, spoken: w.start, show: starts[i] / F,
    hide: i + 1 < starts.length ? starts[i + 1] / F : 59.9,
  }));
})();

/** VO envelope per speaker, one value per frame 0..1 (1800 frames,
 *  frame RMS/0.22 of vo-stem.wav, zero outside own lines; injected by
 *  sync_scene_data.py from vo-envelope.json -- do not hand-edit). */
export const VO_ENVELOPE: Partial<Record<Who, number[]>> = {
// __ENVELOPE_START__
  hank: [
    0.000,0.000,0.000,0.000,0.000,0.000,0.164,0.422,0.583,0.846,0.801,0.581,0.567,0.424,0.339,0.364,0.347,0.403,0.535,0.500,
    0.686,0.531,0.413,0.261,0.158,0.106,0.064,0.038,0.023,0.014,0.008,0.005,0.003,0.002,0.003,0.002,0.086,0.607,0.657,0.477,
    0.348,0.420,0.600,0.360,0.216,0.510,0.306,0.458,0.655,0.522,0.466,0.434,0.388,0.334,0.200,0.423,0.292,0.465,0.317,0.190,
    0.129,0.328,0.197,0.216,0.243,0.234,0.147,0.108,0.197,0.284,0.227,0.197,0.166,0.099,0.095,0.086,0.261,0.320,0.192,0.115,
    0.159,0.106,0.064,0.038,0.023,0.014,0.008,0.005,0.034,0.073,0.291,1.000,1.000,1.000,0.982,0.589,0.763,0.507,0.480,0.491,
    0.389,0.780,1.000,1.000,0.600,0.401,0.614,0.439,0.263,0.158,0.095,0.057,0.252,0.206,0.473,0.628,0.660,0.634,0.491,0.294,
    0.177,0.106,0.075,0.061,0.043,0.026,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.038,0.117,0.143,0.838,0.606,0.516,0.507,0.463,0.336,0.202,
    0.180,0.149,0.233,0.418,0.387,0.345,0.228,0.140,0.340,0.342,0.249,0.166,0.099,0.073,0.044,0.026,0.016,0.010,0.006,0.003,
    0.067,0.389,0.641,0.781,0.555,0.402,0.241,0.198,0.197,0.175,0.315,0.528,0.319,0.253,0.152,0.091,0.055,0.033,0.020,0.012,
    0.109,0.582,0.550,0.523,0.396,0.297,0.252,0.483,0.698,0.523,0.314,0.188,0.113,0.068,0.041,0.214,0.329,0.302,0.729,0.723,
    0.486,0.593,0.843,0.506,0.304,0.537,0.748,0.449,0.269,0.372,0.493,0.577,0.542,0.487,0.312,0.187,0.112,0.352,0.327,0.399,
    0.508,0.488,0.394,0.290,0.174,0.104,0.063,0.038,0.023,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.015,0.168,0.541,0.786,0.502,0.342,0.282,0.212,0.515,0.754,0.494,0.506,0.515,
    0.468,0.414,0.270,0.162,0.097,0.063,0.479,0.505,0.440,0.414,0.250,0.164,0.124,0.074,0.060,0.116,0.124,0.075,0.045,0.027,
    0.016,0.010,0.006,0.003,0.002,0.185,0.430,0.576,0.869,0.877,0.526,0.316,0.189,0.114,0.501,0.854,0.642,0.385,0.516,0.310,
    0.186,0.295,0.269,0.235,0.181,0.144,0.117,0.086,0.184,0.143,0.086,0.051,0.031,0.018,0.097,0.234,0.324,0.524,0.609,0.666,
    0.529,0.344,0.206,0.124,0.532,0.575,0.551,0.345,0.207,0.161,0.306,0.358,0.310,0.221,0.142,0.091,0.061,0.039,0.030,0.018,
    0.011,0.007,0.004,0.002,0.001,0.416,0.671,0.805,1.000,0.756,0.453,0.272,0.483,0.571,0.356,0.285,0.301,0.222,0.133,0.080,
    0.048,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.015,0.073,0.090,0.504,0.753,0.724,0.700,0.558,0.421,0.260,
    0.188,0.161,0.096,0.058,0.035,0.021,0.013,0.356,0.214,0.134,0.315,0.310,0.777,1.000,0.935,0.670,0.402,0.241,0.145,0.087,
    0.457,0.315,0.189,0.114,0.310,0.437,0.262,0.450,0.481,0.347,0.279,0.554,0.453,0.339,0.203,0.397,0.615,0.370,0.222,0.200,
    0.329,0.390,0.471,0.444,0.449,0.383,0.292,0.175,0.182,0.199,0.267,0.312,0.380,0.313,0.268,0.180,0.108,0.065,0.039,0.023,
    0.014,0.008,0.005,0.129,0.387,0.571,0.477,0.327,0.529,0.317,0.190,0.265,0.333,0.680,0.624,0.460,0.349,0.349,0.362,0.472,
    0.416,0.359,0.339,0.213,0.262,0.157,0.094,0.072,0.176,0.295,0.221,0.132,0.079,0.048,0.029,0.098,0.155,0.095,0.057,0.034,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.136,0.770,0.790,0.725,0.469,0.463,0.415,0.261,0.157,0.153,0.152,
    0.525,0.503,0.409,0.259,0.211,0.303,0.311,0.206,0.156,0.256,0.153,0.213,0.143,0.086,0.052,0.046,0.080,0.081,0.049,0.029,
    0.018,0.011,0.006,0.004,0.002,0.031,0.058,0.240,0.733,0.865,0.896,0.572,0.343,0.407,0.291,0.174,0.105,0.132,0.141,0.292,
    0.501,0.407,0.300,0.186,0.112,0.067,0.040,0.037,0.022,0.013,0.008,0.005,0.003,0.002,0.034,0.467,0.831,0.499,0.299,0.180,
    0.124,0.416,0.338,0.203,0.122,0.196,0.723,0.647,0.577,0.488,0.392,0.261,0.156,0.101,0.092,0.064,0.039,0.023,0.014,0.008,
    0.005,0.003,0.002,0.001,0.001,0.041,0.108,0.203,0.664,0.806,0.484,0.290,0.202,0.121,0.073,0.381,0.588,0.353,0.212,0.127,
    0.833,0.660,0.687,0.737,0.535,0.321,0.250,0.292,0.443,0.473,0.317,0.194,0.296,0.216,0.306,0.211,0.127,0.083,0.058,0.054,
    0.061,0.037,0.022,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.012,0.312,0.304,0.182,0.325,0.521,0.416,0.250,0.150,0.254,0.457,0.274,0.348,0.236,0.191,0.649,0.475,0.434,
    0.468,0.368,0.304,0.298,0.254,0.186,0.124,0.359,0.270,0.167,0.100,0.060,0.037,0.022,0.013,0.008,0.005,0.003,0.002,0.001,
    0.073,0.077,0.261,0.536,0.950,0.749,0.617,0.541,0.524,0.335,0.201,0.381,0.518,0.388,0.236,0.317,0.631,0.641,0.476,0.285,
    0.171,0.103,0.264,0.413,0.308,0.277,0.491,0.478,0.412,0.310,0.186,0.112,0.067,0.043,0.034,0.021,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.001,0.085,0.327,0.845,0.724,0.597,0.554,0.508,0.407,0.542,0.609,0.609,0.496,
    0.298,0.179,0.425,0.255,0.621,0.581,0.348,0.209,0.125,0.075,0.045,0.189,0.263,0.189,0.127,0.076,0.046,0.035,0.021,0.013,
    0.008,0.005,0.064,0.101,1.000,1.000,0.840,0.504,0.840,1.000,0.600,0.397,0.238,0.143,0.218,0.239,0.266,0.527,0.488,0.513,
    0.358,0.215,0.410,0.497,0.392,0.456,0.468,0.393,0.396,0.374,0.284,0.402,0.416,0.250,0.150,0.777,0.729,0.754,0.582,0.437,
    0.311,0.187,0.165,0.099,0.059,0.036,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.079,0.218,0.752,0.952,0.803,0.482,0.289,0.173,0.686,0.882,0.555,0.333,
    0.200,0.120,0.100,0.107,0.310,0.388,0.436,0.414,0.289,0.174,0.104,0.062,0.046,0.027,0.016,0.010,0.006,0.004,0.011,0.053,
    0.176,1.000,1.000,1.000,0.665,0.496,0.443,0.266,0.160,0.096,0.316,0.190,0.415,0.550,0.493,0.504,0.302,0.181,0.495,0.485,
    0.398,0.314,0.189,0.274,0.430,0.618,0.388,0.376,0.226,0.135,0.147,0.123,0.535,1.000,1.000,1.000,0.686,0.412,0.247,0.220,
    0.386,0.397,0.402,0.444,0.317,0.341,0.418,0.491,0.594,0.543,0.483,0.290,0.350,0.218,0.131,0.078,0.200,0.138,0.086,0.057,
    0.034,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.321,0.424,0.899,0.839,0.503,0.302,0.401,0.301,0.264,0.220,0.219,0.143,0.086,0.051,0.031,0.019,0.011,0.007,
    0.004,0.008,0.082,0.192,0.180,0.144,0.114,0.153,0.179,0.247,0.553,0.455,0.273,0.230,0.293,0.176,0.106,0.276,0.414,0.447,
    0.383,0.279,0.224,0.332,0.350,0.265,0.232,0.273,0.320,0.296,0.268,0.200,0.122,0.075,0.058,0.035,0.021,0.013,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000],
  clerk: [
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.117,0.681,0.517,0.532,0.530,0.499,
    0.560,0.481,0.458,0.374,0.224,0.135,0.474,0.536,0.338,0.203,0.205,0.272,0.246,0.148,0.365,0.486,0.436,0.284,0.207,0.138,
    0.093,0.078,0.089,0.076,0.163,0.156,0.093,0.056,0.034,0.020,0.042,1.000,1.000,0.600,0.360,0.493,0.837,0.842,0.505,0.510,
    0.790,0.671,0.608,0.580,0.530,0.609,0.366,0.219,0.132,0.174,0.373,0.394,0.246,0.192,0.153,0.110,0.132,0.084,0.050,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.001,0.026,0.309,0.611,0.657,0.532,
    0.319,0.385,0.381,0.308,0.245,0.191,0.475,0.481,0.289,0.268,0.522,0.435,0.350,0.210,0.126,0.076,0.306,0.306,0.306,0.348,
    0.283,0.324,0.394,0.326,0.227,0.269,0.277,0.169,0.102,0.212,0.185,0.138,0.117,0.111,0.101,0.132,0.079,0.048,0.029,0.017,
    0.010,0.006,0.004,0.107,0.481,0.383,0.235,0.141,0.085,0.202,0.397,0.244,0.341,0.303,0.182,0.163,0.138,0.083,0.050,0.055,
    0.033,0.020,0.012,0.007,0.004,0.046,0.211,0.232,0.235,0.351,0.570,1.000,0.867,0.727,0.707,0.513,0.439,0.531,0.319,0.191,
    0.115,0.153,0.298,0.190,0.508,0.485,0.582,0.349,0.209,0.376,0.266,0.166,0.166,0.128,0.094,0.142,0.085,0.051,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.167,0.709,0.609,0.365,0.353,0.475,0.412,0.247,0.148,
    0.089,0.530,0.524,0.483,0.467,0.280,0.448,0.365,0.290,0.220,0.206,0.188,0.220,0.378,0.328,0.324,0.227,0.176,0.174,0.134,
    0.081,0.048,0.124,0.352,0.347,0.208,0.125,0.082,0.074,0.045,0.027,0.016,0.010,0.006,0.353,1.000,0.860,0.516,0.398,0.889,
    0.748,0.449,0.269,0.414,0.490,0.294,0.342,0.582,0.647,0.528,0.317,0.423,0.664,0.510,0.514,0.309,0.377,0.502,0.429,0.391,
    0.420,0.405,0.422,0.388,0.391,0.397,0.402,0.328,0.280,0.483,0.415,0.322,0.223,0.163,0.128,0.137,0.103,0.098,0.059,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.707,0.816,0.703,0.669,0.402,0.241,0.720,0.575,0.345,0.286,0.171,0.332,0.620,0.540,
    0.466,0.280,0.168,0.166,0.187,0.158,0.212,0.218,0.244,0.253,0.205,0.188,0.113,0.068,0.041,0.024,0.015,0.009,0.005,0.647,
    0.983,1.000,0.926,0.862,0.517,0.458,0.609,0.414,0.382,0.340,0.204,0.137,0.733,0.578,0.473,0.393,0.514,0.463,0.478,0.522,
    0.497,0.528,0.317,0.484,0.326,0.210,0.304,0.274,0.227,0.319,0.204,0.173,0.116,0.116,0.070,0.190,0.114,0.068,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.100,0.240,0.255,0.673,0.646,0.404,
    0.372,0.693,0.670,0.402,0.300,0.386,0.232,0.139,0.083,0.415,0.344,0.234,0.195,0.144,0.124,0.118,0.112,0.105,0.063,0.038,
    0.023,0.014,0.008,0.005,0.003,0.002,0.485,0.646,0.572,0.538,0.323,0.512,0.408,0.245,0.147,0.453,0.499,0.299,0.211,0.169,
    0.146,0.132,0.141,0.085,0.071,0.043,0.026,0.015,0.009,0.006,0.003,0.002,0.010,0.800,0.763,0.675,0.759,0.726,0.648,0.481,
    0.425,0.445,0.465,0.658,0.544,0.326,0.289,0.337,0.260,0.165,0.114,0.071,0.064,0.038,0.023,0.014,0.008,0.005,0.003,0.002,
    0.050,0.334,0.616,0.567,0.536,0.322,0.428,0.433,0.266,0.224,0.135,0.280,0.592,0.398,0.369,0.406,0.244,0.146,0.088,0.081,
    0.163,0.149,0.139,0.104,0.154,0.093,0.056,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.150,0.547,0.642,0.385,0.710,0.632,0.516,0.449,0.587,0.605,0.494,0.417,0.300,
    0.248,0.169,0.138,0.083,0.050,0.147,0.213,0.203,0.164,0.099,0.059,0.036,0.021,0.022,0.106,0.916,1.000,1.000,0.866,0.519,
    0.567,0.559,0.335,0.279,0.250,0.871,0.868,0.521,0.387,0.688,0.533,0.442,0.379,0.423,0.378,0.227,0.332,0.199,0.119,0.457,
    0.568,0.489,0.325,0.195,0.161,0.145,0.128,0.139,0.195,0.274,0.200,0.120,0.072,0.043,0.026,0.016,0.519,0.650,0.390,0.234,
    0.140,0.486,0.822,0.529,0.499,0.467,0.472,0.428,0.257,0.171,0.103,0.062,0.037,0.022,0.013,0.008,0.358,0.215,0.560,0.494,
    0.376,0.593,0.606,0.393,0.320,0.562,0.337,0.202,0.391,0.443,0.369,0.367,0.309,0.185,0.296,0.240,0.313,0.317,0.296,0.195,
    0.139,0.111,0.100,0.100,0.076,0.082,0.055,0.033,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.242,0.624,0.603,
    0.503,0.359,0.272,0.163,0.098,0.059,0.035,0.100,0.934,0.781,1.000,1.000,0.813,0.658,0.619,0.371,0.223,0.505,0.718,0.431,
    0.365,0.219,0.161,0.163,0.222,0.536,0.321,0.193,0.118,0.210,0.282,0.243,0.176,0.106,0.063,0.038,0.023,0.014,0.532,0.377,
    0.226,0.136,0.082,0.049,0.742,0.548,0.447,0.572,0.598,0.577,0.669,0.608,0.435,0.449,0.438,0.309,0.185,0.186,0.380,0.516,
    0.333,0.269,0.165,0.099,0.059,0.061,0.231,0.183,0.110,0.066,0.316,0.209,0.140,0.405,0.337,0.329,0.537,0.435,0.318,0.389,
    0.447,0.268,0.201,0.398,0.369,0.325,0.322,0.275,0.178,0.175,0.274,0.290,0.289,0.282,0.192,0.122,0.095,0.057,0.046,0.049,
    0.051,0.031,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.075,0.509,0.682,0.564,0.496,0.441,0.272,0.163,
    0.098,0.083,0.415,0.447,0.268,0.161,0.189,0.113,0.226,0.205,0.187,0.166,0.140,0.129,0.171,0.228,0.145,0.087,0.052,0.031,
    0.019,0.011,0.007,0.152,0.405,0.605,0.554,0.395,0.237,0.209,0.132,0.088,0.068,0.041,0.025,0.015,0.009,0.172,0.238,0.557,
    1.000,0.665,0.399,0.288,0.532,0.617,0.464,0.404,0.338,0.280,0.241,0.159,0.138,0.218,0.131,0.078,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,
    0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000,0.000],
// __ENVELOPE_END__
};
const speakingWord = (who: Who, t: number): WordTiming | undefined =>
  WORDS.find((w) => w.speaker === who && t >= w.start && t <= w.end);
/** Mouth flap 0..1. Envelope first; fallback flaps inside word
 *  windows and closes in gaps >0.2 s. Always >=0.3 while a word is
 *  active so the flap is VISIBLE on 100% of speaking frames (the
 *  renderer also lets flap override every expression mouth). */
export function mouthAt(who: Who, frame: number): number {
  const t = frame / TVRET_FPS;
  if (!speakingWord(who, t)) return 0; // closed in gaps, listener neutral
  const phase = who === 'hank' ? 0 : who === 'clerk' ? 2.2 : 4.1;
  const floor = 0.32 + 0.18 * Math.abs(Math.sin(frame * 0.62 + phase));
  const env = VO_ENVELOPE[who];
  if (env && env.length >= TVRET_FRAMES) {
    const v = env[Math.max(0, Math.min(TVRET_FRAMES - 1, frame))] ?? 0;
    // envelope drives amplitude; floor keeps flap visible on every
    // speaking frame even where the word span covers a micro-pause
    return Math.min(1, Math.max(floor, v < 0.06 ? 0 : 0.3 + v * 0.85));
  }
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
  // caption: 1 word, fixed centre, hold through the pause; schedule
  // guarantees >=4-frame dwell for all 135 words (see CAPTION_SCHEDULE)
  let caption: FrameState['caption'] = null;
  for (const c of CAPTION_SCHEDULE) {
    if (t >= c.show && t < c.hide) {
      caption = {word: c.word, speaker: c.speaker,
        wordAge: realF - Math.round(c.show * TVRET_FPS),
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
