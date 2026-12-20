// Cerpung v3 long-take choreography — SINGLE SOURCE OF TRUTH for scene+gate.
// One continuous shot, NO cuts: camera spline wide -> medium -> CU -> wide.
// Pure function of frame. Arm joints are explicit (shoulder+elbow+grip) so
// hands are FK-placed and always connected to the torso layer stack.
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoother = (t: number) => { const x = clamp01(t); return x * x * x * (x * (x * 6 - 15) + 10); };
const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
const ease = (f: number, a: number, b: number) => smoother(seg(f, a, b));

export const V3_FPS = 30;
export const V3_FRAMES = 450; // 15 s long take
export type Vec3 = [number, number, number];
export type Who = 'keeper' | 'kid';
export type Arm = {shoulder: number; elbow: number; grip: number}; // rad, rad, 0 open..1 grip
export type CharV3 = {
  who: Who; pos: Vec3; height: number; turn: number;
  eyes: 'open' | 'wide' | 'happy' | 'closed'; browsUp: boolean; mouth: number;
  bob: number; squash: number; lean: number; walkAmt: number; walkPhase: number;
  armL: Arm; armR: Arm; azimuthDeg: number; rotY: number; residualYawDeg: number;
};
export type FrameV3 = {
  frame: number; cut: boolean; camPos: Vec3; camLook: Vec3; shotLabel: string;
  keeper: CharV3; kid: CharV3;
  focus: {target: string; amount: number; actionFrame: number};
  shadow: {lightDir: Vec3; shadowDir: Vec3; source: string};
  prop2d: boolean; line: string; speaker: Who;
};

// Dominant light declared per shot: warm pier lamp camera-right + moon.
// lightDir points TOWARD the dominant source; shadows fall opposite.
const norm2 = (x: number, z: number): Vec3 => {
  const l = Math.hypot(x, z); return [x / l, 0, z / l];
};
export const LIGHT_DIR = norm2(0.78, 0.45);
export const SHADOW_DIR = norm2(-0.78, -0.45);
export const FOCUS_ACTION_FRAME = 330; // Mia gasp+hop; rack must ARRIVE here

// Camera spline keyframes (frame, pos, look): wide -> medium -> CU -> wide,
// truck/push/pedestal only, azimuth stays in frontal cone. Catmull-Rom.
const CAM_KEYS: {f: number; pos: Vec3; look: Vec3; label: string}[] = [
  {f: 0, pos: [-2.2, 4.6, 17.5], look: [0, 2.2, -1], label: 'wide walk-in'},
  {f: 105, pos: [1.2, 3.3, 14.6], look: [-0.1, 2.05, -0.3], label: 'medium two-shot'},
  {f: 210, pos: [1.9, 2.8, 11.2], look: [0.25, 1.95, 0.1], label: 'push to Mia'},
  {f: 330, pos: [2.55, 2.35, 6.6], look: [1.28, 1.95, 0.35], label: 'CU gasp (focus lands)'},
  {f: 390, pos: [1.2, 3.0, 10.5], look: [0.2, 2.0, -0.2], label: 'pull-back'},
  {f: 449, pos: [-1.4, 4.4, 16.2], look: [-0.1, 2.3, -1.2], label: 'wide hero wave'},
];
const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
    + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
function camAt(f: number): {pos: Vec3; look: Vec3; label: string} {
  let i = 0;
  while (i < CAM_KEYS.length - 2 && f >= CAM_KEYS[i + 1].f) i++;
  const k1 = CAM_KEYS[i], k2 = CAM_KEYS[i + 1];
  const k0 = CAM_KEYS[Math.max(0, i - 1)], k3 = CAM_KEYS[Math.min(CAM_KEYS.length - 1, i + 2)];
  const t = smoother((f - k1.f) / (k2.f - k1.f));
  const mix = (a: Vec3, b: Vec3, c: Vec3, d: Vec3): Vec3 =>
    [0, 1, 2].map((j) => catmull(a[j], b[j], c[j], d[j], t)) as Vec3;
  return {pos: mix(k0.pos, k1.pos, k2.pos, k3.pos),
    look: mix(k0.look, k1.look, k2.look, k3.look), label: k2.label};
}

const blinking = (frame: number, offset: number) => {
  const cycle = [83, 97, 71, 113, 89]; let t = frame + offset, i = 0;
  while (t >= cycle[i % cycle.length]) { t -= cycle[i % cycle.length]; i++; }
  return t < 4;
};
const mouthAt = (f: number, active: boolean) => active
  ? Math.round(clamp01(0.2 + 0.8 * Math.abs(Math.sin(f * 0.6))) * 5) / 5 : 0;
const arm = (shoulder: number, elbow: number, grip = 0): Arm => ({shoulder, elbow, grip});
const mixArm = (a: Arm, b: Arm, t: number): Arm => ({
  shoulder: lerp(a.shoulder, b.shoulder, t),
  elbow: lerp(a.elbow, b.elbow, t), grip: lerp(a.grip, b.grip, t)});

type Raw = Omit<CharV3, 'azimuthDeg' | 'rotY' | 'residualYawDeg'>;
export function poseV3At(frame: number): FrameV3 {
  const f = Math.max(0, Math.min(V3_FRAMES - 1, frame));
  const cam = camAt(f);
  // --- Mia: walks in holding 2D lantern (left hand grip whole take),
  // right hand waves -> listens -> gasp wave at CU -> hero wave.
  const wp = ease(f, 4, 96);
  const walkAmt = Math.sin(clamp01(seg(f, 4, 96)) * Math.PI) ** 0.5;
  const phase = wp * 5.0;
  const hop = Math.sin(seg(f, 330, 366) * Math.PI) * 0.3;
  const waveAmp = Math.sin(f * 0.55) * 0.35;
  const kidArmR = f < 96 ? mixArm(arm(0.25, -0.3), arm(2.55 + waveAmp, -0.55), ease(f, 12, 30))
    : f < 300 ? mixArm(arm(2.55, -0.55), arm(0.3, -0.45), ease(f, 96, 130))
    : mixArm(arm(0.3, -0.45), arm(2.6 + waveAmp, -0.6), ease(f, 318, 336));
  const kid: Raw = {
    who: 'kid', height: 2.55,
    pos: [lerp(3.0, 1.2, wp), 0, lerp(1.5, 0.35, wp)],
    turn: -0.7 + 0.55 * ease(f, 84, 140) + 0.25 * ease(f, 380, 430),
    eyes: blinking(f, 57) ? 'closed' : f >= 330 && f < 372 ? 'wide' : f > 390 ? 'happy' : 'open',
    browsUp: f < 60 || (f >= 318 && f < 380),
    mouth: mouthAt(f, (f > 20 && f < 92) || (f >= 330 && f < 368) || f > 404),
    bob: Math.abs(Math.sin(phase * Math.PI)) * 0.09 * walkAmt + hop,
    squash: 1 - 0.03 * Math.abs(Math.cos(phase * Math.PI)) * walkAmt
      - 0.07 * seg(f, 318, 330) * (1 - seg(f, 330, 344))
      + 0.04 * Math.sin(seg(f, 330, 366) * Math.PI),
    lean: -0.05 * walkAmt + Math.sin(f * 0.05) * 0.012,
    walkAmt, walkPhase: phase,
    armL: arm(1.12 + Math.sin(f * 0.09) * 0.05, -1.48, 1), // grip lantern handle
    armR: kidArmR,
  };
  // --- Keeper: welcomes (open palm), points up at light, explains, waves.
  const point = ease(f, 128, 152) * (1 - ease(f, 196, 224));
  const keeper: Raw = {
    who: 'keeper', height: 3.45, pos: [-1.25, 0, -0.35],
    turn: 0.55 - 0.75 * point + 0.35 * ease(f, 380, 430),
    eyes: blinking(f, 31) ? 'closed' : f > 390 ? 'happy' : 'open',
    browsUp: f > 120 && f < 210,
    mouth: mouthAt(f, f > 118 && f < 214),
    bob: -0.06 * seg(f, 118, 130) * (1 - seg(f, 130, 146))
      + 0.05 * Math.sin(seg(f, 140, 170) * Math.PI),
    squash: 1 - 0.04 * seg(f, 118, 130) * (1 - seg(f, 130, 148)),
    lean: Math.sin(f * 0.045) * 0.014 - 0.05 * point,
    walkAmt: 0, walkPhase: 0,
    armL: mixArm(arm(0.85, -0.5), arm(2.35, -0.18), point), // point up-left
    armR: f < 380 ? arm(0.28, -0.4 + Math.sin(f * 0.07) * 0.06)
      : mixArm(arm(0.28, -0.4), arm(2.6 - waveAmp, 0.55), ease(f, 384, 402)),
  };
  const finish = (c: Raw): CharV3 => {
    const az = (Math.atan2(cam.pos[0] - c.pos[0], cam.pos[2] - c.pos[2]) * 180) / Math.PI;
    const rotY = (az * 0.72 * Math.PI) / 180;
    return {...c, azimuthDeg: az, rotY, residualYawDeg: Math.abs(az * 0.28)};
  };
  // Rack focus: starts on keeper/background, pull 306->330, ARRIVES exactly
  // at the gasp action frame, holds. No hunting: monotonic smootherstep.
  const focusAmt = Math.pow(ease(f, 306, FOCUS_ACTION_FRAME), 1.6); // >=0.95 lands f327-330, at action
  const lines: [number, Who, string][] = [
    [0, 'kid', 'Keeper! The light blinked twice!'],
    [118, 'keeper', 'Twice means a ship is answering.'],
    [330, 'kid', 'It answered us?!'],
    [404, 'kid', 'Good night, ship!'],
  ];
  const line = [...lines].reverse().find(([from]) => f >= from) ?? lines[0];
  return {
    frame: f, cut: false, camPos: cam.pos, camLook: cam.look, shotLabel: cam.label,
    keeper: finish(keeper), kid: finish(kid),
    focus: {target: focusAmt < 0.5 ? 'keeper/background' : 'kid', amount: focusAmt,
      actionFrame: FOCUS_ACTION_FRAME},
    shadow: {lightDir: LIGHT_DIR, shadowDir: SHADOW_DIR,
      source: 'warm pier lamp camera-right + moon'},
    prop2d: true, speaker: line[1], line: line[2],
  };
}
