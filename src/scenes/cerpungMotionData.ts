// CerpungMotionTest choreography + atmosphere data.
// SINGLE SOURCE OF TRUTH: the Remotion scene renders from poseAt()/particle
// data below, and scripts/cerpung-motion-gate.mjs imports the same module to
// assert per-frame yaw budgets and particle readability. Pure functions of
// frame only (seeded RNG, no wall clock / Math.random).
// Local copies of the deterministic primitives (src/lib/rng.ts) so this
// module can be imported directly by Node for the gate script.
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const MOTION_FPS = 30;
export const MOTION_FRAMES = 450; // 15.0 s
export const FOV = 46;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export type ShotType = 'wide' | 'medium' | 'cu';
export type Who = 'keeper' | 'kid';
export type Vec3 = [number, number, number];

/** Residual character-vs-camera yaw budget (deg) per shot type. Hard cap 25. */
export const YAW_BUDGET: Record<ShotType, number> = {cu: 10, medium: 15, wide: 20};
export const YAW_HARD_CAP = 25;
/** Camera azimuth (deg) staging caps: we never even place the camera wide
 *  of these cones; the cheat angle only closes the remaining gap. */
export const AZIMUTH_CAP: Record<ShotType, number> = {cu: 10, medium: 15, wide: 20};
/** Fraction of the azimuth the card itself rotates toward camera (cheat).
 *  <1 so the card still reads planted on the deck (feet/shadow stay put);
 *  the residual (1-CHEAT)*azimuth is what the viewer perceives as yaw. */
export const CHEAT = 0.72;

const smoother = (t: number) => {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t),
];

export type CharState = {
  who: Who;
  visible: boolean;
  pos: Vec3;
  height: number;
  /** drawn 3/4 turn in the artwork: -1 faces screen-left, +1 screen-right.
   *  Direction of travel/attention is DRAWN, never achieved by yawing the
   *  card away from camera (that is what made the old wide shot gepeng). */
  turn: number;
  pose: 'listen' | 'explain' | 'point' | 'ask' | 'wow' | 'lantern' | 'wave' | 'walk';
  eyes: 'open' | 'wide' | 'happy' | 'closed';
  browsUp: boolean;
  mouth: number; // 0..1 lip-sync, quantised
  speaking: boolean;
  walkPhase: number; // steps, continuous; leg variant = floor(phase*2)%2
  walkAmt: number; // 0 idle .. 1 full walk cycle
  bob: number; // vertical bounce (world units)
  squash: number; // scaleY multiplier (area-preserving scaleX in scene)
  lean: number; // rotation z, rad
  armL: number; // left arm swing, rad (0 = hanging down, + = raised outward)
  armR: number;
  armLag: number; // secondary-motion phase driver for scarf/pompom
  azimuthDeg: number; // camera azimuth seen from this character
  rotY: number; // card yaw actually applied (cheat angle), rad
  residualYawDeg: number; // |azimuth - rotY| : perceived flatness
};

export type FrameState = {
  frame: number;
  shot: number; // 0..4
  shotType: ShotType;
  local: number; // frame inside shot
  camPos: Vec3;
  camLook: Vec3;
  camMove: string;
  speaker: Who;
  line: string;
  keeper: CharState;
  kid: CharState;
  lantern: Vec3;
  lanternSwing: number; // rad
  focusKid: number; // 0 = racked to foreground lantern, 1 = sharp on kid
};

const SHOT_BOUNDS = [0, 105, 210, 300, 390, 450];
const SHOT_TYPES: ShotType[] = ['wide', 'medium', 'cu', 'medium', 'wide'];
const CAM_MOVES = [
  'truck R + push-in + pedestal down (wide walk-in)',
  'push-in + truck R (medium two-shot, point gesture)',
  'truck R + push-in, rack focus lantern->kid (CU reaction + hop)',
  'tracking truck L + pedestal up (walk-and-talk, lantern swing)',
  'pull-back + pedestal up + truck L (wide hero wave, ship answers)',
];
const LINES: {speaker: Who; line: string; from: number; to: number}[] = [
  {speaker: 'kid', line: 'Keeper! The light blinked twice!', from: 14, to: 96},
  {speaker: 'keeper', line: 'Twice means a ship is answering.', from: 120, to: 196},
  {speaker: 'kid', line: 'It answered us?!', from: 230, to: 284},
  {speaker: 'keeper', line: 'Then we answer back — together.', from: 312, to: 382},
  {speaker: 'kid', line: 'Good night, ship!', from: 400, to: 442},
];

/** Deterministic blink: closed for 4 frames on a seeded irregular cycle. */
export const blinking = (frame: number, offset: number): boolean => {
  const cycle = [83, 97, 71, 113, 89];
  let t = frame + offset;
  let i = 0;
  while (t >= cycle[i % cycle.length]) {
    t -= cycle[i % cycle.length];
    i++;
  }
  return t < 4;
};

/** Lip-sync envelope with syllable rhythm + micro pauses, quantised to
 *  1/5 steps so canvas textures cache. */
const mouthAt = (frame: number, active: boolean): number => {
  if (!active) return 0;
  const syl = Math.abs(Math.sin(frame * 0.62)) * (0.55 + 0.45 * Math.sin(frame * 0.21 + 1));
  const pause = Math.sin(frame * 0.16) > 0.86 ? 0.15 : 1;
  return Math.round(clamp01(0.15 + 0.85 * syl * pause) * 5) / 5;
};

type RawChar = Omit<CharState, 'azimuthDeg' | 'rotY' | 'residualYawDeg'>;
const raw = (c: Partial<RawChar> & {who: Who; pos: Vec3; height: number}): RawChar => ({
  visible: true, turn: 0, pose: 'listen', eyes: 'open', browsUp: false,
  mouth: 0, speaking: false, walkPhase: 0, walkAmt: 0, bob: 0, squash: 1,
  lean: 0, armL: 0.12, armR: 0.12, armLag: 0, ...c,
});

export function poseAt(frame: number): FrameState {
  const f = Math.max(0, Math.min(MOTION_FRAMES - 1, frame));
  let shot = 0;
  while (shot < 4 && f >= SHOT_BOUNDS[shot + 1]) shot++;
  const local = f - SHOT_BOUNDS[shot];
  const shotLen = SHOT_BOUNDS[shot + 1] - SHOT_BOUNDS[shot];
  const p = smoother(local / (shotLen - 1));
  const line = LINES[shot];
  const speaking = f >= line.from && f <= line.to;

  let camPos: Vec3, camLook: Vec3, keeper: RawChar, kid: RawChar;
  let lantern: Vec3, lanternSwing = 0, focusKid = 1;

  if (shot === 0) {
    // WIDE walk-in. Camera stays inside the frontal cone (azimuth <= ~18deg
    // to either character); Mia walks screen-left in a DRAWN 3/4 pose.
    camPos = mix3([-1.9, 4.3, 16.8], [1.7, 3.15, 14.0], p);
    camLook = mix3([-0.2, 2.3, -2], [0, 2.1, -1], p);
    const wp = easeOut(seg(local, 4, 90)); // walk in, settle by f90
    const walkAmt = Math.sin(clamp01(seg(local, 4, 90)) * Math.PI) ** 0.5;
    const phase = wp * 5.2;
    kid = raw({
      who: 'kid', height: 2.45,
      pos: mix3([3.0, 0, 1.35], [1.5, 0, 0.25], wp),
      turn: -0.78 + 0.35 * seg(local, 84, 104), // arrives, turns attention to keeper
      pose: local > 92 ? 'ask' : 'walk',
      eyes: 'wide', browsUp: true,
      walkPhase: phase, walkAmt,
      bob: Math.abs(Math.sin(phase * Math.PI)) * 0.09 * walkAmt,
      squash: 1 - 0.03 * Math.abs(Math.cos(phase * Math.PI)) * walkAmt,
      lean: -0.05 * walkAmt + Math.sin(phase * Math.PI * 2) * 0.02 * walkAmt,
      // right arm: big wave for attention, then points up at the light
      armR: 0.15 + 2.35 * seg(local, 10, 22) * (1 - 0.35 * seg(local, 68, 90))
        + Math.sin(local * 0.55) * 0.28 * seg(local, 16, 24) * (1 - seg(local, 52, 64)),
      armL: 0.15 + Math.sin(phase * Math.PI * 2) * 0.4 * walkAmt,
      armLag: phase,
    });
    keeper = raw({
      who: 'keeper', height: 3.35, pos: [-1.55, 0, -0.6],
      turn: 0.55, pose: local > 76 ? 'explain' : 'listen',
      eyes: local > 80 ? 'happy' : 'open', browsUp: local > 48 && local < 80,
      lean: Math.sin(f * 0.045) * 0.014,
      armL: 0.14 + 0.5 * seg(local, 76, 92), // opens toward her, welcoming
      armR: 0.14,
    });
    lantern = [2.5, 0.02, 1.05];
  } else if (shot === 1) {
    // MEDIUM two-shot. Cut on action: keeper's pointing arm is already
    // winding up (anticipation), raises to the lighthouse, overshoots, settles.
    camPos = mix3([-1.35, 2.95, 11.0], [0.95, 2.6, 9.3], p);
    camLook = [0, 2.05, 0];
    const raise = seg(local, 14, 34);
    const overshoot = Math.sin(seg(local, 30, 52) * Math.PI) * 0.16;
    const lower = seg(local, 68, 86);
    keeper = raw({
      who: 'keeper', height: 3.6, pos: [-1.3, 0, 0],
      turn: -0.3 * raise + 0.25 * lower, // attention: Mia -> lighthouse -> Mia (drawn)
      pose: 'point', eyes: 'open', browsUp: local > 20 && local < 60,
      bob: -0.07 * seg(local, 6, 14) * (1 - seg(local, 14, 24)) // anticipation crouch
        + 0.05 * Math.sin(seg(local, 24, 44) * Math.PI),
      squash: 1 - 0.045 * seg(local, 6, 14) * (1 - seg(local, 14, 26)),
      lean: -0.055 * raise * (1 - lower) + Math.sin(f * 0.04) * 0.01,
      armL: 0.12 + 2.05 * easeOut(raise) + overshoot - 1.62 * lower, // point up-left at the light
      armR: 0.14 + 0.35 * raise * (1 - lower),
      armLag: raise * 3,
    });
    kid = raw({
      who: 'kid', height: 2.55, pos: [1.35, 0, 0.35],
      turn: -0.62, pose: 'listen',
      eyes: local > 44 ? 'wide' : 'open', browsUp: local > 40,
      lean: 0.03 * seg(local, 30, 50) + Math.sin(f * 0.05 + 2) * 0.016, // leans in, listening
      bob: 0.06 * Math.sin(seg(local, 46, 62) * Math.PI), // little excited bounce
      armL: 0.16, armR: 0.16 + 0.5 * seg(local, 48, 62),
    });
    lantern = [2.4, 0.02, 1.1];
  } else if (shot === 2) {
    // CU reaction. Rack focus: foreground lantern sharp / Mia soft, then
    // pull to Mia as she gasps and hops. Keeper is out of frame entirely —
    // no foreground shoulder card at a wild azimuth.
    camPos = mix3([0.15, 2.25, 6.3], [0.85, 2.1, 5.45], p);
    camLook = [0.6, 2.2, -0.1];
    focusKid = smoother(seg(local, 16, 38));
    const crouch = seg(local, 38, 46) * (1 - seg(local, 46, 54));
    const air = seg(local, 46, 74);
    const hop = Math.sin(air * Math.PI) * 0.34;
    const land = seg(local, 74, 82) * (1 - seg(local, 82, 90)) ;
    kid = raw({
      who: 'kid', height: 3.05, pos: [0.62, 0, -0.1],
      turn: -0.18 + 0.18 * seg(local, 40, 60),
      pose: local >= 44 && local < 78 ? 'wow' : 'ask',
      eyes: local > 62 ? 'happy' : 'wide', browsUp: local < 62,
      bob: hop,
      squash: 1 - 0.09 * crouch + 0.05 * Math.sin(air * Math.PI) - 0.08 * land,
      lean: Math.sin(f * 0.06) * 0.02 - 0.04 * crouch,
      armL: 0.2 + 2.4 * seg(local, 42, 52) * (1 - seg(local, 76, 90)),
      armR: 0.2 + 2.4 * seg(local, 42, 52) * (1 - seg(local, 76, 90)),
      armLag: air * 4,
    });
    keeper = raw({who: 'keeper', height: 3.6, pos: [-4.5, 0, -2], visible: false});
    lantern = [1.78, 0.02, 2.35]; // foreground, right, rack-focus partner
  } else if (shot === 3) {
    // MEDIUM tracking walk-and-talk: both walk screen-left + toward camera
    // in drawn 3/4; camera trucks with them, staying in the frontal cone.
    camPos = mix3([2.0, 2.75, 11.6], [-0.75, 3.15, 10.7], p);
    camLook = mix3([0.9, 2.0, 0.4], [-1.0, 2.05, 1.2], p);
    const wp = smoother(seg(local, 2, 86));
    const walkAmt = Math.sin(clamp01(seg(local, 2, 86)) * Math.PI) ** 0.4;
    const phase = wp * 4.6;
    keeper = raw({
      who: 'keeper', height: 3.55,
      pos: mix3([0.1, 0, 0.2], [-1.85, 0, 1.35], wp),
      turn: -0.68, pose: 'walk', eyes: 'open', browsUp: local > 30 && local < 58,
      walkPhase: phase, walkAmt,
      bob: Math.abs(Math.sin(phase * Math.PI + 0.6)) * 0.075 * walkAmt,
      squash: 1 - 0.025 * Math.abs(Math.cos(phase * Math.PI)) * walkAmt,
      lean: -0.045 * walkAmt,
      armL: 0.15 + 1.15 * seg(local, 18, 34) * (1 - seg(local, 56, 70))
        + Math.sin(phase * Math.PI * 2) * 0.3 * walkAmt, // explaining while walking
      armR: 0.15 - Math.sin(phase * Math.PI * 2) * 0.38 * walkAmt,
      armLag: phase,
    });
    kid = raw({
      who: 'kid', height: 2.5,
      pos: mix3([1.78, 0, 0.55], [-0.12, 0, 1.72], wp),
      turn: -0.6, pose: 'lantern', eyes: local > 52 ? 'happy' : 'open',
      browsUp: local < 30,
      walkPhase: phase + 0.5, walkAmt,
      bob: Math.abs(Math.sin((phase + 0.5) * Math.PI)) * 0.085 * walkAmt,
      squash: 1 - 0.03 * Math.abs(Math.cos((phase + 0.5) * Math.PI)) * walkAmt,
      lean: -0.04 * walkAmt + 0.02 * seg(local, 50, 66), // looks up at him
      armL: 0.9, armR: 0.9, // both hands on the lantern handle
      armLag: phase + 0.5,
    });
    lanternSwing = Math.sin(phase * Math.PI * 2 - 0.9) * 0.24 * walkAmt
      + Math.sin(f * 0.11) * 0.05;
    lantern = [
      kid.pos[0] - 0.12 + Math.sin(lanternSwing) * 0.35,
      0.52 + kid.bob * 0.7,
      kid.pos[2] + 0.55,
    ];
  } else {
    // WIDE hero: pull-back + pedestal up reveals lighthouse/moon/ship;
    // both wave at the ship. End frame still moving (wave, snow, beam).
    camPos = mix3([1.4, 3.0, 13.6], [-0.6, 4.6, 16.8], p);
    camLook = mix3([0, 2.1, -1], [-0.3, 2.4, -2.5], p);
    const wave = seg(local, 6, 18);
    keeper = raw({
      who: 'keeper', height: 3.4, pos: [-1.45, 0, -0.4],
      turn: 0.42, pose: 'wave', eyes: 'happy',
      lean: Math.sin(f * 0.05) * 0.015,
      armL: 0.15 + 2.5 * wave + Math.sin(local * 0.5) * 0.3 * wave,
      armR: 0.15,
      armLag: local * 0.12,
    });
    const hopPhase = seg(local, 20, 58);
    kid = raw({
      who: 'kid', height: 2.5, pos: [1.35, 0, 0.15],
      turn: 0.35, pose: 'wave', eyes: 'happy', browsUp: true,
      bob: Math.abs(Math.sin(hopPhase * Math.PI * 2)) * 0.13 * Math.sin(hopPhase * Math.PI),
      squash: 1 - 0.04 * Math.abs(Math.cos(hopPhase * Math.PI * 2)) * Math.sin(hopPhase * Math.PI),
      armR: 0.15 + 2.5 * wave + Math.sin(local * 0.58 + 1) * 0.32 * wave,
      armL: 0.15,
      armLag: local * 0.12 + 1,
    });
    lantern = [0.05, 0.02, 0.95];
    lanternSwing = Math.sin(f * 0.09) * 0.04;
  }

  const finish = (c: RawChar): CharState => {
    const azimuthDeg = (Math.atan2(camPos[0] - c.pos[0], camPos[2] - c.pos[2]) * 180) / Math.PI;
    const rotY = ((azimuthDeg * CHEAT) * Math.PI) / 180;
    const isSpeaker = speaking && line.speaker === c.who;
    const eyes = c.visible && blinking(f, c.who === 'keeper' ? 31 : 57) && c.eyes !== 'happy'
      ? 'closed' as const : c.eyes;
    return {
      ...c, eyes,
      speaking: isSpeaker,
      mouth: mouthAt(f, isSpeaker),
      azimuthDeg, rotY,
      residualYawDeg: Math.abs(azimuthDeg - azimuthDeg * CHEAT),
    };
  };

  return {
    frame: f, shot, shotType: SHOT_TYPES[shot], local,
    camPos, camLook, camMove: CAM_MOVES[shot],
    speaker: line.speaker, line: line.line,
    keeper: finish(keeper), kid: finish(kid),
    lantern, lanternSwing, focusKid,
  };
}

/* ------------------------------------------------------------------ */
/* Atmosphere particles — seeded fields shared by scene + gate         */
/* ------------------------------------------------------------------ */
export type Particle = {
  x: number; y: number; z: number; // base position (y = phase height)
  size: number; // world diameter
  alpha: number;
  speed: number; // fall speed multiplier
  phase: number;
};
export type ParticleLayer = {
  name: string;
  kind: 'snow' | 'dust' | 'sparkle';
  particles: Particle[];
  fallRange: number; // vertical wrap span (snow/dust)
  wind: number;
};

const makeLayer = (
  name: string, kind: ParticleLayer['kind'], n: number, seed: number,
  box: {x: [number, number]; y: [number, number]; z: [number, number]},
  size: [number, number], alpha: [number, number],
): ParticleLayer => {
  const rng = mulberry32(seed);
  const particles: Particle[] = Array.from({length: n}, () => ({
    x: lerp(box.x[0], box.x[1], rng()),
    y: lerp(box.y[0], box.y[1], rng()),
    z: lerp(box.z[0], box.z[1], rng()),
    size: lerp(size[0], size[1], rng()),
    alpha: lerp(alpha[0], alpha[1], rng()),
    speed: 0.6 + rng() * 0.9,
    phase: rng() * Math.PI * 2,
  }));
  return {name, kind, particles, fallRange: box.y[1] - box.y[0], wind: -0.014};
};

/** Snow in three depth planes so flakes pass BOTH behind and in front of
 *  the characters; foreground flakes are big soft bokeh. Dust motes live
 *  in the lamp/lantern light; sparkles sit on the snowy deck. */
export const PARTICLE_LAYERS: ParticleLayer[] = [
  makeLayer('snow-bg', 'snow', 650, 7101, {x: [-16, 16], y: [0, 14], z: [-20, -5]}, [0.05, 0.1], [0.35, 0.62]),
  makeLayer('snow-mid', 'snow', 600, 7202, {x: [-11, 11], y: [0, 11], z: [-5, 3.5]}, [0.06, 0.12], [0.8, 0.97]),
  makeLayer('snow-fg-bokeh', 'snow', 120, 7303, {x: [-8, 8], y: [0, 9], z: [3.5, 9]}, [0.22, 0.46], [0.12, 0.27]),
  makeLayer('light-dust', 'dust', 170, 7404, {x: [-4.5, 4.5], y: [0.3, 4.6], z: [-3.5, 3]}, [0.025, 0.055], [0.35, 0.85]),
  makeLayer('deck-sparkle', 'sparkle', 240, 7505, {x: [-4.3, 4.3], y: [0.03, 0.1], z: [-6, 6]}, [0.03, 0.07], [0.4, 1]),
];

/** World position of a particle at a frame — the exact formula the scene
 *  uses to fill its Points buffers, so gate projection matches pixels. */
export function particlePos(layer: ParticleLayer, p: Particle, frame: number): Vec3 {
  if (layer.kind === 'sparkle') return [p.x, p.y, p.z];
  const span = layer.fallRange;
  const fall = layer.kind === 'snow' ? 0.052 : 0.008;
  const y = ((p.y - frame * fall * p.speed) % span + span) % span;
  const sway = layer.kind === 'snow' ? 0.38 : 0.16;
  return [
    p.x + frame * layer.wind * p.speed + Math.sin(frame * 0.055 + p.phase) * sway,
    y + (layer.kind === 'dust' ? 0.3 : 0),
    p.z + Math.cos(frame * 0.04 + p.phase) * 0.12,
  ];
}

/** Twinkle multiplier for dust/sparkle (snow stays steady). */
export const particleAlpha = (layer: ParticleLayer, p: Particle, frame: number): number => {
  if (layer.kind === 'snow') return p.alpha;
  const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(frame * 0.22 + p.phase * 3), 2);
  return p.alpha * tw;
};

/** Projected on-screen diameter in px at 1080x1920 (pinhole, FOV vertical).
 *  Phone readability: divide by ~2.77 for a 390px-wide phone. */
export const projectedPx = (sizeWorld: number, dist: number): number =>
  (sizeWorld / Math.max(dist, 0.1)) * (HEIGHT / (2 * Math.tan((FOV * Math.PI) / 360)));
