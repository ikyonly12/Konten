// CerpungTvReturn — 60s "He Returned the Same TV 47 Times".
// US electronics store interior built on the locked benchmark-v2 /
// Grandma visual basis: rim-lit 2D cards, 3-segment arms with lagged
// elbows, one lighting truth per zone, living particle layers,
// readable signage, 1-word fixed-centre caption, focus only on depth
// difference, match-on-action cuts between zones, declared FG
// occluders. Choreography is BEAT-based (cerpungTvReturnData.ts):
// speaker/partner/gaze/shot/anchor word per beat — pupil, turn and
// pointing arm aim at the declared target, velocity is zero while
// speaking, mouth flap overrides every expression mouth.
// Cast: Hank (customer), clerk Dana, the manager. Pure function of
// frame: seeded RNG only, no wall clock / Math.random.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Halo, Post, radialTexture} from './CerpungStoryTest';
import {plasterTex} from './CerpungV3';
import {
  ANCHORS, BLayer, CARD_H, CARD_W, CharState, Expr, FrameState, LIGHTING,
  PARTICLE_LAYERS, PAYOFF_FRAME, SIGN_SPECS, SignSpec, TVRET_FPS, TVRET_FRAMES,
  Who, ZoneId, fkPoints, glyphEm, isBlinking, particleAlpha, particlePos, poseAt,
} from './cerpungTvReturnData';
import {clamp01, lerp, mulberry32} from '../lib/rng';

export {TVRET_FPS, TVRET_FRAMES};
const OUTLINE = '#17142e';
const W = CARD_W, H = CARD_H;

/* ================= canvas helpers (Grandma basis) ================= */
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
};
const fs = (c: CanvasRenderingContext2D, fill: string | CanvasGradient, lw = 12) => {
  c.fillStyle = fill; c.fill(); c.lineWidth = lw; c.strokeStyle = OUTLINE;
  c.lineJoin = 'round'; c.stroke();
};
const circle = (c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, lw = 10) => {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); fs(c, fill, lw);
};
const grad = (c: CanvasRenderingContext2D, y0: number, y1: number, a: string, b: string) => {
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g;
};
const capsule = (c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number,
  color: string, width: number) => {
  c.lineCap = 'round';
  for (const [w, col] of [[width + 21, OUTLINE], [width, color]] as const) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.lineWidth = w; c.strokeStyle = col; c.stroke();
  }
};
const fabric = (c: CanvasRenderingContext2D, seed: number, x0: number, y0: number, x1: number, y1: number) => {
  const rng = mulberry32(seed); c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
  for (let i = 0; i < 320; i++) {
    c.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,20,0.07)';
    c.fillRect(x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0), 3.4, 2);
  }
  c.restore();
};
const texCache = new Map<string, THREE.CanvasTexture>();
function canvasTex(key: string, w: number, h: number,
  draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]): THREE.CanvasTexture {
  const hit = texCache.get(key); if (hit) return hit;
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d')!);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  if (repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(...repeat); }
  texCache.set(key, tex); return tex;
}

/* ================= expression library (>=12) ================= */
type FaceSpec = {
  eyes: 'open' | 'wide' | 'happy' | 'closed' | 'half' | 'side' | 'teary';
  brows: 'up' | 'flat' | 'sad' | 'angry' | 'asym' | 'soft';
  mouth: 'smile' | 'o' | 'grin' | 'flat' | 'frown' | 'smirk' | 'open' | 'laugh';
  blush: number; sweat?: boolean;
};
const FACES: Record<Expr, FaceSpec> = {
  gasp: {eyes: 'wide', brows: 'up', mouth: 'o', blush: 0.2},
  worried: {eyes: 'open', brows: 'sad', mouth: 'frown', blush: 0.1, sweat: true},
  reading: {eyes: 'half', brows: 'flat', mouth: 'flat', blush: 0},
  deadpan: {eyes: 'half', brows: 'asym', mouth: 'flat', blush: 0},
  sideeye: {eyes: 'side', brows: 'asym', mouth: 'smirk', blush: 0},
  pointShock: {eyes: 'wide', brows: 'up', mouth: 'open', blush: 0.25},
  smug: {eyes: 'half', brows: 'up', mouth: 'smirk', blush: 0.2},
  pleading: {eyes: 'teary', brows: 'up', mouth: 'open', blush: 0.4},
  halfLid: {eyes: 'half', brows: 'soft', mouth: 'flat', blush: 0.1},
  present: {eyes: 'open', brows: 'up', mouth: 'grin', blush: 0.35},
  surprised: {eyes: 'wide', brows: 'up', mouth: 'o', blush: 0.4},
  grinClosed: {eyes: 'happy', brows: 'soft', mouth: 'grin', blush: 0.55},
  proud: {eyes: 'half', brows: 'up', mouth: 'smirk', blush: 0.3},
  laugh: {eyes: 'happy', brows: 'up', mouth: 'laugh', blush: 0.6},
  softSmile: {eyes: 'open', brows: 'soft', mouth: 'smile', blush: 0.4},
  determined: {eyes: 'open', brows: 'angry', mouth: 'flat', blush: 0.15},
  shrugSmile: {eyes: 'open', brows: 'asym', mouth: 'smirk', blush: 0.2},
  zombie: {eyes: 'half', brows: 'flat', mouth: 'flat', blush: 0},
  surrender: {eyes: 'closed', brows: 'sad', mouth: 'frown', blush: 0.15, sweat: true},
  patient: {eyes: 'half', brows: 'soft', mouth: 'smile', blush: 0.25},
  hopeful: {eyes: 'wide', brows: 'up', mouth: 'smile', blush: 0.45},
  defeated: {eyes: 'closed', brows: 'sad', mouth: 'frown', blush: 0.1},
};

/* ================= parametric cast ================= */
type CastSpec = {
  skin: string; skinShade: string; hair: string; top: [string, string];
  sleeve: string; pants: string; shoe: string; shoeTrim: string; seed: number;
};
const CAST: Record<Who, CastSpec> = {
  hank: {skin: '#f0b98c', skinShade: '#dd9a68', hair: '#6e4525', top: ['#c93b4a', '#8a2432'],
    sleeve: '#a82e3e', pants: '#3a4a6e', shoe: '#5e3c22', shoeTrim: '#d8dee8', seed: 5101},
  clerk: {skin: '#c98a5e', skinShade: '#ad6f45', hair: '#2a1c14', top: ['#1d7ab8', '#125a8a'],
    sleeve: '#17709f', pants: '#2a3350', shoe: '#f0f0f0', shoeTrim: '#1d7ab8', seed: 5202},
  manager: {skin: '#f8c69c', skinShade: '#efa97e', hair: '#8a8f9a', top: ['#33406e', '#232c4e'],
    sleeve: '#2a365c', pants: '#232c4e', shoe: '#2a1c14', shoeTrim: '#ffd968', seed: 5303},
};

function drawHand(c: CanvasRenderingContext2D, who: Who, w: {x: number; y: number},
  handAng: number, side: 'L' | 'R', spread: number, grip: number) {
  const sgn = side === 'L' ? -1 : 1;
  const ux = sgn * Math.sin(handAng), uy = Math.cos(handAng);
  const px = -uy, py = ux;
  const skin = CAST[who].skin;
  const palm = {x: w.x + ux * 22, y: w.y + uy * 22};
  if (grip > 0.5) {
    circle(c, palm.x, palm.y, 31, skin, 9);
    for (let i = 0; i < 4; i++) {
      const t = -1.5 + i;
      c.beginPath();
      c.arc(palm.x + px * t * 14 + ux * 11, palm.y + py * t * 14 + uy * 11, 12,
        Math.atan2(uy, ux), Math.atan2(uy, ux) + Math.PI * 1.25);
      c.lineWidth = 16; c.strokeStyle = OUTLINE; c.lineCap = 'round'; c.stroke();
      c.lineWidth = 9; c.strokeStyle = skin; c.stroke();
    }
    return;
  }
  const fan = 0.35 + spread * 0.85;
  for (let i = 0; i < 4; i++) {
    const t = -1.5 + i;
    const base = {x: palm.x + px * t * 14 + ux * 16, y: palm.y + py * t * 14 + uy * 16};
    const len = 42 - Math.abs(t) * 6;
    const tip = {x: base.x + ux * len + px * t * 10 * fan, y: base.y + uy * len + py * t * 10 * fan};
    capsule(c, base.x, base.y, tip.x, tip.y, skin, 16);
  }
  const tb = {x: palm.x - px * sgn * 24 + ux * 2, y: palm.y - py * sgn * 24 + uy * 2};
  capsule(c, tb.x, tb.y, tb.x + ux * 28 - px * sgn * 18, tb.y + uy * 28 - py * sgn * 18, skin, 17);
  circle(c, palm.x, palm.y, 31, skin, 9);
}
function drawArmLayer(c: CanvasRenderingContext2D, s: CharState, side: 'L' | 'R', withHand = true) {
  const a = side === 'L' ? s.armL : s.armR;
  const spec = CAST[s.who];
  const {s: sh, e, w, handAng} = fkPoints(side, a);
  capsule(c, sh.x, sh.y, e.x, e.y, spec.sleeve, 72);
  capsule(c, e.x, e.y, w.x, w.y, spec.sleeve, 60);
  circle(c, e.x, e.y, 32, spec.sleeve, 8); // elbow cap covers the joint
  const sgn = side === 'L' ? -1 : 1;
  const ux = sgn * Math.sin(handAng), uy = Math.cos(handAng);
  capsule(c, w.x - ux * 24, w.y - uy * 24, w.x + ux * 6, w.y + uy * 6, '#f0e0c2', 62);
  if (withHand) drawHand(c, s.who, w, handAng, side, a.spread, a.grip);
}
function drawLegs(c: CanvasRenderingContext2D, s: CharState) {
  const spec = CAST[s.who];
  const dir = Math.sign(s.turn) || 1;
  const hipL = {x: 362, y: 700}, hipR = {x: 478, y: 700};
  const amt = s.walkAmt;
  let fL: {x: number; y: number}, fR: {x: number; y: number};
  let kL: {x: number; y: number}, kR: {x: number; y: number};
  if (amt > 0.05) {
    const ph = s.walkPhase * Math.PI * 2;
    const stride = 58, lift = 20;
    fL = {x: hipL.x + Math.sin(ph) * stride * amt, y: 858 - Math.max(0, Math.cos(ph)) * lift * amt};
    fR = {x: hipR.x + Math.sin(ph + Math.PI) * stride * amt, y: 858 - Math.max(0, Math.cos(ph + Math.PI)) * lift * amt};
    kL = {x: (hipL.x + fL.x) / 2 + dir * 26, y: 782 - Math.max(0, Math.cos(ph)) * 22 * amt};
    kR = {x: (hipR.x + fR.x) / 2 + dir * 26, y: 782 - Math.max(0, Math.cos(ph + Math.PI)) * 22 * amt};
  } else {
    fL = {x: 348 + s.turn * 16, y: 862}; kL = {x: 356, y: 784};
    fR = {x: 492 + s.turn * 16, y: 862}; kR = {x: 484, y: 784};
  }
  capsule(c, hipL.x, hipL.y, kL.x, kL.y, spec.pants, 54);
  capsule(c, kL.x, kL.y, fL.x, fL.y - 14, spec.pants, 48);
  capsule(c, hipR.x, hipR.y, kR.x, kR.y, spec.pants, 54);
  capsule(c, kR.x, kR.y, fR.x, fR.y - 14, spec.pants, 48);
  for (const f of [fL, fR]) {
    rr(c, f.x - 48 + dir * 10, f.y - 32, 104, 54, 20); fs(c, spec.shoe, 10);
    rr(c, f.x - 48 + dir * 10, f.y - 32, 104, 13, 6); c.fillStyle = spec.shoeTrim; c.fill();
    rr(c, f.x - 48 + dir * 10, f.y + 8, 104, 14, 6); c.fillStyle = '#ffffff'; c.fill();
  }
}
function drawFace(c: CanvasRenderingContext2D, s: CharState, cx: number, cy: number, frame: number) {
  const face = FACES[s.expr];
  const blink = isBlinking(frame, s.who === 'hank' ? 31 : s.who === 'clerk' ? 57 : 83)
    && face.eyes !== 'happy' && face.eyes !== 'closed';
  const eyes = blink ? 'closed' : face.eyes;
  const t = s.turn;
  if (face.blush > 0.03) {
    for (const sg of [-1, 1]) {
      c.beginPath(); c.arc(cx + sg * 88, cy + 52, 30, 0, Math.PI * 2);
      c.fillStyle = `rgba(244,120,120,${0.5 * face.blush})`; c.fill();
    }
  }
  // eyes: pupil aimed at the beat's declared gaze target (data)
  for (const sg of [-1, 1]) {
    const far = Math.sign(t) === -sg && Math.abs(t) > 0.2;
    const x = cx + sg * 56 * (far ? 0.74 : 1) + t * 20;
    const r = 26 * (far ? 0.84 : 1);
    if (eyes === 'happy') {
      c.beginPath(); c.arc(x, cy + r * 0.4, r * 0.95, Math.PI * 1.12, Math.PI * 1.88);
      c.lineWidth = 11; c.strokeStyle = OUTLINE; c.lineCap = 'round'; c.stroke();
    } else if (eyes === 'closed') {
      c.beginPath(); c.arc(x, cy - r * 0.3, r * 0.9, Math.PI * 0.15, Math.PI * 0.85);
      c.lineWidth = 10; c.strokeStyle = OUTLINE; c.lineCap = 'round'; c.stroke();
    } else {
      const er = eyes === 'wide' ? r * 1.32 : r;
      const lid = eyes === 'half' ? 0.45 : 0;
      c.beginPath(); c.ellipse(x, cy, er * 0.82, er * (1 - lid * 0.55), 0, 0, Math.PI * 2);
      fs(c, '#f4f8fc', 7);
      const lookX = s.pupil.x * 13 + t * 5;
      const lookY = s.pupil.y * 9 + 2;
      circle(c, x + lookX, cy + lookY, er * 0.46, '#20203c', 0.1);
      circle(c, x + lookX + er * 0.17, cy + lookY - er * 0.16, er * 0.17, '#ffffff', 0.1);
      if (eyes === 'teary') {
        c.beginPath(); c.ellipse(x, cy + er * 0.62, er * 0.7, er * 0.3, 0, 0, Math.PI);
        c.fillStyle = 'rgba(150,210,255,0.75)'; c.fill();
      }
      if (lid > 0) {
        c.beginPath(); c.moveTo(x - er * 0.85, cy - er * 0.28);
        c.quadraticCurveTo(x, cy - er * 0.62, x + er * 0.85, cy - er * 0.28);
        c.lineWidth = 9; c.strokeStyle = OUTLINE; c.lineCap = 'round'; c.stroke();
      }
    }
    const browY = cy - 58 + (face.brows === 'up' ? -14 : face.brows === 'angry' ? 8 : 0);
    const asym = face.brows === 'asym' && sg === 1 ? -16 : 0;
    const sadIn = face.brows === 'sad' ? -14 : face.brows === 'angry' ? 16 : 0;
    c.beginPath();
    c.moveTo(x - sg * 34, browY + asym + (face.brows === 'sad' ? 6 : 0));
    c.quadraticCurveTo(x, browY - 14 + asym, x + sg * 34, browY + asym - sadIn);
    c.lineWidth = 12; c.strokeStyle = CAST[s.who].hair; c.lineCap = 'round'; c.stroke();
  }
  if (s.who === 'manager') { // glasses
    for (const sg of [-1, 1]) {
      const x = cx + sg * 56 + t * 20;
      c.beginPath(); c.arc(x, cy, 42, 0, Math.PI * 2);
      c.lineWidth = 8; c.strokeStyle = '#232c4e'; c.stroke();
    }
    c.beginPath(); c.moveTo(cx - 16 + t * 20, cy - 8); c.lineTo(cx + 16 + t * 20, cy - 8);
    c.lineWidth = 8; c.strokeStyle = '#232c4e'; c.stroke();
  }
  c.beginPath(); c.ellipse(cx + t * 26, cy + 42, 13, 17, 0, 0, Math.PI * 2);
  fs(c, CAST[s.who].skinShade, 6); // nose
  if (s.who === 'hank') { // beard
    c.beginPath(); c.arc(cx + t * 18, cy + 66, 92, Math.PI * 0.18, Math.PI * 0.82);
    c.quadraticCurveTo(cx + t * 18, cy + 150, cx - 78 + t * 18, cy + 52);
    c.closePath(); c.fillStyle = 'rgba(110,69,37,0.92)'; c.fill();
  }
  // mouth: VO flap OVERRIDES every expression mouth while speaking
  // (audit fix: grin/laugh/flat/frown must never swallow the flap)
  const mx = cx + t * 24, my = cy + 92, flap = s.mouth;
  const lip = '#5b2430';
  if (flap > 0.12) {
    c.beginPath(); c.ellipse(mx, my + 8, 25 + flap * 9, 9 + flap * 30, 0, 0, Math.PI * 2);
    fs(c, lip, 8);
    c.beginPath(); c.ellipse(mx, my + 20 + flap * 12, 15, 9, 0, 0, Math.PI);
    c.fillStyle = '#e77d8c'; c.fill();
    rr(c, mx - 24, my - 2, 48, 13, 6); fs(c, '#ffffff', 5); // teeth
  } else if (face.mouth === 'o') {
    c.beginPath(); c.ellipse(mx, my + 8, 24, 30, 0, 0, Math.PI * 2); fs(c, lip, 8);
  } else if (face.mouth === 'grin' || face.mouth === 'laugh') {
    const h = face.mouth === 'laugh' ? 52 : 38;
    c.beginPath(); c.ellipse(mx, my, 46, h, 0, 0, Math.PI); fs(c, lip, 8);
    rr(c, mx - 42, my - 4, 84, 20, 8); fs(c, '#ffffff', 6);
    if (face.mouth === 'laugh') {
      c.beginPath(); c.ellipse(mx, my + h - 12, 26, 13, 0, 0, Math.PI);
      c.fillStyle = '#e77d8c'; c.fill();
    }
  } else if (face.mouth === 'flat') {
    c.beginPath(); c.moveTo(mx - 28, my + 6); c.lineTo(mx + 28, my + 6);
    c.lineWidth = 10; c.strokeStyle = lip; c.lineCap = 'round'; c.stroke();
  } else if (face.mouth === 'frown') {
    c.beginPath(); c.arc(mx, my + 30, 30, Math.PI * 1.18, Math.PI * 1.82);
    c.lineWidth = 10; c.strokeStyle = lip; c.lineCap = 'round'; c.stroke();
  } else if (face.mouth === 'smirk') {
    c.beginPath(); c.moveTo(mx - 30, my + 8);
    c.quadraticCurveTo(mx + 8, my + 22, mx + 38, my - 6);
    c.lineWidth = 10; c.strokeStyle = lip; c.lineCap = 'round'; c.stroke();
  } else {
    c.beginPath(); c.arc(mx, my - 8, 34, Math.PI * 0.16, Math.PI * 0.84);
    c.lineWidth = 10; c.strokeStyle = lip; c.lineCap = 'round'; c.stroke();
  }
  if (face.sweat) {
    c.beginPath(); c.ellipse(cx + 118, cy - 62, 13, 20, 0.3, 0, Math.PI * 2);
    fs(c, 'rgba(150,210,255,0.95)', 5);
  }
}
/* Held props are 2D cards in the character's own canvas, layered
 * far-arm < torso < near-arm < prop < grip fingers (STYLE rule). */
function drawProp(c: CanvasRenderingContext2D, s: CharState, frame: number) {
  if (s.prop === 'none') return;
  const {w, handAng} = fkPoints('R', s.armR);
  if (s.prop === 'policy') { // policy binder, albedo-capped paper
    c.save(); c.translate(420 + s.turn * 16, 560); c.rotate(-0.05 + Math.sin(frame * 0.11) * 0.015);
    rr(c, -128, -158, 256, 316, 14); fs(c, '#123a7a', 11);
    rr(c, -108, -138, 216, 276, 8); fs(c, '#d8d2c2', 7);
    c.fillStyle = '#a11f31'; c.textAlign = 'center';
    c.font = '900 40px "Noto Sans", sans-serif'; c.fillText('RETURN', 0, -88);
    c.fillText('POLICY', 0, -42);
    c.fillStyle = '#33406e'; c.font = '800 27px "Noto Sans", sans-serif';
    c.fillText('No questions.', 0, 8); c.fillText('No deadline.', 0, 46);
    c.fillStyle = '#a11f31'; c.font = '900 44px "Noto Sans", sans-serif';
    c.fillText('EVER.', 0, 104);
    c.restore();
  } else if (s.prop === 'receipt') { // long receipt strip
    c.save(); c.translate(w.x + 18, w.y - 30); c.rotate(0.12 + Math.sin(frame * 0.3) * 0.03);
    rr(c, -52, -170, 104, 300, 8); fs(c, '#f7f0dc', 8);
    c.fillStyle = '#33406e'; c.textAlign = 'center';
    c.font = '900 25px "Noto Sans", sans-serif'; c.fillText('REFUND', 0, -126);
    c.font = '800 21px "Noto Sans", sans-serif';
    for (let i = 0; i < 6; i++) c.fillText('· · · · · ·', 0, -84 + i * 34);
    c.fillStyle = '#14663c'; c.font = '900 27px "Noto Sans", sans-serif';
    c.fillText('$299.00', 0, 118);
    c.restore();
  } else { // scanner gun
    c.save(); c.translate(w.x + 26, w.y + 26); c.rotate(-0.5);
    rr(c, -24, -78, 48, 108, 14); fs(c, '#232c4e', 9);
    rr(c, -34, -112, 68, 44, 12); fs(c, '#33406e', 9);
    circle(c, 0, -90, 13, Math.floor(frame / 10) % 2 ? '#ff4040' : '#7ae6f7', 5);
    c.restore();
  }
  drawHand(c, s.who, w, handAng, 'R', 0, 1); // grip fingers over prop
}
function drawCharacter(c: CanvasRenderingContext2D, s: CharState, frame: number) {
  const spec = CAST[s.who], t = s.turn;
  const frontArm = (a: CharState['armL']) => a.elbow < -1.75;
  if (!frontArm(s.armR)) drawArmLayer(c, s, 'R', s.prop === 'none');
  if (!frontArm(s.armL) && s.armL.elbow < -1.6) drawArmLayer(c, s, 'L');
  drawLegs(c, s);
  // torso
  c.beginPath();
  c.moveTo(282 + t * 14, 404);
  c.quadraticCurveTo(420 + t * 10, 362, 558 + t * 14, 404);
  c.quadraticCurveTo(590, 560, 596, 700);
  c.quadraticCurveTo(420, 728, 244, 700);
  c.quadraticCurveTo(250, 560, 282 + t * 14, 404);
  c.closePath();
  fs(c, grad(c, 370, 730, spec.top[0], spec.top[1]), 13);
  fabric(c, spec.seed, 255, 395, 590, 715);
  c.beginPath(); // far-side shade (drawn volume)
  if (t >= 0) {
    c.moveTo(282, 404); c.quadraticCurveTo(256, 560, 250, 706);
    c.quadraticCurveTo(306, 722, 326, 712); c.quadraticCurveTo(312, 560, 322, 402);
  } else {
    c.moveTo(558, 404); c.quadraticCurveTo(584, 560, 590, 706);
    c.quadraticCurveTo(534, 722, 514, 712); c.quadraticCurveTo(528, 560, 518, 402);
  }
  c.closePath(); c.fillStyle = 'rgba(8,16,44,0.26)'; c.fill();
  if (s.who === 'hank') { // flannel plaid + chest pocket
    c.save(); c.beginPath(); c.rect(255, 395, 335, 320); c.clip();
    c.strokeStyle = 'rgba(255,220,180,0.35)'; c.lineWidth = 16;
    for (let x = 285; x < 600; x += 62) { c.beginPath(); c.moveTo(x, 390); c.lineTo(x, 720); c.stroke(); }
    for (let y = 430; y < 720; y += 62) { c.beginPath(); c.moveTo(250, y); c.lineTo(600, y); c.stroke(); }
    c.restore();
    rr(c, 478, 520, 78, 72, 12); fs(c, '#8a2432', 8);
    for (let i = 0; i < 3; i++) circle(c, 420 + t * 14, 470 + i * 64, 10, '#f3e9d2', 5);
  } else if (s.who === 'clerk') { // polo + name tag + lanyard
    c.beginPath(); c.moveTo(420 + t * 14, 400); c.lineTo(420 + t * 14, 700);
    c.lineWidth = 8; c.strokeStyle = '#0f4a6e'; c.stroke();
    rr(c, 486, 500, 92, 52, 10); fs(c, '#f7f0dc', 7);
    c.fillStyle = '#123a7a'; c.font = '900 30px "Noto Sans", sans-serif';
    c.textAlign = 'center'; c.fillText('MAYA', 532, 537);
    capsule(c, 392 + t * 12, 410, 420 + t * 12, 520, '#ffd968', 12);
    capsule(c, 448 + t * 12, 410, 420 + t * 12, 520, '#ffd968', 12);
    rr(c, 388 + t * 12, 518, 64, 84, 10); fs(c, '#f7f0dc', 7);
    circle(c, 420 + t * 12, 552, 17, '#1d7ab8', 5);
  } else { // manager blazer + tie + pocket square
    c.beginPath(); c.moveTo(360 + t * 12, 398); c.lineTo(420 + t * 12, 560);
    c.lineTo(480 + t * 12, 398); c.lineTo(512 + t * 12, 398); c.lineTo(420 + t * 12, 700);
    c.lineTo(328 + t * 12, 398); c.closePath(); fs(c, '#f0f2f8', 9);
    c.beginPath(); c.moveTo(404 + t * 12, 420); c.lineTo(436 + t * 12, 420);
    c.lineTo(430 + t * 12, 580); c.lineTo(420 + t * 12, 622); c.lineTo(410 + t * 12, 580);
    c.closePath(); fs(c, '#a11f31', 8);
    rr(c, 500, 516, 56, 40, 8); fs(c, '#ffd968', 7);
  }
  circle(c, 318 + t * 8, 446, 46, spec.sleeve, 10); // shoulder caps
  circle(c, 522 + t * 8, 446, 46, spec.sleeve, 10);
  // head
  const hx = 420 + t * 26, hy = 238, headR = 142;
  if (s.who === 'clerk') { // ponytail behind head, sway
    const sway = Math.sin(frame * 0.24) * 8;
    capsule(c, hx - t * 90, hy - 92, hx - t * 128 + sway, hy + 128, spec.hair, 62);
    circle(c, hx - t * 128 + sway, hy + 138, 30, spec.hair, 9);
  }
  circle(c, hx - headR + 6, hy + 16, 27, spec.skin, 9);
  circle(c, hx + headR - 6, hy + 16, 27, spec.skin, 9);
  const fg = c.createRadialGradient(hx + 52, hy - 62, 30, hx, hy, headR + 30);
  fg.addColorStop(0, spec.skin); fg.addColorStop(0.72, spec.skin); fg.addColorStop(1, spec.skinShade);
  circle(c, hx, hy, headR, fg as unknown as string, 13);
  if (s.who === 'hank') { // trucker cap
    c.beginPath(); c.arc(hx, hy - 34, headR - 6, Math.PI * 1.04, Math.PI * 1.96);
    c.quadraticCurveTo(hx, hy - 118, hx - headR + 8, hy - 46); c.closePath();
    fs(c, grad(c, hy - 180, hy - 40, '#2a6e4a', '#1d4a32'), 11);
    rr(c, hx - 30 + t * 90, hy - 96, 196, 34, 16); fs(c, '#1d4a32', 10); // brim toward facing
    circle(c, hx, hy - headR + 22, 17, '#ffd968', 7);
  } else if (s.who === 'clerk') { // swept hair + bun
    circle(c, hx - t * 66, hy - headR + 16, 46, spec.hair, 11);
    c.beginPath(); c.arc(hx, hy - 22, headR - 4, Math.PI * 1.02, Math.PI * 1.98);
    c.quadraticCurveTo(hx + 40, hy - 100, hx - 30, hy - 108);
    c.quadraticCurveTo(hx - 96, hy - 92, hx - headR + 6, hy - 34);
    c.closePath(); fs(c, grad(c, hy - 170, hy - 40, '#3a2618', '#241610'), 11);
  } else { // manager: bald fringe sides
    for (const sg of [-1, 1]) {
      c.beginPath(); c.arc(hx + sg * (headR - 26), hy - 26, 44, 0, Math.PI * 2);
      fs(c, spec.hair, 9);
    }
    c.beginPath(); c.arc(hx, hy - 66, headR - 34, Math.PI * 1.18, Math.PI * 1.82);
    c.lineWidth = 15; c.strokeStyle = 'rgba(138,143,154,0.8)'; c.stroke();
  }
  drawFace(c, s, hx, hy + 6, frame);
  if (frontArm(s.armR)) drawArmLayer(c, s, 'R', s.prop === 'none');
  drawArmLayer(c, s, 'L');
  drawProp(c, s, frame);
}
function charTexture(s: CharState, frame: number): THREE.CanvasTexture {
  const q = (v: number) => Math.round(v * 20) / 20;
  const key = ['tvret', s.who, s.expr, q(s.turn), q(s.pupil.x), q(s.pupil.y),
    q(s.armL.shoulder), q(s.armL.elbow), q(s.armL.wrist),
    q(s.armR.shoulder), q(s.armR.elbow), q(s.armR.wrist), s.mouth.toFixed(2), s.prop,
    Math.round(s.walkPhase * 6), Math.round(frame / 3), Math.round(s.blur * 20)].join('|');
  return canvasTex(key, W, H, (c) => {
    if (s.blur > 0.04) {
      const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
      drawCharacter(tmp.getContext('2d')!, s, frame);
      c.filter = `blur(${(s.blur * 7).toFixed(1)}px)`;
      c.drawImage(tmp, 0, 0);
    } else drawCharacter(c, s, frame);
  });
}

/* ================= rim card character in world (Grandma) ========== */
const RIM_AMT: Record<ZoneId, number> = {1: 0.55, 2: 0.5, 3: 0.6, 4: 0.7};
const Character: React.FC<{s: CharState; frame: number; zone: ZoneId;
  shadowDir: [number, number, number]}> = ({s, frame, zone, shadowDir}) => {
  const tex = charTexture(s, frame);
  const shadowTex = useMemo(() => radialTexture('rgba(6,8,28,0.95)', 'rgba(6,8,28,0)'), []);
  const h = s.height, w = h * (W / H);
  const light = LIGHTING[zone];
  const rimDir: [number, number] = (() => {
    const [kx, ky] = light.keyPos; const l = Math.hypot(kx, ky);
    return [kx / l, ky / l];
  })();
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uMap: {value: tex}, uRim: {value: new THREE.Color(light.keyColor).multiplyScalar(1.18)},
      uDir: {value: new THREE.Vector2(rimDir[0], rimDir[1])},
      uTint: {value: new THREE.Color(light.keyColor)}, uTintAmt: {value: 0.07},
      uRimAmt: {value: RIM_AMT[zone]}, uAlpha: {value: s.alpha},
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `
      uniform sampler2D uMap; uniform vec3 uRim; uniform vec2 uDir;
      uniform vec3 uTint; uniform float uTintAmt; uniform float uRimAmt; uniform float uAlpha; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(uMap, vUv);
        if (c.a < 0.03) discard;
        float aOut = texture2D(uMap, vUv + uDir * vec2(0.0055, 0.0045)).a;
        float rimBand = clamp((c.a - aOut) * 1.8, 0.0, 1.0);
        vec3 col = c.rgb * (0.9 + vUv.y * 0.1);
        col = mix(col, col * uTint * 1.25, uTintAmt);
        col = mix(col, uRim, clamp(rimBand, 0.0, 1.0) * uRimAmt);
        gl_FragColor = vec4(col, c.a * uAlpha);
      }`,
    transparent: true,
  }), [tex, light, zone, s.alpha]);
  const breath = 1 + 0.011 * Math.sin((frame * Math.PI * 2) / 84 + (s.who === 'hank' ? 0 : 2.1));
  const sy = s.squash * breath;
  const sx = 1 - (sy - 1) * 0.65;
  const bobScale = 1 - clamp01(s.bob / 0.35) * 0.25;
  const shAng = Math.atan2(shadowDir[0], shadowDir[2]);
  return (
    <group position={s.pos}>
      <mesh position={[shadowDir[0] * 0.2, 0.016, shadowDir[2] * 0.2]}
        rotation={[-Math.PI / 2, 0, shAng]} renderOrder={1} scale={[bobScale, bobScale, 1]}>
        <planeGeometry args={[w * 1.9, w * 0.95]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={light.contactPenumbra * s.alpha} depthWrite={false} />
      </mesh>
      <mesh position={[shadowDir[0] * 0.1, 0.022, shadowDir[2] * 0.1]}
        rotation={[-Math.PI / 2, 0, shAng]} renderOrder={1} scale={[bobScale, bobScale, 1]}>
        <planeGeometry args={[w * 1.28, w * 0.58]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={light.contactCore * s.alpha} depthWrite={false} />
      </mesh>
      <mesh position={[shadowDir[0] * h * 0.42, 0.02, shadowDir[2] * h * 0.42]}
        rotation={[-Math.PI / 2, 0, shAng + Math.PI]} renderOrder={1}>
        <planeGeometry args={[w * 1.02, h * 0.91]} />
        <meshBasicMaterial map={tex} color="#141033" transparent
          opacity={0.3 * bobScale * s.alpha} depthWrite={false} />
      </mesh>
      <group rotation={[0, s.rotY, s.lean]} position={[0, s.bob, 0]}>
        <group scale={[sx, sy, 1]}>
          <mesh position={[-rimDir[0] * 0.04, h / 2, -0.05]} scale={[1.028, 1.02, 1]} renderOrder={2}>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial map={tex} color={new THREE.Color(light.keyColor)}
              transparent opacity={light.glowCap * s.alpha} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0, h / 2, 0]} material={mat} renderOrder={4}>
            <planeGeometry args={[w, h]} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/* ================= particles (Grandma) ============================ */
const PointsLayer: React.FC<{layer: BLayer; frame: number; color: string;
  softness: number; additive?: boolean; renderOrder: number}> =
({layer, frame, color, softness, additive, renderOrder}) => {
  const size = useThree((st) => st.size);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = layer.particles.length;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(layer.particles.map((p) => p.size)), 1));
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
  pos.needsUpdate = true; alp.needsUpdate = true;
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {uColor: {value: new THREE.Color(color)}, uScale: {value: 2262}, uSoft: {value: softness}},
    vertexShader: `attribute float aSize; attribute float aAlpha; uniform float uScale; varying float vAlpha;
      void main(){ vAlpha=aAlpha; vec4 mv=modelViewMatrix*vec4(position,1.0);
        gl_PointSize=clamp(aSize*uScale/max(-mv.z,0.1),1.0,220.0);
        gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uSoft; varying float vAlpha;
      void main(){ float d=length(gl_PointCoord-0.5)*2.0;
        float a=smoothstep(1.0,uSoft,d)*vAlpha; if(a<0.004) discard;
        gl_FragColor=vec4(uColor,a); }`,
    transparent: true, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  }), [color, softness, additive]);
  mat.uniforms.uScale.value = size.height / (2 * Math.tan((46 * Math.PI) / 360));
  return <points geometry={geo} material={mat} renderOrder={renderOrder} frustumCulled={false} />;
};
const LAYER_STYLE: Record<string, {color: string; soft: number; add?: boolean; order: number}> = {
  'z1-dust': {color: '#ffe9b0', soft: 0.1, add: true, order: 7},
  'z1-bokeh': {color: '#fff3cf', soft: 0.0, order: 9},
  'z1-sparkle': {color: '#ffffff', soft: 0.05, add: true, order: 5},
  'z2-dust': {color: '#ffca7a', soft: 0.1, add: true, order: 7},
  'z2-bokeh': {color: '#ffb066', soft: 0.0, order: 9},
  'z2-sparkle': {color: '#ffd98a', soft: 0.05, add: true, order: 5},
  'z3-dust': {color: '#ffe9b0', soft: 0.1, add: true, order: 7},
  'z3-bokeh': {color: '#fff3cf', soft: 0.0, order: 9},
  'z3-sparkle': {color: '#ffffff', soft: 0.05, add: true, order: 5},
  'z4-dust': {color: '#ffca7a', soft: 0.1, add: true, order: 7},
  'z4-bokeh': {color: '#ffb066', soft: 0.0, order: 9},
  'z4-sparkle': {color: '#ffe9a8', soft: 0.05, add: true, order: 5},
  'payoff-burst': {color: '#ffd968', soft: 0.05, add: true, order: 10},
  'payoff-confetti': {color: '#7ae6f7', soft: 0.3, order: 10},
};

/* ================= set dressing helpers =========================== */
const signTex = (spec: SignSpec) => {
  const Wpx = 768, Hpx = Math.max(96, Math.round(Wpx / spec.aspect));
  return canvasTex(`tvsign|${spec.id}`, Wpx, Hpx, (c) => {
    c.fillStyle = spec.bg; c.fillRect(0, 0, Wpx, Hpx);
    c.lineWidth = Math.max(8, Hpx * 0.045); c.strokeStyle = spec.border;
    c.strokeRect(c.lineWidth, c.lineWidth, Wpx - c.lineWidth * 2, Hpx - c.lineWidth * 2);
    c.fillStyle = spec.fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    const lines = spec.text.split('\n');
    const fit = (text: string, maxW: number, cap: number) => {
      let size = cap;
      c.font = `900 ${size}px "Noto Sans", sans-serif`;
      const w = c.measureText(text).width;
      if (w > maxW) size = Math.floor(size * maxW / w);
      const em = [...text].reduce((a, ch) => a + glyphEm(ch), 0);
      if (em * size > maxW) size = Math.floor(maxW / em);
      return size;
    };
    const mainH = spec.sub ? Hpx * 0.66 : Hpx * 0.86;
    const size = Math.min(...lines.map((l) => fit(l, Wpx * 0.84, mainH / lines.length * 1.25)));
    c.font = `900 ${size}px "Noto Sans", sans-serif`;
    lines.forEach((l, i) => c.fillText(l, Wpx / 2,
      (spec.sub ? Hpx * 0.36 : Hpx / 2) + (i - (lines.length - 1) / 2) * size * 1.12));
    if (spec.sub) {
      const subSize = fit(spec.sub, Wpx * 0.84, Hpx * 0.2);
      c.font = `800 ${subSize}px "Noto Sans", sans-serif`;
      c.fillText(spec.sub, Wpx / 2, Hpx * 0.82);
    }
  });
};
const signSpec = (id: string) => SIGN_SPECS.find((x) => x.id === id)!;
const Sign: React.FC<{pos: [number, number, number]; size: [number, number]; spec: SignSpec;
  rotY?: number; glow?: number}> = ({pos, size, spec, rotY = 0, glow = 0}) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh renderOrder={3}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={signTex(spec)} transparent
        color={spec.emissive > 0
          ? new THREE.Color(spec.emissive + glow * 0.35, spec.emissive + glow * 0.35, spec.emissive + glow * 0.35)
          : '#ffffff'}
        toneMapped={spec.emissive <= 0} />
    </mesh>
    {glow > 0.03 && <Halo position={[0, 0, 0.25]} scale={size[0] * 1.15} color="#ffd968" opacity={0.22 * glow} />}
  </group>
);
const Box: React.FC<{pos: [number, number, number]; size: [number, number, number]; color: string;
  map?: THREE.Texture; rotY?: number; rough?: number}> = ({pos, size, color, map, rotY = 0, rough = 0.92}) => (
  <mesh position={pos} rotation={[0, rotY, 0]} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} map={map} roughness={rough} />
  </mesh>
);
const tileTex = (name: string, base: string, line: string, seed: number) =>
  canvasTex(name, 512, 512, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 512, 512);
    const rng = mulberry32(seed);
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(20,20,40,0.08)';
      c.fillRect(rng() * 512, rng() * 512, 2 + rng() * 5, 1.5 + rng() * 3);
    }
    c.strokeStyle = line; c.lineWidth = 6;
    c.strokeRect(3, 3, 506, 506);
    c.beginPath(); c.moveTo(256, 0); c.lineTo(256, 512); c.moveTo(0, 256); c.lineTo(512, 256); c.stroke();
  }, [10, 7]);
const Shaft: React.FC<{pos: [number, number, number]; r: number; h: number; color: string;
  opacity: number}> = ({pos, r, h, color, opacity}) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {uOpacity: {value: opacity}, uColor: {value: new THREE.Color(color)}},
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0);
        vN=normalMatrix*normal; vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uOpacity; uniform vec3 uColor; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float rim=abs(dot(normalize(vN),normalize(vV)));
        float a=pow(vUv.y,1.7)*pow(rim,1.6)*uOpacity; gl_FragColor=vec4(uColor,a); }`,
    transparent: true, depthWrite: false, side: THREE.FrontSide,
    blending: THREE.AdditiveBlending, fog: false,
  }), [color, opacity]);
  return (
    <mesh position={pos} material={mat} renderOrder={2}>
      <coneGeometry args={[r, h, 24, 1, true]} />
    </mesh>
  );
};
/* TV screen on the wall: animated picture (deterministic), price tag */
const screenTex = (id: number, frame: number) => {
  const bucket = Math.floor(frame / 12);
  return canvasTex(`screen|${id}|${bucket}`, 320, 190, (c) => {
    const hues = [['#1d7ab8', '#7ae6f7'], ['#7a2a6e', '#ff8ae2'], ['#1d7a4a', '#a8e063'],
      ['#e85d16', '#ffd968'], ['#123a7a', '#9fd8ff'], ['#a11f31', '#ffb066']];
    const [a, b] = hues[id % hues.length];
    const g = c.createLinearGradient(0, 0, 320, 190);
    g.addColorStop(0, a); g.addColorStop(1, b);
    c.fillStyle = g; c.fillRect(0, 0, 320, 190);
    const rng = mulberry32(id * 77 + bucket);
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.beginPath(); c.arc(70 + rng() * 180, 55 + rng() * 40, 26, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(10,16,44,0.55)';
    c.beginPath(); c.moveTo(0, 190); c.lineTo(90 + rng() * 60, 96); c.lineTo(190, 190);
    c.lineTo(250, 120); c.lineTo(320, 190); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(0, 0, 320, 26);
  });
};
const TvUnit: React.FC<{pos: [number, number, number]; w: number; id: number; frame: number;
  price?: string}> = ({pos, w, id, frame, price}) => (
  <group position={pos}>
    <Box pos={[0, 0, -0.05]} size={[w + 0.12, w * 0.6 + 0.12, 0.1]} color="#17142e" rough={0.5} />
    <mesh position={[0, 0, 0.02]} renderOrder={3}>
      <planeGeometry args={[w, w * 0.6]} />
      <meshBasicMaterial map={screenTex(id, frame)} toneMapped={false}
        color={new THREE.Color(1.18, 1.18, 1.18)} />
    </mesh>
    {price && (
      <mesh position={[w / 2 - 0.32, -w * 0.3 - 0.22, 0.06]} rotation={[0, 0, -0.06]} renderOrder={3}>
        <planeGeometry args={[0.95, 0.42]} />
        <meshBasicMaterial map={canvasTex(`tag|${price}`, 256, 112, (c) => {
          c.fillStyle = '#ffd968'; c.fillRect(0, 0, 256, 112);
          c.lineWidth = 8; c.strokeStyle = '#a11f31'; c.strokeRect(6, 6, 244, 100);
          c.fillStyle = '#a11f31'; c.font = '900 52px "Noto Sans", sans-serif';
          c.textAlign = 'center'; c.fillText(price, 128, 74);
        })} />
      </mesh>
    )}
  </group>
);
/* RETURN #n counter display — value is beat data, never leaks early */
const CounterDisplay: React.FC<{pos: [number, number, number]; n: number; glow: number;
  scale?: number}> = ({pos, n, glow, scale = 1}) => (
  <group position={pos} scale={[scale, scale, 1]}>
    <mesh renderOrder={3}>
      <planeGeometry args={[1.85, 0.68]} />
      <meshBasicMaterial toneMapped={false}
        color={new THREE.Color(1.2 + glow * 0.4, 1.2 + glow * 0.4, 1.2 + glow * 0.4)}
        map={canvasTex(`counter|${n}`, 640, 236, (c) => {
          c.fillStyle = '#17142e'; c.fillRect(0, 0, 640, 236);
          c.lineWidth = 10; c.strokeStyle = '#ff4040'; c.strokeRect(8, 8, 624, 220);
          c.fillStyle = '#ffd968'; c.textAlign = 'center';
          c.font = '900 64px "Noto Sans", sans-serif';
          c.fillText('RETURN', 320, 84);
          c.fillStyle = '#ff5040'; c.font = '900 104px "Noto Sans", sans-serif';
          c.fillText(`#${n}`, 320, 196);
        })} />
    </mesh>
    {glow > 0.03 && <Halo position={[0, 0, 0.25]} scale={2.4} color="#ff5040" opacity={0.3 * glow} />}
  </group>
);
/* Held TV box: 2D card prop (outline + rim palette), size by inches */
const tvBoxTex = (inches: number) => canvasTex(`tvbox|${inches}`, 640, 400, (c) => {
  c.fillStyle = '#c9a06a'; c.fillRect(0, 0, 640, 400);
  const rng = mulberry32(inches * 13);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = rng() < 0.5 ? 'rgba(255,240,210,0.12)' : 'rgba(90,60,30,0.12)';
    c.fillRect(rng() * 640, rng() * 400, 4, 2.4);
  }
  c.lineWidth = 16; c.strokeStyle = OUTLINE; c.strokeRect(8, 8, 624, 384);
  c.fillStyle = 'rgba(120,85,45,0.55)'; c.fillRect(0, 178, 640, 44); // tape seam
  rr(c, 70, 52, 500, 210, 18); fs(c, '#123a7a', 12);
  const g = c.createLinearGradient(70, 52, 570, 262);
  g.addColorStop(0, '#1d7ab8'); g.addColorStop(1, '#7ae6f7');
  rr(c, 92, 72, 456, 170, 12); c.fillStyle = g; c.fill();
  c.fillStyle = 'rgba(255,255,255,0.9)';
  c.beginPath(); c.arc(210, 130, 34, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffffff'; c.textAlign = 'center';
  c.font = '900 76px "Noto Sans", sans-serif';
  c.fillText(`${inches}" ${inches >= 55 ? '4K' : 'HD'}`, 320, 332);
  c.font = '900 40px "Noto Sans", sans-serif'; c.fillStyle = '#a11f31';
  c.fillText('VISIONMAX', 320, 378);
  c.save(); c.translate(548, 84); c.rotate(0.3);
  c.beginPath(); c.arc(0, 0, 52, 0, Math.PI * 2); fs(c, '#ffd968', 9);
  c.fillStyle = '#a11f31'; c.font = '900 34px "Noto Sans", sans-serif';
  c.fillText('NEW!', 0, 12); c.restore();
});
const TvBox: React.FC<{state: FrameState; frame: number}> = ({state, frame}) => {
  const holder = state.tvHolder ? state.chars[state.tvHolder] : null;
  if (!holder || state.tvInches <= 0) return null;
  const w = lerp(1.35, 2.65, (state.tvInches - 32) / 66);
  const h = w * 0.625;
  const holding = holder.pose === 'holdTv';
  const lift = holding ? 0.26 : 0.04;
  const sway = Math.sin(frame * 0.14) * 0.012;
  return (
    <group position={[holder.pos[0] + (holding ? -0.05 : -0.38), h / 2 + lift + holder.bob, holder.pos[2] + 0.5]}
      rotation={[holding ? -0.03 : 0.06, holder.rotY * 0.6, sway]}>
      <mesh renderOrder={4} castShadow>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tvBoxTex(state.tvInches)} transparent />
      </mesh>
      <mesh position={[0, -h / 2 + 0.03, -0.12]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[w * 1.05, 0.55]} />
        <meshBasicMaterial map={radialTexture('rgba(6,8,28,0.9)', 'rgba(6,8,28,0)')}
          transparent opacity={0.4} depthWrite={false} />
      </mesh>
    </group>
  );
};
/* queue crowd cards (Grandma crowd basis) */
const crowdTex = (shirt: string, skin: string, hair: string) =>
  canvasTex(`crowd|${shirt}|${skin}`, 200, 300, (c) => {
    capsule(c, 62, 168, 30, 108, shirt, 30);
    capsule(c, 138, 168, 164, 226, shirt, 30);
    rr(c, 52, 150, 96, 104, 30); fs(c, shirt, 9);
    capsule(c, 78, 250, 72, 292, '#33406e', 26);
    capsule(c, 122, 250, 128, 292, '#33406e', 26);
    circle(c, 100, 96, 54, skin, 9);
    c.beginPath(); c.arc(100, 88, 52, Math.PI, 0); c.closePath(); fs(c, hair, 8);
    circle(c, 82, 98, 6, '#20203c', 0.1); circle(c, 118, 98, 6, '#20203c', 0.1);
    c.beginPath(); c.arc(100, 112, 18, Math.PI * 0.15, Math.PI * 0.85);
    c.lineWidth = 6; c.strokeStyle = '#5b2430'; c.stroke();
  });
const Crowd: React.FC<{frame: number; spots: [number, number, number][]}> = ({frame, spots}) => {
  const variants = useMemo(() => [
    crowdTex('#e85d16', '#f8c69c', '#20203c'), crowdTex('#7a4fd8', '#8a5a3a', '#17142e'),
    crowdTex('#2fb9d8', '#d99a68', '#5a3620'), crowdTex('#f3c848', '#f8c69c', '#c93b4a'),
    crowdTex('#3fae6a', '#6b4630', '#17142e'), crowdTex('#ff8ae2', '#f8c69c', '#7a2a4a'),
  ], []);
  return (
    <group>
      {spots.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y + 0.95 + Math.abs(Math.sin(frame * 0.14 + i * 1.7)) * 0.07, z]}
          rotation={[0, Math.sin(frame * 0.03 + i) * 0.12, Math.sin(frame * 0.11 + i * 2) * 0.04]} renderOrder={3}>
          <planeGeometry args={[1.15, 1.72]} />
          <meshBasicMaterial map={variants[i % variants.length]} transparent />
        </mesh>
      ))}
    </group>
  );
};

/* ================= store sets ===================================== */
const CeilingPanels: React.FC<{frame: number; warm: boolean}> = ({frame, warm}) => (
  <group>
    {[-4.5, 0, 4.5].map((x) => [-1.6, 1.8].map((z) => (
      <group key={`${x}|${z}`} position={[x, 6.15, z]}>
        <Box pos={[0, 0.06, 0]} size={[3.1, 0.12, 1.15]} color="#d8dee8" rough={0.6} />
        <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.9, 0.95]} />
          <meshBasicMaterial color={warm ? '#ffd9a0' : '#fff3d8'} toneMapped={false} />
        </mesh>
        <Halo position={[0, -0.3, 0.4]} scale={3.4} color={warm ? '#ffb066' : '#ffe9b0'} opacity={0.16} />
      </group>
    )))}
    <Shaft pos={[-3.4, 3.4, 0.6]} r={2.6} h={6.2} color="#ffe9b0" opacity={0.07} />
    <Shaft pos={[2.8, 3.4, 0.2]} r={2.2} h={6.2} color="#ffe9b0" opacity={0.05} />
    {void frame}
  </group>
);
const ShelfUnit: React.FC<{pos: [number, number, number]; rotY: number; frame: number;
  seed: number}> = ({pos, rotY, frame, seed}) => {
  const rng = mulberry32(seed);
  const boxes = Array.from({length: 9}, (_, i) => ({
    x: -1.5 + (i % 3) * 1.5, y: 0.75 + Math.floor(i / 3) * 1.35,
    inches: [32, 43, 55, 65][Math.floor(rng() * 4)], key: i,
  }));
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <Box pos={[0, 2.1, -0.35]} size={[4.9, 4.4, 0.18]} color="#2a3350" />
      {[0.15, 1.5, 2.85, 4.2].map((y) => (
        <Box key={y} pos={[0, y, 0]} size={[4.9, 0.14, 0.95]} color="#8a93a8" rough={0.55} />
      ))}
      {[-2.4, 2.4].map((x) => (
        <Box key={x} pos={[x, 2.1, 0]} size={[0.16, 4.4, 0.95]} color="#5a6478" rough={0.55} />
      ))}
      {boxes.map((b) => (
        <mesh key={b.key} position={[b.x, b.y, 0.12]} renderOrder={3}>
          <planeGeometry args={[1.3, 0.81]} />
          <meshBasicMaterial map={tvBoxTex(b.inches)} transparent />
        </mesh>
      ))}
      {void frame}
    </group>
  );
};
const CounterSet: React.FC<{frame: number; state: FrameState; flashback: boolean}> =
({frame, state, flashback}) => {
  const wall = flashback ? '#d8b490' : '#c4d2e8';
  const floor = tileTex(flashback ? 'tile-old' : 'tile', flashback ? '#b89a78' : '#aebacd',
    'rgba(30,40,70,0.5)', 6101);
  return (
    <group>
      <mesh position={[0, -0.02, 4.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 20]} />
        <meshStandardMaterial map={floor} roughness={0.42} metalness={0.08} />
      </mesh>
      <mesh position={[0, 4.3, -3.5]} receiveShadow>
        <planeGeometry args={[30, 9.4]} />
        <meshStandardMaterial map={plasterTex()} color={wall} roughness={0.95} />
      </mesh>
      <Box pos={[0, 0.22, -3.42]} size={[30, 0.44, 0.14]} color="#f3e9d2" />
      <CeilingPanels frame={frame} warm={flashback} />
      {/* banner: the policy promise, readable in every counter shot */}
      <Sign pos={ANCHORS.banner} size={[5.6, 1.5]}
        spec={signSpec(flashback ? 'banner-old' : state.zone === 4 ? 'banner4' : 'banner')}
        glow={state.fx.bannerGlow} />
      <Sign pos={[0.55, 3.55, -3.38]} size={[2.6, 1.0]}
        spec={signSpec(flashback ? 'returns-old' : state.zone === 4 ? 'returns4' : 'returns')} />
      <Sign pos={ANCHORS.policySign} size={[2.2, 1.35]}
        spec={signSpec(flashback ? 'policy-old' : state.zone === 4 ? 'policy4' : 'policy')} />
      {!flashback && <Sign pos={[-5.6, 3.5, -3.38]} size={[2.0, 1.05]} spec={signSpec('sale')} />}
      {flashback
        ? <Sign pos={[4.4, 3.2, -3.38]} size={[1.9, 1.05]} spec={signSpec('price32')} />
        : <Sign pos={[4.4, 3.2, -3.38]} size={[1.9, 1.05]} spec={signSpec('price98')} />}
      {state.zone === 4 && frame >= PAYOFF_FRAME && (
        <Sign pos={[3.1, 2.35, -3.38]} size={[2.4, 1.3]} spec={signSpec('approved')} glow={0.8} />
      )}
      {/* TV wall right, shelves left: 3-layer density */}
      <TvUnit pos={[3.1, 1.85, -3.32]} w={2.1} id={0} frame={frame} price="$299" />
      <TvUnit pos={[5.6, 1.85, -3.32]} w={1.7} id={1} frame={frame} price="$299" />
      <TvUnit pos={[5.6, 3.35, -3.32]} w={1.7} id={2} frame={frame} price="$299" />
      <ShelfUnit pos={[-5.9, 0, -2.7]} rotY={0.22} frame={frame} seed={7101} />
      <ShelfUnit pos={[7.6, 0, -1.4]} rotY={-0.5} frame={frame} seed={7202} />
      {/* returns counter */}
      <group position={[0.1, 0, -1.05]}>
        <Box pos={[0, 0.58, 0]} size={[5.4, 1.16, 0.85]} color={flashback ? '#7a4a3a' : '#123a7a'} />
        <Box pos={[0, 1.2, 0]} size={[5.65, 0.13, 1.05]} color="#e8ecf4" rough={0.4} />
        <Box pos={[0, 0.16, 0.44]} size={[5.4, 0.3, 0.04]} color="#ffd968" />
        {[-2.2, -1.1, 1.7, 2.4].map((x) => (
          <Box key={x} pos={[x, 0.62, 0.44]} size={[0.07, 0.85, 0.03]} color="#0c2a5a" />
        ))}
      </group>
      <CounterDisplay pos={ANCHORS.counterSign} n={state.counter} glow={state.fx.counterGlow} />
      {/* register + receipt printer (payoff receipt grows) */}
      <group position={[1.55, 1.27, -1.25]}>
        <Box pos={[0, 0.24, 0]} size={[0.62, 0.48, 0.5]} color="#232c4e" rough={0.55} />
        <mesh position={[0, 0.62, 0.1]} rotation={[-0.35, 0, 0]} renderOrder={3}>
          <planeGeometry args={[0.66, 0.44]} />
          <meshBasicMaterial toneMapped={false} color={new THREE.Color(1.2, 1.2, 1.2)}
            map={canvasTex(`register|${state.counter}`, 320, 214, (c) => {
              c.fillStyle = '#0c2a1e'; c.fillRect(0, 0, 320, 214);
              c.fillStyle = '#2fe07a'; c.textAlign = 'center';
              c.font = '900 44px "Noto Sans", sans-serif';
              c.fillText(`RETURN #${state.counter}`, 160, 86);
              c.font = '800 36px "Noto Sans", sans-serif';
              c.fillText('REFUND $299.00', 160, 152);
            })} />
        </mesh>
      </group>
      <group position={ANCHORS.receipt}>
        <Box pos={[0, -0.32, -0.1]} size={[0.44, 0.3, 0.4]} color="#33406e" rough={0.55} />
        {state.fx.receiptGrow > 0.01 && (
          <mesh position={[0.1, 0.1 + state.fx.receiptGrow * 0.55, 0.12]}
            rotation={[0.16, 0, Math.sin(frame * 0.3) * 0.05]} renderOrder={4}>
            <planeGeometry args={[0.34, 0.4 + state.fx.receiptGrow * 1.25]} />
            <meshBasicMaterial side={THREE.DoubleSide}
              map={canvasTex('long-receipt', 200, 760, (c) => {
                c.fillStyle = '#f7f0dc'; c.fillRect(0, 0, 200, 760);
                c.fillStyle = '#33406e'; c.textAlign = 'center';
                c.font = '900 34px "Noto Sans", sans-serif'; c.fillText('REFUND', 100, 52);
                c.font = '800 24px "Noto Sans", sans-serif';
                for (let i = 0; i < 16; i++) c.fillText('· · · · ·', 100, 116 + i * 36);
                c.fillStyle = '#14663c'; c.font = '900 36px "Noto Sans", sans-serif';
                c.fillText('$299.00', 100, 724);
              })} />
          </mesh>
        )}
      </group>
      {/* manager office door right */}
      <group position={[4.6, 0, -3.38]}>
        <Box pos={[0, 1.55, 0]} size={[1.35, 3.1, 0.14]} color="#5e3c22" />
        <mesh position={[0, 2.15, 0.09]} renderOrder={3}>
          <planeGeometry args={[0.95, 0.5]} />
          <meshBasicMaterial map={canvasTex('manager-door', 320, 168, (c) => {
            c.fillStyle = '#f7f0dc'; c.fillRect(0, 0, 320, 168);
            c.lineWidth = 8; c.strokeStyle = '#5e3c22'; c.strokeRect(6, 6, 308, 156);
            c.fillStyle = '#5e3c22'; c.font = '900 52px "Noto Sans", sans-serif';
            c.textAlign = 'center'; c.fillText('MANAGER', 160, 104);
          })} />
        </mesh>
      </group>
      {/* queue: stanchions + crowd behind/right of Hank */}
      {[[2.6, 1.3], [3.6, 1.3], [2.6, 2.6], [3.6, 2.6]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 1.0, 10]} />
            <meshStandardMaterial color="#8a93a8" roughness={0.35} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.24, 0.28, 0.08, 14]} />
            <meshStandardMaterial color="#5a6478" roughness={0.5} />
          </mesh>
        </group>
      ))}
      <Box pos={[3.1, 0.92, 1.3]} size={[1.05, 0.09, 0.05]} color="#a11f31" />
      <Box pos={[3.1, 0.92, 2.6]} size={[1.05, 0.09, 0.05]} color="#a11f31" />
      <Crowd frame={frame} spots={flashback
        ? [[3.1, 0, 1.95], [4.3, 0, 2.4]]
        : [[3.1, 0, 1.95], [4.35, 0, 2.35], [2.2, 0, 3.1], [3.9, 0, 3.6]]} />
      {/* FG shelf edge (declared occluder, frame edge only) */}
      <Box pos={[-8.6, 3.0, 2.2]} size={[0.8, 6.4, 0.8]} color="#2a3350" />
    </group>
  );
};
const AisleSet: React.FC<{frame: number; state: FrameState}> = ({frame, state}) => {
  const floor = tileTex('tile', '#aebacd', 'rgba(30,40,70,0.5)', 6101);
  return (
    <group>
      <mesh position={[0, -0.02, 4.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 20]} />
        <meshStandardMaterial map={floor} roughness={0.42} metalness={0.08} />
      </mesh>
      <mesh position={[0, 4.3, -3.5]} receiveShadow>
        <planeGeometry args={[30, 9.4]} />
        <meshStandardMaterial map={plasterTex()} color="#b8c8e0" roughness={0.95} />
      </mesh>
      <CeilingPanels frame={frame} warm={false} />
      <Sign pos={[0, 5.0, -3.38]} size={[3.6, 1.26]} spec={signSpec('aisle')} />
      <Sign pos={[-3.3, 3.6, -3.38]} size={[1.9, 1.05]} spec={signSpec('price65')} />
      <Sign pos={[3.3, 3.6, -3.38]} size={[1.9, 1.05]} spec={signSpec('price85')} />
      {/* glowing TV wall behind the montage */}
      <TvUnit pos={[-2.6, 1.9, -3.32]} w={2.0} id={3} frame={frame} price="$299" />
      <TvUnit pos={[0.2, 2.0, -3.32]} w={2.3} id={4} frame={frame} price="$299" />
      <TvUnit pos={[3.0, 1.9, -3.32]} w={2.0} id={5} frame={frame} price="$299" />
      <ShelfUnit pos={[-5.2, 0, -0.6]} rotY={0.55} frame={frame} seed={7303} />
      <ShelfUnit pos={[5.4, 0, -0.6]} rotY={-0.55} frame={frame} seed={7404} />
      <ShelfUnit pos={[-6.4, 0, 2.8]} rotY={0.9} frame={frame} seed={7505} />
      {/* freestanding counter display ticks the montage count */}
      <group position={[2.15, 0, -0.55]}>
        <Box pos={[0, 0.55, 0]} size={[0.14, 1.1, 0.14]} color="#5a6478" rough={0.5} />
        <CounterDisplay pos={[0, 1.45, 0]} n={state.counter} glow={0.55} scale={0.92} />
      </group>
      <Crowd frame={frame} spots={state.counter >= 38
        ? [[-2.9, 0, 2.2], [-1.8, 0, 3.0], [2.6, 0, 2.6], [3.8, 0, 3.4], [0.9, 0, 3.8]]
        : [[-2.9, 0, 2.6], [3.2, 0, 3.0]]} />
      <Box pos={[-8.2, 3.0, 2.6]} size={[0.8, 6.4, 0.8]} color="#2a3350" />
      <Box pos={[8.2, 3.0, 2.6]} size={[0.8, 6.4, 0.8]} color="#2a3350" />
    </group>
  );
};

/* ================= composition ==================================== */
const CameraRig: React.FC<{state: FrameState}> = ({state}) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...state.camPos);
  camera.lookAt(...state.camLook);
  return null;
};
const SceneEnv: React.FC<{zone: ZoneId}> = ({zone}) => {
  const {gl, scene} = useThree();
  const env = zone === 2
    ? {bg: '#3d2c22', fog: '#4a382a', near: 20, far: 62}
    : {bg: '#22304a', fog: '#2c3e5c', near: 20, far: 62};
  scene.background = new THREE.Color(env.bg);
  scene.fog = new THREE.Fog(env.fog, env.near, env.far);
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = LIGHTING[zone].exposure;
  return null;
};
const CAPTION_COLOR: Record<Who, string> = {hank: '#ffd968', clerk: '#7ae6f7', manager: '#ff8ae2'};

export const CerpungTvReturn: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const state = poseAt(frame);
  const zone = state.zone;
  const layers = PARTICLE_LAYERS.filter((l) => l.zone === zone);
  const cap = state.caption;
  const capScale = cap ? 1 + 0.12 * Math.max(0, 1 - cap.wordAge / 5) : 1;
  return (
    <AbsoluteFill style={{backgroundColor: '#22304a'}}>
      <ThreeCanvas width={width} height={height} shadows
        gl={{antialias: true, powerPreference: 'high-performance'}}
        camera={{fov: 46, near: 0.1, far: 180, position: [0, 3, 14]}}
        onCreated={({gl}) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}>
        <CameraRig state={state} />
        <SceneEnv zone={zone} />
        <hemisphereLight args={['#fff3d8', '#33406e', LIGHTING[zone].hemiIntensity]} />
        <directionalLight position={LIGHTING[zone].keyPos} intensity={LIGHTING[zone].keyIntensity}
          color={LIGHTING[zone].keyColor} castShadow
          shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14}
          shadow-camera-top={16} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
        <directionalLight position={[-LIGHTING[zone].keyPos[0], 8, -6]}
          intensity={LIGHTING[zone].fillIntensity} color={LIGHTING[zone].fillColor} />
        {zone === 3
          ? <AisleSet frame={frame} state={state} />
          : <CounterSet frame={frame} state={state} flashback={zone === 2} />}
        <TvBox state={state} frame={frame} />
        {(['manager', 'clerk', 'hank'] as Who[]).map((who) => {
          const c = state.chars[who];
          return c ? (
            <Character key={who} s={c} frame={frame} zone={zone}
              shadowDir={state.shadow.shadowDir} />
          ) : null;
        })}
        {layers.map((layer) => {
          const st = LAYER_STYLE[layer.name];
          return <PointsLayer key={layer.name} layer={layer} frame={frame}
            color={st.color} softness={st.soft} additive={st.add} renderOrder={st.order} />;
        })}
        <Post key={zone} strength={LIGHTING[zone].bloomStrength}
          threshold={LIGHTING[zone].bloomThreshold} vignette={0.32} />
      </ThreeCanvas>

      {/* per-zone grade + vignette */}
      <div style={{position: 'absolute', inset: 0, pointerEvents: 'none',
        background: zone === 2
          ? 'linear-gradient(180deg, rgba(240,170,90,0.20) 0%, rgba(0,0,0,0) 38%, rgba(0,0,0,0) 68%, rgba(160,90,40,0.18) 100%)'
          : 'linear-gradient(180deg, rgba(120,190,255,0.10) 0%, rgba(0,0,0,0) 36%, rgba(0,0,0,0) 70%, rgba(255,180,90,0.10) 100%)'}} />
      <div style={{position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 92% 78% at 50% 44%, rgba(0,0,0,0) 58%, rgba(6,4,24,0.4) 100%)'}} />
      {zone === 2 && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center',
          fontFamily: '"Noto Sans", sans-serif', fontWeight: 900, fontSize: 64,
          color: '#ffe9b0', textShadow: '0 5px 0 #17142e', letterSpacing: 6,
          pointerEvents: 'none'}}>YEARS AGO…</div>
      )}

      {/* 1-word caption FIXED at centre (540,1120), variance 0 */}
      {cap && (
        <div style={{
          position: 'absolute', left: 540, top: 1120, width: 720, height: 190,
          transform: `translate(-50%, -50%) scale(${capScale})`,
          pointerEvents: 'none',
        }}>
          <svg width={720} height={190} viewBox="0 0 720 190">
            <text x={360} y={92} textAnchor="middle" dominantBaseline="middle"
              fontFamily='"Noto Sans", sans-serif' fontWeight={900}
              fontSize={Math.min(96, 600 / Math.max(1,
                [...cap.word].reduce((a, ch) => a + glyphEm(ch), 0)))}
              fill={CAPTION_COLOR[cap.speaker]} stroke="#17142e" strokeWidth={16}
              strokeLinejoin="round" paintOrder="stroke">{cap.word}</text>
          </svg>
          <div style={{height: 10, borderRadius: 5, margin: '-34px auto 0', width: 180,
            backgroundColor: CAPTION_COLOR[cap.speaker], boxShadow: '0 4px 0 #17142e'}} />
        </div>
      )}
    </AbsoluteFill>
  );
};
