// CerpungV4 — user-approved CerpungMotionTest visual basis, LOCKED
// (particles 3 snow planes + gold dust + sparkle, beam/shaft, mist, glitter,
// deck reflections, practical glow, FG bokeh, grade — none removed), with
// the six v3 fixes layered ON TOP, no scene rewrite:
//  1. FK hands/layering (charTexture from CerpungV3: far-arm < legs < torso
//     + shoulder caps < head < near-arm < 2D prop < grip hand).
//  2. Rack focus arrives with the gasp action (f330, gate-asserted).
//  3. ONE long take, zero cuts: spline camera wide->CU->wide (cerpungV4Data).
//  4. Directional contact + cast shadow opposite the declared dominant
//     light (lamp/moon camera-right), feet planted.
//  5. Procedural textures (wood/stone/snow/shingle/plaster) on deck + set.
//  6. Held lantern is a 2D outlined card in Mia's grip; 3D = unheld set.
// Pure function of frame: seeded RNG only, no wall clock / Math.random.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {
  Halo, LampPost, Lighthouse, PALETTES, Pier, Post, SeaAndShore,
  Sky, radialTexture,
} from './CerpungStoryTest';
import {
  CharState, PARTICLE_LAYERS,
  ParticleLayer, Who, particleAlpha, particlePos,
} from './cerpungMotionData';
import {CharV3} from './cerpungV3Data';
import {FrameV4, V4_FPS, V4_FRAMES, poseV4At} from './cerpungV4Data';
import {
  charTexture, plasterTex, shingleTex, snowTex, stoneTex, woodTex,
} from './CerpungV3';
import {clamp01, lerp, mulberry32} from '../lib/rng';

export {V4_FPS, V4_FRAMES};
const OUTLINE = '#15142b';
const W = 640;
const H = 880;

/* ------------------------------------------------------------------ */
/* Canvas helpers                                                      */
/* ------------------------------------------------------------------ */
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
};
const fillStroke = (c: CanvasRenderingContext2D, fill: string | CanvasGradient, lw = 13) => {
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = lw;
  c.strokeStyle = OUTLINE;
  c.lineJoin = 'round';
  c.stroke();
};
const circle = (c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, lw = 11) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  fillStroke(c, fill, lw);
};
const limb = (
  c: CanvasRenderingContext2D,
  x1: number, y1: number, x2: number, y2: number, x3: number, y3: number,
  color: string, width = 78,
) => {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const [w, col] of [[width + 24, OUTLINE], [width, color]] as const) {
    c.beginPath();
    c.moveTo(x1, y1);
    c.quadraticCurveTo(x2, y2, x3, y3);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
};
const grad = (c: CanvasRenderingContext2D, y0: number, y1: number, a: string, b: string) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
};
/** Subtle fabric grain so coats are not flat vector fills. */
const fabric = (c: CanvasRenderingContext2D, seed: number, x0: number, y0: number, x1: number, y1: number) => {
  const rng = mulberry32(seed);
  c.save();
  c.beginPath();
  c.rect(x0, y0, x1 - x0, y1 - y0);
  c.clip();
  for (let i = 0; i < 260; i++) {
    c.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,20,0.06)';
    c.fillRect(x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0), 3.2, 2);
  }
  c.restore();
};
const snowDust = (c: CanvasRenderingContext2D, seed: number, cx: number, cy: number, spread: number) => {
  const rng = mulberry32(seed);
  c.fillStyle = 'rgba(230,240,252,0.9)';
  for (let i = 0; i < 26; i++) {
    c.beginPath();
    c.arc(cx + (rng() - 0.5) * spread, cy + (rng() - 0.5) * 16, 2 + rng() * 4.5, 0, Math.PI * 2);
    c.fill();
  }
};

type Eyes = CharState['eyes'];
const drawEyes = (
  c: CanvasRenderingContext2D, cx: number, cy: number, dx: number, r: number,
  eyes: Eyes, turn: number,
) => {
  for (const s of [-1, 1]) {
    // 3/4 cheat in the artwork: far eye sits closer to the nose + smaller
    const far = Math.sign(turn) === -s && Math.abs(turn) > 0.15;
    const x = cx + s * dx * (far ? 0.72 : 1) + turn * 22;
    const er = r * (far ? 0.82 : 1);
    if (eyes === 'happy') {
      c.beginPath();
      c.arc(x, cy + er * 0.35, er * 0.95, Math.PI * 1.12, Math.PI * 1.88);
      c.lineWidth = 11;
      c.strokeStyle = OUTLINE;
      c.lineCap = 'round';
      c.stroke();
    } else if (eyes === 'closed') {
      c.beginPath();
      c.arc(x, cy - er * 0.25, er * 0.9, Math.PI * 0.15, Math.PI * 0.85);
      c.lineWidth = 10;
      c.strokeStyle = OUTLINE;
      c.lineCap = 'round';
      c.stroke();
    } else {
      const rr2 = eyes === 'wide' ? er * 1.3 : er;
      c.beginPath();
      c.ellipse(x, cy, rr2 * 0.82, rr2, 0, 0, Math.PI * 2);
      fillStroke(c, '#e6eef6', 8);
      circle(c, x + turn * 9, cy + rr2 * 0.12, rr2 * 0.46, '#20203c', 0.1);
      circle(c, x + turn * 9 + rr2 * 0.16, cy - rr2 * 0.1, rr2 * 0.16, '#ffffff', 0.1);
    }
  }
};
const drawMouth = (c: CanvasRenderingContext2D, x: number, y: number, mouth: number) => {
  if (mouth < 0.08) {
    c.beginPath();
    c.arc(x, y - 6, 27, Math.PI * 0.18, Math.PI * 0.82);
    c.lineWidth = 10;
    c.strokeStyle = '#4a2432';
    c.lineCap = 'round';
    c.stroke();
    return;
  }
  const w = 25 + mouth * 12;
  const h = 10 + mouth * 34;
  c.beginPath();
  c.ellipse(x, y + h * 0.25, w, h, 0, 0, Math.PI * 2);
  fillStroke(c, '#5b2430', 9);
  c.beginPath();
  c.ellipse(x, y + h * 0.72, w * 0.62, h * 0.42, 0, 0, Math.PI);
  c.fillStyle = '#e77d8c';
  c.fill();
  c.beginPath();
  c.ellipse(x, y - h * 0.52, w * 0.8, h * 0.34, 0, 0, Math.PI);
  c.fillStyle = '#e8e2d2';
  c.fill();
};
const cheek = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = 'rgba(244,130,130,0.45)';
  c.fill();
};

/** Legs: stand / walkA / walkB / hop. Feet offset toward travel direction
 *  (drawn 3/4), boots stay readable — never a side-profile silhouette. */
const drawLegs = (
  c: CanvasRenderingContext2D, variant: number, turn: number,
  trouser: string, boot: string, bootTrim: string,
) => {
  const dir = Math.sign(turn) || 1;
  const hipL: [number, number] = [272, 652];
  const hipR: [number, number] = [368, 652];
  let footL: [number, number], footR: [number, number];
  let kneeL: [number, number], kneeR: [number, number];
  if (variant === 1) { // left steps toward travel, right trails
    footL = [272 + dir * 88, 806]; kneeL = [272 + dir * 58, 724];
    footR = [368 - dir * 74, 792]; kneeR = [368 - dir * 30, 730];
  } else if (variant === 2) {
    footR = [368 + dir * 88, 806]; kneeR = [368 + dir * 58, 724];
    footL = [272 - dir * 74, 792]; kneeL = [272 - dir * 30, 730];
  } else if (variant === 3) { // hop: knees bent, feet tucked
    footL = [258, 768]; kneeL = [238, 706];
    footR = [384, 768]; kneeR = [404, 706];
  } else {
    footL = [262 + turn * 18, 812]; kneeL = [268, 730];
    footR = [378 + turn * 18, 812]; kneeR = [372, 730];
  }
  limb(c, hipL[0], hipL[1], kneeL[0], kneeL[1], footL[0], footL[1] - 18, trouser, 56);
  limb(c, hipR[0], hipR[1], kneeR[0], kneeR[1], footR[0], footR[1] - 18, trouser, 56);
  for (const [fx, fy] of [footL, footR]) {
    rr(c, fx - 50 + dir * 8, fy - 34, 106, 58, 22);
    fillStroke(c, boot);
    rr(c, fx - 50 + dir * 8, fy - 34, 106, 12, 6);
    c.fillStyle = bootTrim;
    c.fill();
  }
};

type BodySpec = {
  who: Who; pose: CharState['pose']; mouth: number; eyes: Eyes;
  browsUp: boolean; turn: number; legVariant: number;
};

function drawKeeperBody(c: CanvasRenderingContext2D, spec: BodySpec) {
  const t = spec.turn;
  drawLegs(c, spec.legVariant, t, '#2b3358', '#3a2a33', '#aebfd8');
  // baked arms only for wow/lantern; otherwise pivot arms are separate layers
  if (spec.pose === 'wow') {
    limb(c, 222, 405, 128, 330, 118, 218, '#14586e');
    limb(c, 418, 405, 512, 330, 522, 218, '#14586e');
    circle(c, 118, 208, 34, '#f2b98a');
    circle(c, 522, 208, 34, '#f2b98a');
  }
  // coat (shoulder line skews with drawn turn)
  c.beginPath();
  c.moveTo(212 + t * 14, 362);
  c.quadraticCurveTo(320 + t * 10, 322, 428 + t * 14, 362);
  c.quadraticCurveTo(462, 520, 470, 688);
  c.quadraticCurveTo(320, 716, 170, 688);
  c.quadraticCurveTo(178, 520, 212 + t * 14, 362);
  c.closePath();
  fillStroke(c, grad(c, 330, 730, '#1d7d99', '#0f4a63'), 14);
  fabric(c, 9101, 180, 350, 465, 715);
  // shade the far side of the coat (drawn volume, not geometric yaw)
  c.beginPath();
  if (t >= 0) {
    c.moveTo(212, 362); c.quadraticCurveTo(182, 520, 176, 700);
    c.quadraticCurveTo(232, 716, 252, 706); c.quadraticCurveTo(238, 520, 248, 360);
  } else {
    c.moveTo(428, 362); c.quadraticCurveTo(458, 520, 464, 700);
    c.quadraticCurveTo(408, 716, 388, 706); c.quadraticCurveTo(402, 520, 392, 360);
  }
  c.closePath();
  c.fillStyle = 'rgba(10,30,60,0.28)';
  c.fill();
  // shoulder caps hide the pivot-arm joints
  circle(c, 222 + t * 10, 408, 47, '#17617a');
  circle(c, 418 + t * 10, 408, 47, '#17617a');
  snowDust(c, 9102, 238, 352, 90);
  snowDust(c, 9103, 404, 352, 90);
  // shirt V + buttons + belt + pockets
  c.beginPath();
  c.moveTo(282 + t * 16, 356); c.lineTo(358 + t * 16, 356); c.lineTo(320 + t * 16, 452);
  c.closePath();
  fillStroke(c, '#f3e3c2', 9);
  for (const y of [492, 556]) circle(c, 320 + t * 16, y, 13, '#f3c848', 7);
  rr(c, 186, 614, 268, 44, 14); fillStroke(c, '#26304f', 10);
  rr(c, 292 + t * 14, 620, 56, 32, 8); fillStroke(c, '#f3c848', 8);
  rr(c, 206, 528, 66, 56, 12); fillStroke(c, '#17617a', 9);
  rr(c, 368, 528, 66, 56, 12); fillStroke(c, '#17617a', 9);
  // scarf neck wrap (tail is a separate secondary-motion layer)
  rr(c, 228 + t * 12, 322, 184, 64, 30);
  fillStroke(c, grad(c, 322, 386, '#4fd8ec', '#25a8c4'), 12);
  // head
  circle(c, 204 + t * 20, 238, 30, '#f2b98a');
  circle(c, 436 + t * 20, 238, 30, '#f2b98a');
  circle(c, 320 + t * 20, 228, 120, '#f6c08e', 13);
  circle(c, 214 + t * 20, 196, 38, '#eef3f7', 9);
  circle(c, 426 + t * 20, 196, 38, '#eef3f7', 9);
  // beard
  c.beginPath();
  c.moveTo(214 + t * 24, 210);
  c.quadraticCurveTo(206 + t * 26, 360, 268 + t * 28, 430);
  c.quadraticCurveTo(320 + t * 28, 478, 372 + t * 28, 430);
  c.quadraticCurveTo(434 + t * 24, 360, 426 + t * 24, 210);
  c.quadraticCurveTo(392 + t * 24, 322, 320 + t * 24, 330);
  c.quadraticCurveTo(248 + t * 24, 322, 214 + t * 24, 210);
  c.closePath();
  fillStroke(c, grad(c, 220, 470, '#e6eef6', '#b9cddd'), 12);
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.moveTo(252 + i * 46 + t * 26, 356);
    c.quadraticCurveTo(246 + i * 46 + t * 27, 408, 262 + i * 42 + t * 28, 438);
    c.lineWidth = 7; c.strokeStyle = '#b7cadd'; c.lineCap = 'round'; c.stroke();
  }
  cheek(c, 240 + t * 24, 262, 26);
  cheek(c, 400 + t * 24, 262, 26);
  drawEyes(c, 320 + t * 20, 216, 50, 21, spec.eyes, t);
  for (const s of [-1, 1]) {
    c.beginPath();
    const by = spec.browsUp ? 160 : 170;
    c.moveTo(320 + t * 20 + s * 82, by + 8);
    c.quadraticCurveTo(320 + t * 20 + s * 50, by - 16, 320 + t * 20 + s * 20, by + 4);
    c.lineWidth = 13; c.strokeStyle = '#dfe9f2'; c.lineCap = 'round'; c.stroke();
  }
  c.beginPath();
  c.ellipse(320 + t * 30, 262, 24, 30, 0, 0, Math.PI * 2);
  fillStroke(c, '#eda878', 9);
  c.beginPath(); c.ellipse(288 + t * 28, 306, 40, 18, 0.35, 0, Math.PI * 2); fillStroke(c, '#e6eef6', 8);
  c.beginPath(); c.ellipse(352 + t * 28, 306, 40, 18, -0.35, 0, Math.PI * 2); fillStroke(c, '#e6eef6', 8);
  drawMouth(c, 320 + t * 28, 344, spec.mouth);
  // captain cap
  c.beginPath();
  c.arc(320 + t * 20, 178, 124, Math.PI, 0);
  c.quadraticCurveTo(320 + t * 20, 138, 196 + t * 20, 178);
  c.closePath();
  fillStroke(c, grad(c, 52, 182, '#2c4176', '#1b2a52'), 13);
  rr(c, 188 + t * 22, 158, 264, 40, 20); fillStroke(c, '#141f3d', 11);
  rr(c, 188 + t * 22, 158, 264, 14, 7); c.fillStyle = '#37c8dc'; c.fill();
  circle(c, 320 + t * 26, 116, 27, '#f3c848', 9);
  c.beginPath();
  c.moveTo(312 + t * 26, 130); c.lineTo(316 + t * 26, 104);
  c.lineTo(324 + t * 26, 104); c.lineTo(328 + t * 26, 130);
  c.closePath();
  c.fillStyle = '#7a4a12'; c.fill();
  snowDust(c, 9104, 312 + t * 20, 58, 110);
}

function drawKidBody(c: CanvasRenderingContext2D, spec: BodySpec) {
  const t = spec.turn;
  drawLegs(c, spec.legVariant, t, '#33406e', '#c93b4a', '#e0cda4');
  if (spec.pose === 'wow') {
    limb(c, 226, 412, 128, 420, 150, 300, '#e06820', 72);
    limb(c, 414, 412, 512, 420, 490, 300, '#e06820', 72);
    circle(c, 150, 288, 36, '#177e8c');
    circle(c, 490, 288, 36, '#177e8c');
  } else if (spec.pose === 'lantern') {
    limb(c, 226, 412, 200, 540, 262, 588, '#e06820', 72);
    limb(c, 414, 412, 440, 540, 378, 588, '#e06820', 72);
  }
  // parka
  c.beginPath();
  c.moveTo(218 + t * 14, 372);
  c.quadraticCurveTo(320 + t * 10, 332, 422 + t * 14, 372);
  c.quadraticCurveTo(458, 530, 464, 682);
  c.quadraticCurveTo(320, 710, 176, 682);
  c.quadraticCurveTo(182, 530, 218 + t * 14, 372);
  c.closePath();
  fillStroke(c, grad(c, 340, 725, '#ff9a3c', '#e85d16'), 14);
  fabric(c, 9201, 185, 360, 460, 710);
  c.beginPath();
  if (t >= 0) {
    c.moveTo(218, 372); c.quadraticCurveTo(188, 530, 182, 696);
    c.quadraticCurveTo(234, 712, 254, 702); c.quadraticCurveTo(240, 530, 250, 368);
  } else {
    c.moveTo(422, 372); c.quadraticCurveTo(452, 530, 458, 696);
    c.quadraticCurveTo(406, 712, 386, 702); c.quadraticCurveTo(400, 530, 390, 368);
  }
  c.closePath();
  c.fillStyle = 'rgba(120,40,0,0.24)';
  c.fill();
  circle(c, 226 + t * 10, 414, 45, '#e06820');
  circle(c, 414 + t * 10, 414, 45, '#e06820');
  // zipper + strap + patch + pockets + fur hem
  c.beginPath(); c.moveTo(320 + t * 16, 392); c.lineTo(320 + t * 16, 690);
  c.lineWidth = 10; c.strokeStyle = '#8a3c10'; c.stroke();
  c.beginPath(); c.moveTo(238, 392); c.lineTo(404, 640);
  c.lineWidth = 34; c.strokeStyle = '#177e8c'; c.stroke();
  circle(c, 252, 512, 30, '#f3c848', 9);
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? 9 : 20;
    const x = 252 + Math.cos(a) * rad, y = 512 + Math.sin(a) * rad;
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.closePath(); c.fillStyle = '#fff3cf'; c.fill();
  rr(c, 206, 566, 62, 52, 12); fillStroke(c, '#e06820', 9);
  rr(c, 372, 566, 62, 52, 12); fillStroke(c, '#e06820', 9);
  for (let i = 0; i < 7; i++) circle(c, 206 + i * 38, 680, 21, '#f0e0c2', 0.1);
  if (spec.pose === 'lantern') {
    circle(c, 262, 592, 36, '#177e8c');
    circle(c, 378, 592, 36, '#177e8c');
  }
  // scarf neck wrap (tail separate)
  rr(c, 232 + t * 12, 318, 176, 58, 28);
  fillStroke(c, grad(c, 318, 376, '#ffd968', '#f0b62e'), 12);
  // hood + fur ring + face (face shifts inside hood with drawn turn)
  circle(c, 320 + t * 8, 222, 158, '#d9550f', 14);
  circle(c, 320 + t * 8, 222, 136, '#f0e0c2', 10);
  // fur strokes
  const rng = mulberry32(9202);
  c.strokeStyle = 'rgba(180,150,110,0.55)';
  c.lineWidth = 4;
  for (let i = 0; i < 42; i++) {
    const a = rng() * Math.PI * 2;
    const r0 = 118 + rng() * 14;
    c.beginPath();
    c.moveTo(320 + t * 8 + Math.cos(a) * r0, 222 + Math.sin(a) * r0);
    c.lineTo(320 + t * 8 + Math.cos(a) * (r0 + 13), 222 + Math.sin(a) * (r0 + 13));
    c.stroke();
  }
  circle(c, 320 + t * 26, 230, 104, '#f8c69c', 12);
  c.beginPath();
  c.arc(320 + t * 26, 222, 102, Math.PI * 1.08, Math.PI * 1.92);
  c.quadraticCurveTo(372 + t * 26, 168, 338 + t * 26, 196);
  c.quadraticCurveTo(320 + t * 26, 158, 296 + t * 26, 194);
  c.quadraticCurveTo(264 + t * 26, 164, 222 + t * 26, 210);
  c.closePath();
  fillStroke(c, '#5a3620', 9);
  cheek(c, 248 + t * 26, 272, 24);
  cheek(c, 392 + t * 26, 272, 24);
  c.fillStyle = '#c47a4a';
  for (const [x, y] of [[262, 258], [282, 266], [358, 266], [378, 258]] as const) {
    c.beginPath(); c.arc(x + t * 26, y, 4.5, 0, Math.PI * 2); c.fill();
  }
  drawEyes(c, 320 + t * 26, 232, 46, 23, spec.eyes, t);
  for (const s of [-1, 1]) {
    c.beginPath();
    const by = spec.browsUp ? 188 : 198;
    c.moveTo(320 + t * 26 + s * 74, by + 6);
    c.quadraticCurveTo(320 + t * 26 + s * 46, by - 14, 320 + t * 26 + s * 20, by + 2);
    c.lineWidth = 11; c.strokeStyle = '#5a3620'; c.lineCap = 'round'; c.stroke();
  }
  c.beginPath();
  c.ellipse(320 + t * 36, 268, 13, 16, 0, 0, Math.PI * 2);
  fillStroke(c, '#efa97e', 7);
  drawMouth(c, 320 + t * 32, 306, spec.mouth);
  snowDust(c, 9203, 312 + t * 8, 72, 120);
}

/** Pivot arm: sleeve + hand/mitten hanging from shoulder pivot (top centre). */
function drawArm(c: CanvasRenderingContext2D, who: Who) {
  const sleeve = who === 'keeper' ? '#14586e' : '#e06820';
  limb(c, 110, 24, 104, 170, 110, 292, sleeve, who === 'keeper' ? 80 : 74);
  // cuff
  rr(c, 66, 252, 88, 34, 14);
  fillStroke(c, who === 'keeper' ? '#0f4a63' : '#f0e0c2', 9);
  if (who === 'keeper') {
    circle(c, 110, 322, 36, '#f2b98a');
    limb(c, 110, 300, 128, 262, 138, 232, '#f2b98a', 24); // thumb hint
  } else {
    circle(c, 110, 322, 38, '#177e8c');
    circle(c, 110, 312, 15, '#37c8dc', 0.1);
  }
}
/** Scarf tail with stripes + fringe, pivot at top. */
function drawScarfTail(c: CanvasRenderingContext2D, who: Who) {
  const main = who === 'keeper' ? '#37c8dc' : '#f3c848';
  const dark = who === 'keeper' ? '#1d8fa8' : '#d99a1e';
  rr(c, 38, 6, 64, 238, 24);
  fillStroke(c, main, 11);
  for (const y of [58, 104, 150, 196]) {
    rr(c, 40, y, 60, 17, 6);
    c.fillStyle = dark;
    c.fill();
  }
  c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.moveTo(48 + i * 12, 244);
    c.lineTo(45 + i * 13, 282);
    c.lineWidth = 9;
    c.strokeStyle = dark;
    c.stroke();
  }
}

const texCache = new Map<string, THREE.CanvasTexture>();
const makeTex = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, blur = 0) => {
  const hit = texCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx);
  let out = canvas;
  if (blur > 0) {
    out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const octx = out.getContext('2d')!;
    octx.filter = `blur(${blur}px)`;
    octx.drawImage(canvas, 0, 0);
  }
  const tex = new THREE.CanvasTexture(out);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  texCache.set(key, tex);
  return tex;
};
const bodyTexture = (spec: BodySpec, blurLevel: number) => {
  const turnQ = Math.round(spec.turn * 4) / 4;
  const key = `body|${spec.who}|${spec.pose}|${spec.mouth.toFixed(2)}|${spec.eyes}|${spec.browsUp}|${turnQ}|${spec.legVariant}|${blurLevel}`;
  return makeTex(key, W, H, (c) => {
    const s = {...spec, turn: turnQ};
    if (spec.who === 'keeper') drawKeeperBody(c, s);
    else drawKidBody(c, s);
  }, blurLevel * 5);
};
const armTexture = (who: Who) => makeTex(`arm|${who}`, 220, 380, (c) => drawArm(c, who));
const scarfTexture = (who: Who) => makeTex(`scarf|${who}`, 140, 300, (c) => drawScarfTail(c, who));

/* ------------------------------------------------------------------ */
/* Rim-lit card layer + layered character                              */
/* ------------------------------------------------------------------ */
const RimLayer: React.FC<{
  tex: THREE.Texture; w: number; h: number; rim: string;
  rimDir: [number, number]; position?: [number, number, number];
  scaleX?: number; renderOrder?: number;
}> = ({tex, w, h, rim, rimDir, position = [0, 0, 0], scaleX = 1, renderOrder = 4}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: {value: tex},
          uRim: {value: new THREE.Color(rim).multiplyScalar(1.25)},
          uDir: {value: new THREE.Vector2(rimDir[0], rimDir[1])},
        },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform sampler2D uMap; uniform vec3 uRim; uniform vec2 uDir; varying vec2 vUv;
          void main(){
            vec4 c = texture2D(uMap, vUv);
            if (c.a < 0.03) discard;
            float aOut = texture2D(uMap, vUv + uDir * vec2(0.016, 0.012)).a;
            float aOut2 = texture2D(uMap, vUv + uDir * vec2(0.036, 0.027)).a;
            float rimBand = clamp((c.a - aOut) * 1.6, 0.0, 1.0) * 0.95
                          + clamp((c.a - aOut2) * 1.2, 0.0, 1.0) * 0.38;
            vec3 col = c.rgb * (0.9 + vUv.y * 0.1);
            col = mix(col, uRim, clamp(rimBand, 0.0, 1.0) * 0.82);
            gl_FragColor = vec4(col, c.a);
          }`,
        transparent: true,
      }),
    [tex, rim, rimDir],
  );
  return (
    <mesh position={position} scale={[scaleX, 1, 1]} material={mat} renderOrder={renderOrder}>
      <planeGeometry args={[w, h]} />
    </mesh>
  );
};

const Character: React.FC<{
  state: CharV3; frame: number; blurLevel?: number;
  shadowDir: [number, number, number];
}> = ({state: s, frame, blurLevel = 0, shadowDir}) => {
  const shadowTex = useMemo(() => radialTexture('rgba(4,6,24,0.95)', 'rgba(4,6,24,0)'), []);
  const h = s.height;
  const w = h * (W / H);
  const isKeeper = s.who === 'keeper';
  const rim = isKeeper ? '#2fd4ec' : '#ff8a2a';
  const rimDir: [number, number] = isKeeper ? [-1, 0.4] : [1, 0.4];
  // FK layered card: hands connected, layer order far-arm<legs<torso<head<
  // near-arm<2D prop<grip (drawn in CerpungV3.charTexture).
  const tex = charTexture(s, true, frame, blurLevel);
  const breath = 1 + 0.011 * Math.sin((frame * Math.PI * 2) / 84 + (isKeeper ? 0 : 2.1));
  const sy = s.squash * breath;
  const sx = 1 - (sy - 1) * 0.65;
  // scarf secondary motion (kept from the approved basis): trails travel,
  // streams in wind, flutters with lag — never rigidly glued.
  const scarfAngle =
    0.34 * s.walkAmt * (s.turn < 0 ? 1 : -1) * Math.abs(s.turn)
    - 0.24
    + Math.sin(frame * 0.33 + (isKeeper ? 0 : 1.7)) * 0.13
    + Math.sin(s.walkPhase * Math.PI * 2 - 1.25) * 0.24 * Math.max(s.walkAmt, 0.25);
  const scarfX = w * (((isKeeper ? 410 : 240) + s.turn * 12) / W - 0.5);
  const scarfY = h * (1 - (isKeeper ? 372 : 362) / H);
  const bobScale = 1 - clamp01(s.bob / 0.35) * 0.25;
  const shAng = Math.atan2(shadowDir[0], shadowDir[2]);
  return (
    <group position={s.pos}>
      {/* directional shadow: penumbra + core contact + cast silhouette,
          all falling opposite the declared dominant light (camera-right),
          shrinking as the character leaves the deck — feet planted */}
      <mesh position={[shadowDir[0] * 0.34, 0.016, shadowDir[2] * 0.34]}
        rotation={[-Math.PI / 2, 0, shAng]} renderOrder={1} scale={[bobScale, bobScale, 1]}>
        <planeGeometry args={[w * 1.85, w * 0.95]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.34} depthWrite={false} />
      </mesh>
      <mesh position={[shadowDir[0] * 0.16, 0.022, shadowDir[2] * 0.16]}
        rotation={[-Math.PI / 2, 0, shAng]} renderOrder={1} scale={[bobScale, bobScale, 1]}>
        <planeGeometry args={[w * 1.25, w * 0.58]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
      </mesh>
      <mesh position={[shadowDir[0] * h * 0.42, 0.02, shadowDir[2] * h * 0.42]}
        rotation={[-Math.PI / 2, 0, shAng + Math.PI]} renderOrder={1}>
        <planeGeometry args={[w * 1.05, h * 0.92]} />
        <meshBasicMaterial map={tex} color="#0a0e2c" transparent
          opacity={0.3 * bobScale} depthWrite={false} />
      </mesh>
      {/* cheat angle: card yaws toward camera; feet stay planted */}
      <group rotation={[0, s.rotY, s.lean]} position={[0, s.bob, 0]}>
        <group scale={[sx, sy, 1]}>
          {/* glow silhouette (approved basis) */}
          <mesh position={[-rimDir[0] * 0.05, h / 2, -0.05]} scale={[1.035, 1.026, 1]} renderOrder={2}>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial map={tex} color={new THREE.Color(rim).multiplyScalar(1.1)}
              transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <RimLayer tex={tex} w={w} h={h} rim={rim} rimDir={rimDir}
            position={[0, h / 2, 0]} renderOrder={4} />
          {/* scarf tail: secondary motion layer in front of the coat */}
          <group position={[scarfX, scarfY, 0.035]} rotation={[0.06, 0, scarfAngle]}>
            <RimLayer tex={scarfTexture(s.who)} w={h * (140 / H)} h={h * (300 / H)}
              rim={rim} rimDir={rimDir} position={[0, -h * (150 / H), 0]} renderOrder={6} />
          </group>
          {/* Mia's hood pompom, bouncing with lag */}
          {!isKeeper && (
            <mesh position={[
              w * ((320 + s.turn * 8) / W - 0.5),
              h * (1 - 58 / H) + Math.sin(frame * 0.42 - 0.9) * 0.02
                + Math.abs(Math.sin(s.walkPhase * Math.PI - 0.8)) * 0.05 * Math.max(s.walkAmt, s.bob * 2),
              0.02,
            ]} renderOrder={5}>
              <sphereGeometry args={[h * 0.045, 16, 12]} />
              <meshStandardMaterial color="#f3c848" roughness={1} />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
};

/** Breath steam: periodic soft puffs from the mouth, drifting with the
 *  drawn facing direction — cold air made visible. */
const Breath: React.FC<{state: CharV3; frame: number}> = ({state: s, frame}) => {
  const tex = useMemo(() => radialTexture('rgba(235,244,255,0.85)', 'rgba(235,244,255,0)'), []);
  const offset = s.who === 'keeper' ? 0 : 39;
  const age = (frame + offset) % 78;
  if (age > 30) return null;
  const mouth: [number, number, number] = [
    s.pos[0] + s.turn * 0.3, s.height * 0.79 + s.bob, s.pos[2] + 0.3,
  ];
  return (
    <group>
      {[0, 1, 2].map((i) => {
        const a = clamp01((age - i * 6) / 24);
        if (a <= 0) return null;
        const scale = 0.22 + a * 0.85;
        return (
          <sprite key={i} position={[
            mouth[0] + s.turn * a * 0.55 + Math.sin(frame * 0.1 + i) * 0.05,
            mouth[1] + a * 0.34,
            mouth[2] + a * 0.18,
          ]} scale={[scale, scale * 0.78, 1]} renderOrder={7}>
            <spriteMaterial map={tex} transparent opacity={0.44 * (1 - a) * Math.min(1, a * 5)}
              depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Atmosphere particles (positions from cerpungMotionData — the gate   */
/* projects the identical field to measure on-screen readability)      */
/* ------------------------------------------------------------------ */
const PointsLayer: React.FC<{
  layer: ParticleLayer; frame: number; color: string;
  softness: number; additive?: boolean; renderOrder: number;
}> = ({layer, frame, color, softness, additive = false, renderOrder}) => {
  const size = useThree((st) => st.size);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = layer.particles.length;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(
      new Float32Array(layer.particles.map((p) => p.size)), 1));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(n), 1));
    return g;
  }, [layer]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const alp = geo.attributes.aAlpha as THREE.BufferAttribute;
  layer.particles.forEach((p, i) => {
    const [x, y, z] = particlePos(layer, p, frame);
    pos.setXYZ(i, x, y, z);
    alp.setX(i, particleAlpha(layer, p, frame));
  });
  pos.needsUpdate = true;
  alp.needsUpdate = true;
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: {value: new THREE.Color(color)},
          uScale: {value: 2262},
          uSoft: {value: softness},
        },
        vertexShader: `
          attribute float aSize; attribute float aAlpha;
          uniform float uScale; varying float vAlpha;
          void main(){
            vAlpha = aAlpha;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp(aSize * uScale / max(-mv.z, 0.1), 1.0, 220.0);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform vec3 uColor; uniform float uSoft; varying float vAlpha;
          void main(){
            float d = length(gl_PointCoord - 0.5) * 2.0;
            float a = smoothstep(1.0, uSoft, d) * vAlpha;
            if (a < 0.004) discard;
            gl_FragColor = vec4(uColor, a);
          }`,
        transparent: true,
        depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      }),
    [color, softness, additive],
  );
  mat.uniforms.uScale.value = size.height / (2 * Math.tan((46 * Math.PI) / 360));
  return <points geometry={geo} material={mat} renderOrder={renderOrder} frustumCulled={false} />;
};

/** Drifting mist sheets between pier and sea/hills: depth fog you can see. */
const Mist: React.FC<{frame: number}> = ({frame}) => {
  const tex = useMemo(() => radialTexture('rgba(168,192,232,0.55)', 'rgba(168,192,232,0)'), []);
  const sheets = useMemo(() => {
    const rng = mulberry32(7606);
    return Array.from({length: 7}, (_, i) => ({
      x: -12 + rng() * 24, y: 0.6 + rng() * 2.6, z: -7 - rng() * 10,
      w: 11 + rng() * 9, speed: 0.004 + rng() * 0.006, key: i,
    }));
  }, []);
  return (
    <group>
      {sheets.map((sh) => (
        <sprite key={sh.key}
          position={[sh.x + Math.sin(frame * sh.speed + sh.key * 2) * 2.4, sh.y, sh.z]}
          scale={[sh.w, sh.w * 0.24, 1]} renderOrder={2}>
          <spriteMaterial map={tex} transparent opacity={0.13} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
};

/** Motivated light shafts: lighthouse beam (layered cones, sweeping) and
 *  the lamp's cone down to its pool on the deck. */
const Shafts: React.FC<{frame: number}> = ({frame}) => {
  const beamAng = Math.sin(frame * 0.011) * 0.16;
  const shaftMat = (opacity: number) =>
    new THREE.ShaderMaterial({
      uniforms: {uOpacity: {value: opacity}},
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ vUv=uv; vec4 mv = modelViewMatrix * vec4(position,1.0);
          vN = normalMatrix * normal; vV = -mv.xyz;
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uOpacity; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){
          // fade at the cone silhouette so the shaft has no hard wedge edge
          float rim = abs(dot(normalize(vN), normalize(vV)));
          float a = pow(vUv.y, 1.7) * pow(rim, 1.6) * uOpacity;
          gl_FragColor = vec4(vec3(1.0, 0.78, 0.45), a); }`,
      transparent: true, depthWrite: false, side: THREE.FrontSide,
      blending: THREE.AdditiveBlending, fog: false,
    });
  const beamOuter = useMemo(() => shaftMat(0.11), []);
  const beamCore = useMemo(() => shaftMat(0.17), []);
  const lampShaft = useMemo(() => shaftMat(0.15), []);
  return (
    <group>
      <group position={[-7.4, 8.72, -19]} rotation={[0, beamAng, 0]}>
        <mesh position={[8.2, -1.15, 0]} rotation={[0, 0, Math.PI / 2 + 0.13]}
          material={beamOuter} renderOrder={2}>
          <coneGeometry args={[2.3, 17, 24, 1, true]} />
        </mesh>
        <mesh position={[8.2, -1.15, 0]} rotation={[0, 0, Math.PI / 2 + 0.13]}
          material={beamCore} renderOrder={2}>
          <coneGeometry args={[1.15, 17, 24, 1, true]} />
        </mesh>
      </group>
      {/* lamp shaft: head at (2.83, 3.38, -2.6) widening to the deck pool */}
      <mesh position={[2.83, 1.72, -2.6]} material={lampShaft} renderOrder={2}>
        <coneGeometry args={[1.85, 3.4, 24, 1, true]} />
      </mesh>
    </group>
  );
};

/** String lights along both pier rails: warm bulbs, depth lines, bokeh. */
const StringLights: React.FC<{frame: number}> = ({frame}) => {
  const bulbs = useMemo(() => {
    const out: {pos: [number, number, number]; col: string; key: number}[] = [];
    let key = 0;
    for (const x of [-4.25, 4.25]) {
      for (let span = 0; span < 4; span++) {
        const z0 = -6 + span * 3;
        for (let i = 1; i < 5; i++) {
          const t = i / 5;
          out.push({
            pos: [x, 1.02 - Math.sin(t * Math.PI) * 0.34, z0 + t * 3],
            col: ['#ffb84d', '#ffd98a', '#ff9a6b', '#ffe9a8'][(key + span) % 4],
            key: key++,
          });
        }
      }
    }
    return out;
  }, []);
  return (
    <group>
      {bulbs.map((b) => {
        const tw = 0.82 + 0.18 * Math.sin(frame * 0.14 + b.key * 1.9);
        return (
          <group key={b.key} position={b.pos}>
            <mesh>
              <sphereGeometry args={[0.055, 10, 8]} />
              <meshBasicMaterial color={b.col} />
            </mesh>
            <Halo position={[0, 0, 0.05]} scale={0.62 * tw} color={b.col} opacity={0.42 * tw} />
          </group>
        );
      })}
    </group>
  );
};

/** The ship that answers: silhouette on the sea, two-blink signal. */
export const shipBlink = (frame: number): number => {
  const pulse = (c: number) => Math.exp(-Math.pow(frame - c, 2) / 18);
  return Math.min(1, pulse(48) + pulse(70) + pulse(404) + pulse(424) + pulse(172) * 0.7);
};
const Ship: React.FC<{frame: number}> = ({frame}) => {
  const blink = shipBlink(frame);
  const bob = Math.sin(frame * 0.03) * 0.09;
  return (
    <group position={[5.8, -1.02 + bob, -25]} scale={[1.15, 1.15, 1.15]} rotation={[0, -0.35, Math.sin(frame * 0.025) * 0.012]}>
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[6.4, 1.1, 1.5]} />
        <meshStandardMaterial color="#1c2447" roughness={0.9} />
      </mesh>
      <mesh position={[3.7, 0.55, 0]} rotation={[0, 0, Math.PI / 2]}>
        <coneGeometry args={[0.75, 1.5, 4]} />
        <meshStandardMaterial color="#1c2447" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[-1.4, 1.6, 0]}>
        <boxGeometry args={[2.6, 1.1, 1.3]} />
        <meshStandardMaterial color="#2c3560" roughness={0.9} />
      </mesh>
      {[-2.2, -1.5, -0.8].map((x) => (
        <mesh key={x} position={[x, 1.65, 0.67]}>
          <planeGeometry args={[0.4, 0.36]} />
          <meshBasicMaterial color="#ffc46b" />
        </mesh>
      ))}
      {[1.2, 2.4].map((x) => (
        <mesh key={x} position={[x, 2.6, 0]}>
          <cylinderGeometry args={[0.05, 0.07, 3.4, 6]} />
          <meshStandardMaterial color="#141c38" roughness={1} />
        </mesh>
      ))}
      {/* signal lamp: blinks twice when the story says so */}
      <mesh position={[1.2, 4.35, 0]}>
        <sphereGeometry args={[0.17, 12, 10]} />
        <meshBasicMaterial color={blink > 0.25 ? '#ffe2a8' : '#8a6a3a'} />
      </mesh>
      <Halo position={[1.2, 4.35, 0.3]} scale={1.2 + blink * 3.4} color="#ffb84d"
        opacity={0.12 + blink * 0.65} />
      <mesh position={[2.4, 4.25, 0]}>
        <sphereGeometry args={[0.11, 10, 8]} />
        <meshBasicMaterial color="#ff8a6b" />
      </mesh>
      {/* reflection streak */}
      <mesh position={[0.4, -0.12, 1.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.2, 2.6]} />
        <meshBasicMaterial color="#ffab4a" transparent opacity={0.05 + blink * 0.1}
          blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

/** Footprints appearing in the snow as Mia walks in (shot 1), sled, bucket,
 *  icicles — set dressing with cause and effect. */
const Dressing: React.FC<{state: FrameV4}> = ({state}) => {
  const prints = useMemo(
    () => Array.from({length: 11}, (_, i) => {
      const t = i / 10;
      return {
        x: lerp(3.0, 1.5, t) + (i % 2 ? 0.14 : -0.14),
        z: lerp(1.35, 0.25, t) + 0.12,
        t, key: i,
      };
    }),
    [],
  );
  const walkP = clamp01((state.frame - 4) / 86);
  return (
    <group>
      {state.frame < 150 && prints.map((pr) => (
        <mesh key={pr.key} position={[pr.x, 0.018, pr.z]}
          rotation={[-Math.PI / 2, 0, 0.5]} scale={[1, 1.7, 1]} renderOrder={1}>
          <circleGeometry args={[0.11, 14]} />
          <meshBasicMaterial color="#5d74a8" transparent
            opacity={pr.t <= walkP ? 0.5 : 0} depthWrite={false} />
        </mesh>
      ))}
      {/* sled, left foreground */}
      <group position={[-3.5, 0, 4.7]} rotation={[0, 0.55, 0]}>
        {[-0.34, 0.34].map((x) => (
          <mesh key={x} position={[x, 0.09, 0]}>
            <boxGeometry args={[0.07, 0.07, 1.7]} />
            <meshStandardMaterial color="#8a4a3a" roughness={0.8} />
          </mesh>
        ))}
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, 0.3, -0.62 + i * 0.42]}>
            <boxGeometry args={[0.86, 0.07, 0.3]} />
            <meshStandardMaterial color={i % 2 ? '#b83a44' : '#c94a52'} roughness={0.85} />
          </mesh>
        ))}
        <mesh position={[0, 0.42, -0.2]} scale={[0.4, 0.09, 0.62]}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial color="#c9daf0" roughness={0.95} />
        </mesh>
      </group>
      {/* bucket + rope coil near the lantern spot */}
      <group position={[3.15, 0, 1.9]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.34, 0.27, 0.6, 16, 1, true]} />
          <meshStandardMaterial color="#31506e" roughness={0.6} metalness={0.45}
            side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.58, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.3, 18]} />
          <meshStandardMaterial color="#d7e5f2" roughness={0.95} />
        </mesh>
      </group>
      {/* icicles under the lamp arm */}
      {[2.55, 2.72, 2.9, 3.08].map((x, i) => (
        <mesh key={x} position={[x, 3.62 - (0.12 + (i % 3) * 0.09), -2.6]}
          rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.035, 0.24 + (i % 3) * 0.18, 8]} />
          <meshStandardMaterial color="#bcd8f2" roughness={0.25} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
};

/** Wet-deck reflection streaks under lamp + lantern, deck grain overlay. */
const DeckFx: React.FC<{state: FrameV4; frame: number}> = ({state, frame}) => {
  const streakTex = useMemo(() => radialTexture('rgba(255,171,74,0.9)', 'rgba(255,171,74,0)'), []);
  const grainTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const c = canvas.getContext('2d')!;
    const rng = mulberry32(7707);
    for (let i = 0; i < 2400; i++) {
      c.fillStyle = rng() < 0.5 ? 'rgba(255,240,220,0.06)' : 'rgba(8,6,20,0.10)';
      c.fillRect(rng() * 512, rng() * 512, 14 + rng() * 46, 1.6);
    }
    for (let i = 0; i < 130; i++) { // snow dusting caught in the grain
      c.fillStyle = 'rgba(220,234,250,0.13)';
      c.beginPath();
      c.arc(rng() * 512, rng() * 512, 2 + rng() * 7, 0, Math.PI * 2);
      c.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  const flicker = 0.92 + 0.08 * Math.sin(frame * 0.9 + 1.3);
  return (
    <group>
      <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[8.8, 13.8]} />
        <meshBasicMaterial map={grainTex} transparent opacity={0.55} depthWrite={false} />
      </mesh>
      {/* lamp reflection stretching toward camera on the wet deck */}
      <mesh position={[2.83, 0.02, -0.4]} rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.55, 2.6, 1]} renderOrder={1}>
        <planeGeometry args={[1.7, 1.7]} />
        <meshBasicMaterial map={streakTex} transparent opacity={0.13}
          blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[state.lantern[0], 0.022, state.lantern[2] + 0.85]}
        rotation={[-Math.PI / 2, 0, 0]} scale={[0.45, 1.4, 1]} renderOrder={1}>
        <planeGeometry args={[1.5, 1.5]} />
        <meshBasicMaterial map={streakTex} transparent opacity={0.09 * flicker}
          blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

/** Boat steam + shore-house chimney smoke, rising and curling. */
const Steam: React.FC<{frame: number}> = ({frame}) => {
  const tex = useMemo(() => radialTexture('rgba(210,224,246,0.7)', 'rgba(210,224,246,0)'), []);
  const sources: [number, number, number][] = [[5.6, 2.3, -12.5], [10.5, 2.6, -14.5], [13.2, 2.6, -16.5]];
  return (
    <group>
      {sources.map(([sx, sy, sz], si) =>
        [0, 1, 2, 3, 4].map((i) => {
          const a = ((frame * 0.008 + i / 5 + si * 0.37) % 1 + 1) % 1;
          const scale = 0.5 + a * 2.1;
          return (
            <sprite key={`${si}-${i}`} position={[
              sx - a * 1.5 + Math.sin(frame * 0.05 + i * 2) * 0.16,
              sy + a * 2.6, sz,
            ]} scale={[scale, scale * 0.8, 1]} renderOrder={2}>
              <spriteMaterial map={tex} transparent opacity={0.2 * (1 - a)}
                depthWrite={false} />
            </sprite>
          );
        }),
      )}
    </group>
  );
};


/** Backdrop depth: pine treeline silhouettes breaking up the hill cones,
 *  a festoon of warm bulbs strung across the pier behind the characters,
 *  and the moon's reflection streak on the sea. */
const Backdrop: React.FC<{frame: number}> = ({frame}) => {
  const streakTex = useMemo(() => radialTexture('rgba(159,196,255,0.85)', 'rgba(159,196,255,0)'), []);
  const pines = useMemo(() => {
    const rng = mulberry32(7808);
    return Array.from({length: 26}, (_, i) => ({
      x: -17 + i * 1.38 + (rng() - 0.5) * 0.7,
      h: 2.6 + rng() * 2.6,
      z: -23.5 - rng() * 3,
      key: i,
    }));
  }, []);
  const festoon = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      pts.push([lerp(-4.1, 4.1, t), 4.3 - Math.sin(t * Math.PI) * 0.8, -5.2]);
    }
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    return {pts, tube: new THREE.TubeGeometry(curve, 48, 0.016, 5)};
  }, []);
  return (
    <group>
      {pines.map((pn) => (
        <group key={pn.key} position={[pn.x, -1.1, pn.z]}>
          <mesh position={[0, pn.h / 2, 0]}>
            <coneGeometry args={[pn.h * 0.34, pn.h, 8]} />
            <meshStandardMaterial color="#16264d" roughness={1} flatShading />
          </mesh>
          <mesh position={[0, pn.h * 0.86, 0]}>
            <coneGeometry args={[pn.h * 0.13, pn.h * 0.3, 8]} />
            <meshStandardMaterial color="#7d9cc4" roughness={0.95} flatShading />
          </mesh>
        </group>
      ))}
      {/* moon glitter path on the sea */}
      <mesh position={[4.7, -1.1, -15]} rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.5, 3.2, 1]} renderOrder={1}>
        <planeGeometry args={[2.2, 2.2]} />
        <meshBasicMaterial map={streakTex} transparent opacity={0.16}
          blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* festoon poles + wire + bulbs */}
      {[-4.1, 4.1].map((x) => (
        <mesh key={x} position={[x, 2.15, -5.2]}>
          <cylinderGeometry args={[0.06, 0.09, 4.3, 8]} />
          <meshStandardMaterial color="#232c4e" roughness={0.8} />
        </mesh>
      ))}
      <mesh geometry={festoon.tube}>
        <meshBasicMaterial color="#10142e" />
      </mesh>
      {festoon.pts.filter((_, i) => i % 2 === 1).map((pos, i) => {
        const tw = 0.85 + 0.15 * Math.sin(frame * 0.13 + i * 2.3);
        const col = ['#ffb84d', '#ffd98a', '#ff9a6b'][i % 3];
        return (
          <group key={i} position={[pos[0], pos[1] - 0.12, pos[2]]}>
            <mesh>
              <sphereGeometry args={[0.075, 10, 8]} />
              <meshBasicMaterial color={col} />
            </mesh>
            <Halo position={[0, 0, 0.06]} scale={0.85 * tw} color={col} opacity={0.5 * tw} />
          </group>
        );
      })}
    </group>
  );
};


/** Textured surfaces (v3 fix 5) laid over the approved set without
 *  removing anything: wood-grain deck planks, stone shore blocks,
 *  plaster+shingle hut, snow-capped crates/barrels. */
const TexturedSet: React.FC = () => {
  const deckWood = woodTex('#96765a', '#4a3018');
  const darkWood = woodTex('#5e4230', '#2c1c10');
  const stone = stoneTex(), snow = snowTex(), shingle = shingleTex(), plaster = plasterTex();
  return (
    <group>
      {Array.from({length: 15}, (_, i) => (
        <mesh key={i} position={[0, 0.006, -6.3 + i * 0.92]} receiveShadow>
          <boxGeometry args={[8.8, 0.012, 0.86]} />
          <meshStandardMaterial map={i % 3 ? deckWood : darkWood} roughness={0.92} />
        </mesh>
      ))}
      {[[-3.4, 0.45, -4.6, 0.9], [3.55, 0.4, -4.9, 0.8]].map(([x, y, z, sc], i) => (
        <group key={i} position={[x, y, z]} rotation={[0, i * 0.4 + 0.2, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[sc, sc, sc]} />
            <meshStandardMaterial map={deckWood} roughness={0.92} />
          </mesh>
          <mesh position={[0, sc / 2 + 0.035, 0]}>
            <boxGeometry args={[sc * 1.02, 0.07, sc * 1.02]} />
            <meshStandardMaterial map={snow} roughness={0.96} />
          </mesh>
        </group>
      ))}
      {[[-4.6, -7.5], [4.7, -8.2], [-5.4, -9.5]].map(([x, z], i) => (
        <mesh key={i} position={[x, -0.35, z]} rotation={[0.2, i * 0.7, 0.1]} castShadow>
          <boxGeometry args={[1.5, 1.1, 1.2]} />
          <meshStandardMaterial map={stone} roughness={0.95} />
        </mesh>
      ))}
      <group position={[8.8, -0.4, -12.5]} rotation={[0, -0.55, 0]}>
        <mesh position={[0, 1.5, 0]} castShadow>
          <boxGeometry args={[4.2, 3, 3.2]} />
          <meshStandardMaterial map={plaster} roughness={0.95} />
        </mesh>
        <mesh position={[0, 3.8, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[3.4, 1.8, 4]} />
          <meshStandardMaterial map={shingle} roughness={0.95} flatShading />
        </mesh>
        {[-1.1, 1.05].map((x) => (
          <mesh key={x} position={[x, 1.7, 1.62]}>
            <planeGeometry args={[0.8, 1.0]} />
            <meshBasicMaterial color="#ffc46b" />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Main composition                                                    */
/* ------------------------------------------------------------------ */
const CameraRig: React.FC<{state: FrameV4}> = ({state}) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...state.camPos);
  camera.lookAt(...state.camLook);
  return null;
};

export const CerpungV4: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const state = poseV4At(frame);
  const pal = PALETTES.night;
  // rack focus: soft on Mia until the pull lands with the gasp (f330),
  // then keeper/background go soft — arrival asserted by the gate
  const kidBlur = frame >= 240 && state.focusKid < 0.5 ? 1 : 0;
  const keeperBlur = state.focusKid > 0.6 ? 1 : 0;
  const layerByName = (name: string) => PARTICLE_LAYERS.find((l) => l.name === name)!;

  return (
    <AbsoluteFill style={{backgroundColor: pal.bg}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{antialias: true, powerPreference: 'high-performance'}}
        camera={{fov: 46, near: 0.1, far: 180, position: [0, 3, 15]}}
        onCreated={({gl, scene}) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.09;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          scene.background = new THREE.Color(pal.bg);
          // depth fog: characters (10-17u) stay clear, lighthouse/hills melt
          scene.fog = new THREE.Fog(pal.fog, 20, 62);
        }}>
        <CameraRig state={state} />
        <hemisphereLight args={[pal.hemiSky, pal.hemiGround, pal.hemi]} />
        <directionalLight position={pal.sunPos} intensity={pal.sun} color={pal.sunColor} castShadow
          shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14}
          shadow-camera-top={16} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
        <directionalLight position={[-10, 8, -12]} intensity={pal.fill} color="#5f7fd6" />
        <Sky condition="night" />
        {/* extra moon halo so the moon reads as a light source, not a disc */}
        <Halo position={[6.2, 15.2, -35]} scale={10.5} color="#bcd2ff" opacity={0.3} />
        <Lighthouse frame={frame} lit snow={pal.snow} />
        <Shafts frame={frame} />
        <SeaAndShore frame={frame} condition="night" />
        <Backdrop frame={frame} />
        <Ship frame={frame} />
        <Steam frame={frame} />
        <Mist frame={frame} />
        <Pier snow={pal.snow} />
        <TexturedSet />
        <DeckFx state={state} frame={frame} />
        <StringLights frame={frame} />
        <LampPost frame={frame} on snow={pal.snow} />
        <Dressing state={state} />
        {/* 2D lantern card is in Mia's grip (charTexture); its glow halo
            tracks the grip, growing as rack focus pulls to her */}
        <Halo position={[state.lantern[0], state.lantern[1], state.lantern[2] + 0.2]}
          scale={1.1 + state.focusKid * 1.6} color="#ffab4a"
          opacity={0.32 + state.focusKid * 0.22} />
        <pointLight position={[state.lantern[0], state.lantern[1] + 0.2, state.lantern[2] + 0.4]}
          intensity={7} distance={8} decay={1.9} color="#ffab4a" />
        <Character state={state.keeper} frame={frame} blurLevel={keeperBlur}
          shadowDir={state.shadow.shadowDir} />
        <Character state={state.kid} frame={frame} blurLevel={kidBlur}
          shadowDir={state.shadow.shadowDir} />
        <Breath state={state.keeper} frame={frame} />
        <Breath state={state.kid} frame={frame} />
        {/* atmosphere: snow behind, around, and in front of the characters */}
        <PointsLayer layer={layerByName('snow-bg')} frame={frame}
          color="#dfe9ff" softness={0.25} renderOrder={3} />
        <PointsLayer layer={layerByName('deck-sparkle')} frame={frame}
          color="#cfe4ff" softness={0.05} additive renderOrder={5} />
        <PointsLayer layer={layerByName('light-dust')} frame={frame}
          color="#ffca7a" softness={0.1} additive renderOrder={7} />
        <PointsLayer layer={layerByName('snow-mid')} frame={frame}
          color="#f4f9ff" softness={0.3} renderOrder={8} />
        <PointsLayer layer={layerByName('snow-fg-bokeh')} frame={frame}
          color="#eaf2ff" softness={0.0} renderOrder={9} />
        <Post strength={0.5} threshold={0.78} vignette={0.34} />
      </ThreeCanvas>

      {/* grade: cool top / warm bottom split + vignette, above the render */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(38,58,130,0.16) 0%, rgba(0,0,0,0) 34%, rgba(0,0,0,0) 68%, rgba(120,58,14,0.14) 100%)',
      }} />
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 92% 78% at 50% 44%, rgba(0,0,0,0) 58%, rgba(4,6,22,0.42) 100%)',
      }} />

      {frame < 105 && (
        <div style={{
          position: 'absolute', top: 138, left: 0, right: 0, textAlign: 'center',
          fontFamily: 'Noto Sans, sans-serif', fontWeight: 900, fontSize: 88,
          letterSpacing: 4, color: '#f3c848',
          textShadow: '0 5px 0 #15142b, 5px 0 0 #15142b, -5px 0 0 #15142b, 0 -5px 0 #15142b, 0 14px 34px rgba(0,0,0,0.55)',
          opacity: clamp01(frame / 14) * (1 - clamp01((frame - 86) / 16)),
          transform: `translateY(${(1 - clamp01(frame / 14)) * -26}px)`,
        }}>
          THE LAST LIGHT
        </div>
      )}

      {/* dialogue capsule, safe above platform UI */}
      <div style={{
        position: 'absolute', left: 64, right: 64, bottom: 198,
        display: 'flex', justifyContent: 'center',
      }}>
        <div style={{
          backgroundColor: 'rgba(9,12,32,0.82)',
          border: `3px solid ${state.speaker === 'keeper' ? '#2fd4ec' : '#ff8a2a'}`,
          borderRadius: 999, padding: '24px 48px', textAlign: 'center',
          boxShadow: '0 16px 44px rgba(0,0,0,0.5)',
          opacity: 1,
        }}>
          <span style={{
            fontFamily: 'Noto Sans, sans-serif', fontWeight: 900, fontSize: 33,
            letterSpacing: 3, color: state.speaker === 'keeper' ? '#2fd4ec' : '#ff8a2a',
            marginRight: 20,
          }}>
            {state.speaker === 'keeper' ? 'KEEPER' : 'MIA'}
          </span>
          <span style={{
            fontFamily: 'Noto Sans, sans-serif', fontWeight: 800, fontSize: 50,
            color: '#ffffff',
          }}>
            {state.line}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
