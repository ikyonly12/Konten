// Cerpung v3 proof: fixes user critique of motion test.
// 1) Hands/layering: FK arms (shoulder->elbow->wrist) drawn in layer order
//    far-arm < legs < torso(+shoulder caps) < head < near-arm < 2D prop <
//    grip fingers. Open palm with fingers / mitten with thumb, never balls.
// 2) Focus: rack arrives exactly at action frame (data), monotonic.
// 3) LONG TAKE: one spline camera wide->CU->wide, zero cuts (gate asserts).
// 4) Shadow: declared dominant light (lamp camera-right); projected card
//    silhouette + core/penumbra contact shadow fall opposite, feet planted.
// 5) Textures: procedural wood/stone/snow/shingle/plaster on all main set
//    surfaces; day variant proves it holds in bright light.
// 6) Held prop (lantern) is a 2D outlined card in the character's hand;
//    3D is only world/set nobody holds.
// Pure function of frame; seeded RNG only.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Halo, PALETTES, Post, Sky, dotTexture, radialTexture} from './CerpungStoryTest';
import {Arm, CharV3, V3_FPS, V3_FRAMES, poseV3At} from './cerpungV3Data';
import {clamp01, mulberry32} from '../lib/rng';

export {V3_FPS, V3_FRAMES};
const OUTLINE = '#15142b';
const W = 640, H = 880;

/* ---------------- canvas helpers ---------------- */
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
};
const fs = (c: CanvasRenderingContext2D, fill: string | CanvasGradient, lw = 13) => {
  c.fillStyle = fill; c.fill(); c.lineWidth = lw; c.strokeStyle = OUTLINE;
  c.lineJoin = 'round'; c.stroke();
};
const circle = (c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, lw = 11) => {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); fs(c, fill, lw);
};
const grad = (c: CanvasRenderingContext2D, y0: number, y1: number, a: string, b: string) => {
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g;
};
const capsule = (c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number,
  color: string, width: number) => {
  c.lineCap = 'round';
  for (const [w, col] of [[width + 22, OUTLINE], [width, color]] as const) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.lineWidth = w; c.strokeStyle = col; c.stroke();
  }
};
const fabric = (c: CanvasRenderingContext2D, seed: number, x0: number, y0: number, x1: number, y1: number) => {
  const rng = mulberry32(seed); c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
  for (let i = 0; i < 300; i++) {
    c.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,20,0.07)';
    c.fillRect(x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0), 3.4, 2);
  }
  c.restore();
};
const snowDust = (c: CanvasRenderingContext2D, seed: number, cx: number, cy: number, spread: number) => {
  const rng = mulberry32(seed); c.fillStyle = 'rgba(235,244,255,0.92)';
  for (let i = 0; i < 24; i++) {
    c.beginPath(); c.arc(cx + (rng() - 0.5) * spread, cy + (rng() - 0.5) * 15, 2 + rng() * 4.5, 0, Math.PI * 2); c.fill();
  }
};

/* ---------------- FK arms + hands ---------------- */
type Pt = {x: number; y: number};
const SHOULDER = {L: {x: 228, y: 418}, R: {x: 412, y: 418}};
function fk(side: 'L' | 'R', a: Arm): {s: Pt; e: Pt; w: Pt; foreAng: number} {
  const sgn = side === 'L' ? -1 : 1;
  const s = SHOULDER[side];
  const dir = (ang: number, len: number): Pt => ({x: sgn * Math.sin(ang) * len, y: Math.cos(ang) * len});
  const d1 = dir(a.shoulder, 148);
  const e = {x: s.x + d1.x, y: s.y + d1.y};
  const foreAng = a.shoulder + a.elbow;
  const d2 = {x: sgn * Math.sin(foreAng) * 132, y: Math.cos(foreAng) * 132};
  return {s, e, w: {x: e.x + d2.x, y: e.y + d2.y}, foreAng};
}
/** Open hand: palm + four fanned fingers + thumb, oriented along forearm. */
function drawHand(c: CanvasRenderingContext2D, who: string, w: Pt, foreAng: number,
  side: 'L' | 'R', grip: number) {
  const sgn = side === 'L' ? -1 : 1;
  const ux = sgn * Math.sin(foreAng), uy = Math.cos(foreAng); // forearm direction
  const px = -uy, py = ux; // perpendicular
  if (who === 'kid') {
    // mitten: rounded body + thumb bump on inner side + cuff already drawn
    const cx = w.x + ux * 26, cy = w.y + uy * 26;
    c.save(); c.translate(cx, cy); c.rotate(Math.atan2(uy, ux) + Math.PI / 2);
    rr(c, -37, -46, 74, 92, 34); fs(c, '#177e8c', 11);
    c.beginPath(); c.ellipse(sgn * -40, 6, 17, 27, sgn * 0.5, 0, Math.PI * 2); fs(c, '#177e8c', 10);
    c.beginPath(); c.ellipse(0, -14, 20, 26, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(80,220,235,0.35)'; c.fill();
    c.restore();
    return;
  }
  // keeper bare hand
  const skin = '#f2b98a';
  const palm = {x: w.x + ux * 24, y: w.y + uy * 24};
  if (grip > 0.5) {
    circle(c, palm.x, palm.y, 34, skin, 10);
    for (let i = 0; i < 4; i++) { // curled fingers over the held handle
      const t = -1.5 + i;
      c.beginPath();
      c.arc(palm.x + px * t * 15 + ux * 12, palm.y + py * t * 15 + uy * 12, 13,
        Math.atan2(uy, ux), Math.atan2(uy, ux) + Math.PI * 1.25);
      c.lineWidth = 17; c.strokeStyle = OUTLINE; c.lineCap = 'round'; c.stroke();
      c.lineWidth = 10; c.strokeStyle = skin; c.stroke();
    }
    return;
  }
  // fingers first (behind palm edge), fanned
  for (let i = 0; i < 4; i++) {
    const t = -1.5 + i;
    const base = {x: palm.x + px * t * 15 + ux * 18, y: palm.y + py * t * 15 + uy * 18};
    const len = 44 - Math.abs(t) * 7;
    const tip = {x: base.x + ux * len + px * t * 9, y: base.y + uy * len + py * t * 9};
    capsule(c, base.x, base.y, tip.x, tip.y, skin, 17);
  }
  // thumb on inner side
  const tb = {x: palm.x - px * sgn * 26 + ux * 2, y: palm.y - py * sgn * 26 + uy * 2};
  capsule(c, tb.x, tb.y, tb.x + ux * 30 - px * sgn * 20, tb.y + uy * 30 - py * sgn * 20, skin, 18);
  circle(c, palm.x, palm.y, 33, skin, 10);
  c.beginPath(); c.arc(palm.x, palm.y, 20, 0.3, 2.4);
  c.lineWidth = 5; c.strokeStyle = 'rgba(150,90,50,0.5)'; c.stroke();
}
function drawArmLayer(c: CanvasRenderingContext2D, who: string, side: 'L' | 'R', a: Arm) {
  const sleeve = who === 'keeper' ? '#14586e' : '#e06820';
  const cuff = who === 'keeper' ? '#0f4a63' : '#f0e0c2';
  const {s, e, w, foreAng} = fk(side, a);
  capsule(c, s.x, s.y, e.x, e.y, sleeve, 76);            // upper arm
  capsule(c, e.x, e.y, w.x, w.y, sleeve, 64);            // forearm (elbow joint covered by caps)
  circle(c, e.x, e.y, 34, sleeve, 9);                    // elbow cap: no kink gap
  const sgn = side === 'L' ? -1 : 1;
  const ux = sgn * Math.sin(foreAng), uy = Math.cos(foreAng);
  capsule(c, w.x - ux * 26, w.y - uy * 26, w.x + ux * 8, w.y + uy * 8, cuff, 68); // cuff at wrist
  drawHand(c, who, w, foreAng, side, a.grip);
}
/** 2D lantern card, handle through Mia's grip point. Same outline language. */
function drawLantern2D(c: CanvasRenderingContext2D, gripPt: Pt, lit: boolean, swing: number) {
  c.save(); c.translate(gripPt.x, gripPt.y); c.rotate(swing); c.scale(1.18, 1.18);
  // handle arc (fingers/mitten drawn over its top afterwards by caller order)
  c.beginPath(); c.arc(0, 34, 40, Math.PI * 1.05, Math.PI * 1.95);
  c.lineWidth = 15; c.strokeStyle = OUTLINE; c.lineCap = 'round'; c.stroke();
  c.lineWidth = 7; c.strokeStyle = '#3a4668'; c.stroke();
  if (lit) {
    const g = c.createRadialGradient(0, 118, 8, 0, 118, 150);
    g.addColorStop(0, 'rgba(255,190,90,0.55)'); g.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 118, 150, 0, Math.PI * 2); c.fill();
  }
  rr(c, -52, 44, 104, 26, 10); fs(c, '#232c4e', 10);                    // cap
  rr(c, -58, 70, 116, 104, 16); fs(c, lit ? grad(c, 70, 174, '#ffe9b0', '#ffab4a') : '#b9cddd', 11); // glass
  if (lit) { circle(c, 0, 126, 24, '#fff6d8', 0.1); circle(c, 0, 118, 11, '#ffffff', 0.1); }
  for (const x of [-58, 58]) { rr(c, x - 8, 62, 16, 120, 7); fs(c, '#232c4e', 8); } // frame posts
  rr(c, -56, 174, 112, 24, 10); fs(c, '#232c4e', 10);                   // base
  c.restore();
}

/* ---------------- face bits ---------------- */
function drawEyes(c: CanvasRenderingContext2D, cx: number, cy: number, dx: number, r: number,
  eyes: CharV3['eyes'], turn: number) {
  for (const s of [-1, 1]) {
    const far = Math.sign(turn) === -s && Math.abs(turn) > 0.15;
    const x = cx + s * dx * (far ? 0.72 : 1) + turn * 22;
    const er = r * (far ? 0.82 : 1);
    if (eyes === 'happy' || eyes === 'closed') {
      c.beginPath();
      if (eyes === 'happy') c.arc(x, cy + er * 0.35, er * 0.95, Math.PI * 1.12, Math.PI * 1.88);
      else c.arc(x, cy - er * 0.25, er * 0.9, Math.PI * 0.15, Math.PI * 0.85);
      c.lineWidth = 11; c.strokeStyle = OUTLINE; c.lineCap = 'round'; c.stroke();
    } else {
      const r2 = eyes === 'wide' ? er * 1.3 : er;
      c.beginPath(); c.ellipse(x, cy, r2 * 0.82, r2, 0, 0, Math.PI * 2); fs(c, '#e6eef6', 8);
      circle(c, x + turn * 9, cy + r2 * 0.12, r2 * 0.46, '#20203c', 0.1);
      circle(c, x + turn * 9 + r2 * 0.16, cy - r2 * 0.1, r2 * 0.16, '#ffffff', 0.1);
    }
  }
}
function drawMouth(c: CanvasRenderingContext2D, x: number, y: number, mouth: number) {
  if (mouth < 0.08) {
    c.beginPath(); c.arc(x, y - 6, 27, Math.PI * 0.18, Math.PI * 0.82);
    c.lineWidth = 10; c.strokeStyle = '#4a2432'; c.lineCap = 'round'; c.stroke(); return;
  }
  const w = 25 + mouth * 12, h = 10 + mouth * 34;
  c.beginPath(); c.ellipse(x, y + h * 0.25, w, h, 0, 0, Math.PI * 2); fs(c, '#5b2430', 9);
  c.beginPath(); c.ellipse(x, y + h * 0.72, w * 0.62, h * 0.42, 0, 0, Math.PI);
  c.fillStyle = '#e77d8c'; c.fill();
}
const cheek = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = 'rgba(244,130,130,0.45)'; c.fill();
};
function drawLegs(c: CanvasRenderingContext2D, s: CharV3, trouser: string, boot: string, trim: string) {
  const dir = Math.sign(s.turn) || 1;
  const variant = s.walkAmt > 0.25 ? (Math.floor(s.walkPhase * 2) % 2) + 1 : 0;
  const hipL: Pt = {x: 272, y: 652}, hipR: Pt = {x: 368, y: 652};
  let fL: Pt, fR: Pt, kL: Pt, kR: Pt;
  if (variant === 1) { fL = {x: 272 + dir * 88, y: 806}; kL = {x: 272 + dir * 58, y: 724}; fR = {x: 368 - dir * 74, y: 792}; kR = {x: 368 - dir * 30, y: 730}; }
  else if (variant === 2) { fR = {x: 368 + dir * 88, y: 806}; kR = {x: 368 + dir * 58, y: 724}; fL = {x: 272 - dir * 74, y: 792}; kL = {x: 272 - dir * 30, y: 730}; }
  else { fL = {x: 262 + s.turn * 18, y: 812}; kL = {x: 268, y: 730}; fR = {x: 378 + s.turn * 18, y: 812}; kR = {x: 372, y: 730}; }
  capsule(c, hipL.x, hipL.y, kL.x, kL.y, trouser, 54);
  capsule(c, kL.x, kL.y, fL.x, fL.y - 16, trouser, 48);
  capsule(c, hipR.x, hipR.y, kR.x, kR.y, trouser, 54);
  capsule(c, kR.x, kR.y, fR.x, fR.y - 16, trouser, 48);
  for (const f of [fL, fR]) {
    rr(c, f.x - 50 + dir * 8, f.y - 34, 106, 58, 22); fs(c, boot);
    rr(c, f.x - 50 + dir * 8, f.y - 34, 106, 12, 6); c.fillStyle = trim; c.fill();
  }
}

/* ---------------- full character card (layered) ---------------- */
function drawCharacter(c: CanvasRenderingContext2D, s: CharV3, lit: boolean, frame: number) {
  const t = s.turn, keeper = s.who === 'keeper';
  // LAYER 1: far arm (behind torso; shoulder hidden by torso+cap)
  drawArmLayer(c, s.who, keeper ? 'R' : 'R', s.armR);
  // LAYER 2: legs
  drawLegs(c, s, keeper ? '#2b3358' : '#33406e', keeper ? '#3a2a33' : '#c93b4a',
    keeper ? '#aebfd8' : '#e0cda4');
  // LAYER 3: torso
  c.beginPath();
  c.moveTo(214 + t * 14, 364);
  c.quadraticCurveTo(320 + t * 10, 324, 426 + t * 14, 364);
  c.quadraticCurveTo(460, 522, 468, 688);
  c.quadraticCurveTo(320, 716, 172, 688);
  c.quadraticCurveTo(180, 522, 214 + t * 14, 364);
  c.closePath();
  fs(c, keeper ? grad(c, 330, 730, '#1d7d99', '#0f4a63') : grad(c, 340, 725, '#ff9a3c', '#e85d16'), 14);
  fabric(c, keeper ? 9101 : 9201, 182, 352, 462, 712);
  // far-side shade (drawn volume)
  c.beginPath();
  if (t >= 0) { c.moveTo(214, 364); c.quadraticCurveTo(184, 522, 178, 700); c.quadraticCurveTo(234, 716, 254, 706); c.quadraticCurveTo(240, 522, 250, 362); }
  else { c.moveTo(426, 364); c.quadraticCurveTo(456, 522, 462, 700); c.quadraticCurveTo(406, 716, 386, 706); c.quadraticCurveTo(400, 522, 390, 362); }
  c.closePath(); c.fillStyle = keeper ? 'rgba(10,30,60,0.28)' : 'rgba(120,40,0,0.24)'; c.fill();
  if (keeper) {
    c.beginPath(); c.moveTo(282 + t * 16, 358); c.lineTo(358 + t * 16, 358); c.lineTo(320 + t * 16, 452);
    c.closePath(); fs(c, '#f3e3c2', 9);
    for (const y of [492, 556]) circle(c, 320 + t * 16, y, 13, '#f3c848', 7);
    rr(c, 188, 614, 264, 44, 14); fs(c, '#26304f', 10);
    rr(c, 292 + t * 14, 620, 56, 32, 8); fs(c, '#f3c848', 8);
    rr(c, 208, 528, 64, 54, 12); fs(c, '#17617a', 9);
    rr(c, 368, 528, 64, 54, 12); fs(c, '#17617a', 9);
  } else {
    c.beginPath(); c.moveTo(320 + t * 16, 394); c.lineTo(320 + t * 16, 688);
    c.lineWidth = 10; c.strokeStyle = '#8a3c10'; c.stroke();
    rr(c, 208, 566, 60, 50, 12); fs(c, '#e06820', 9);
    rr(c, 372, 566, 60, 50, 12); fs(c, '#e06820', 9);
    for (let i = 0; i < 7; i++) circle(c, 208 + i * 38, 680, 20, '#f0e0c2', 0.1);
  }
  // shoulder caps OVER both arm pivots: joints never show a seam
  circle(c, SHOULDER.L.x + t * 8, SHOULDER.L.y - 6, 48, keeper ? '#17617a' : '#e06820');
  circle(c, SHOULDER.R.x + t * 8, SHOULDER.R.y - 6, 48, keeper ? '#17617a' : '#e06820');
  snowDust(c, keeper ? 9102 : 9204, 238, 352, 90);
  snowDust(c, keeper ? 9103 : 9205, 404, 352, 90);
  // scarf wrap
  rr(c, 230 + t * 12, 320, 180, 60, 29);
  fs(c, keeper ? grad(c, 320, 380, '#4fd8ec', '#25a8c4') : grad(c, 320, 380, '#ffd968', '#f0b62e'), 12);
  // LAYER 4: head
  if (keeper) {
    circle(c, 206 + t * 20, 238, 29, '#f2b98a');
    circle(c, 434 + t * 20, 238, 29, '#f2b98a');
    circle(c, 320 + t * 20, 228, 118, '#f6c08e', 13);
    c.beginPath();
    c.moveTo(216 + t * 24, 212);
    c.quadraticCurveTo(208 + t * 26, 360, 270 + t * 28, 428);
    c.quadraticCurveTo(320 + t * 28, 474, 370 + t * 28, 428);
    c.quadraticCurveTo(432 + t * 24, 360, 424 + t * 24, 212);
    c.quadraticCurveTo(390 + t * 24, 322, 320 + t * 24, 330);
    c.quadraticCurveTo(250 + t * 24, 322, 216 + t * 24, 212);
    c.closePath(); fs(c, grad(c, 220, 470, '#e6eef6', '#b9cddd'), 12);
    cheek(c, 242 + t * 24, 262, 25); cheek(c, 398 + t * 24, 262, 25);
    drawEyes(c, 320 + t * 20, 216, 50, 21, s.eyes, t);
    for (const sg of [-1, 1]) {
      c.beginPath(); const by = s.browsUp ? 160 : 170;
      c.moveTo(320 + t * 20 + sg * 82, by + 8);
      c.quadraticCurveTo(320 + t * 20 + sg * 50, by - 16, 320 + t * 20 + sg * 20, by + 4);
      c.lineWidth = 13; c.strokeStyle = '#dfe9f2'; c.lineCap = 'round'; c.stroke();
    }
    c.beginPath(); c.ellipse(320 + t * 30, 262, 23, 29, 0, 0, Math.PI * 2); fs(c, '#eda878', 9);
    c.beginPath(); c.ellipse(290 + t * 28, 304, 38, 17, 0.35, 0, Math.PI * 2); fs(c, '#e6eef6', 8);
    c.beginPath(); c.ellipse(350 + t * 28, 304, 38, 17, -0.35, 0, Math.PI * 2); fs(c, '#e6eef6', 8);
    drawMouth(c, 320 + t * 28, 342, s.mouth);
    c.beginPath(); c.arc(320 + t * 20, 178, 122, Math.PI, 0);
    c.quadraticCurveTo(320 + t * 20, 138, 198 + t * 20, 178); c.closePath();
    fs(c, grad(c, 52, 182, '#2c4176', '#1b2a52'), 13);
    rr(c, 190 + t * 22, 158, 260, 40, 20); fs(c, '#141f3d', 11);
    rr(c, 190 + t * 22, 158, 260, 14, 7); c.fillStyle = '#37c8dc'; c.fill();
    circle(c, 320 + t * 26, 116, 26, '#f3c848', 9);
    snowDust(c, 9104, 312 + t * 20, 58, 110);
  } else {
    circle(c, 320 + t * 8, 222, 156, '#d9550f', 14);
    circle(c, 320 + t * 8, 222, 134, '#f0e0c2', 10);
    const rng = mulberry32(9202); c.strokeStyle = 'rgba(180,150,110,0.55)'; c.lineWidth = 4;
    for (let i = 0; i < 42; i++) {
      const a = rng() * Math.PI * 2, r0 = 116 + rng() * 14;
      c.beginPath();
      c.moveTo(320 + t * 8 + Math.cos(a) * r0, 222 + Math.sin(a) * r0);
      c.lineTo(320 + t * 8 + Math.cos(a) * (r0 + 13), 222 + Math.sin(a) * (r0 + 13));
      c.stroke();
    }
    circle(c, 320 + t * 26, 230, 102, '#f8c69c', 12);
    c.beginPath(); c.arc(320 + t * 26, 222, 100, Math.PI * 1.08, Math.PI * 1.92);
    c.quadraticCurveTo(320 + t * 26, 156, 296 + t * 26, 194);
    c.quadraticCurveTo(264 + t * 26, 164, 224 + t * 26, 210); c.closePath(); fs(c, '#5a3620', 9);
    cheek(c, 250 + t * 26, 272, 23); cheek(c, 390 + t * 26, 272, 23);
    drawEyes(c, 320 + t * 26, 232, 46, 23, s.eyes, t);
    for (const sg of [-1, 1]) {
      c.beginPath(); const by = s.browsUp ? 188 : 198;
      c.moveTo(320 + t * 26 + sg * 74, by + 6);
      c.quadraticCurveTo(320 + t * 26 + sg * 46, by - 14, 320 + t * 26 + sg * 20, by + 2);
      c.lineWidth = 11; c.strokeStyle = '#5a3620'; c.lineCap = 'round'; c.stroke();
    }
    c.beginPath(); c.ellipse(320 + t * 36, 268, 13, 16, 0, 0, Math.PI * 2); fs(c, '#efa97e', 7);
    drawMouth(c, 320 + t * 32, 306, s.mouth);
    snowDust(c, 9203, 312 + t * 8, 72, 120);
  }
  // LAYER 5: near arm (left: keeper points / Mia grips lantern)
  drawArmLayer(c, s.who, 'L', s.armL);
  // LAYER 6: held 2D prop at the grip wrist, then grip hand OVER handle
  if (!keeper) {
    const {w, foreAng} = fk('L', s.armL);
    const gripPt = {x: w.x - Math.sin(foreAng) * -1 * 30 * -1, y: w.y + 34};
    drawLantern2D(c, {x: w.x - 6, y: w.y + 30}, lit, Math.sin(frame * 0.09) * 0.06);
    drawHand(c, 'kid', w, foreAng, 'L', 1); // mitten wraps the handle top
    void gripPt;
  }
}

/* ---------------- textures (procedural, all main surfaces) ---------------- */
const texCache = new Map<string, THREE.CanvasTexture>();
function canvasTex(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void,
  repeat?: [number, number]): THREE.CanvasTexture {
  const hit = texCache.get(key); if (hit) return hit;
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d')!);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  if (repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(...repeat); }
  texCache.set(key, tex); return tex;
}
const grainOver = (c: CanvasRenderingContext2D, seed: number, w: number, h: number, n: number,
  dark: string, light: string) => {
  const rng = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    c.fillStyle = rng() < 0.5 ? dark : light;
    c.fillRect(rng() * w, rng() * h, 2 + rng() * 5, 1.5 + rng() * 3);
  }
};
export const woodTex = (tone: string, dark: string) => canvasTex(`wood|${tone}`, 512, 512, (c) => {
  c.fillStyle = tone; c.fillRect(0, 0, 512, 512);
  const rng = mulberry32(3101);
  for (let p = 0; p < 4; p++) { // planks
    c.fillStyle = `rgba(0,0,0,${0.05 + rng() * 0.08})`; c.fillRect(0, p * 128, 512, 128);
    c.fillStyle = dark; c.fillRect(0, p * 128, 512, 5);
    for (let i = 0; i < 26; i++) { // grain streaks
      c.strokeStyle = `rgba(40,22,10,${0.12 + rng() * 0.2})`; c.lineWidth = 1.5 + rng() * 2;
      const y = p * 128 + 12 + rng() * 104;
      c.beginPath(); c.moveTo(0, y);
      c.bezierCurveTo(150, y + (rng() - 0.5) * 14, 340, y + (rng() - 0.5) * 14, 512, y); c.stroke();
    }
    for (let k = 0; k < 2; k++) { // knots
      const x = rng() * 512, y = p * 128 + 30 + rng() * 68;
      c.beginPath(); c.ellipse(x, y, 9, 6, 0, 0, Math.PI * 2);
      c.fillStyle = 'rgba(50,28,12,0.55)'; c.fill();
      c.beginPath(); c.ellipse(x, y, 16, 10, 0, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(50,28,12,0.35)'; c.lineWidth = 3; c.stroke();
    }
  }
  grainOver(c, 3102, 512, 512, 900, 'rgba(30,16,6,0.10)', 'rgba(255,230,200,0.07)');
}, [1, 1]);
export const stoneTex = () => canvasTex('stone', 512, 512, (c) => {
  c.fillStyle = '#5a6478'; c.fillRect(0, 0, 512, 512);
  const rng = mulberry32(3201);
  for (let row = 0; row < 6; row++) {
    const off = row % 2 ? 64 : 0;
    for (let col = -1; col < 4; col++) {
      const x = col * 128 + off, y = row * 86;
      const v = 0.85 + rng() * 0.3;
      c.fillStyle = `rgb(${Math.round(96 * v)},${Math.round(106 * v)},${Math.round(128 * v)})`;
      rr(c, x + 5, y + 5, 118, 76, 14); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.10)'; rr(c, x + 5, y + 5, 118, 20, 10); c.fill();
    }
  }
  grainOver(c, 3202, 512, 512, 1600, 'rgba(20,24,40,0.14)', 'rgba(230,240,255,0.08)');
}, [2, 2]);
export const snowTex = () => canvasTex('snow', 512, 512, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#eef5ff'); g.addColorStop(1, '#c9dcf2');
  c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  const rng = mulberry32(3301);
  for (let i = 0; i < 46; i++) { // drift shading
    c.beginPath(); c.ellipse(rng() * 512, rng() * 512, 40 + rng() * 90, 12 + rng() * 22, rng() * 0.6 - 0.3, 0, Math.PI * 2);
    c.fillStyle = rng() < 0.5 ? 'rgba(150,180,225,0.16)' : 'rgba(255,255,255,0.35)'; c.fill();
  }
  grainOver(c, 3302, 512, 512, 700, 'rgba(140,175,225,0.12)', 'rgba(255,255,255,0.5)');
}, [3, 3]);
export const shingleTex = () => canvasTex('shingle', 512, 512, (c) => {
  c.fillStyle = '#4a3040'; c.fillRect(0, 0, 512, 512);
  const rng = mulberry32(3401);
  for (let row = 0; row < 8; row++) {
    const off = row % 2 ? 32 : 0;
    for (let col = -1; col < 9; col++) {
      const v = 0.8 + rng() * 0.45;
      c.fillStyle = `rgb(${Math.round(122 * v)},${Math.round(62 * v)},${Math.round(72 * v)})`;
      rr(c, col * 64 + off + 3, row * 64 + 3, 58, 66, 8); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(col * 64 + off + 3, row * 64 + 56, 58, 10);
    }
  }
  grainOver(c, 3402, 512, 512, 800, 'rgba(20,8,14,0.16)', 'rgba(255,220,220,0.06)');
}, [2, 2]);
export const plasterTex = () => canvasTex('plaster', 512, 512, (c) => {
  c.fillStyle = '#d8c8a8'; c.fillRect(0, 0, 512, 512);
  const rng = mulberry32(3501);
  for (let i = 0; i < 30; i++) {
    c.beginPath(); c.ellipse(rng() * 512, rng() * 512, 30 + rng() * 80, 20 + rng() * 50, rng(), 0, Math.PI * 2);
    c.fillStyle = rng() < 0.5 ? 'rgba(160,130,90,0.13)' : 'rgba(255,248,230,0.20)'; c.fill();
  }
  grainOver(c, 3502, 512, 512, 2200, 'rgba(120,95,60,0.10)', 'rgba(255,252,240,0.12)');
}, [1, 1]);

export function charTexture(s: CharV3, lit: boolean, frame: number, blur: number): THREE.CanvasTexture {
  const q = (v: number) => Math.round(v * 20) / 20;
  const key = ['v3', s.who, q(s.turn), q(s.armL.shoulder), q(s.armL.elbow), q(s.armR.shoulder),
    q(s.armR.elbow), s.eyes, s.browsUp, s.mouth.toFixed(2), s.walkAmt > 0.25
      ? Math.floor(s.walkPhase * 2) % 2 : 0, lit, blur, Math.round(frame / 6)].join('|');
  return canvasTex(key, W, H, (c) => {
    if (blur > 0) {
      const tmp = document.createElement('canvas');
      tmp.width = W; tmp.height = H;
      drawCharacter(tmp.getContext('2d')!, s, lit, frame);
      c.filter = `blur(${blur * 5}px)`;
      c.drawImage(tmp, 0, 0);
    } else {
      drawCharacter(c, s, lit, frame);
    }
  });
}

/* ---------------- character in world ---------------- */
const CharacterV3: React.FC<{s: CharV3; frame: number; lit: boolean; blur: number;
  shadowDir: [number, number, number]; shadowStrength: number}> =
({s, frame, lit, blur, shadowDir, shadowStrength}) => {
  const tex = charTexture(s, lit, frame, blur);
  const shadowTex = useMemo(() => radialTexture('rgba(6,8,28,0.95)', 'rgba(6,8,28,0)'), []);
  const h = s.height, w = h * (W / H);
  const rim = s.who === 'keeper' ? '#2fd4ec' : '#ff8a2a';
  const bobScale = 1 - clamp01(s.bob / 0.35) * 0.25;
  const sy = s.squash, sx = 1 - (sy - 1) * 0.65;
  // projected silhouette: card texture flattened onto deck along shadowDir
  const shAng = Math.atan2(shadowDir[0], shadowDir[2]);
  return (
    <group position={s.pos}>
      {/* penumbra + core contact shadow, offset opposite dominant light */}
      <mesh position={[shadowDir[0] * 0.34, 0.016, shadowDir[2] * 0.34]}
        rotation={[-Math.PI / 2, 0, shAng]} renderOrder={1} scale={[bobScale, bobScale, 1]}>
        <planeGeometry args={[w * 1.85, w * 0.95]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.34 * shadowStrength} depthWrite={false} />
      </mesh>
      <mesh position={[shadowDir[0] * 0.16, 0.022, shadowDir[2] * 0.16]}
        rotation={[-Math.PI / 2, 0, shAng]} renderOrder={1} scale={[bobScale, bobScale, 1]}>
        <planeGeometry args={[w * 1.25, w * 0.58]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.62 * shadowStrength} depthWrite={false} />
      </mesh>
      {/* cast silhouette stretching away from the lamp */}
      <mesh position={[shadowDir[0] * h * 0.42, 0.02, shadowDir[2] * h * 0.42]}
        rotation={[-Math.PI / 2, 0, shAng + Math.PI]} renderOrder={1}>
        <planeGeometry args={[w * 1.05, h * 0.92]} />
        <meshBasicMaterial map={tex} color="#0a0e2c" transparent
          opacity={0.30 * shadowStrength * bobScale} depthWrite={false} />
      </mesh>
      <group rotation={[0, s.rotY, s.lean]} position={[0, s.bob, 0]}>
        <group scale={[sx, sy, 1]}>
          <mesh position={[0, h / 2, -0.05]} scale={[1.035, 1.026, 1]} renderOrder={2}>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial map={tex} color={new THREE.Color(rim).multiplyScalar(1.1)}
              transparent opacity={lit ? 0.18 : 0.05} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0, h / 2, 0]} renderOrder={4}>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial map={tex} transparent />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/* ---------------- textured world ---------------- */
const World: React.FC<{frame: number; condition: 'night' | 'day'}> = ({frame, condition}) => {
  const pal = PALETTES[condition];
  const deckWood = woodTex('#96765a', '#4a3018');
  const darkWood = woodTex('#5e4230', '#2c1c10');
  const stone = stoneTex(), snow = snowTex(), shingle = shingleTex(), plaster = plasterTex();
  const planks = useMemo(() => Array.from({length: 15}, (_, i) => i), []);
  const snowPts = useMemo(() => {
    const rng = mulberry32(8801);
    const arr = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) {
      arr[i * 3] = -12 + rng() * 24;
      arr[i * 3 + 1] = ((rng() * 11 - frame * 0.045 * (0.6 + rng() * 0.8)) % 11 + 11) % 11;
      arr[i * 3 + 2] = -10 + rng() * 17;
    }
    return arr;
  }, [frame]);
  return (
    <group>
      {/* pier deck: individual textured planks with snow dusting strips */}
      {planks.map((i) => (
        <mesh key={i} position={[0, -0.09, -6.3 + i * 0.92]} receiveShadow>
          <boxGeometry args={[9, 0.18, 0.86]} />
          <meshStandardMaterial map={i % 3 ? deckWood : darkWood} roughness={0.92} />
        </mesh>
      ))}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[9, 13.8]} />
        <meshStandardMaterial map={snow} transparent opacity={0.5} roughness={0.95} depthWrite={false} />
      </mesh>
      {/* posts + rails, wood texture */}
      {[-4.25, 4.25].map((x) => (
        <group key={x}>
          {[-6, -3, 0, 3, 6].map((z) => (
            <mesh key={z} position={[x, 0.55, z]} castShadow>
              <cylinderGeometry args={[0.09, 0.11, 1.1, 10]} />
              <meshStandardMaterial map={darkWood} roughness={0.95} />
            </mesh>
          ))}
          <mesh position={[x, 1.08, 0]} castShadow>
            <boxGeometry args={[0.12, 0.1, 13]} />
            <meshStandardMaterial map={deckWood} roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* crates + barrels (set, not held): wood texture + snow caps */}
      {[[-3.4, 0.45, 3.4, 0.9], [-3.35, 1.28, 3.45, 0.72], [3.6, 0.4, -3.8, 0.8]].map(([x, y, z, s], i) => (
        <group key={i} position={[x, y, z]} rotation={[0, i * 0.4, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[s, s, s]} />
            <meshStandardMaterial map={deckWood} roughness={0.92} />
          </mesh>
          <mesh position={[0, s / 2 + 0.035, 0]}>
            <boxGeometry args={[s * 1.02, 0.07, s * 1.02]} />
            <meshStandardMaterial map={snow} roughness={0.96} />
          </mesh>
        </group>
      ))}
      {[[3.75, 2.6], [-3.8, -2.4]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.42, 0.38, 1.0, 14]} />
            <meshStandardMaterial map={darkWood} roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.04, 0]}>
            <cylinderGeometry args={[0.44, 0.44, 0.08, 14]} />
            <meshStandardMaterial map={snow} roughness={0.96} />
          </mesh>
        </group>
      ))}
      {/* shore house: plaster walls, shingle roof, lit window */}
      <group position={[-8.6, 0, -11]} rotation={[0, 0.5, 0]}>
        <mesh position={[0, 1.5, 0]} castShadow>
          <boxGeometry args={[4.4, 3, 3.4]} />
          <meshStandardMaterial map={plaster} roughness={0.95} />
        </mesh>
        <mesh position={[0, 3.85, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[3.6, 1.9, 4]} />
          <meshStandardMaterial map={shingle} roughness={0.95} flatShading />
        </mesh>
        <mesh position={[0, 4.86, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[1.5, 0.8, 4]} />
          <meshStandardMaterial map={snow} roughness={0.96} flatShading />
        </mesh>
        {[-1.2, 1.1].map((x) => (
          <mesh key={x} position={[x, 1.7, 1.72]}>
            <planeGeometry args={[0.85, 1.05]} />
            <meshBasicMaterial color={condition === 'night' ? '#ffc46b' : '#bfe0f2'} />
          </mesh>
        ))}
        <mesh position={[0, 0.95, 1.72]}>
          <planeGeometry args={[0.95, 1.9]} />
          <meshStandardMaterial map={darkWood} roughness={0.9} />
        </mesh>
      </group>
      {/* lighthouse: stone texture tower, shingle cap */}
      <group position={[-7.4, 0, -19]}>
        <mesh position={[0, 3.6, 0]} castShadow>
          <cylinderGeometry args={[1.15, 1.65, 7.2, 18]} />
          <meshStandardMaterial map={stone} roughness={0.95} />
        </mesh>
        <mesh position={[0, 5.4, 0]}>
          <cylinderGeometry args={[1.32, 1.42, 1.1, 18]} />
          <meshStandardMaterial color="#b83a44" roughness={0.85} />
        </mesh>
        <mesh position={[0, 7.75, 0]}>
          <cylinderGeometry args={[0.95, 0.95, 1.1, 14]} />
          <meshBasicMaterial color={condition === 'night' ? '#ffe2a8' : '#cfe4f2'} />
        </mesh>
        <mesh position={[0, 8.75, 0]} castShadow>
          <coneGeometry args={[1.35, 1.1, 14]} />
          <meshStandardMaterial map={shingle} roughness={0.95} />
        </mesh>
        {condition === 'night' && <Halo position={[0, 7.75, 0.6]} scale={4.6} color="#ffca7a" opacity={0.5} />}
      </group>
      {/* sea + snowy shore + hills with snow texture */}
      <mesh position={[0, -1.15, -24]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[90, 34]} />
        <meshStandardMaterial color={pal.sea} roughness={0.3} metalness={0.25} />
      </mesh>
      <mesh position={[10, -0.7, -14]} rotation={[-Math.PI / 2, 0, 0.4]} receiveShadow>
        <planeGeometry args={[26, 12]} />
        <meshStandardMaterial map={snow} roughness={0.96} />
      </mesh>
      {[[-17, -38, 10], [2, -42, 13], [20, -37, 9]].map(([x, z, h], i) => (
        <mesh key={i} position={[x, h / 2 - 1.4, z]}>
          <coneGeometry args={[h * 0.85, h, 9]} />
          <meshStandardMaterial map={snow} color={pal.hillSnow} roughness={0.97} flatShading />
        </mesh>
      ))}
      {/* pines */}
      {Array.from({length: 16}, (_, i) => {
        const rng = mulberry32(8900 + i);
        const x = -16 + i * 2.1 + (rng() - 0.5), z = -20 - rng() * 3, h = 2.4 + rng() * 2.0;
        return (
          <group key={i} position={[x, -1.15, z]}>
            <mesh position={[0, h / 2, 0]}>
              <coneGeometry args={[h * 0.34, h, 8]} />
              <meshStandardMaterial color={pal.pine} roughness={1} flatShading />
            </mesh>
            <mesh position={[0, h * 0.85, 0]}>
              <coneGeometry args={[h * 0.14, h * 0.32, 8]} />
              <meshStandardMaterial map={snow} roughness={0.96} flatShading />
            </mesh>
          </group>
        );
      })}
      {/* dominant lamp camera-right: the declared shadow source */}
      <group position={[3.9, 0, 1.8]}>
        <mesh position={[0, 1.7, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.1, 3.4, 10]} />
          <meshStandardMaterial color="#232c4e" roughness={0.6} metalness={0.45} />
        </mesh>
        <mesh position={[0, 3.55, 0]}>
          <sphereGeometry args={[0.24, 14, 12]} />
          <meshBasicMaterial color={condition === 'night' ? '#ffd98a' : '#e8f2fa'} />
        </mesh>
        <mesh position={[0, 3.86, 0]}>
          <coneGeometry args={[0.42, 0.34, 12]} />
          <meshStandardMaterial map={shingle} roughness={0.9} />
        </mesh>
        {condition === 'night' && <Halo position={[0, 3.55, 0.15]} scale={2.5} color="#ffb84d" opacity={0.55} />}
      </group>
      {condition === 'night' && (
        <points frustumCulled={false}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[snowPts, 3]} />
          </bufferGeometry>
          <pointsMaterial size={0.11} map={dotTexture()} color="#f4f9ff" transparent opacity={0.9} depthWrite={false} />
        </points>
      )}
    </group>
  );
};

const CameraRig: React.FC<{pos: [number, number, number]; look: [number, number, number]}> = ({pos, look}) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...pos); camera.lookAt(...look);
  return null;
};

export const CerpungV3: React.FC<{condition?: 'night' | 'day'}> = ({condition = 'night'}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const st = poseV3At(frame);
  const pal = PALETTES[condition];
  const lit = condition === 'night';
  // focus: before rack lands, kid slightly soft; after, keeper/background soft.
  const kidBlur = st.focus.amount < 0.95 && frame > 240 ? 1 : 0;
  const keeperBlur = st.focus.amount > 0.6 ? 1 : 0;
  return (
    <AbsoluteFill style={{backgroundColor: pal.bg}}>
      <ThreeCanvas width={width} height={height} shadows
        gl={{antialias: true, powerPreference: 'high-performance'}}
        camera={{fov: 46, near: 0.1, far: 180, position: [0, 3, 15]}}
        onCreated={({gl, scene}) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = lit ? 1.09 : 1.02;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          scene.background = new THREE.Color(pal.bg);
          scene.fog = new THREE.Fog(pal.fog, lit ? 20 : 26, lit ? 62 : 80);
        }}>
        <CameraRig pos={st.camPos} look={st.camLook} />
        <hemisphereLight args={[pal.hemiSky, pal.hemiGround, pal.hemi]} />
        {/* dominant light from camera-right, matching declared shadowDir */}
        <directionalLight position={[11, lit ? 9 : 15, 6.5]} intensity={lit ? 1.5 : 2.7}
          color={lit ? '#ffd9a0' : '#fff0c4'} castShadow
          shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14}
          shadow-camera-top={16} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
        <directionalLight position={[-10, 8, -12]} intensity={pal.fill} color="#5f7fd6" />
        <Sky condition={condition} />
        {lit && <Halo position={[6.2, 15.2, -35]} scale={10.5} color="#bcd2ff" opacity={0.3} />}
        <World frame={frame} condition={condition} />
        <CharacterV3 s={st.keeper} frame={frame} lit={lit} blur={keeperBlur}
          shadowDir={st.shadow.shadowDir} shadowStrength={lit ? 1 : 0.85} />
        <CharacterV3 s={st.kid} frame={frame} lit={lit} blur={kidBlur}
          shadowDir={st.shadow.shadowDir} shadowStrength={lit ? 1 : 0.85} />
        <Post strength={lit ? 0.5 : 0.22} threshold={0.78} vignette={lit ? 0.34 : 0.18} />
      </ThreeCanvas>
      <div style={{position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 92% 78% at 50% 44%, rgba(0,0,0,0) 58%, rgba(4,6,22,0.40) 100%)'}} />
      <div style={{position: 'absolute', left: 64, right: 64, bottom: 198,
        display: 'flex', justifyContent: 'center'}}>
        <div style={{backgroundColor: 'rgba(9,12,32,0.82)',
          border: `3px solid ${st.speaker === 'keeper' ? '#2fd4ec' : '#ff8a2a'}`,
          borderRadius: 999, padding: '24px 48px', textAlign: 'center',
          boxShadow: '0 16px 44px rgba(0,0,0,0.5)'}}>
          <span style={{fontFamily: 'Noto Sans, sans-serif', fontWeight: 900, fontSize: 33,
            letterSpacing: 3, color: st.speaker === 'keeper' ? '#2fd4ec' : '#ff8a2a', marginRight: 20}}>
            {st.speaker === 'keeper' ? 'KEEPER' : 'MIA'}
          </span>
          <span style={{fontFamily: 'Noto Sans, sans-serif', fontWeight: 800, fontSize: 50, color: '#fff'}}>
            {st.line}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
