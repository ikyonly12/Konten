// CerpungBenchmark — 30s benchmark "My Shadow Quit" vs pachinko (88 findings).
// Parametric original cast (Theo / Pip the shadow / Mrs. Alvarez) as rim-lit
// 2D cards with 3-segment arms (shoulder-elbow-wrist, lagged oscillation)
// acting in three dense 3D sets: bright school crossing (no neon glow),
// warm underpass interior, dusk rooftop. Visual inventory carried from the
// v4 approved basis (rim+glow cards, layered particles incl. FG bokeh,
// light shafts, mist, practical halos, procedural textures, contact+cast
// shadow, bloom+grade) — nothing dropped, adapted per condition.
// Pure function of frame: seeded RNG only, no wall clock / Math.random.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Halo, PALETTES, Post, Sky, radialTexture} from './CerpungStoryTest';
import {plasterTex, shingleTex, stoneTex, woodTex} from './CerpungV3';
import {
  BLayer, BENCH_FPS, BENCH_FRAMES, CARD_H, CARD_W, CharState, CUT_FRAMES,
  Expr, FACADE, FG_OCCLUDERS, FrameState, LIGHTING, PARTICLE_LAYERS,
  SIGN_SPECS, SetId, SignSpec, Who, fkPoints, glyphEm, isBlinking,
  particleAlpha, particlePos, poseAt, warpFrame,
} from './cerpungBenchmarkData';
import {clamp01, lerp, mulberry32} from '../lib/rng';

export {BENCH_FPS, BENCH_FRAMES};
const OUTLINE = '#17142e';
const W = CARD_W, H = CARD_H;

/* ================= canvas helpers ================= */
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
  blush: number; sweat?: boolean; look: number; // pupil lead -1..1
};
const FACES: Record<Expr, FaceSpec> = {
  gasp: {eyes: 'wide', brows: 'up', mouth: 'o', blush: 0.2, look: 0.4},
  worried: {eyes: 'open', brows: 'sad', mouth: 'frown', blush: 0.1, look: 0.5},
  reading: {eyes: 'half', brows: 'flat', mouth: 'flat', blush: 0, look: 0.3},
  deadpan: {eyes: 'half', brows: 'asym', mouth: 'flat', blush: 0, look: -0.4},
  sideeye: {eyes: 'side', brows: 'asym', mouth: 'smirk', blush: 0, look: -1},
  pointShock: {eyes: 'wide', brows: 'up', mouth: 'open', blush: 0.25, look: 1},
  runCall: {eyes: 'wide', brows: 'up', mouth: 'open', blush: 0.3, sweat: true, look: 0.8},
  smugHurt: {eyes: 'side', brows: 'angry', mouth: 'smirk', blush: 0, look: -0.9},
  shySad: {eyes: 'half', brows: 'sad', mouth: 'frown', blush: 0.85, look: -0.3},
  fallSad: {eyes: 'closed', brows: 'sad', mouth: 'frown', blush: 0.2, look: 0},
  teary: {eyes: 'teary', brows: 'sad', mouth: 'frown', blush: 0.45, look: 0.5},
  pleading: {eyes: 'teary', brows: 'up', mouth: 'open', blush: 0.4, look: 0.7},
  halfLid: {eyes: 'half', brows: 'soft', mouth: 'flat', blush: 0.1, look: -0.2},
  present: {eyes: 'open', brows: 'up', mouth: 'grin', blush: 0.35, look: 0.6},
  surprised: {eyes: 'wide', brows: 'up', mouth: 'o', blush: 0.4, look: -0.6},
  grinClosed: {eyes: 'happy', brows: 'soft', mouth: 'grin', blush: 0.55, look: 0},
  proud: {eyes: 'half', brows: 'up', mouth: 'smirk', blush: 0.3, look: 0.5},
  laugh: {eyes: 'happy', brows: 'up', mouth: 'laugh', blush: 0.6, look: 0.3},
  softSmile: {eyes: 'open', brows: 'soft', mouth: 'smile', blush: 0.4, look: 0.4},
  determined: {eyes: 'open', brows: 'angry', mouth: 'flat', blush: 0.15, look: 0.9},
  shrugSmile: {eyes: 'open', brows: 'asym', mouth: 'smirk', blush: 0.2, look: -0.5},
};

/* ================= parametric cast ================= */
type CastSpec = {
  skin: string; skinShade: string; hair: string; top: [string, string];
  sleeve: string; pants: string; shoe: string; shoeTrim: string; seed: number;
};
const CAST: Record<Who, CastSpec> = {
  theo: {skin: '#f8c69c', skinShade: '#efa97e', hair: '#5a3620', top: ['#2fb9d8', '#177e9c'],
    sleeve: '#1d93b4', pants: '#33406e', shoe: '#c93b4a', shoeTrim: '#d8dee8', seed: 4101},
  pip: {skin: '#5d469e', skinShade: '#463478', hair: '#241847', top: ['#3d2c72', '#1d1440'],
    sleeve: '#2c1f57', pants: '#241847', shoe: '#17102f', shoeTrim: '#ff4fd8', seed: 4202},
  alvarez: {skin: '#d99a68', skinShade: '#c47f4e', hair: '#cfd6e2', top: ['#ff8a2a', '#e85d16'],
    sleeve: '#177e8c', pants: '#2b3358', shoe: '#3a2a33', shoeTrim: '#f3c848', seed: 4303},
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
  capsule(c, sh.x, sh.y, e.x, e.y, spec.sleeve, 72);            // upper arm
  capsule(c, e.x, e.y, w.x, w.y, spec.sleeve, 60);              // forearm
  circle(c, e.x, e.y, 32, spec.sleeve, 8);                      // elbow cap
  const sgn = side === 'L' ? -1 : 1;
  const ux = sgn * Math.sin(handAng), uy = Math.cos(handAng);
  capsule(c, w.x - ux * 24, w.y - uy * 24, w.x + ux * 6, w.y + uy * 6,
    s.who === 'pip' ? '#ff4fd8' : '#f0e0c2', 62);               // cuff
  if (withHand) drawHand(c, s.who, w, handAng, side, a.spread, a.grip);
}
function drawLegs(c: CanvasRenderingContext2D, s: CharState) {
  const spec = CAST[s.who];
  const dir = Math.sign(s.turn) || 1;
  const hipL = {x: 362, y: 700}, hipR = {x: 478, y: 700};
  const amt = Math.max(s.walkAmt, s.runAmt);
  let fL: {x: number; y: number}, fR: {x: number; y: number};
  let kL: {x: number; y: number}, kR: {x: number; y: number};
  if (s.crouch > 0.45) { // kneel: one knee down, other foot planted
    fL = {x: 330, y: 858}; kL = {x: 348, y: 838};
    fR = {x: 512 + dir * 30, y: 862}; kR = {x: 540 + dir * 34, y: 764};
  } else if (amt > 0.05) {
    const ph = s.walkPhase * Math.PI * 2;
    const stride = 52 + 58 * s.runAmt, lift = 16 + 44 * s.runAmt;
    fL = {x: hipL.x + Math.sin(ph) * stride * amt, y: 858 - Math.max(0, Math.cos(ph)) * lift * amt};
    fR = {x: hipR.x + Math.sin(ph + Math.PI) * stride * amt, y: 858 - Math.max(0, Math.cos(ph + Math.PI)) * lift * amt};
    kL = {x: (hipL.x + fL.x) / 2 + dir * 26, y: 782 - Math.max(0, Math.cos(ph)) * 22 * amt};
    kR = {x: (hipR.x + fR.x) / 2 + dir * 26, y: 782 - Math.max(0, Math.cos(ph + Math.PI)) * 22 * amt};
  } else {
    fL = {x: 348 + s.turn * 16, y: 862}; kL = {x: 356, y: 784};
    fR = {x: 492 + s.turn * 16, y: 862}; kR = {x: 484, y: 784};
  }
  const legW = s.who === 'alvarez' ? 56 : 50;
  capsule(c, hipL.x, hipL.y, kL.x, kL.y, spec.pants, legW);
  capsule(c, kL.x, kL.y, fL.x, fL.y - 14, spec.pants, legW - 6);
  capsule(c, hipR.x, hipR.y, kR.x, kR.y, spec.pants, legW);
  capsule(c, kR.x, kR.y, fR.x, fR.y - 14, spec.pants, legW - 6);
  if (s.who === 'theo') { // bandage on the knee that fell
    rr(c, kR.x - 26, kR.y - 14, 52, 28, 10); fs(c, '#f3e3c2', 7);
    circle(c, kR.x, kR.y, 8, '#e8b4a0', 0.1);
  }
  for (const f of [fL, fR]) {
    rr(c, f.x - 48 + dir * 10, f.y - 32, 104, 54, 20); fs(c, spec.shoe, 10);
    rr(c, f.x - 48 + dir * 10, f.y - 32, 104, 13, 6); c.fillStyle = spec.shoeTrim; c.fill();
    rr(c, f.x - 48 + dir * 10, f.y + 8, 104, 14, 6); c.fillStyle = '#ffffff'; c.fill();
  }
}
function drawFace(c: CanvasRenderingContext2D, s: CharState, cx: number, cy: number, frame: number) {
  const face = FACES[s.expr];
  const blink = isBlinking(frame, s.who === 'theo' ? 31 : s.who === 'pip' ? 57 : 83)
    && face.eyes !== 'happy' && face.eyes !== 'closed';
  const eyes = blink ? 'closed' : face.eyes;
  const t = s.turn, pip = s.who === 'pip';
  // blush (emotion-following)
  if (face.blush > 0.03) {
    for (const sg of [-1, 1]) {
      c.beginPath(); c.arc(cx + sg * 88, cy + 52, 30, 0, Math.PI * 2);
      c.fillStyle = pip ? `rgba(255,79,216,${0.34 * face.blush})` : `rgba(244,120,120,${0.5 * face.blush})`;
      c.fill();
    }
  }
  if (s.who === 'theo') {
    c.fillStyle = '#c47a4a';
    for (const [x, y] of [[-72, 34], [-48, 42], [48, 42], [72, 34]] as const) {
      c.beginPath(); c.arc(cx + x + t * 10, cy + y, 4.5, 0, Math.PI * 2); c.fill();
    }
  }
  // eyes with pupil lead (eye-lead before head turns)
  for (const sg of [-1, 1]) {
    const far = Math.sign(t) === -sg && Math.abs(t) > 0.2;
    const x = cx + sg * 56 * (far ? 0.74 : 1) + t * 20;
    const r = (s.who === 'alvarez' ? 23 : s.who === 'pip' ? 30 : 27) * (far ? 0.84 : 1);
    if (eyes === 'happy') {
      c.beginPath(); c.arc(x, cy + r * 0.4, r * 0.95, Math.PI * 1.12, Math.PI * 1.88);
      c.lineWidth = 11; c.strokeStyle = pip ? '#ffd7f4' : OUTLINE; c.lineCap = 'round'; c.stroke();
    } else if (eyes === 'closed') {
      c.beginPath(); c.arc(x, cy - r * 0.3, r * 0.9, Math.PI * 0.15, Math.PI * 0.85);
      c.lineWidth = 10; c.strokeStyle = pip ? '#ffd7f4' : OUTLINE; c.lineCap = 'round'; c.stroke();
    } else {
      const er = eyes === 'wide' ? r * 1.32 : r;
      const lid = eyes === 'half' ? 0.45 : 0;
      c.beginPath(); c.ellipse(x, cy, er * 0.82, er * (1 - lid * 0.55), 0, 0, Math.PI * 2);
      fs(c, pip ? '#2a1c52' : '#f4f8fc', 7);
      const lookX = face.look * 13 + t * 7;
      const lookY = s.expr === 'reading' || s.expr === 'shySad' ? 9 : eyes === 'side' ? 2 : 3;
      circle(c, x + lookX, cy + lookY, er * 0.46, pip ? '#ff4fd8' : '#20203c', 0.1);
      circle(c, x + lookX + er * 0.17, cy + lookY - er * 0.16, er * 0.17, '#ffffff', 0.1);
      if (eyes === 'teary') {
        c.beginPath(); c.ellipse(x, cy + er * 0.62, er * 0.7, er * 0.3, 0, 0, Math.PI);
        c.fillStyle = 'rgba(150,210,255,0.75)'; c.fill();
        c.beginPath(); c.arc(x + sg * er * 0.5, cy + er * 1.25, 7, 0, Math.PI * 2);
        c.fillStyle = 'rgba(150,210,255,0.9)'; c.fill();
      }
      if (lid > 0) { // heavy lid line
        c.beginPath(); c.moveTo(x - er * 0.85, cy - er * 0.28);
        c.quadraticCurveTo(x, cy - er * 0.62, x + er * 0.85, cy - er * 0.28);
        c.lineWidth = 9; c.strokeStyle = pip ? '#ffd7f4' : OUTLINE; c.lineCap = 'round'; c.stroke();
      }
    }
    // brows
    const browY = cy - 58 + (face.brows === 'up' ? -14 : face.brows === 'angry' ? 8 : 0);
    const asym = face.brows === 'asym' && sg === 1 ? -16 : 0;
    const sadIn = face.brows === 'sad' ? -14 : face.brows === 'angry' ? 16 : 0;
    c.beginPath();
    c.moveTo(x - sg * 34, browY + asym + sadIn * 0 + (face.brows === 'sad' ? 6 : 0));
    c.quadraticCurveTo(x, browY - 14 + asym, x + sg * 34, browY + asym - sadIn);
    c.lineWidth = s.who === 'alvarez' ? 10 : 12;
    c.strokeStyle = pip ? '#9a7ae0' : CAST[s.who].hair; c.lineCap = 'round'; c.stroke();
  }
  if (s.who === 'alvarez') { // glasses
    for (const sg of [-1, 1]) {
      const x = cx + sg * 56 + t * 20;
      c.beginPath(); c.arc(x, cy, 42, 0, Math.PI * 2);
      c.lineWidth = 8; c.strokeStyle = '#7a2a4a'; c.stroke();
    }
    c.beginPath(); c.moveTo(cx - 16 + t * 20, cy - 8); c.lineTo(cx + 16 + t * 20, cy - 8);
    c.lineWidth = 8; c.strokeStyle = '#7a2a4a'; c.stroke();
  }
  // nose
  c.beginPath(); c.ellipse(cx + t * 26, cy + 42, s.who === 'alvarez' ? 15 : 12, 17, 0, 0, Math.PI * 2);
  fs(c, CAST[s.who].skinShade, 6);
  // mouth: shape by expression, flap by voice
  const mx = cx + t * 24, my = cy + 92, flap = s.mouth;
  const lip = pip ? '#ff8ae2' : '#5b2430';
  if (face.mouth === 'o' || (flap > 0.55 && face.mouth === 'open')) {
    c.beginPath(); c.ellipse(mx, my + 8, 24 + flap * 8, 30 + flap * 14, 0, 0, Math.PI * 2);
    fs(c, lip, 8);
    c.beginPath(); c.ellipse(mx, my + 26, 15, 11, 0, 0, Math.PI); c.fillStyle = '#e77d8c'; c.fill();
  } else if (face.mouth === 'grin' || face.mouth === 'laugh') {
    const h = face.mouth === 'laugh' ? 52 : 38;
    c.beginPath(); c.ellipse(mx, my, 46, h, 0, 0, Math.PI); fs(c, lip, 8);
    rr(c, mx - 42, my - 4, 84, 20, 8); fs(c, '#ffffff', 6); // teeth row
    c.strokeStyle = 'rgba(120,90,60,0.55)'; c.lineWidth = 4;
    for (const dx of [-21, 0, 21]) { c.beginPath(); c.moveTo(mx + dx, my); c.lineTo(mx + dx, my + 14); c.stroke(); }
    if (face.mouth === 'laugh') {
      c.beginPath(); c.ellipse(mx, my + h - 12, 26, 13, 0, 0, Math.PI); c.fillStyle = '#e77d8c'; c.fill();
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
  } else if (flap > 0.12) {
    c.beginPath(); c.ellipse(mx, my + 8, 26, 10 + flap * 26, 0, 0, Math.PI * 2); fs(c, lip, 8);
    c.beginPath(); c.ellipse(mx, my + 20 + flap * 10, 15, 8, 0, 0, Math.PI); c.fillStyle = '#e77d8c'; c.fill();
  } else {
    c.beginPath(); c.arc(mx, my - 8, 34, Math.PI * 0.16, Math.PI * 0.84);
    c.lineWidth = 10; c.strokeStyle = lip; c.lineCap = 'round'; c.stroke();
  }
  if (face.sweat) {
    c.beginPath(); c.ellipse(cx + 118, cy - 62, 13, 20, 0.3, 0, Math.PI * 2);
    fs(c, 'rgba(150,210,255,0.95)', 5);
  }
}
function drawProp(c: CanvasRenderingContext2D, s: CharState, frame: number) {
  if (s.prop === 'none') return;
  const {w, handAng} = fkPoints('R', s.armR);
  if (s.prop === 'note') {
    c.save(); c.translate(w.x + 26, w.y + 44); c.rotate(-0.14 + Math.sin(frame * 1.7) * 0.02);
    rr(c, -72, -88, 144, 176, 10); fs(c, '#d8d2c2', 9); // albedo cap, never blown out
    c.fillStyle = '#a11f31'; c.font = '900 40px "Noto Sans", sans-serif';
    c.textAlign = 'center'; c.fillText('I QUIT!', 0, -30);
    c.fillStyle = '#33406e'; c.font = '700 25px "Noto Sans", sans-serif';
    c.fillText('stop stepping', 0, 8); c.fillText('on me!!', 0, 40);
    c.fillStyle = '#7a2a6e'; c.font = '900 28px "Noto Sans", sans-serif';
    c.fillText('— PIP', 0, 74);
    c.restore();
  } else { // STOP paddle
    c.save(); c.translate(w.x, w.y);
    capsule(c, 0, 10, 6, -128, '#8a5a33', 22);
    c.translate(8, -196); c.rotate(0.05 * Math.sin(frame * 0.09));
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * 88, y = Math.sin(a) * 88;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath(); fs(c, '#d92b2b', 11);
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * 72, y = Math.sin(a) * 72;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath(); c.lineWidth = 6; c.strokeStyle = '#ffffff'; c.stroke();
    c.fillStyle = '#ffffff'; c.font = '900 52px "Noto Sans", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STOP', 0, 2);
    c.restore();
    void handAng;
  }
  // grip hand over the prop handle
  drawHand(c, s.who, w, handAng, 'R', 0, 1);
}
function drawCharacter(c: CanvasRenderingContext2D, s: CharState, frame: number) {
  const spec = CAST[s.who], t = s.turn;
  const frontArm = (a: CharState['armL']) => a.elbow < -1.75; // crossed / hands-on-hips in front
  // L1 far arm (unless it crosses the torso)
  if (!frontArm(s.armR)) drawArmLayer(c, s, 'R', s.prop === 'none');
  if (!frontArm(s.armL) && s.armL.elbow < -1.6) drawArmLayer(c, s, 'L');
  // L2 legs
  drawLegs(c, s);
  // Pip wispy shadow tail under torso hem
  if (s.who === 'pip') {
    c.beginPath();
    const sway = Math.sin(frame * 0.16) * 12;
    c.moveTo(292, 668);
    for (let i = 0; i <= 6; i++) {
      const x = 292 + i * 43;
      c.lineTo(x + sway * (i % 2 ? 1 : -0.4), 668 + (i % 2 ? 64 : 26));
    }
    c.lineTo(548, 668); c.closePath();
    fs(c, grad(c, 640, 740, '#2c1f57', 'rgba(23,16,47,0.25)'), 8);
  }
  // L3 torso
  const drop = s.crouch * 34;
  c.beginPath();
  c.moveTo(282 + t * 14, 404 + drop);
  c.quadraticCurveTo(420 + t * 10, 362 + drop, 558 + t * 14, 404 + drop);
  c.quadraticCurveTo(590, 560 + drop, 596, 700);
  c.quadraticCurveTo(420, 728, 244, 700);
  c.quadraticCurveTo(250, 560 + drop, 282 + t * 14, 404 + drop);
  c.closePath();
  fs(c, grad(c, 370, 730, spec.top[0], spec.top[1]), 13);
  fabric(c, spec.seed, 255, 395 + drop, 590, 715);
  // far-side shade (drawn volume)
  c.beginPath();
  if (t >= 0) {
    c.moveTo(282, 404 + drop); c.quadraticCurveTo(256, 560 + drop, 250, 706);
    c.quadraticCurveTo(306, 722, 326, 712); c.quadraticCurveTo(312, 560 + drop, 322, 402 + drop);
  } else {
    c.moveTo(558, 404 + drop); c.quadraticCurveTo(584, 560 + drop, 590, 706);
    c.quadraticCurveTo(534, 722, 514, 712); c.quadraticCurveTo(528, 560 + drop, 518, 402 + drop);
  }
  c.closePath(); c.fillStyle = 'rgba(8,16,44,0.26)'; c.fill();
  if (s.who === 'theo') {
    // backpack straps + chest pocket + drawstrings (secondary sway)
    for (const x of [330, 478]) { rr(c, x, 400 + drop, 34, 250, 14); fs(c, '#e06820', 8); }
    rr(c, 372 + t * 14, 540 + drop, 96, 84, 16); fs(c, '#177e9c', 9);
    circle(c, 420 + t * 14, 582 + drop, 24, '#f3c848', 8);
    c.beginPath(); c.moveTo(420 + t * 14, 562 + drop); c.lineTo(408 + t * 14, 596 + drop);
    c.lineTo(432 + t * 14, 596 + drop); c.closePath(); c.fillStyle = '#fff3cf'; c.fill();
    for (const sg of [-1, 1]) {
      const sway = Math.sin(frame * 0.21 + sg * 1.4) * 9 * (0.4 + Math.max(s.walkAmt, s.runAmt));
      capsule(c, 420 + sg * 34 + t * 14, 428 + drop, 420 + sg * 40 + sway + t * 14, 512 + drop, '#ffffff', 13);
      circle(c, 420 + sg * 40 + sway + t * 14, 520 + drop, 11, '#f3c848', 5);
    }
    rr(c, 300, 656, 240, 40, 14); fs(c, '#12677f', 9); // hoodie hem
  } else if (s.who === 'pip') {
    // star speckles + crescent pin
    const rng = mulberry32(spec.seed);
    c.fillStyle = 'rgba(255,215,244,0.8)';
    for (let i = 0; i < 34; i++) {
      c.beginPath(); c.arc(275 + rng() * 290, 410 + drop + rng() * 280, 2 + rng() * 3.4, 0, Math.PI * 2); c.fill();
    }
    c.beginPath(); c.arc(500 + t * 12, 486 + drop, 27, Math.PI * 0.35, Math.PI * 1.65);
    c.quadraticCurveTo(512 + t * 12, 486 + drop, 500 + t * 12, 513 + drop);
    c.closePath(); fs(c, '#ffd968', 6);
  } else {
    // hi-vis vest: reflective stripes, zipper, whistle lanyard
    for (const y of [500, 600]) {
      rr(c, 262, y + drop, 316, 30, 10); fs(c, '#e8f2f8', 7);
      rr(c, 262, y + 9 + drop, 316, 12, 5); c.fillStyle = '#ffd968'; c.fill();
    }
    c.beginPath(); c.moveTo(420 + t * 14, 404 + drop); c.lineTo(420 + t * 14, 700);
    c.lineWidth = 9; c.strokeStyle = '#8a3c10'; c.stroke();
    const sway = Math.sin(frame * 0.18 + 2) * 7;
    c.beginPath(); c.moveTo(388 + t * 14, 412 + drop);
    c.quadraticCurveTo(420 + sway + t * 14, 520 + drop, 452 + t * 14, 412 + drop);
    c.lineWidth = 8; c.strokeStyle = '#7a2a4a'; c.stroke();
    rr(c, 402 + sway + t * 14, 512 + drop, 38, 26, 9); fs(c, '#cfd6e2', 7); // whistle
    rr(c, 292, 636, 84, 52, 12); fs(c, '#e85d16', 8);
    rr(c, 464, 636, 84, 52, 12); fs(c, '#e85d16', 8);
  }
  // shoulder caps over pivots
  circle(c, 318 + t * 8, 446 + drop, 46, spec.sleeve, 10);
  circle(c, 522 + t * 8, 446 + drop, 46, spec.sleeve, 10);
  // neck wrap / collar
  if (s.who === 'theo') { rr(c, 326 + t * 12, 362 + drop, 188, 56, 27); fs(c, grad(c, 362, 418, '#37c8dc', '#1d93b4'), 11); }
  if (s.who === 'pip') { rr(c, 336 + t * 12, 366 + drop, 168, 48, 24); fs(c, '#ff4fd8', 10); }
  if (s.who === 'alvarez') { rr(c, 340 + t * 12, 368 + drop, 160, 44, 20); fs(c, '#177e8c', 10); }
  // L4 head (big: ~31% of card height)
  const hx = 420 + t * 26, hy = 238 + drop * 0.7;
  const headR = s.who === 'alvarez' ? 134 : 148;
  circle(c, hx - headR + 6, hy + 16, 27, spec.skin, 9); // ears
  circle(c, hx + headR - 6, hy + 16, 27, spec.skin, 9);
  if (s.who === 'alvarez') {
    const sway = Math.sin(frame * 0.24) * 5;
    circle(c, hx - headR + 4 + sway, hy + 62, 11, '#f3c848', 5);
    circle(c, hx + headR - 4 - sway, hy + 62, 11, '#f3c848', 5);
  }
  // spherical face shading: radial light upper-right (key light frontal)
  const fg = c.createRadialGradient(hx + 52, hy - 62, 30, hx, hy, headR + 30);
  fg.addColorStop(0, spec.skin); fg.addColorStop(0.72, spec.skin); fg.addColorStop(1, spec.skinShade);
  circle(c, hx, hy, headR, fg as unknown as string, 13);
  if (s.who === 'theo') {
    // messy spikes, sway with motion
    const sway = Math.sin(frame * 0.19) * 6 * (0.4 + s.runAmt);
    c.beginPath();
    c.moveTo(hx - headR + 4, hy - 6);
    const spikes: [number, number][] = [[-126, -104], [-92, -158], [-52, -112], [-18, -172], [22, -118], [56, -168], [96, -116], [headR - 4, -70]];
    for (const [dx, dy] of spikes) c.lineTo(hx + dx + sway, hy + dy);
    c.quadraticCurveTo(hx + 72, hy - 30, hx + 12, hy - 52);
    c.quadraticCurveTo(hx - 64, hy - 22, hx - headR + 4, hy - 6);
    c.closePath(); fs(c, spec.hair, 11);
  } else if (s.who === 'pip') {
    // wispy flame hair
    const sway = Math.sin(frame * 0.23) * 10;
    c.beginPath();
    c.moveTo(hx - headR + 14, hy - 30);
    const wisps: [number, number][] = [[-104, -118], [-58, -84], [-30, -166], [16, -96], [52, -150], [94, -88], [headR - 12, -44]];
    for (const [dx, dy] of wisps) c.quadraticCurveTo(hx + dx + sway, hy + dy - 26, hx + dx * 0.82 + sway * 0.5, hy + dy + 44);
    c.quadraticCurveTo(hx, hy - 74, hx - headR + 14, hy - 30);
    c.closePath(); fs(c, grad(c, hy - 190, hy - 20, '#5a3d99', '#241847'), 11);
  } else {
    // gray bun + swept hair
    circle(c, hx + 66 + t * 10, hy - headR + 6, 52, spec.hair, 11);
    c.beginPath(); c.arc(hx, hy - 18, headR - 4, Math.PI * 1.02, Math.PI * 1.98);
    c.quadraticCurveTo(hx + 40, hy - 96, hx - 30, hy - 104);
    c.quadraticCurveTo(hx - 96, hy - 88, hx - headR + 6, hy - 30);
    c.closePath(); fs(c, grad(c, hy - 160, hy - 40, '#e8edf4', '#aeb8c8'), 11);
  }
  drawFace(c, s, hx, hy + 6, frame);
  // L5 near arm + front-crossing arms
  if (frontArm(s.armR)) drawArmLayer(c, s, 'R', s.prop === 'none');
  drawArmLayer(c, s, 'L');
  // L6 held 2D prop + grip hand over it
  drawProp(c, s, frame);
}
function charTexture(s: CharState, frame: number): THREE.CanvasTexture {
  const q = (v: number) => Math.round(v * 20) / 20;
  const key = ['bench', s.who, s.expr, q(s.turn), q(s.armL.shoulder), q(s.armL.elbow), q(s.armL.wrist),
    q(s.armR.shoulder), q(s.armR.elbow), q(s.armR.wrist), s.mouth.toFixed(2), s.prop,
    Math.round(s.walkPhase * 6), Math.round(s.crouch * 4), Math.round(frame / 3),
    Math.round(s.blur * 20)].join('|');
  return canvasTex(key, W, H, (c) => {
    if (s.blur > 0.04) {
      const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
      drawCharacter(tmp.getContext('2d')!, s, frame);
      c.filter = `blur(${(s.blur * 7).toFixed(1)}px)`; // CoC proportional to dioptric error
      c.drawImage(tmp, 0, 0);
    } else drawCharacter(c, s, frame);
  });
}

/* ================= rim card character in world ================= */
/* Rim/glow derived from the ONE key per set (LIGHTING): rim colour = key
 * colour, rim direction from keyPos, glow <= glowCap (day .05, night .18).
 * Character identity stays in the card art, not in a second light. */
const RIM_AMT: Record<SetId, number> = {1: 0.42, 2: 0.8, 3: 0.84};
const Character: React.FC<{s: CharState; frame: number; set: SetId;
  shadowDir: [number, number, number]}> = ({s, frame, set, shadowDir}) => {
  const tex = charTexture(s, frame);
  const shadowTex = useMemo(() => radialTexture('rgba(6,8,28,0.95)', 'rgba(6,8,28,0)'), []);
  const h = s.height * (1 - s.crouch * 0.23);
  const w = h * (W / H);
  const light = LIGHTING[set];
  const rimDir: [number, number] = (() => {
    const [kx, ky] = light.keyPos; const l = Math.hypot(kx, ky);
    return [kx / l, ky / l];
  })();
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uMap: {value: tex}, uRim: {value: new THREE.Color(light.keyColor).multiplyScalar(1.18)},
      uDir: {value: new THREE.Vector2(rimDir[0], rimDir[1])},
      uTint: {value: new THREE.Color(light.keyColor)}, uTintAmt: {value: set === 1 ? 0.05 : 0.11},
      uRimAmt: {value: RIM_AMT[set]},
      uAlpha: {value: s.alpha},
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `
      uniform sampler2D uMap; uniform vec3 uRim; uniform vec2 uDir;
      uniform vec3 uTint; uniform float uTintAmt; uniform float uRimAmt; uniform float uAlpha; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(uMap, vUv);
        if (c.a < 0.03) discard;
        // rim band 3-5px on the key side only (offset toward the key)
        float aOut = texture2D(uMap, vUv + uDir * vec2(0.0055, 0.0045)).a;
        float rimBand = clamp((c.a - aOut) * 1.8, 0.0, 1.0);
        vec3 col = c.rgb * (0.9 + vUv.y * 0.1);
        col = mix(col, col * uTint * 1.25, uTintAmt);
        col = mix(col, uRim, clamp(rimBand, 0.0, 1.0) * uRimAmt);
        gl_FragColor = vec4(col, c.a * uAlpha);
      }`,
    transparent: true,
  }), [tex, light, set, s.alpha]);
  const breath = 1 + 0.011 * Math.sin((frame * Math.PI * 2) / 84 + (s.who === 'theo' ? 0 : 2.1));
  const sy = s.squash * breath * (1 - s.flat * 0.12);
  const sx = (1 - (sy - 1) * 0.65) * (1 + s.flat * 0.1);
  const bobScale = 1 - clamp01(s.bob / 0.35) * 0.25;
  const shAng = Math.atan2(shadowDir[0], shadowDir[2]);
  const shadowLen = set === 3 ? 0.72 : set === 1 ? 0.5 : 0.38;
  return (
    <group position={s.pos}>
      {/* penumbra + core contact + cast silhouette opposite dominant light */}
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
      <mesh position={[shadowDir[0] * h * shadowLen, 0.02, shadowDir[2] * h * shadowLen]}
        rotation={[-Math.PI / 2, 0, shAng + Math.PI]} renderOrder={1}>
        <planeGeometry args={[w * 1.02, h * (0.7 + shadowLen * 0.5)]} />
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

/* ================= particles ================= */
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
  's1-dust': {color: '#ffe9b0', soft: 0.1, add: true, order: 7},
  's1-leaves': {color: '#7ec850', soft: 0.35, order: 8},
  's1-bokeh': {color: '#fff3cf', soft: 0.0, order: 9},
  's1-sparkle': {color: '#ffffff', soft: 0.05, add: true, order: 5},
  's2-dust': {color: '#ffca7a', soft: 0.1, add: true, order: 7},
  's2-drips': {color: '#bfe6ff', soft: 0.2, order: 8},
  's2-bokeh': {color: '#ffab4a', soft: 0.0, order: 9},
  's2-sparkle': {color: '#ffd98a', soft: 0.05, add: true, order: 5},
  's3-gold': {color: '#ffca7a', soft: 0.1, add: true, order: 7},
  's3-leaves': {color: '#e88a4d', soft: 0.35, order: 8},
  's3-bokeh': {color: '#ffb066', soft: 0.0, order: 9},
  's3-sparkle': {color: '#ffe9a8', soft: 0.05, add: true, order: 5},
  'payoff-burst': {color: '#ffd968', soft: 0.05, add: true, order: 10},
  'payoff-confetti': {color: '#ff8ae2', soft: 0.3, order: 10},
};

/* ================= set dressing helpers ================= */
/* Sign texture from SIGN_SPECS: canvas aspect = plane aspect (+-2%),
 * font auto-fit by measureText so text <=84% canvas width (v1 MAPLEWOOD
 * SCHOOL was 128% and clipped). Emissive signs get colour multiplier
 * 1.15-1.35 in the Sign material; non-emissive bg luminance <=0.72. */
const signTex = (spec: SignSpec) => {
  const Wpx = 768, Hpx = Math.max(96, Math.round(Wpx / spec.aspect));
  return canvasTex(`sign2|${spec.id}`, Wpx, Hpx, (c) => {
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
      // glyph-model guard (font may differ on render host)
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
  rotY?: number}> = ({pos, size, spec, rotY = 0}) => (
  <mesh position={pos} rotation={[0, rotY, 0]} renderOrder={3}>
    <planeGeometry args={size} />
    <meshBasicMaterial map={signTex(spec)} transparent
      color={spec.emissive > 0 ? new THREE.Color(spec.emissive, spec.emissive, spec.emissive) : '#ffffff'}
      toneMapped={spec.emissive <= 0} />
  </mesh>
);
const Box: React.FC<{pos: [number, number, number]; size: [number, number, number]; color: string;
  map?: THREE.Texture; rotY?: number; rough?: number}> = ({pos, size, color, map, rotY = 0, rough = 0.92}) => (
  <mesh position={pos} rotation={[0, rotY, 0]} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} map={map} roughness={rough} />
  </mesh>
);
/* Gable roof prism (NOT cone-4): two slabs at FACADE pitch + triangle ends,
 * overhang on every side. Ridge runs along x. */
const GableRoof: React.FC<{pos: [number, number, number]; w: number; d: number;
  map?: THREE.Texture; color?: string}> = ({pos, w, d, map, color = '#8a4a52'}) => {
  const pitch = (FACADE.roofPitchDeg * Math.PI) / 180;
  const oh = FACADE.roofOverhang;
  const half = d / 2 + oh;
  const ridgeH = half * Math.tan(pitch);
  const slabLen = half / Math.cos(pitch);
  const tri = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0); shape.lineTo(d / 2, 0); shape.lineTo(0, (d / 2) * Math.tan(pitch));
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, [d, pitch]);
  return (
    <group position={pos}>
      {[1, -1].map((sg) => (
        <mesh key={sg} position={[0, ridgeH / 2, sg * half / 2]}
          rotation={[sg * pitch, 0, 0]} castShadow>
          <boxGeometry args={[w + oh * 2, 0.14, slabLen]} />
          <meshStandardMaterial color={color} map={map} roughness={0.95} />
        </mesh>
      ))}
      {[1, -1].map((sg) => (
        <mesh key={sg} position={[sg * w / 2, 0, 0]} rotation={[0, sg * Math.PI / 2, 0]} geometry={tri}>
          <meshStandardMaterial color={color} roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};
const groundTex = (name: string, base: string, speck: string, seed: number, repeat: [number, number]) =>
  canvasTex(name, 512, 512, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 512, 512);
    const rng = mulberry32(seed);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = rng() < 0.5 ? speck : 'rgba(255,255,255,0.07)';
      c.fillRect(rng() * 512, rng() * 512, 2 + rng() * 5, 1.5 + rng() * 3);
    }
    c.strokeStyle = 'rgba(20,20,40,0.35)'; c.lineWidth = 5;
    c.strokeRect(2, 2, 508, 508);
  }, repeat);
const brickTex = (name: string, base: string, mortar: string, seed: number, repeat: [number, number] = [3, 2]) =>
  canvasTex(name, 512, 512, (c) => {
    c.fillStyle = mortar; c.fillRect(0, 0, 512, 512);
    const rng = mulberry32(seed);
    for (let row = 0; row < 8; row++) {
      const off = row % 2 ? 64 : 0;
      for (let col = -1; col < 5; col++) {
        const v = 0.82 + rng() * 0.36;
        c.fillStyle = base;
        c.globalAlpha = v;
        rr(c, col * 128 + off + 4, row * 64 + 4, 120, 56, 8); c.fill();
        c.globalAlpha = 1;
        c.fillStyle = 'rgba(255,255,255,0.08)';
        rr(c, col * 128 + off + 4, row * 64 + 4, 120, 16, 8); c.fill();
      }
    }
  }, repeat);
const graffitiTex = (spec: SignSpec, seed: number) => {
  const Wpx = 1024, Hpx = Math.round(Wpx / spec.aspect);
  return canvasTex(`graf2|${spec.id}`, Wpx, Hpx, (c) => {
    const rng = mulberry32(seed);
    c.clearRect(0, 0, Wpx, Hpx);
    let size = Hpx * 0.52;
    c.font = `900 ${size}px "Noto Sans", sans-serif`;
    const w = c.measureText(spec.text).width;
    if (w > Wpx * 0.84) size = Math.floor(size * Wpx * 0.84 / w);
    const em = [...spec.text].reduce((a, ch) => a + glyphEm(ch), 0);
    if (em * size > Wpx * 0.84) size = Math.floor(Wpx * 0.84 / em);
    c.font = `900 ${size}px "Noto Sans", sans-serif`; c.textAlign = 'center';
    c.lineWidth = size * 0.16; c.strokeStyle = 'rgba(16,12,36,0.92)';
    c.strokeText(spec.text, Wpx / 2, Hpx * 0.62);
    c.fillStyle = spec.fg; c.fillText(spec.text, Wpx / 2, Hpx * 0.62);
    for (let i = 0; i < 26; i++) { // drips
      const x = Wpx * 0.1 + rng() * Wpx * 0.8;
      c.fillStyle = spec.fg; c.globalAlpha = 0.5;
      c.fillRect(x, Hpx * 0.66, 7, 24 + rng() * Hpx * 0.24); c.globalAlpha = 1;
    }
  });
};
const Shaft: React.FC<{pos: [number, number, number]; r: number; h: number; color: string;
  opacity: number; tilt?: number}> = ({pos, r, h, color, opacity, tilt = 0}) => {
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
    <mesh position={pos} rotation={[0, 0, tilt]} material={mat} renderOrder={2}>
      <coneGeometry args={[r, h, 24, 1, true]} />
    </mesh>
  );
};
const Mist: React.FC<{frame: number; color: string; y: number; opacity: number}> = ({frame, color, y, opacity}) => {
  const tex = useMemo(() => radialTexture('rgba(200,215,245,0.55)', 'rgba(200,215,245,0)'), []);
  const sheets = useMemo(() => {
    const rng = mulberry32(7606);
    return Array.from({length: 6}, (_, i) => ({
      x: -11 + rng() * 22, yy: y + rng() * 1.8, z: -6 - rng() * 8,
      w: 10 + rng() * 8, speed: 0.004 + rng() * 0.006, key: i,
    }));
  }, [y]);
  return (
    <group>
      {sheets.map((sh) => (
        <sprite key={sh.key} position={[sh.x + Math.sin(frame * sh.speed + sh.key * 2) * 2.2, sh.yy, sh.z]}
          scale={[sh.w, sh.w * 0.22, 1]} renderOrder={2}>
          <spriteMaterial map={tex} color={color} transparent opacity={opacity} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
};
const Birds: React.FC<{frame: number; color: string; n: number; y: number; speed: number}> =
({frame, color, n, y, speed}) => {
  const birds = useMemo(() => {
    const rng = mulberry32(8801);
    return Array.from({length: n}, (_, i) => ({off: rng() * 40, yy: y + rng() * 2.4, z: -13 - rng() * 7, ph: rng() * 6, key: i}));
  }, [n, y]);
  return (
    <group>
      {birds.map((b) => {
        const x = ((frame * speed + b.off) % 44) - 22;
        const flap = Math.sin(frame * 0.42 + b.ph) * 0.55;
        return (
          <group key={b.key} position={[x, b.yy + Math.sin(frame * 0.05 + b.ph) * 0.4, b.z]}>
            {[-1, 1].map((sg) => (
              <mesh key={sg} position={[sg * 0.22, 0.07, 0]} rotation={[0, 0, sg * (0.35 + flap)]}>
                <planeGeometry args={[0.46, 0.13]} />
                <meshBasicMaterial color={color} side={THREE.DoubleSide} />
              </mesh>
            ))}
            <mesh><sphereGeometry args={[0.09, 10, 8]} /><meshBasicMaterial color={color} /></mesh>
          </group>
        );
      })}
    </group>
  );
};
const crowdTex = (shirt: string, skin: string, hair: string) =>
  canvasTex(`crowd|${shirt}|${skin}`, 200, 300, (c) => {
    capsule(c, 62, 168, 30, 108, shirt, 30); // waving arm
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
        <mesh key={i} position={[x, y + 0.75 + Math.abs(Math.sin(frame * 0.14 + i * 1.7)) * 0.09, z]}
          rotation={[0, Math.sin(frame * 0.03 + i) * 0.12, Math.sin(frame * 0.11 + i * 2) * 0.04]} renderOrder={3}>
          <planeGeometry args={[1.0, 1.5]} />
          <meshBasicMaterial map={variants[i % variants.length]} transparent />
        </mesh>
      ))}
    </group>
  );
};

/* ================= SET 1: school crossing, bright morning ================= */
const Set1: React.FC<{frame: number; state: FrameState; loop: boolean}> = ({frame, state, loop}) => {
  const concrete = groundTex('concrete', '#b9c2cc', 'rgba(70,84,104,0.35)', 5101, [6, 4]);
  const asphalt = groundTex('asphalt', '#3d4454', 'rgba(12,14,24,0.5)', 5102, [8, 3]);
  const grass = groundTex('grass', '#5da854', 'rgba(28,84,36,0.5)', 5103, [6, 3]);
  const brick = brickTex('school-brick', '#b85a44', '#e0cdb4', 5104, [7, 3]);
  const plaster = plasterTex(), wood = woodTex('#96765a', '#4a3018'), shingle = shingleTex();
  const busX = 11.6 + Math.sin(frame * 0.05) * 0.04; // parked school bus, idle bob
  const noteOnGround = !loop && frame < warpFrame(42);
  const shadowWave = state.fx.alvarezShadowWave;
  const shadowFigure = canvasTex(`alv-shadow|${Math.round(Math.sin(frame * 0.55) * 4)}`, 300, 420, (c) => {
    c.fillStyle = 'rgba(24,20,54,0.92)';
    const wave = Math.sin(frame * 0.55) * 46;
    capsule(c, 196, 168, 252, 96 + wave, 'rgba(24,20,54,0.92)', 34); // waving arm
    capsule(c, 104, 168, 66, 252, 'rgba(24,20,54,0.92)', 34);
    rr(c, 92, 140, 116, 150, 40); c.fill();
    capsule(c, 122, 286, 112, 392, 'rgba(24,20,54,0.92)', 36);
    capsule(c, 178, 286, 190, 392, 'rgba(24,20,54,0.92)', 36);
    c.beginPath(); c.arc(150, 92, 56, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(196, 44, 26, 0, Math.PI * 2); c.fill(); // bun
  });
  const question = canvasTex('question', 200, 200, (c) => {
    c.font = '900 160px "Noto Sans", sans-serif'; c.textAlign = 'center';
    c.lineWidth = 22; c.strokeStyle = OUTLINE; c.strokeText('?', 100, 158);
    c.fillStyle = '#ffd968'; c.fillText('?', 100, 158);
  });
  return (
    <group>
      <Sky condition="day" />
      <Birds frame={frame} color="#2c4a6e" n={7} y={9.5} speed={0.045} />
      {/* ground: sidewalk, road with zebra crossing toward camera, grass */}
      <mesh position={[0, -0.02, -1.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[34, 7.5]} /><meshStandardMaterial map={concrete} roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.06, 5.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[34, 6.4]} /><meshStandardMaterial map={asphalt} roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.04, -7.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[34, 5]} /><meshStandardMaterial map={grass} roughness={1} />
      </mesh>
      {Array.from({length: 6}, (_, i) => (
        <mesh key={i} position={[-1.9 + i * 0.78, 0.005, 4.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[0.52, 3.4]} />
          <meshStandardMaterial color="#f4f8fc" roughness={0.85} />
        </mesh>
      ))}
      <Box pos={[0, 0.09, 2.45]} size={[34, 0.18, 0.34]} color="#9aa6b4" />
      {/* school building: facade grammar bay 2.0u x floor 2.6u, recessed
          windows with frame + mullion inside, centre-bay door (no window
          over it), gable roof pitch 30 overhang .35 */}
      <group position={[0, 0, -15]}>
        <Box pos={[0, FACADE.floorH, 0]} size={[9 * FACADE.bay, 2 * FACADE.floorH, 3]} color="#ffffff" map={brick} />
        <GableRoof pos={[0, 2 * FACADE.floorH, 0]} w={9 * FACADE.bay} d={3} map={shingle} />
        <Sign pos={[0, 4.55, 1.56]} size={[8.2, 1.35]} spec={signSpec('school-name')} />
        {Array.from({length: 9}, (_, bay) => {
          const x = (bay - 4) * FACADE.bay;
          return [0, 1].map((floor) => {
            if (floor === 0 && bay === 4) return null; // door bay, no window
            const y = floor * FACADE.floorH + 1.45;
            return (
              <group key={`${bay}-${floor}`} position={[x, y, 1.5]}>
                <mesh position={[0, 0, 0.01]}><planeGeometry args={[1.3, 1.7]} />
                  <meshStandardMaterial color="#4a3a34" roughness={1} /></mesh>
                <mesh position={[0, 0, 0.045]}><planeGeometry args={[1.12, 1.52]} />
                  <meshBasicMaterial color={(bay + floor) % 3 ? '#7fb6d4' : '#e8d9a8'} /></mesh>
                <mesh position={[0, 0, 0.06]}><planeGeometry args={[0.07, 1.52]} />
                  <meshBasicMaterial color="#e8e2d2" /></mesh>
                <mesh position={[0, 0, 0.06]}><planeGeometry args={[1.12, 0.07]} />
                  <meshBasicMaterial color="#e8e2d2" /></mesh>
                <mesh position={[0, -0.9, 0.05]}><planeGeometry args={[1.44, 0.12]} />
                  <meshBasicMaterial color="#e8e2d2" /></mesh>
              </group>
            );
          });
        })}
        {/* centre-bay double door + steps */}
        <Box pos={[-0.52, 1.15, 1.56]} size={[0.96, 2.3, 0.14]} color="#274a7a" />
        <Box pos={[0.52, 1.15, 1.56]} size={[0.96, 2.3, 0.14]} color="#2e548a" />
        <Box pos={[0, 0.09, 1.95]} size={[2.6, 0.18, 0.9]} color="#9aa6b4" />
        {/* flag pole + waving flag */}
        <mesh position={[6.4, 4.6, 2.2]}><cylinderGeometry args={[0.05, 0.07, 9.2, 8]} />
          <meshStandardMaterial color="#cfd6e2" roughness={0.5} metalness={0.5} /></mesh>
        <mesh position={[7.25, 8.55, 2.2]} rotation={[0, Math.sin(frame * 0.09) * 0.24, Math.sin(frame * 0.13) * 0.07]}>
          <planeGeometry args={[1.7, 0.95]} />
          <meshBasicMaterial map={signTex(signSpec('go-owls'))} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <Crowd frame={frame} spots={[[-4.6, 0, -6.4], [-3.4, 0, -6.9], [3.8, 0, -6.5], [5.0, 0, -6.9], [-6.0, 0, -5.8], [6.3, 0, -6.0]]} />
      {/* houses, trees, fence, lamp, traffic light */}
      {([[-10.5, -8.5, '#f3e3c2'], [10.8, -8.8, '#d8e8f4']] as const).map(([x, z, col], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, i ? -0.3 : 0.3, 0]}>
          <Box pos={[0, 1.9, 0]} size={[4.6, 3.8, 3.6]} color={col} map={plaster} />
          <GableRoof pos={[0, 3.8, 0]} w={4.6} d={3.6} map={shingle} />
          {[-1.1, 1.1].map((x) => (
            <group key={x} position={[x, 2.2, 1.8]}>
              <mesh position={[0, 0, 0.01]}><planeGeometry args={[1.14, 1.34]} />
                <meshStandardMaterial color="#4a3a34" roughness={1} /></mesh>
              <mesh position={[0, 0, 0.04]}><planeGeometry args={[0.98, 1.18]} />
                <meshBasicMaterial color={x < 0 ? '#e8d9a8' : '#a8cfe0'} /></mesh>
              <mesh position={[0, 0, 0.055]}><planeGeometry args={[0.06, 1.18]} />
                <meshBasicMaterial color="#e8e2d2" /></mesh>
            </group>
          ))}
        </group>
      ))}
      {([[-6.8, -4.2], [7.4, -4.6], [-9.5, -1.5], [9.8, -0.8]] as const).map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 1.5, 0]} castShadow><cylinderGeometry args={[0.22, 0.34, 3, 9]} />
            <meshStandardMaterial map={wood} roughness={1} /></mesh>
          {[0, 1, 2].map((j) => (
            <mesh key={j} position={[(j - 1) * 0.85 + Math.sin(frame * 0.05 + i + j) * 0.05, 3.7 + j * 0.55, 0]}
              scale={[1.5 - j * 0.28, 1.15 - j * 0.18, 1.5 - j * 0.28]} castShadow>
              <sphereGeometry args={[1, 14, 10]} />
              <meshStandardMaterial color={j % 2 ? '#4d9e4a' : '#5da854'} roughness={1} flatShading />
            </mesh>
          ))}
        </group>
      ))}
      {Array.from({length: 13}, (_, i) => (
        <Box key={i} pos={[-8.4 + i * 1.4, 0.55, -5.4]} size={[0.12, 1.1, 0.12]} color="#f4f8fc" />
      ))}
      <Box pos={[0, 0.95, -5.4]} size={[17.5, 0.12, 0.1]} color="#f4f8fc" />
      {/* crossing signage cluster */}
      <group position={[3.6, 0, 1.7]}>
        <mesh position={[0, 1.7, 0]}><cylinderGeometry args={[0.06, 0.06, 3.4, 8]} />
          <meshStandardMaterial color="#8a96a8" metalness={0.5} roughness={0.5} /></mesh>
        <mesh position={[0, 3.55, 0]} rotation={[0, 0, Math.PI / 4]}>
          <planeGeometry args={[1.65, 1.65]} />
          <meshBasicMaterial map={signTex(signSpec('school-xing'))} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <group position={[-4.3, 0, 1.9]}>
        <mesh position={[0, 1.4, 0]}><cylinderGeometry args={[0.06, 0.06, 2.8, 8]} />
          <meshStandardMaterial color="#8a96a8" metalness={0.5} roughness={0.5} /></mesh>
        <mesh position={[0, 2.9, 0]}><circleGeometry args={[0.42, 24]} />
          <meshBasicMaterial color="#c93b4a" side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 2.9, 0.01]}><planeGeometry args={[0.62, 0.16]} />
          <meshBasicMaterial color="#f4f8fc" side={THREE.DoubleSide} /></mesh>
      </group>
      {/* traffic light */}
      <group position={[5.6, 0, 2.6]}>
        <mesh position={[0, 2.4, 0]}><cylinderGeometry args={[0.07, 0.09, 4.8, 8]} />
          <meshStandardMaterial color="#2c3550" roughness={0.7} /></mesh>
        <Box pos={[0, 4.6, 0]} size={[0.52, 1.35, 0.4]} color="#232c4e" />
        {[['#d92b2b', 5.02, false], ['#ffd968', 4.6, false], ['#3fae6a', 4.18, true]].map(([col, y, on], i) => (
          <group key={i}>
            <mesh position={[0, y as number, 0.22]}><circleGeometry args={[0.16, 18]} />
              <meshBasicMaterial color={on ? (col as string) : '#3a4258'} /></mesh>
            {Boolean(on) && <Halo position={[0, y as number, 0.3]} scale={0.85} color={col as string} opacity={0.5} />}
          </group>
        ))}
      </group>
      {/* school bus rolling past on the road */}
      <group position={[busX, 0, 6.9]} rotation={[0, 0.06, 0]}>
        <Box pos={[0, 1.55, 0]} size={[6.4, 2.3, 2.1]} color="#f0b62e" rough={0.6} />
        <Box pos={[0, 0.62, 0]} size={[6.5, 0.5, 2.15]} color="#2c3550" />
        {Array.from({length: 6}, (_, i) => (
          <mesh key={i} position={[-2.5 + i * 1.0, 1.95, -1.06]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.8, 0.75]} /><meshBasicMaterial color="#bfe6ff" /></mesh>
        ))}
        <Sign pos={[0, 1.15, -1.08]} size={[3.4, 0.62]} spec={signSpec('school-bus')} rotY={Math.PI} />
        {[-2.2, 2.2].map((x) => (
          <mesh key={x} position={[x, 0.45, -1.0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.45, 0.3, 18]} />
            <meshStandardMaterial color="#17142e" roughness={0.9} />
          </mesh>
        ))}
      </group>
      {/* Theo's MISSING shadow: pale patch + dashed outline + ? pop */}
      {!loop && (
        <group position={[-1.35, 0.03, -0.25]} rotation={[-Math.PI / 2, 0, 0.5]} scale={[0.72, 0.72, 1]}>
          <mesh renderOrder={1}><circleGeometry args={[0.95, 28]} />
            <meshBasicMaterial color="#fff6dc" transparent opacity={0.32} depthWrite={false} /></mesh>
          <mesh renderOrder={1}><ringGeometry args={[0.88, 0.97, 36]} />
            <meshBasicMaterial color="#7a2a6e" transparent opacity={0.65} depthWrite={false} /></mesh>
        </group>
      )}
      {state.fx.questionPop > 0.02 && !loop && (
        <sprite position={[-1.7, 1.15 + Math.sin(frame * 0.3) * 0.08, 0.4]}
          scale={[0.85 * state.fx.questionPop, 0.85 * state.fx.questionPop, 1]} renderOrder={8}>
          <spriteMaterial map={question} transparent opacity={state.fx.questionPop} depthWrite={false} />
        </sprite>
      )}
      {/* footprints trailing away toward the underpass */}
      {!loop && Array.from({length: 9}, (_, i) => (
        <mesh key={i} position={[-0.4 + i * 0.62, 0.025, 0.9 - i * 0.16 + (i % 2 ? 0.14 : -0.14)]}
          rotation={[-Math.PI / 2, 0, -0.9]} scale={[1, 1.7, 1]} renderOrder={1}>
          <circleGeometry args={[0.11, 12]} />
          <meshBasicMaterial color="#4a367e" transparent opacity={0.5 - i * 0.04} depthWrite={false} />
        </mesh>
      ))}
      {/* resignation note on the sidewalk (insert beat) */}
      {noteOnGround && (
        <group position={[-0.12, 0.04, 1.05]} rotation={[-Math.PI / 2 + 0.32, 0, -0.18]}>
          <Halo position={[0, 0, -0.06]} scale={1.0 + state.fx.noteGlow * 0.25} color="#ffd968"
            opacity={0.07 + state.fx.noteGlow * 0.05} />
          <mesh renderOrder={3}>
            <planeGeometry args={[0.72, 0.9]} />
            <meshStandardMaterial roughness={0.92} map={canvasTex('note-ground2', 320, 400, (c) => {
              c.fillStyle = '#d8d2c2'; c.fillRect(0, 0, 320, 400); // albedo cap
              c.lineWidth = 10; c.strokeStyle = OUTLINE; c.strokeRect(8, 8, 304, 384);
              c.textAlign = 'center'; c.fillStyle = '#a11f31';
              c.font = '900 72px "Noto Sans", sans-serif'; c.fillText('I QUIT!', 160, 110);
              c.fillStyle = '#33406e'; c.font = '700 40px "Noto Sans", sans-serif';
              c.fillText('stop stepping', 160, 190); c.fillText('on me!!', 160, 244);
              c.fillStyle = '#7a2a6e'; c.font = '900 48px "Noto Sans", sans-serif';
              c.fillText('— PIP', 160, 336);
            })} />
          </mesh>
        </group>
      )}
      {/* Mrs. Alvarez's shadow waves on its own (re-hook) */}
      {shadowWave > 0.02 && !loop && (
        <mesh position={[0.95, 0.035, 2.0]} rotation={[-Math.PI / 2, 0, -0.35]} renderOrder={2}>
          <planeGeometry args={[1.9, 2.7]} />
          <meshBasicMaterial map={shadowFigure} transparent opacity={0.88 * shadowWave} depthWrite={false} />
        </mesh>
      )}
      {/* sun shaft through trees + FG occluder post (declared AABB) */}
      <Shaft pos={[-5.6, 4.6, -2.5]} r={2.6} h={9} color="#ffe9a8" opacity={0.1} tilt={0.42} />
      {FG_OCCLUDERS.filter((o) => o.set === 1).map((o) => (
        <Box key={o.name} pos={o.pos} size={o.size} color="#2c3550" />
      ))}
      <Mist frame={frame} color="#cfe8f7" y={0.8} opacity={0.08} />
    </group>
  );
};

/* ================= SET 2: warm underpass interior ================= */
const Set2: React.FC<{frame: number; state: FrameState}> = ({frame, state}) => {
  const floor = groundTex('tunnel-floor', '#5e5470', 'rgba(16,12,32,0.55)', 6101, [8, 4]);
  const tile = brickTex('tunnel-tile', '#66779e', '#3d4468', 6102, [11, 3]);
  const stone = stoneTex(), wood = woodTex('#7a5a40', '#3a2818');
  const lampFlicker = 0.92 + 0.08 * Math.sin(frame * 0.9) * Math.sin(frame * 0.37 + 1);
  const flash = state.fx.flashFall;
  const flashTex = canvasTex('flash-fall', 640, 480, (c) => {
    c.fillStyle = '#3d3878'; c.fillRect(0, 0, 640, 480);
    c.lineWidth = 14; c.strokeStyle = '#ffd968'; c.strokeRect(10, 10, 620, 460);
    // falling silhouette kid
    c.save(); c.translate(300, 250); c.rotate(-0.85);
    capsule(c, -30, 60, -120, 150, '#0e2a3d', 42);
    capsule(c, 34, 60, 130, 130, '#17142e', 42);
    rr(c, -58, -70, 116, 150, 40); c.fillStyle = '#17142e'; c.fill();
    capsule(c, -40, -50, -140, -120, '#17142e', 38);
    capsule(c, 40, -50, 140, -110, '#17142e', 38);
    c.beginPath(); c.arc(0, -128, 58, 0, Math.PI * 2); c.fill();
    c.restore();
    c.fillStyle = '#ffd968'; c.font = '900 64px "Noto Sans", sans-serif'; c.textAlign = 'center';
    c.fillText('HA!', 110, 110); c.fillText('HA HA!', 500, 420); c.fillText('HA!', 540, 120);
    c.fillStyle = '#ffffff'; c.font = '800 34px "Noto Sans", sans-serif';
    c.fillText('the fall, every day', 320, 448);
  });
  return (
    <group>
      {/* tunnel shell: floor, back wall, arched ceiling, side pillars */}
      <mesh position={[0, -0.02, 0.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 11]} /><meshStandardMaterial map={floor} roughness={0.55} />
      </mesh>
      <mesh position={[0, 3.4, -3.4]} receiveShadow>
        <planeGeometry args={[30, 7.2]} /><meshStandardMaterial map={tile} roughness={0.9} />
      </mesh>
      {/* ceiling slab ONLY over the back area (z<3.3): v1 arched cylinder
          crossed the dolly-back camera path and covered ~35-70% of the
          frame diagonally around f570. Camera now exits under a clean
          a clean ceiling edge instead of through geometry. */}
      <mesh position={[0, 6.95, -0.2]} rotation={[0.06, 0, 0]} receiveShadow>
        <boxGeometry args={[30, 0.35, 7.2]} />
        <meshStandardMaterial color="#3a3050" roughness={1} />
      </mesh>
      {[-7.5, -3.8, 0.2, 4.2, 8.2].map((x) => (
        <group key={x} position={[x, 0, -3.05]}>
          <Box pos={[0, 3.1, 0]} size={[0.85, 6.2, 0.7]} color="#ffffff" map={stone} />
          <Box pos={[0, 6.05, 0]} size={[1.15, 0.4, 0.9]} color="#5a4a6e" />
        </group>
      ))}
      {/* graffiti + posters + signage */}
      {([['no-following', -1.7, 4.55, 5.6, 1.75, 6201], ['pip-was-here', -5.9, 2.5, 4.0, 1.27, 6202]] as const).map(
        ([id, x, y, w, h, seed]) => {
          const spec = signSpec(id);
          return (
            <mesh key={id} position={[x, y, -3.32]} renderOrder={3}>
              <planeGeometry args={[w, h]} />
              <meshBasicMaterial map={graffitiTex(spec, seed)} transparent
                color={new THREE.Color(spec.emissive, spec.emissive, spec.emissive)} toneMapped={false} />
            </mesh>
          );
        })}
      <Sign pos={[6.9, 4.9, -3.32]} size={[2.5, 1.25]} spec={signSpec('exit')} />
      <Sign pos={[-2.2, 3.1, -3.32]} size={[1.5, 2.0]} spec={signSpec('lost-shadow')} />
      <Sign pos={[3.4, 2.7, -3.32]} size={[1.7, 1.1]} spec={signSpec('no-shadows')} />
      {/* hanging practical lamps + shafts + halos */}
      {[-5.5, -0.5, 4.5].map((x, i) => (
        <group key={x} position={[x, 0, -0.9]}>
          <mesh position={[0, 6.0, 0]}><cylinderGeometry args={[0.03, 0.03, 1.6, 6]} />
            <meshStandardMaterial color="#17142e" /></mesh>
          <mesh position={[0, 5.15, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.55, 0.5, 18, 1, true]} />
            <meshStandardMaterial color="#2c3550" roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 4.95, 0]}><sphereGeometry args={[0.21, 14, 10]} />
            <meshBasicMaterial color="#ffd98a" /></mesh>
          <Halo position={[0, 4.95, 0.25]} scale={2.3 * lampFlicker} color="#ffab4a" opacity={0.5} />
          <Shaft pos={[0, 2.6, 0]} r={2.1} h={4.9} color="#ffb066" opacity={0.13} />
          <pointLight position={[0, 4.8, 0.5]} intensity={LIGHTING[2].lampIntensity * lampFlicker} distance={13} decay={LIGHTING[2].lampDecay} color={LIGHTING[2].keyColor} />
          void i;
        </group>
      ))}
      {/* entrance glow left, stairwell glow right (dusk beyond) */}
      <Halo position={[-9.5, 3.2, -1.5]} scale={9} color="#bfe6ff" opacity={0.34} />
      <Halo position={[8.6, 4.2, -2]} scale={8 + state.fx.stairsGlow * 7} color="#ff9a5c"
        opacity={0.3 + state.fx.stairsGlow * 0.42} />
      {/* stairs up to the roof */}
      {Array.from({length: 8}, (_, i) => {
        const top = 0.3 + i * 0.3;
        return <Box key={i} pos={[4.4 + i * 0.55, top / 2, -2.15]} size={[0.58, top, 2.3]}
          color={i % 2 ? '#5a4a6e' : '#6e5a7a'} map={stone} />;
      })}
      <mesh position={[6.6, 2.6, -1.05]} rotation={[0, 0, -0.46]}>
        <cylinderGeometry args={[0.045, 0.045, 5.6, 8]} />
        <meshStandardMaterial color="#cfd6e2" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* crates, trash can, bike silhouette, pipes, puddles */}
      {[[-6.6, 0.5, -2.2, 1.0], [-5.7, 0.4, -2.4, 0.8], [-6.2, 1.35, -2.3, 0.75], [7.6, 0.45, 0.8, 0.9]].map(([x, y, z, sc], i) => (
        <Box key={i} pos={[x, y, z]} size={[sc, sc, sc]} color="#ffffff" map={wood} rotY={i * 0.4} />
      ))}
      <group position={[-3.1, 0, -2.3]}>
        <mesh position={[0, 0.55, 0]} castShadow><cylinderGeometry args={[0.42, 0.36, 1.1, 16, 1, true]} />
          <meshStandardMaterial color="#31506e" roughness={0.55} metalness={0.45} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0.3, 1.18, 0.1]} rotation={[0.4, 0, 0.3]}><sphereGeometry args={[0.2, 10, 8]} />
          <meshStandardMaterial color="#e8e2d2" roughness={1} /></mesh>
      </group>
      <group position={[-4.7, 0, -2.75]} rotation={[0, 0.12, 0]}>
        {[-0.85, 0.85].map((x) => (
          <mesh key={x} position={[x, 0.62, 0]}><torusGeometry args={[0.6, 0.045, 8, 28]} />
            <meshStandardMaterial color="#232c4e" roughness={0.6} metalness={0.4} /></mesh>
        ))}
        <mesh position={[0, 1.05, 0]} rotation={[0, 0, Math.PI / 2.25]}>
          <cylinderGeometry args={[0.04, 0.04, 1.9, 8]} />
          <meshStandardMaterial color="#c93b4a" roughness={0.5} metalness={0.3} /></mesh>
        <mesh position={[0.95, 1.55, 0]} rotation={[0, 0, 0.5]}>
          <cylinderGeometry args={[0.035, 0.035, 0.8, 8]} />
          <meshStandardMaterial color="#232c4e" /></mesh>
      </group>
      {[-1.9, 2.2].map((x, i) => (
        <mesh key={x} position={[x, 0.03, 0.9 - i * 1.4]} rotation={[-Math.PI / 2, 0, i]} scale={[1.6, 0.8, 1]} renderOrder={1}>
          <circleGeometry args={[1.05, 26]} />
          <meshBasicMaterial color="#ffab4a" transparent opacity={0.13 + 0.04 * Math.sin(frame * 0.2 + i)}
            blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {/* drip ripples */}
      {[0, 1, 2].map((i) => {
        const age = ((frame + i * 37) % 74) / 74;
        return (
          <mesh key={i} position={[-2.6 + i * 2.7, 0.04, 0.4 - i * 0.7]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
            <ringGeometry args={[0.12 + age * 0.55, 0.16 + age * 0.55, 26]} />
            <meshBasicMaterial color="#bfe6ff" transparent opacity={0.55 * (1 - age)} depthWrite={false} />
          </mesh>
        );
      })}
      {/* echo rings from Theo's shout */}
      {state.fx.echoRings > 0 && [0, 1, 2].map((i) => {
        const age = (state.fx.echoRings + i / 3) % 1;
        const theo = state.chars.theo;
        if (!theo) return null;
        return (
          <mesh key={i} position={[theo.pos[0] + 0.5, 2.0, theo.pos[2] + 0.4]} renderOrder={6}>
            <ringGeometry args={[0.3 + age * 2.4, 0.36 + age * 2.4, 36]} />
            <meshBasicMaterial color="#2fd4ec" transparent opacity={0.4 * (1 - age)} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
      {/* flash insert: the fall (graphic punctuation) */}
      {flash > 0.02 && (
        <mesh position={[0.95, 3.15, 0.6]} rotation={[0, -0.1, -0.03]} scale={[flash, flash, 1]} renderOrder={7}>
          <planeGeometry args={[2.7, 2.03]} />
          <meshBasicMaterial map={flashTex} transparent opacity={flash} />
        </mesh>
      )}
      {/* string bulbs + wall pipes fill the ceiling band */}
      {Array.from({length: 17}, (_, i) => {
        const x = -8 + i, y = 5.85 - Math.sin((i / 16) * Math.PI) * 0.5;
        const col = ['#ffb84d', '#ff8ae2', '#2fd4ec'][i % 3];
        return (
          <group key={i} position={[x, y, -2.7]}>
            <mesh><sphereGeometry args={[0.07, 10, 8]} /><meshBasicMaterial color={col} /></mesh>
            <Halo position={[0, 0, 0.08]} scale={0.72} color={col} opacity={0.42} />
          </group>
        );
      })}
      {[5.55, 5.9].map((y, i) => (
        <mesh key={y} position={[0, y, -3.15]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.09 - i * 0.03, 0.09 - i * 0.03, 24, 10]} />
          <meshStandardMaterial color={i ? '#7a5a8a' : '#4a5a7a'} roughness={0.5} metalness={0.45} />
        </mesh>
      ))}
      {/* FG occluder pillars: declared AABBs OUTSIDE the dolly path
          (v1 right pillar x5.8/z4.7 covered ~70% of f~570) */}
      {FG_OCCLUDERS.filter((o) => o.set === 2).map((o) => (
        <Box key={o.name} pos={o.pos} size={o.size} color="#241c3d" map={stone} />
      ))}
      <Mist frame={frame} color="#c9a8d8" y={0.7} opacity={0.11} />
    </group>
  );
};

/* ================= SET 3: rooftop at dusk ================= */
const Set3: React.FC<{frame: number; state: FrameState}> = ({frame, state}) => {
  const gravel = groundTex('roof-gravel', '#8a7694', 'rgba(24,16,36,0.55)', 7101, [7, 5]);
  const brick = brickTex('roof-brick', '#8a4a52', '#5e4468', 7102, [6, 2]);
  const wood = woodTex('#7a5a40', '#3a2818'), stone = stoneTex();
  const buildings = useMemo(() => {
    const rng = mulberry32(7201);
    const out: {x: number; h: number; w: number; z: number; seed: number; key: number}[] = [];
    let x = -27;
    for (let i = 0; x < 27; i++) { // no overlap: advance by width + gap
      const w = 2.0 + rng() * 1.2;
      out.push({x: x + w / 2, h: 3.5 + rng() * 8.5, w,
        z: -18 - rng() * 7, seed: Math.floor(rng() * 1e5), key: i});
      x += w + 0.55;
    }
    return out;
  }, []);
  const winTex = (seed: number) => canvasTex(`win|${seed}`, 128, 256, (c) => {
    c.fillStyle = '#2c2a52'; c.fillRect(0, 0, 128, 256);
    const rng = mulberry32(seed);
    for (let r = 0; r < 9; r++) for (let col = 0; col < 4; col++) {
      c.fillStyle = rng() < 0.52 ? (rng() < 0.7 ? '#ffc46b' : '#bfe6ff') : '#1c1a3d';
      c.fillRect(12 + col * 29, 14 + r * 27, 18, 17);
    }
  });
  const blink = Math.exp(-Math.pow((frame % 90) - 12, 2) / 26);
  return (
    <group>
      <Sky condition="dusk" />
      <Birds frame={frame} color="#2c2a52" n={9} y={8.6} speed={0.06} />
      <mesh position={[0, -0.02, -0.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 13]} /><meshStandardMaterial map={gravel} roughness={1} />
      </mesh>
      {/* parapet + railing */}
      <Box pos={[0, 0.5, -5.6]} size={[24, 1.0, 0.5]} color="#ffffff" map={brick} />
      <Box pos={[-8.5, 0.5, 0]} size={[0.5, 1.0, 11]} color="#ffffff" map={brick} />
      <Box pos={[8.5, 0.5, 0]} size={[0.5, 1.0, 11]} color="#ffffff" map={brick} />
      {Array.from({length: 17}, (_, i) => (
        <mesh key={i} position={[-8 + i, 1.45, -5.6]}>
          <cylinderGeometry args={[0.035, 0.035, 0.95, 6]} />
          <meshStandardMaterial color="#3a3558" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 1.92, -5.6]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 16.5, 8]} />
        <meshStandardMaterial color="#3a3558" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* skyline with lit windows */}
      {buildings.map((b) => (
        <group key={b.key} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2 - 1.4, 0]}>
            <boxGeometry args={[b.w, b.h, 2]} />
            <meshBasicMaterial map={winTex(b.seed)} />
          </mesh>
          <mesh position={[0, b.h - 1.32, 0]}> {/* parapet cap */}
            <boxGeometry args={[b.w + 0.16, 0.18, 2.16]} />
            <meshBasicMaterial color="#3a3660" />
          </mesh>
        </group>
      ))}
      {/* water tower */}
      <group position={[-5.4, 0, -7.2]}>
        {[[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].map(([x, z], i) => (
          <mesh key={i} position={[x, 1.9, z]} rotation={[z * 0.09, 0, -x * 0.09]}>
            <cylinderGeometry args={[0.09, 0.11, 3.9, 8]} />
            <meshStandardMaterial map={wood} roughness={1} />
          </mesh>
        ))}
        <mesh position={[0, 5.1, 0]} castShadow><cylinderGeometry args={[1.55, 1.35, 2.5, 16]} />
          <meshStandardMaterial map={wood} roughness={0.95} /></mesh>
        <mesh position={[0, 6.9, 0]} castShadow><coneGeometry args={[1.8, 1.2, 16]} />
          <meshStandardMaterial color="#4a3050" roughness={0.95} flatShading /></mesh>
        <Sign pos={[0, 5.1, 1.47]} size={[2.3, 0.85]} spec={signSpec('tower-name')} />
      </group>
      {/* FRIDAY sign + roof access hut + AC units + vents */}
      <group position={[3.05, 0, -3.6]} rotation={[0, -0.22, 0]}>
        <mesh position={[-1.1, 1.5, 0]}><cylinderGeometry args={[0.06, 0.06, 3, 8]} />
          <meshStandardMaterial color="#3a3558" /></mesh>
        <mesh position={[1.1, 1.5, 0]}><cylinderGeometry args={[0.06, 0.06, 3, 8]} />
          <meshStandardMaterial color="#3a3558" /></mesh>
        <Sign pos={[0, 3.35, 0.05]} size={[3.0, 1.2]} spec={signSpec('friday')} />
        <Halo position={[0, 3.35, 0.4]} scale={3.0} color="#ff4fd8" opacity={0.12} />
      </group>
      <group position={[-4.4, 0, -3.8]} rotation={[0, 0.3, 0]}>
        <Box pos={[0, 1.3, 0]} size={[2.6, 2.6, 2.2]} color="#ffffff" map={brick} />
        <Box pos={[0, 1.05, 1.13]} size={[1.1, 2.1, 0.1]} color="#274a7a" />
        <Sign pos={[0, 2.45, 1.16]} size={[2.1, 0.62]} spec={signSpec('roof-access')} />
        <Halo position={[0.85, 2.2, 1.35]} scale={0.9} color="#ffc46b" opacity={0.55} />
        <mesh position={[0.85, 2.2, 1.2]}><sphereGeometry args={[0.11, 10, 8]} />
          <meshBasicMaterial color="#ffd98a" /></mesh>
      </group>
      {[[-2.9, -4.3], [3.1, -4.5]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Box pos={[0, 0.62, 0]} size={[1.7, 1.24, 1.3]} color="#8a96a8" rough={0.55} />
          <mesh position={[0, 1.28, 0]} rotation={[-Math.PI / 2, 0, frame * (i ? -0.11 : 0.13)]}>
            <circleGeometry args={[0.52, 20]} />
            <meshBasicMaterial map={canvasTex('fan', 160, 160, (c) => {
              c.fillStyle = '#3a4258'; c.fillRect(0, 0, 160, 160);
              c.fillStyle = '#cfd6e2';
              for (let k = 0; k < 5; k++) {
                c.save(); c.translate(80, 80); c.rotate((k / 5) * Math.PI * 2);
                c.beginPath(); c.ellipse(0, -42, 17, 40, 0.4, 0, Math.PI * 2); c.fill(); c.restore();
              }
            })} />
          </mesh>
        </group>
      ))}
      {/* antenna with blinking beacon */}
      <group position={[7.3, 0, -5]}>
        <mesh position={[0, 3.4, 0]}><cylinderGeometry args={[0.04, 0.08, 6.8, 8]} />
          <meshStandardMaterial color="#3a3558" /></mesh>
        {[5.2, 5.9, 6.5].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, 1.7, 6]} />
            <meshStandardMaterial color="#3a3558" />
          </mesh>
        ))}
        <mesh position={[0, 6.95, 0]}><sphereGeometry args={[0.13, 12, 10]} />
          <meshBasicMaterial color={blink > 0.3 ? '#ff5a5a' : '#7a2a3a'} /></mesh>
        <Halo position={[0, 6.95, 0.25]} scale={0.7 + blink * 1.7} color="#ff5a5a" opacity={0.18 + blink * 0.55} />
      </group>
      {/* string lights across the roof */}
      {Array.from({length: 15}, (_, i) => {
        const t = i / 14;
        const x = lerp(-6.2, 6.2, t), y = 3.95 - Math.sin(t * Math.PI) * 0.75;
        const tw = 0.85 + 0.15 * Math.sin(frame * 0.15 + i * 2.1);
        const col = ['#ffb84d', '#ffd98a', '#ff8ae2'][i % 3];
        return (
          <group key={i} position={[x, y, -4.9]}>
            <mesh><sphereGeometry args={[0.075, 10, 8]} /><meshBasicMaterial color={col} /></mesh>
            <Halo position={[0, 0, 0.08]} scale={0.8 * tw} color={col} opacity={0.48 * tw} />
          </group>
        );
      })}
      {/* clothesline flutter */}
      <group position={[5.9, 0, 1.8]} rotation={[0, -0.5, 0]}>
        {[-1.6, 1.6].map((x) => (
          <mesh key={x} position={[x, 1.5, 0]}><cylinderGeometry args={[0.045, 0.045, 3, 8]} />
            <meshStandardMaterial map={wood} /></mesh>
        ))}
        {[-1.05, -0.35, 0.4, 1.1].map((x, i) => (
          <mesh key={x} position={[x, 2.45, 0]}
            rotation={[Math.sin(frame * 0.16 + i * 1.8) * 0.24, Math.sin(frame * 0.11 + i) * 0.3, 0]}>
            <planeGeometry args={[0.62, 0.85]} />
            <meshBasicMaterial color={['#2fb9d8', '#f3c848', '#ff8ae2', '#f4f8fc'][i]} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      {/* pigeons on parapet, head-bobbing */}
      {Array.from({length: 6}, (_, i) => (
        <group key={i} position={[-4.6 + i * 0.85, 1.06, -5.45]}
          rotation={[0, Math.sin(frame * 0.04 + i * 2) * 0.5, 0]}>
          <mesh scale={[1, 0.85, 1.35]}><sphereGeometry args={[0.16, 12, 10]} />
            <meshStandardMaterial color="#8a96b8" roughness={1} /></mesh>
          <mesh position={[0, 0.17 + Math.sin(frame * 0.35 + i * 2.4) * 0.035, 0.17]}>
            <sphereGeometry args={[0.095, 10, 8]} />
            <meshStandardMaterial color="#5a6a9e" roughness={1} />
          </mesh>
        </group>
      ))}
      {/* painted roof markings + warm light pool (floor never empty) */}
      <mesh position={[0.1, 0.025, 0.6]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <ringGeometry args={[1.32, 1.44, 44]} />
        <meshBasicMaterial color="#ffd968" transparent opacity={0.38} depthWrite={false} />
      </mesh>
      <mesh position={[0.1, 0.02, 0.6]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <circleGeometry args={[1.9, 36]} />
        <meshBasicMaterial color="#ff9a5c" transparent opacity={0.07}
          blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {Array.from({length: 5}, (_, i) => (
        <mesh key={i} position={[-3.4 + i * 1.7, 0.022, 3.1]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <planeGeometry args={[0.9, 0.16]} />
          <meshBasicMaterial color="#f4f8fc" transparent opacity={0.4} depthWrite={false} />
        </mesh>
      ))}
      {/* crates + FG occluder vent */}
      <Box pos={[-6.3, 0.45, 1.6]} size={[0.9, 0.9, 0.9]} color="#ffffff" map={wood} rotY={0.4} />
      {FG_OCCLUDERS.filter((o) => o.set === 3).map((o) => (
        <Box key={o.name} pos={o.pos} size={o.size} color="#4a4258" map={stone} />
      ))}
      <Shaft pos={[4.6, 4.2, -3]} r={3.0} h={9} color="#ff9a5c" opacity={0.09} tilt={0.5} />
      <Mist frame={frame} color="#d98ca4" y={1.1} opacity={0.1} />
      void state;
    </group>
  );
};

/* ================= composition ================= */
const CameraRig: React.FC<{state: FrameState}> = ({state}) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...state.camPos);
  camera.lookAt(...state.camLook);
  return null;
};
const SceneEnv: React.FC<{set: SetId}> = ({set}) => {
  const {gl, scene} = useThree();
  const env = set === 1
    ? {bg: PALETTES.day.bg, fog: PALETTES.day.fog, near: 22, far: 70}
    : set === 2
      ? {bg: '#241c3d', fog: '#2c2148', near: 16, far: 46}
      : {bg: PALETTES.dusk.bg, fog: PALETTES.dusk.fog, near: 20, far: 66};
  scene.background = new THREE.Color(env.bg);
  scene.fog = new THREE.Fog(env.fog, env.near, env.far);
  gl.toneMapping = THREE.ACESFilmicToneMapping; // ACES, never Neutral
  gl.toneMappingExposure = LIGHTING[set].exposure; // 1.00 / 1.05 / 1.02
  return null;
};
const CAPTION_COLOR: Record<Who, string> = {theo: '#7ae6f7', pip: '#ff8ae2', alvarez: '#ffb066'};

export const CerpungBenchmark: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const state = poseAt(frame);
  const set = state.set;
  const loop = frame >= CUT_FRAMES[2];
  const layers = PARTICLE_LAYERS.filter((l) => l.set === set);
  const cap = state.caption;
  const capScale = cap ? 1 + 0.12 * Math.max(0, 1 - cap.wordAge / 5) : 1; // pop 1.12->1.0, 5 frames, no rotation
  return (
    <AbsoluteFill style={{backgroundColor: '#1a2247'}}>
      <ThreeCanvas width={width} height={height} shadows
        gl={{antialias: true, powerPreference: 'high-performance'}}
        camera={{fov: 46, near: 0.1, far: 180, position: [0, 3, 14]}}
        onCreated={({gl}) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}>
        <CameraRig state={state} />
        <SceneEnv set={set} />
        {/* one key + weak fill per set, all values from LIGHTING (key:fill >=4:1) */}
        <hemisphereLight args={[set === 1 ? '#cfe8ff' : set === 2 ? '#9a7ac8' : '#b88ac8',
          set === 1 ? '#8aa8c8' : set === 2 ? '#241c3d' : '#33284a', LIGHTING[set].hemiIntensity]} />
        <directionalLight position={LIGHTING[set].keyPos} intensity={LIGHTING[set].keyIntensity}
          color={LIGHTING[set].keyColor} castShadow
          shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14}
          shadow-camera-top={16} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
        <directionalLight position={[-LIGHTING[set].keyPos[0], 8, -6]}
          intensity={LIGHTING[set].fillIntensity} color={LIGHTING[set].fillColor} />
        {set === 1 && <Set1 frame={frame} state={state} loop={loop} />}
        {set === 2 && <Set2 frame={frame} state={state} />}
        {set === 3 && <Set3 frame={frame} state={state} />}
        {/* Pip sparkle trail while leading the loop */}
        {loop && state.chars.pip && Array.from({length: 14}, (_, i) => {
          const p = state.chars.pip!;
          const age = (frame + i * 5) % 70;
          return (
            <Halo key={i} position={[p.pos[0] + age * 0.035, 0.5 + Math.sin(age * 0.4 + i) * 0.35, p.pos[2] - age * 0.02]}
              scale={0.34 * (1 - age / 70)} color="#ff8ae2" opacity={0.55 * (1 - age / 70)} />
          );
        })}
        {(['alvarez', 'pip', 'theo'] as Who[]).map((who) => {
          const c = state.chars[who];
          return c ? (
            <Character key={who} s={c} frame={frame} set={set}
              shadowDir={state.shadow.shadowDir} />
          ) : null;
        })}
        {layers.map((layer) => {
          const st = LAYER_STYLE[layer.name];
          return <PointsLayer key={layer.name} layer={layer} frame={frame}
            color={st.color} softness={st.soft} additive={st.add} renderOrder={st.order} />;
        })}
        <Post key={set} strength={LIGHTING[set].bloomStrength} threshold={LIGHTING[set].bloomThreshold} vignette={0.32} />
      </ThreeCanvas>

      {/* per-condition grade split + vignette (v4 layer, adapted) */}
      <div style={{position: 'absolute', inset: 0, pointerEvents: 'none',
        background: set === 1
          ? 'linear-gradient(180deg, rgba(80,160,230,0.10) 0%, rgba(0,0,0,0) 36%, rgba(0,0,0,0) 70%, rgba(240,180,60,0.10) 100%)'
          : set === 2
            ? 'linear-gradient(180deg, rgba(60,40,120,0.20) 0%, rgba(0,0,0,0) 34%, rgba(0,0,0,0) 66%, rgba(180,80,20,0.16) 100%)'
            : 'linear-gradient(180deg, rgba(70,50,140,0.18) 0%, rgba(0,0,0,0) 34%, rgba(0,0,0,0) 64%, rgba(220,90,30,0.18) 100%)'}} />
      <div style={{position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 92% 78% at 50% 44%, rgba(0,0,0,0) 58%, rgba(6,4,24,0.4) 100%)'}} />

      {/* 1-word caption FIXED at centre (540,1120), variance 0 — never
          follows the character (user rule). 96px, auto-fit <=600px wide,
          pop 1.12->1.0 over 5 frames, no rotation, 16px outline stroke. */}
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
