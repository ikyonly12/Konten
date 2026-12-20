// CerpungGrandma — 60s "Grandma's Wi-Fi Password". House interior
// (living room / kitchen / photo hallway / living-room payoff) built
// on the locked benchmark-v2 visual basis: rim-lit 2D cards, 3-segment
// arms with lagged elbows, one lighting truth per set, living particle
// layers, readable signage, 1-word fixed-centre caption, focus only on
// depth difference, match-on-action cuts between rooms, declared FG
// occluders. Cast: Leo (blue hoodie), Grandma Rose, Mochi the cat.
// Pure function of frame: seeded RNG only, no wall clock / Math.random.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Halo, PALETTES, Post, Sky, radialTexture} from './CerpungStoryTest';
import {plasterTex, shingleTex, stoneTex, woodTex} from './CerpungV3';
import {
  BLayer, CARD_H, CARD_W, CharState, CUT_FRAMES, Expr, FACADE,
  FG_OCCLUDERS, FrameState, GRANDMA_FPS, GRANDMA_FRAMES, LIGHTING, PAYOFF_FRAME,
  PARTICLE_LAYERS, SIGN_SPECS, SetId, SignSpec, Who, fkPoints, glyphEm,
  isBlinking, particleAlpha, particlePos, poseAt,
} from './cerpungGrandmaData';
import {clamp01, lerp, mulberry32} from '../lib/rng';

export {GRANDMA_FPS, GRANDMA_FRAMES};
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
  leo: {skin: '#f8c69c', skinShade: '#efa97e', hair: '#5a3620', top: ['#2fb9d8', '#177e9c'],
    sleeve: '#1d93b4', pants: '#33406e', shoe: '#c93b4a', shoeTrim: '#d8dee8', seed: 4101},
  mochi: {skin: '#f3e3c2', skinShade: '#d8b98a', hair: '#8a5a3a', top: ['#e8a04d', '#c97a2e'],
    sleeve: '#e8a04d', pants: '#c97a2e', shoe: '#f3e3c2', shoeTrim: '#ff8ae2', seed: 4202},
  rose: {skin: '#e8b088', skinShade: '#cf9168', hair: '#e8edf4', top: ['#d96a8a', '#b04a6e'],
    sleeve: '#c95a7e', pants: '#6e4a7a', shoe: '#4a2a3a', shoeTrim: '#ffd968', seed: 4303},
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
    s.who === 'mochi' ? '#ff8ae2' : '#f0e0c2', 62);               // cuff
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
  const legW = s.who === 'rose' ? 56 : 50;
  capsule(c, hipL.x, hipL.y, kL.x, kL.y, spec.pants, legW);
  capsule(c, kL.x, kL.y, fL.x, fL.y - 14, spec.pants, legW - 6);
  capsule(c, hipR.x, hipR.y, kR.x, kR.y, spec.pants, legW);
  capsule(c, kR.x, kR.y, fR.x, fR.y - 14, spec.pants, legW - 6);
  if (s.who === 'leo') { // bandage on the knee that fell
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
  const blink = isBlinking(frame, s.who === 'leo' ? 31 : s.who === 'mochi' ? 57 : 83)
    && face.eyes !== 'happy' && face.eyes !== 'closed';
  const eyes = blink ? 'closed' : face.eyes;
  const t = s.turn, pip = s.who === 'mochi';
  // blush (emotion-following)
  if (face.blush > 0.03) {
    for (const sg of [-1, 1]) {
      c.beginPath(); c.arc(cx + sg * 88, cy + 52, 30, 0, Math.PI * 2);
      c.fillStyle = pip ? `rgba(255,79,216,${0.34 * face.blush})` : `rgba(244,120,120,${0.5 * face.blush})`;
      c.fill();
    }
  }
  if (s.who === 'leo') {
    c.fillStyle = '#c47a4a';
    for (const [x, y] of [[-72, 34], [-48, 42], [48, 42], [72, 34]] as const) {
      c.beginPath(); c.arc(cx + x + t * 10, cy + y, 4.5, 0, Math.PI * 2); c.fill();
    }
  }
  // eyes with pupil lead (eye-lead before head turns)
  for (const sg of [-1, 1]) {
    const far = Math.sign(t) === -sg && Math.abs(t) > 0.2;
    const x = cx + sg * 56 * (far ? 0.74 : 1) + t * 20;
    const r = (s.who === 'rose' ? 23 : s.who === 'mochi' ? 30 : 27) * (far ? 0.84 : 1);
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
    c.lineWidth = s.who === 'rose' ? 10 : 12;
    c.strokeStyle = pip ? '#9a7ae0' : CAST[s.who].hair; c.lineCap = 'round'; c.stroke();
  }
  if (s.who === 'rose') { // glasses
    for (const sg of [-1, 1]) {
      const x = cx + sg * 56 + t * 20;
      c.beginPath(); c.arc(x, cy, 42, 0, Math.PI * 2);
      c.lineWidth = 8; c.strokeStyle = '#7a2a4a'; c.stroke();
    }
    c.beginPath(); c.moveTo(cx - 16 + t * 20, cy - 8); c.lineTo(cx + 16 + t * 20, cy - 8);
    c.lineWidth = 8; c.strokeStyle = '#7a2a4a'; c.stroke();
  }
  // nose
  c.beginPath(); c.ellipse(cx + t * 26, cy + 42, s.who === 'rose' ? 15 : 12, 17, 0, 0, Math.PI * 2);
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
    c.fillStyle = '#a11f31'; c.font = '900 38px "Noto Sans", sans-serif';
    c.textAlign = 'center'; c.fillText('WI-FI', 0, -32);
    c.fillStyle = '#33406e'; c.font = '700 27px "Noto Sans", sans-serif';
    c.fillText('clues', 0, 6); c.fillText('all around', 0, 40);
    c.fillStyle = '#7a2a6e'; c.font = '900 28px "Noto Sans", sans-serif';
    c.fillText('— ROSE', 0, 74);
    c.restore();
  } else { // tablet: locked -> leo1962! fails -> Caps lock -> LEO1962! -> ONLINE (49.3s)
    c.save(); c.translate(w.x + 30, w.y + 30); c.rotate(-0.1 + Math.sin(frame * 0.11) * 0.02);
    rr(c, -92, -122, 184, 244, 20); fs(c, '#232c4e', 11);
    rr(c, -76, -104, 152, 196, 12); fs(c, frame >= PAYOFF_FRAME ? '#bfe8d8' : '#d8dee8', 6);
    const on = frame >= PAYOFF_FRAME;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.arc(0, 18, 26 + i * 24, Math.PI * 1.18, Math.PI * 1.82);
      c.lineWidth = 13; c.strokeStyle = on ? '#1d9a5a' : '#a8b4c4'; c.stroke();
    }
    circle(c, 0, 22, 11, on ? '#1d9a5a' : '#a8b4c4', 4);
    // password assembly on screen, synced to dialogue (real frames):
    // typing 1053-1149, failed 1160-1319, caps hint 1320-1372,
    // capital retype 1373-1478, online from PAYOFF_FRAME (49.3s)
    const pw = frame < 1053 ? '' : frame < 1373 ? 'leo1962!' : 'LEO1962!';
    const label = on ? 'ONLINE!' : frame < 1053 ? 'NO SIGNAL'
      : frame < 1160 ? 'TYPING...' : frame < 1320 ? 'FAILED?'
      : frame < 1373 ? 'CAPS LOCK!' : 'TYPING...';
    c.textAlign = 'center';
    if (pw) {
      c.fillStyle = '#232c4e'; c.font = '900 27px "Noto Sans", sans-serif';
      c.fillText(pw, 0, -66);
    } else {
      for (let i = 0; i < 4; i++) circle(c, -36 + i * 24, -62, 8, '#33406e', 3);
    }
    c.fillStyle = on ? '#14663c' : label === 'FAILED?' ? '#c01830' : '#7a2a4a';
    c.font = '900 30px "Noto Sans", sans-serif';
    c.fillText(label, 0, 76);
    c.restore();
    void handAng;
  }
  // grip hand over the prop handle
  drawHand(c, s.who, w, handAng, 'R', 0, 1);
}

/* Mochi the cat: sitting/walking card, tail wag + paw arms from the
 * same 3-segment FK (armL/armR = front paws), expr-driven face. */
function drawCat(c: CanvasRenderingContext2D, s: CharState, frame: number) {
  const t = s.turn, wag = Math.sin(frame * 0.32) * 26;
  const blink = isBlinking(frame, 57);
  // tail (behind body, wagging, tip curls)
  capsule(c, 560, 760, 660 + wag, 640, '#c97a2e', 52);
  capsule(c, 660 + wag, 640, 640 + wag * 1.4, 520, '#e8a04d', 44);
  circle(c, 640 + wag * 1.4, 512, 30, '#f3e3c2', 8);
  // haunches + body
  c.beginPath(); c.ellipse(420, 700, 196, 178, 0, 0, Math.PI * 2);
  fs(c, grad(c, 540, 880, '#f0b060', '#c97a2e'), 13);
  c.beginPath(); c.ellipse(420 + t * 16, 738, 118, 128, 0, 0, Math.PI * 2);
  fs(c, '#f7ead2', 9); // cream belly
  for (const dx of [-150, -108, 108, 150]) { // tabby stripes
    capsule(c, 420 + dx, 596, 420 + dx * 0.92, 664, '#a85f24', 20);
  }
  // hind paws
  for (const sg of [-1, 1]) {
    c.beginPath(); c.ellipse(420 + sg * 152, 866, 74, 40, 0, 0, Math.PI * 2);
    fs(c, '#f3e3c2', 10);
    for (const dx of [-26, 0, 26]) capsule(c, 420 + sg * 152 + dx, 842, 420 + sg * 152 + dx, 866, '#c97a2e', 8);
  }
  // front paws from FK arms (elbow/wrist lag inherited)
  for (const side of ['L', 'R'] as const) {
    const a = side === 'L' ? s.armL : s.armR;
    const {e, w} = fkPoints(side, a);
    const sh = {x: side === 'L' ? 330 : 510, y: 640};
    capsule(c, sh.x, sh.y, e.x, e.y + 150, '#e8a04d', 58);
    capsule(c, e.x, e.y + 150, w.x, w.y + 190, '#f0b060', 50);
    c.beginPath(); c.ellipse(w.x, w.y + 202, 44, 34, 0, 0, Math.PI * 2);
    fs(c, '#f3e3c2', 9);
    circle(c, w.x, w.y + 210, 13, '#ff8ae2', 4); // pink paw pad
  }
  // collar + bell + tag engraved "!" (the ending clue, read 31.55s)
  rr(c, 318 + t * 14, 508, 204, 42, 21); fs(c, '#d92b6e', 9);
  circle(c, 420 + t * 14, 566, 24, '#ffd968', 8);
  circle(c, 478 + t * 14, 580, 44, '#fff3cf', 8);
  c.fillStyle = '#c01830'; c.font = '900 68px "Noto Sans", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('!', 478 + t * 14, 584); c.textBaseline = 'alphabetic';
  // head: big, ears, muzzle, whiskers
  const hx = 420 + t * 30, hy = 348;
  for (const sg of [-1, 1]) {
    c.beginPath();
    c.moveTo(hx + sg * 92, hy - 108); c.lineTo(hx + sg * 158, hy - 238);
    c.lineTo(hx + sg * 196, hy - 66); c.closePath(); fs(c, '#e8a04d', 12);
    c.beginPath();
    c.moveTo(hx + sg * 116, hy - 104); c.lineTo(hx + sg * 150, hy - 188);
    c.lineTo(hx + sg * 172, hy - 84); c.closePath(); fs(c, '#ffb8d8', 7);
  }
  const fg = c.createRadialGradient(hx + 52, hy - 62, 30, hx, hy, 190);
  fg.addColorStop(0, '#f5bc72'); fg.addColorStop(0.72, '#f0b060'); fg.addColorStop(1, '#d88f3e');
  circle(c, hx, hy, 162, fg as unknown as string, 13);
  for (const dx of [-56, 0, 56]) capsule(c, hx + dx, hy - 152, hx + dx * 0.9, hy - 104, '#a85f24', 18);
  c.beginPath(); c.ellipse(hx + t * 18, hy + 74, 86, 58, 0, 0, Math.PI * 2);
  fs(c, '#f7ead2', 8); // muzzle
  const face = FACES[s.expr];
  for (const sg of [-1, 1]) {
    const x = hx + sg * 64 + t * 16;
    if (blink || face.eyes === 'happy' || face.eyes === 'closed') {
      c.beginPath(); c.arc(x, hy - 6, 30, Math.PI * 1.1, Math.PI * 1.9);
      c.lineWidth = 11; c.strokeStyle = OUTLINE; c.lineCap = 'round'; c.stroke();
    } else {
      c.beginPath(); c.ellipse(x, hy - 16, 27, face.eyes === 'half' ? 17 : 34, 0, 0, Math.PI * 2);
      fs(c, '#2e7a4a', 8);
      c.beginPath(); c.ellipse(x + face.look * 8, hy - 16, 9, 24, 0, 0, Math.PI * 2);
      c.fillStyle = '#17142e'; c.fill();
      circle(c, x + 9, hy - 30, 7, '#ffffff', 0.1);
    }
    c.beginPath(); c.arc(hx + sg * 104, hy + 44, 26, 0, Math.PI * 2);
    c.fillStyle = `rgba(244,120,150,${0.45 * face.blush})`; c.fill();
    c.lineWidth = 6; c.strokeStyle = 'rgba(90,60,40,0.75)'; c.lineCap = 'round';
    for (const dy of [-16, 4, 24]) {
      c.beginPath(); c.moveTo(hx + sg * 78 + t * 18, hy + 62 + dy * 0.5);
      c.lineTo(hx + sg * 196, hy + 52 + dy); c.stroke();
    }
  }
  c.beginPath(); // nose + mouth (flap = meow)
  c.moveTo(hx - 18 + t * 18, hy + 52); c.lineTo(hx + 18 + t * 18, hy + 52);
  c.lineTo(hx + t * 18, hy + 74); c.closePath(); fs(c, '#e85d8a', 6);
  if (s.mouth > 0.15) {
    c.beginPath(); c.ellipse(hx + t * 18, hy + 100, 24, 12 + s.mouth * 22, 0, 0, Math.PI * 2);
    fs(c, '#8a2a44', 7);
  } else {
    c.beginPath(); c.arc(hx - 20 + t * 18, hy + 82, 21, Math.PI * 0.1, Math.PI * 0.85);
    c.lineWidth = 8; c.strokeStyle = '#8a4a3a'; c.stroke();
    c.beginPath(); c.arc(hx + 20 + t * 18, hy + 82, 21, Math.PI * 0.15, Math.PI * 0.9); c.stroke();
  }
}

function drawCharacter(c: CanvasRenderingContext2D, s: CharState, frame: number) {
  if (s.who === 'mochi') { drawCat(c, s, frame); return; }
  const spec = CAST[s.who], t = s.turn;
  const frontArm = (a: CharState['armL']) => a.elbow < -1.75; // crossed / hands-on-hips in front
  // L1 far arm (unless it crosses the torso)
  if (!frontArm(s.armR)) drawArmLayer(c, s, 'R', s.prop === 'none');
  if (!frontArm(s.armL) && s.armL.elbow < -1.6) drawArmLayer(c, s, 'L');
  // L2 legs
  drawLegs(c, s);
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
  if (s.who === 'leo') {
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
  } else {
    // rose cardigan: buttons, floral dots, cream apron with pocket
    const rng2 = mulberry32(spec.seed + 7);
    for (let i = 0; i < 22; i++) {
      c.beginPath(); c.arc(275 + rng2() * 290, 415 + drop + rng2() * 270, 6 + rng2() * 5, 0, Math.PI * 2);
      c.fillStyle = 'rgba(255,215,230,0.75)'; c.fill();
    }
    c.beginPath(); c.moveTo(420 + t * 14, 404 + drop); c.lineTo(420 + t * 14, 700);
    c.lineWidth = 9; c.strokeStyle = '#8a3350'; c.stroke();
    for (let i = 0; i < 4; i++) circle(c, 420 + t * 14, 452 + drop + i * 58, 11, '#ffd968', 5);
    rr(c, 330, 540 + drop, 180, 158, 20); fs(c, '#f3e9d2', 9); // apron
    rr(c, 376, 616 + drop, 88, 56, 12); fs(c, '#e8d9b8', 7); // apron pocket
    circle(c, 420, 578 + drop, 20, '#d96a8a', 6); // rose brooch on apron
  }
  // shoulder caps over pivots
  circle(c, 318 + t * 8, 446 + drop, 46, spec.sleeve, 10);
  circle(c, 522 + t * 8, 446 + drop, 46, spec.sleeve, 10);
  // neck wrap / collar
  if (s.who === 'leo') { rr(c, 326 + t * 12, 362 + drop, 188, 56, 27); fs(c, grad(c, 362, 418, '#37c8dc', '#1d93b4'), 11); }
  if (s.who === 'rose') { rr(c, 340 + t * 12, 368 + drop, 160, 44, 20); fs(c, '#177e8c', 10); }
  // L4 head (big: ~31% of card height)
  const hx = 420 + t * 26, hy = 238 + drop * 0.7;
  const headR = s.who === 'rose' ? 134 : 148;
  circle(c, hx - headR + 6, hy + 16, 27, spec.skin, 9); // ears
  circle(c, hx + headR - 6, hy + 16, 27, spec.skin, 9);
  if (s.who === 'rose') {
    const sway = Math.sin(frame * 0.24) * 5;
    circle(c, hx - headR + 4 + sway, hy + 62, 11, '#f3c848', 5);
    circle(c, hx + headR - 4 - sway, hy + 62, 11, '#f3c848', 5);
  }
  // spherical face shading: radial light upper-right (key light frontal)
  const fg = c.createRadialGradient(hx + 52, hy - 62, 30, hx, hy, headR + 30);
  fg.addColorStop(0, spec.skin); fg.addColorStop(0.72, spec.skin); fg.addColorStop(1, spec.skinShade);
  circle(c, hx, hy, headR, fg as unknown as string, 13);
  if (s.who === 'leo') {
    // messy spikes, sway with motion
    const sway = Math.sin(frame * 0.19) * 6 * (0.4 + s.runAmt);
    c.beginPath();
    c.moveTo(hx - headR + 4, hy - 6);
    const spikes: [number, number][] = [[-126, -104], [-92, -158], [-52, -112], [-18, -172], [22, -118], [56, -168], [96, -116], [headR - 4, -70]];
    for (const [dx, dy] of spikes) c.lineTo(hx + dx + sway, hy + dy);
    c.quadraticCurveTo(hx + 72, hy - 30, hx + 12, hy - 52);
    c.quadraticCurveTo(hx - 64, hy - 22, hx - headR + 4, hy - 6);
    c.closePath(); fs(c, spec.hair, 11);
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
  const key = ['grandma', s.who, s.expr, q(s.turn), q(s.armL.shoulder), q(s.armL.elbow), q(s.armL.wrist),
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
const RIM_AMT: Record<SetId, number> = {1: 0.55, 2: 0.5, 3: 0.8, 4: 0.84};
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
  const breath = 1 + 0.011 * Math.sin((frame * Math.PI * 2) / 84 + (s.who === 'leo' ? 0 : 2.1));
  const sy = s.squash * breath * (1 - s.flat * 0.12);
  const sx = (1 - (sy - 1) * 0.65) * (1 + s.flat * 0.1);
  const bobScale = 1 - clamp01(s.bob / 0.35) * 0.25;
  const shAng = Math.atan2(shadowDir[0], shadowDir[2]);
  const shadowLen = set === 4 ? 0.66 : set === 3 ? 0.5 : 0.42;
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
  's1-motes': {color: '#ffd98a', soft: 0.35, order: 8},
  's1-bokeh': {color: '#fff3cf', soft: 0.0, order: 9},
  's1-sparkle': {color: '#ffffff', soft: 0.05, add: true, order: 5},
  's2-dust': {color: '#ffca7a', soft: 0.1, add: true, order: 7},
  's2-motes': {color: '#fff3cf', soft: 0.2, order: 8},
  's2-bokeh': {color: '#ffab4a', soft: 0.0, order: 9},
  's2-sparkle': {color: '#ffd98a', soft: 0.05, add: true, order: 5},
  's3-dust': {color: '#ffca7a', soft: 0.1, add: true, order: 7},
  's3-motes': {color: '#ffb8d8', soft: 0.35, order: 8},
  's3-bokeh': {color: '#ffb066', soft: 0.0, order: 9},
  's3-sparkle': {color: '#ffe9a8', soft: 0.05, add: true, order: 5},
  's4-dust': {color: '#ffca7a', soft: 0.1, add: true, order: 7},
  's4-motes': {color: '#ffb066', soft: 0.35, order: 8},
  's4-bokeh': {color: '#ffb066', soft: 0.0, order: 9},
  's4-sparkle': {color: '#ffe9a8', soft: 0.05, add: true, order: 5},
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

/* ================= house sets ================= */
const rugTex = (name: string, base: string, ring: string) => canvasTex(name, 512, 512, (c) => {
  c.fillStyle = base; c.fillRect(0, 0, 512, 512);
  for (const [r, col] of [[228, ring], [188, base], [148, ring], [104, base]] as const) {
    c.beginPath(); c.arc(256, 256, r, 0, Math.PI * 2); c.fillStyle = col; c.fill();
  }
  const rng = mulberry32(9101);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(20,10,30,0.1)';
    c.fillRect(rng() * 512, rng() * 512, 4, 2.4);
  }
});
const photoTex = (id: string, skin: string, hair: string, top: string, bg: string) =>
  canvasTex(`photo|${id}`, 300, 380, (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, 300, 380);
    c.fillStyle = 'rgba(255,255,255,0.16)';
    c.beginPath(); c.arc(150, 150, 104, 0, Math.PI * 2); c.fill();
    capsule(c, 78, 330, 58, 252, top, 42); capsule(c, 222, 330, 242, 252, top, 42);
    rr(c, 82, 238, 136, 132, 36); fs(c, top, 9);
    circle(c, 150, 152, 72, skin, 9);
    c.beginPath(); c.arc(150, 132, 70, Math.PI, 0); c.closePath(); fs(c, hair, 8);
    circle(c, 124, 156, 7, '#20203c', 0.1); circle(c, 176, 156, 7, '#20203c', 0.1);
    c.beginPath(); c.arc(150, 178, 26, Math.PI * 0.15, Math.PI * 0.85);
    c.lineWidth = 7; c.strokeStyle = '#5b2430'; c.stroke();
    if (id === 'wedding') { // year plate: the 1962 clue, read 24.45s
      rr(c, 62, 308, 176, 56, 12); fs(c, '#f7f0dc', 7);
      c.fillStyle = '#7d1424'; c.font = '900 44px "Noto Sans", sans-serif';
      c.textAlign = 'center'; c.fillText('1962', 150, 352);
    }
    c.lineWidth = 16; c.strokeStyle = '#8a5a33'; c.strokeRect(8, 8, 284, 364);
  });
const RoomShell: React.FC<{wall: string; floor: string; frame: number; mist: string}> =
({wall, floor, frame, mist}) => {
  const wood = woodTex('#a87a52', '#5e3c22');
  const plaster = plasterTex();
  return (
    <group>
      <mesh position={[0, -0.02, 4.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 20]} />
        <meshStandardMaterial map={wood} color={floor} roughness={0.8} />
      </mesh>
      <mesh position={[0, 4.3, -3.5]} receiveShadow>
        <planeGeometry args={[30, 9.4]} />
        <meshStandardMaterial map={plaster} color={wall} roughness={0.95} />
      </mesh>
      <Box pos={[0, 0.22, -3.42]} size={[30, 0.44, 0.14]} color="#f3e9d2" />
      <Box pos={[0, 6.35, -3.42]} size={[30, 0.3, 0.14]} color="#f3e9d2" />
      <Mist frame={frame} color={mist} y={0.7} opacity={0.07} />
    </group>
  );
};
const WindowUnit: React.FC<{pos: [number, number, number]; frame: number; warm: string}> =
({pos, frame, warm}) => (
  <group position={pos}>
    <Box pos={[0, 0, -0.06]} size={[2.7, 3.5, 0.14]} color="#f3e9d2" />
    <mesh position={[0, 0, 0.02]}><planeGeometry args={[2.34, 3.14]} />
      <meshBasicMaterial color={warm} /></mesh>
    <mesh position={[0, 0, 0.05]}><planeGeometry args={[0.09, 3.14]} />
      <meshBasicMaterial color="#f3e9d2" /></mesh>
    <mesh position={[0, 0, 0.05]}><planeGeometry args={[2.34, 0.09]} />
      <meshBasicMaterial color="#f3e9d2" /></mesh>
    <Halo position={[0, 0, 0.35]} scale={4.2} color={warm} opacity={0.18} />
  </group>
);
const LampUnit: React.FC<{pos: [number, number, number]; frame: number; color?: string}> =
({pos, frame, color = '#ffb066'}) => {
  const flicker = 0.94 + 0.06 * Math.sin(frame * 0.7) * Math.sin(frame * 0.31 + 1);
  return (
    <group position={pos}>
      <mesh position={[0, 0.85, 0]}><cylinderGeometry args={[0.05, 0.07, 1.7, 8]} />
        <meshStandardMaterial color="#4a3a52" roughness={0.6} metalness={0.4} /></mesh>
      <mesh position={[0, 0.04, 0]}><cylinderGeometry args={[0.34, 0.4, 0.09, 16]} />
        <meshStandardMaterial color="#4a3a52" roughness={0.6} /></mesh>
      <mesh position={[0, 1.95, 0]}><coneGeometry args={[0.62, 0.78, 18, 1, true]} />
        <meshStandardMaterial color="#f3c848" roughness={0.9} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 1.82, 0]}><sphereGeometry args={[0.19, 14, 10]} />
        <meshBasicMaterial color="#ffd98a" /></mesh>
      <Halo position={[0, 1.85, 0.3]} scale={2.5 * flicker} color={color} opacity={0.5} />
      <Shaft pos={[0, 1.0, 0]} r={1.7} h={3.4} color={color} opacity={0.1} />
    </group>
  );
};
const PlantUnit: React.FC<{pos: [number, number, number]; frame: number}> = ({pos, frame}) => (
  <group position={pos}>
    <mesh position={[0, 0.34, 0]} castShadow><cylinderGeometry args={[0.42, 0.32, 0.68, 14]} />
      <meshStandardMaterial color="#b85a44" roughness={0.95} /></mesh>
    {[0, 1, 2, 3, 4].map((i) => (
      <mesh key={i} position={[Math.cos(i * 1.26) * 0.34, 1.05 + (i % 2) * 0.34, Math.sin(i * 1.26) * 0.2]}
        rotation={[Math.sin(frame * 0.05 + i) * 0.05, 0, Math.cos(i * 1.26) * 0.5]}
        scale={[0.55, 0.9, 0.55]} castShadow>
        <sphereGeometry args={[0.62, 12, 9]} />
        <meshStandardMaterial color={i % 2 ? '#3f9e5a' : '#5da854'} roughness={1} flatShading />
      </mesh>
    ))}
  </group>
);
const RouterShelf: React.FC<{frame: number; state: FrameState; payoff: boolean}> =
({frame, state, payoff}) => {
  const on = payoff && frame >= PAYOFF_FRAME; // green at 49.3s, red blink before
  const sticker = canvasTex('router-sticker', 512, 176, (c) => {
    c.fillStyle = '#f7f0dc'; c.fillRect(0, 0, 512, 176);
    c.lineWidth = 10; c.strokeStyle = '#a11f31'; c.strokeRect(8, 8, 496, 160);
    c.fillStyle = '#a11f31'; c.textAlign = 'center';
    c.font = '900 62px "Noto Sans", sans-serif'; c.fillText('Caps lock,', 256, 74);
    c.fillStyle = '#33406e'; c.fillText('Grandma!', 256, 146);
  });
  const led = on ? '#2fe07a' : (Math.floor(frame / 14) % 2 ? '#ff4040' : '#7a1a1a');
  return (
    <group position={[3.9, 0, -2.9]}>
      <Box pos={[0, 2.62, 0]} size={[2.0, 0.14, 0.72]} color="#8a5a33" />
      <Box pos={[-0.8, 2.38, 0]} size={[0.14, 0.42, 0.5]} color="#6e4525" />
      <Box pos={[0.8, 2.38, 0]} size={[0.14, 0.42, 0.5]} color="#6e4525" />
      <Box pos={[0, 2.86, 0]} size={[1.25, 0.34, 0.62]} color="#232c4e" rough={0.55} />
      {[-0.42, 0, 0.42].map((x, i) => (
        <mesh key={i} position={[x, 3.42, -0.12]} rotation={[0, 0, (i - 1) * 0.22]}>
          <cylinderGeometry args={[0.035, 0.05, 0.85, 8]} />
          <meshStandardMaterial color="#17142e" roughness={0.6} />
        </mesh>
      ))}
      {[-0.4, -0.14, 0.12, 0.38].map((x, i) => (
        <mesh key={i} position={[x, 2.86, 0.33]}><circleGeometry args={[0.055, 12]} />
          <meshBasicMaterial color={i === 0 ? led : on ? '#2fe07a' : '#3a4258'} /></mesh>
      ))}
      <Halo position={[0, 3.1, 0.45]} scale={1.6 + state.fx.routerGlow * 2.4}
        color={on ? '#2fe07a' : '#ff8a5c'} opacity={0.22 + state.fx.routerGlow * 0.4} />
      {payoff && (
        <mesh position={[0, 2.12, 0.42]} rotation={[0, 0, -0.04]} renderOrder={3}>
          <planeGeometry args={[1.62, 0.56]} />
          <meshBasicMaterial map={sticker} transparent />
        </mesh>
      )}
      {on && [0, 1, 2].map((i) => {
        const age = ((frame - PAYOFF_FRAME + i * 22) % 66) / 66;
        return (
          <mesh key={i} position={[0, 3.3, 0.5]} renderOrder={6}>
            <ringGeometry args={[0.35 + age * 1.9, 0.42 + age * 1.9, 36, 1, Math.PI * 0.18, Math.PI * 0.64]} />
            <meshBasicMaterial color="#2fe07a" transparent opacity={0.55 * (1 - age)}
              depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
};

/* SET 1+4: living room (afternoon -> golden-hour payoff) */
const LivingRoom: React.FC<{frame: number; state: FrameState; payoff: boolean}> =
({frame, state, payoff}) => {
  const rug = rugTex(payoff ? 'rug4' : 'rug1', '#8a3a5e', '#d96a8a');
  const wood = woodTex('#96765a', '#4a3018');
  const question = canvasTex('question', 200, 200, (c) => {
    c.font = '900 160px "Noto Sans", sans-serif'; c.textAlign = 'center';
    c.lineWidth = 22; c.strokeStyle = OUTLINE; c.strokeText('?', 100, 158);
    c.fillStyle = '#ffd968'; c.fillText('?', 100, 158);
  });
  const heart = canvasTex('heart', 200, 200, (c) => {
    c.beginPath();
    c.moveTo(100, 168);
    c.bezierCurveTo(16, 104, 28, 30, 72, 30);
    c.bezierCurveTo(92, 30, 100, 44, 100, 56);
    c.bezierCurveTo(100, 44, 108, 30, 128, 30);
    c.bezierCurveTo(172, 30, 184, 104, 100, 168);
    c.closePath(); fs(c, '#ff5a8a', 11);
  });
  return (
    <group>
      <RoomShell wall={payoff ? '#e8d0b8' : '#e8dcc8'} floor="#dcbc90" frame={frame} mist="#f7d9b8" />
      <mesh position={[0.2, 0.025, 0.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[3.1, 36]} /><meshStandardMaterial map={rug} roughness={1} />
      </mesh>
      <WindowUnit pos={[-3.85, 3.5, -3.42]} frame={frame} warm={payoff ? '#ffb066' : '#ffe9b0'} />
      <Shaft pos={[-3.4, 3.2, -1.6]} r={2.4} h={7.5} color={payoff ? '#ff9a5c' : '#ffe9a8'}
        opacity={0.1} tilt={-0.45} />
      {/* sofa + cushions (Mochi's throne) */}
      <group position={[-0.7, 0, -1.7]}>
        <Box pos={[0, 0.55, 0]} size={[3.6, 0.75, 1.35]} color="#7a4a8a" />
        <Box pos={[0, 1.28, -0.48]} size={[3.6, 1.15, 0.42]} color="#8a5a9a" />
        {[-1.72, 1.72].map((x) => <Box key={x} pos={[x, 0.95, 0]} size={[0.42, 1.25, 1.35]} color="#6e3f7e" />)}
        {[-1.05, 0, 1.05].map((x, i) => (
          <Box key={x} pos={[x, 0.98, -0.3]} size={[0.92, 0.62, 0.3]}
            color={['#d96a8a', '#f3c848', '#2fb9d8'][i]} rotY={(i - 1) * 0.1} />
        ))}
      </group>
      {/* Rose armchair + side table with tea */}
      <group position={[2.15, 0, -1.15]}>
        <Box pos={[0, 0.5, 0]} size={[1.55, 0.7, 1.25]} color="#b04a6e" />
        <Box pos={[0, 1.35, -0.45]} size={[1.55, 1.5, 0.4]} color="#c95a7e" />
        {[-0.78, 0.78].map((x) => <Box key={x} pos={[x, 0.92, 0]} size={[0.36, 1.1, 1.25]} color="#9a3f60" />)}
      </group>
      <group position={[3.35, 0, -0.5]}>
        <mesh position={[0, 0.78, 0]} castShadow><cylinderGeometry args={[0.55, 0.55, 0.09, 18]} />
          <meshStandardMaterial map={wood} roughness={0.8} /></mesh>
        <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.07, 0.09, 0.78, 10]} />
          <meshStandardMaterial color="#6e4525" roughness={0.8} /></mesh>
        <mesh position={[0.12, 0.92, 0]}><cylinderGeometry args={[0.17, 0.13, 0.2, 14]} />
          <meshStandardMaterial color="#ffffff" roughness={0.5} /></mesh>
        <Halo position={[0.12, 1.3 + Math.sin(frame * 0.14) * 0.08, 0.15]} scale={0.55}
          color="#ffffff" opacity={0.3} />
      </group>
      {/* coffee table + books + remote */}
      <group position={[-0.6, 0, 0.65]}>
        <Box pos={[0, 0.52, 0]} size={[2.2, 0.14, 1.0]} color="#ffffff" map={wood} />
        {[[-0.95, -0.38], [0.95, -0.38], [-0.95, 0.38], [0.95, 0.38]].map(([x, z], i) => (
          <Box key={i} pos={[x, 0.26, z]} size={[0.12, 0.52, 0.12]} color="#6e4525" />
        ))}
        <Box pos={[-0.55, 0.66, 0]} size={[0.72, 0.14, 0.52]} color="#274a7a" rotY={0.18} />
        <Box pos={[-0.5, 0.79, 0]} size={[0.62, 0.12, 0.46]} color="#a11f31" rotY={-0.1} />
        <Box pos={[0.62, 0.63, 0.1]} size={[0.2, 0.07, 0.55]} color="#232c4e" rotY={0.4} />
      </group>
      {/* bookshelf left, cat tree right, plant, lamp */}
      <group position={[-6.3, 0, -2.7]}>
        <Box pos={[0, 2.3, 0]} size={[1.9, 4.6, 0.55]} color="#7a5233" />
        {[1.0, 2.1, 3.2, 4.15].map((y) => <Box key={y} pos={[0, y, 0.3]} size={[1.7, 0.1, 0.5]} color="#96765a" />)}
        {Array.from({length: 26}, (_, i) => (
          <Box key={i} pos={[-0.72 + (i % 7) * 0.24, 1.42 + Math.floor(i / 7) * 1.08, 0.34]}
            size={[0.17, 0.72 + (i % 3) * 0.1, 0.36]}
            color={['#a11f31', '#274a7a', '#2e7a6e', '#d9b84a', '#7a2a6e'][i % 5]} />
        ))}
      </group>
      <group position={[6.1, 0, -2.2]}>
        <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.16, 0.2, 2.2, 10]} />
          <meshStandardMaterial color="#c9a878" roughness={1} /></mesh>
        {[0.75, 1.65, 2.35].map((y, i) => (
          <mesh key={y} position={[(i - 1) * 0.3, y, 0]} castShadow>
            <cylinderGeometry args={[0.62, 0.62, 0.16, 16]} />
            <meshStandardMaterial color="#d96a8a" roughness={1} /></mesh>
        ))}
        <mesh position={[0.45, 1.95, 0.3]} rotation={[0, 0, Math.sin(frame * 0.16) * 0.4]}>
          <sphereGeometry args={[0.16, 12, 9]} /><meshStandardMaterial color="#2fb9d8" roughness={0.9} /></mesh>
      </group>
      <PlantUnit pos={[-5.6, 0, -0.6]} frame={frame} />
      <LampUnit pos={[5.2, 0, -1.4]} frame={frame} />
      <RouterShelf frame={frame} state={state} payoff={payoff} />
      {/* wall: signs + family photos */}
      {payoff && frame >= PAYOFF_FRAME ? (
        <group>
          <Sign pos={[-0.9, 4.9, -3.4]} size={[2.7, 1.15]} spec={signSpec('connected')} />
          <Sign pos={[1.85, 4.75, -3.4]} size={[1.9, 1.1]} spec={signSpec('router-sign')} />
          <Sign pos={[-3.15, 1.35, -3.4]} size={[2.0, 1.1]} spec={signSpec('friday')} />
        </group>
      ) : payoff ? (
        <group>
          <Sign pos={[-0.9, 4.9, -3.4]} size={[1.9, 1.5]} spec={signSpec('home')} />
          <Sign pos={[1.85, 4.75, -3.4]} size={[1.9, 1.1]} spec={signSpec('router-sign')} />
          <Sign pos={[-3.15, 1.35, -3.4]} size={[1.7, 1.0]} spec={signSpec('tea')} />
        </group>
      ) : (
        <group>
          <Sign pos={[-0.9, 4.9, -3.4]} size={[1.9, 1.5]} spec={signSpec('home')} />
          <Sign pos={[1.7, 4.8, -3.4]} size={[1.9, 1.1]} spec={signSpec('wifi-q')} />
          <Sign pos={[-3.15, 1.35, -3.4]} size={[1.7, 1.0]} spec={signSpec('tea')} />
        </group>
      )}
      {[[-2.9, 3.4], [0.35, 3.55]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, -3.4]} renderOrder={3}>
          <planeGeometry args={[0.95, 1.2]} />
          <meshBasicMaterial map={photoTex(i ? 'leo' : 'rose-young',
            i ? '#f8c69c' : '#e8b088', i ? '#5a3620' : '#3a2418',
            i ? '#2fb9d8' : '#d96a8a', i ? '#bfe6ff' : '#f7d9b8')} transparent />
        </mesh>
      ))}
      {!payoff && state.fx.questionPop > 0.02 && (
        <sprite position={[-2.6, 3.3 + Math.sin(frame * 0.3) * 0.08, 0.6]}
          scale={[0.85 * state.fx.questionPop, 0.85 * state.fx.questionPop, 1]} renderOrder={8}>
          <spriteMaterial map={question} transparent opacity={state.fx.questionPop} depthWrite={false} />
        </sprite>
      )}
      {payoff && state.fx.heartPop > 0.02 && [0, 1, 2].map((i) => (
        <sprite key={i} position={[-1.4 + i * 1.5, 3.6 + Math.sin(frame * 0.18 + i * 2) * 0.22, 0.4]}
          scale={[0.72 * state.fx.heartPop, 0.72 * state.fx.heartPop, 1]} renderOrder={8}>
          <spriteMaterial map={heart} transparent opacity={state.fx.heartPop} depthWrite={false} />
        </sprite>
      ))}
      {FG_OCCLUDERS.filter((o) => o.set === (payoff ? 4 : 1) && !o.name.startsWith('ceiling')).map((o) => (
        <mesh key={o.name} position={o.pos} receiveShadow>
          <boxGeometry args={o.size} />
          <meshStandardMaterial color="#8a5a6e" roughness={0.92} />
        </mesh>
      ))}
    </group>
  );
};

/* SET 2: kitchen + fridge notes */
const Kitchen: React.FC<{frame: number; state: FrameState}> = ({frame, state}) => {
  const wood = woodTex('#a87a52', '#5e3c22');
  const tile = brickTex('kitchen-tile', '#cfe8f2', '#f4fafc', 6202, [9, 3]);
  const noteTex = (id: string, lines: string[], col: string) => canvasTex(`fridge|${id}`, 220, 260, (c) => {
    c.fillStyle = '#f7f0dc'; c.fillRect(0, 0, 220, 260);
    c.lineWidth = 7; c.strokeStyle = col; c.strokeRect(7, 7, 206, 246);
    c.fillStyle = '#33406e'; c.textAlign = 'center';
    lines.forEach((l, i) => {
      c.font = `${i === 0 ? 900 : 700} ${i === 0 ? 40 : 32}px "Noto Sans", sans-serif`;
      c.fillText(l, 110, 66 + i * 52);
    });
  });
  return (
    <group>
      <RoomShell wall="#dfe8dc" floor="#e2d2ae" frame={frame} mist="#e8f2e8" />
      <mesh position={[0, 3.1, -3.44]} receiveShadow>
        <planeGeometry args={[17, 2.6]} /><meshStandardMaterial map={tile} roughness={0.55} />
      </mesh>
      <WindowUnit pos={[-4.0, 3.9, -3.42]} frame={frame} warm="#ffe9c8" />
      {/* cabinets + counter run */}
      <group position={[0.4, 0, -2.85]}>
        <Box pos={[0, 0.62, 0]} size={[8.6, 1.24, 1.05]} color="#2e7a6e" />
        <Box pos={[0, 1.3, 0]} size={[8.8, 0.13, 1.18]} color="#f3e9d2" />
        {[-3.2, -1.6, 0, 1.6, 3.2].map((x) => (
          <group key={x}>
            <Box pos={[x, 0.62, 0.54]} size={[1.34, 1.0, 0.05]} color="#35907e" />
            <mesh position={[x + 0.48, 0.95, 0.6]}><sphereGeometry args={[0.06, 10, 8]} />
              <meshStandardMaterial color="#ffd968" metalness={0.6} roughness={0.35} /></mesh>
          </group>
        ))}
        {[-2.6, -0.4, 1.8].map((x) => (
          <group key={x} position={[x, 5.3, 0]}>
            <mesh receiveShadow><boxGeometry args={[1.7, 1.25, 0.65]} />
              <meshStandardMaterial color="#4aa88e" roughness={0.9} /></mesh>
            <mesh position={[0, 0, 0.35]} receiveShadow><boxGeometry args={[1.48, 1.05, 0.05]} />
              <meshStandardMaterial color="#3d9680" roughness={0.9} /></mesh>
          </group>
        ))}
      </group>
      {/* stove + kettle steam, sink */}
      <group position={[-1.9, 0, -2.8]}>
        <Box pos={[0, 1.42, 0]} size={[1.5, 0.1, 0.95]} color="#232c4e" />
        {[-0.36, 0.36].map((x) => (
          <mesh key={x} position={[x, 1.49, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.27, 20]} /><meshBasicMaterial color="#17142e" /></mesh>
        ))}
        <mesh position={[0.36, 1.72, 0]} castShadow><cylinderGeometry args={[0.3, 0.36, 0.5, 16]} />
          <meshStandardMaterial color="#c93b4a" roughness={0.45} metalness={0.3} /></mesh>
        <Halo position={[0.36, 2.35 + Math.sin(frame * 0.2) * 0.1, 0.2]} scale={0.8}
          color="#ffffff" opacity={0.38} />
      </group>
      <group position={[1.6, 0, -2.8]}>
        <Box pos={[0, 1.34, 0]} size={[1.5, 0.14, 0.9]} color="#aeb8c8" rough={0.4} />
        <mesh position={[0, 1.85, -0.3]} rotation={[0.5, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.8, 8]} />
          <meshStandardMaterial color="#cfd6e2" metalness={0.7} roughness={0.3} /></mesh>
      </group>
      {/* fridge with notes + magnets (the search target) */}
      <group position={[4.6, 0, -2.6]}>
        <Box pos={[0, 2.35, 0]} size={[2.0, 4.7, 1.25]} color="#e8f0f4" rough={0.42} />
        <Box pos={[0, 3.62, 0.64]} size={[1.86, 0.06, 0.04]} color="#aeb8c8" />
        <mesh position={[-0.82, 3.0, 0.68]}><cylinderGeometry args={[0.045, 0.045, 1.1, 8]} />
          <meshStandardMaterial color="#8a96a8" metalness={0.6} roughness={0.35} /></mesh>
        <Halo position={[0, 2.6, 0.9]} scale={3.2} color="#bfe6ff"
          opacity={0.1 + state.fx.fridgeGlow * 0.3} />
        {([
          ['list', ['MILK', 'eggs', 'cookies'], '#a11f31', -0.48, 4.05, 0.06],
          ['recipe', ['First,', 'my favorite', 'grandson'], '#7a2a6e', 0.45, 4.12, -0.08],
          ['call', ['CALL', 'plumber', 'Tue'], '#274a7a', -0.42, 3.0, -0.05],
          ['love', ['ROSE', 'loves', 'tea'], '#2e7a6e', 0.48, 2.95, 0.09],
        ] as const).map(([id, lines, col, x, y, rot]) => (
          <mesh key={id} position={[x, y, 0.66]} rotation={[0, 0, rot]} renderOrder={3}>
            <planeGeometry args={[0.78, 0.92]} />
            <meshBasicMaterial map={noteTex(id, [...lines], col)} transparent />
          </mesh>
        ))}
        {[[-0.8, 4.5], [0.1, 4.62], [0.82, 3.55], [-0.05, 2.45]].map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0.68]}><circleGeometry args={[0.09, 14]} />
            <meshBasicMaterial color={['#ff5a8a', '#ffd968', '#2fb9d8', '#3fae6a'][i]} /></mesh>
        ))}
      </group>
      {/* cookie jar + fruit bowl on counter */}
      <group position={[2.9, 1.37, -2.75]}>
        <mesh position={[0, 0.42, 0]} castShadow><cylinderGeometry args={[0.42, 0.46, 0.84, 18]} />
          <meshStandardMaterial color="#f7d9b8" roughness={0.35} transparent opacity={0.82} /></mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[Math.cos(i * 1.7) * 0.18, 0.24 + i * 0.17, Math.sin(i * 1.7) * 0.18]}
            rotation={[Math.PI / 2.4, 0, i]}>
            <cylinderGeometry args={[0.24, 0.24, 0.09, 16]} />
            <meshStandardMaterial color="#c98a4d" roughness={0.95} /></mesh>
        ))}
        <mesh position={[0, 0.92, 0]}><sphereGeometry args={[0.3, 16, 10]} />
          <meshStandardMaterial color="#a11f31" roughness={0.5} /></mesh>
      </group>
      <group position={[-3.6, 1.37, -2.7]}>
        <mesh castShadow><cylinderGeometry args={[0.62, 0.34, 0.3, 18]} />
          <meshStandardMaterial color="#7a2a6e" roughness={0.7} /></mesh>
        {[[-0.3, '#e85d16'], [0.05, '#d92b2b'], [0.36, '#f3c848'], [-0.05, '#3fae6a']].map(([x, col], i) => (
          <mesh key={i} position={[x as number, 0.34 + (i % 2) * 0.16, (i - 1.5) * 0.14]} castShadow>
            <sphereGeometry args={[0.24, 14, 11]} />
            <meshStandardMaterial color={col as string} roughness={0.65} /></mesh>
        ))}
      </group>
      {/* hanging pans + pendant lamps */}
      {[-0.6, 0.7, 2.0].map((x, i) => (
        <group key={x} position={[x, 0, -2.5]}>
          <mesh position={[0, 6.0, 0]}><cylinderGeometry args={[0.025, 0.025, 1.1, 6]} />
            <meshStandardMaterial color="#17142e" /></mesh>
          <mesh position={[0, 5.35, 0]} rotation={[Math.PI / 2, 0, Math.sin(frame * 0.07 + i) * 0.05]}>
            <cylinderGeometry args={[0.42, 0.42, 0.09, 20]} />
            <meshStandardMaterial color="#4a5a7a" metalness={0.65} roughness={0.35} /></mesh>
        </group>
      ))}
      {[-3.4, 0.6].map((x) => (
        <group key={x} position={[x, 0, -0.9]}>
          <mesh position={[0, 6.1, 0]}><cylinderGeometry args={[0.03, 0.03, 1.2, 6]} />
            <meshStandardMaterial color="#17142e" /></mesh>
          <mesh position={[0, 5.42, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.55, 0.5, 18, 1, true]} />
            <meshStandardMaterial color="#2e7a6e" roughness={0.6} side={THREE.DoubleSide} /></mesh>
          <Halo position={[0, 5.25, 0.25]} scale={2.0} color="#ffd98a" opacity={0.45} />
          <Shaft pos={[0, 3.2, 0]} r={1.8} h={4.2} color="#ffd98a" opacity={0.09} />
        </group>
      ))}
      {/* table + chairs foreground-left */}
      <group position={[-5.3, 0, 0.1]}>
        <mesh position={[0, 1.02, 0]} castShadow receiveShadow><cylinderGeometry args={[1.25, 1.25, 0.12, 24]} />
          <meshStandardMaterial map={wood} roughness={0.8} /></mesh>
        <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.11, 0.16, 1.0, 10]} />
          <meshStandardMaterial color="#6e4525" roughness={0.85} /></mesh>
        {[[-1.55, 0.3], [1.5, -0.4]].map(([x, z], i) => (
          <group key={i} position={[x, 0, z]} rotation={[0, i ? -0.5 : 0.5, 0]}>
            <Box pos={[0, 0.62, 0]} size={[0.78, 0.12, 0.78]} color="#d96a8a" />
            <Box pos={[0, 1.25, -0.34]} size={[0.78, 1.15, 0.12]} color="#c95a7e" />
          </group>
        ))}
        <mesh position={[0.3, 1.2, 0.2]}><cylinderGeometry args={[0.16, 0.12, 0.22, 14]} />
          <meshStandardMaterial color="#ffffff" roughness={0.5} /></mesh>
      </group>
      <Sign pos={[-1.6, 5.95, -3.4]} size={[2.6, 1.1]} spec={signSpec('fridge')} />
      <Sign pos={[6.6, 4.6, -3.4]} size={[1.9, 1.0]} spec={signSpec('cookies')} />
      <Sign pos={[6.6, 3.25, -3.4]} size={[1.5, 1.1]} spec={signSpec('milk')} />
      <PlantUnit pos={[-6.6, 0, -1.8]} frame={frame} />
      {FG_OCCLUDERS.filter((o) => o.set === 2 && !o.name.startsWith('ceiling')).map((o) => (
        <mesh key={o.name} position={o.pos} receiveShadow>
          <boxGeometry args={o.size} />
          <meshStandardMaterial color="#8a5a6e" roughness={0.92} />
        </mesh>
      ))}
    </group>
  );
};

/* SET 3: photo hallway + Mochi */
const Hallway: React.FC<{frame: number; state: FrameState}> = ({frame, state}) => {
  const rug = rugTex('rug-hall', '#5e3a7a', '#9a6ad8');
  const photos: [string, string, string, string, string, number, number, number][] = [
    ['young-rose', '#e8b088', '#3a2418', '#d96a8a', '#f7d9b8', -3.9, 3.9, 1.25],
    ['wedding', '#d99a68', '#20203c', '#274a7a', '#bfe6ff', -1.9, 4.25, 1.0],
    ['leo-baby', '#f8c69c', '#5a3620', '#2fb9d8', '#d8f4e8', -0.2, 3.75, 1.15],
    ['mochi-kitten', '#f3e3c2', '#8a5a3a', '#e8a04d', '#ffe3f0', 1.55, 4.2, 1.0],
    ['garden', '#e8b088', '#e8edf4', '#3fae6a', '#e8f7d8', 3.3, 3.85, 1.2],
    ['beach', '#d99a68', '#5a3620', '#e85d16', '#fff3cf', 5.0, 4.25, 0.95],
  ];
  return (
    <group>
      <RoomShell wall="#e4d4e4" floor="#c8a888" frame={frame} mist="#e8d9f0" />
      <mesh position={[0.4, 0.025, 0.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[13.5, 2.6]} /><meshStandardMaterial map={rug} roughness={1} />
      </mesh>
      {photos.map(([id, skin, hair, top, bg, x, y, sc], i) => (
        <group key={id} position={[x, y, -3.42]}
          rotation={[0, 0, i === 2 ? Math.sin(frame * 0.05) * 0.03 + (frame > 750 ? 0.07 : 0) : (i % 2 ? 0.02 : -0.02)]}>
          <Box pos={[0, 0, -0.04]} size={[1.06 * sc, 1.34 * sc, 0.08]} color="#8a5a33" />
          <mesh position={[0, 0, 0.02]} renderOrder={3}>
            <planeGeometry args={[0.95 * sc, 1.2 * sc]} />
            <meshBasicMaterial map={photoTex(id, skin, hair, top, bg)} transparent />
          </mesh>
          {id === 'wedding' && (
            <Halo position={[0, 0, 0.3]} scale={2.2} color="#ffd98a"
              opacity={0.12 + state.fx.photoGlow * 0.35} />
          )}
        </group>
      ))}
      {/* sconces between photos */}
      {[-2.9, 0.7, 4.15].map((x, i) => (
        <group key={x} position={[x, 5.15, -3.3]}>
          <mesh><sphereGeometry args={[0.17, 14, 10]} /><meshBasicMaterial color="#ffd98a" /></mesh>
          <Halo position={[0, 0, 0.3]} scale={1.9} color="#ffab4a" opacity={0.5} />
          <Shaft pos={[0, -1.7, 0.25]} r={1.35} h={3.6} color="#ffb066" opacity={0.1} />
          void i;
        </group>
      ))}
      {/* grandfather clock, pendulum swings */}
      <group position={[-6.2, 0, -2.6]}>
        <Box pos={[0, 2.6, 0]} size={[1.15, 5.2, 0.62]} color="#6e4525" />
        <mesh position={[0, 4.45, 0.33]}><circleGeometry args={[0.42, 24]} />
          <meshBasicMaterial color="#f7f0dc" /></mesh>
        <mesh position={[0, 4.45, 0.36]} rotation={[0, 0, -0.8]}>
          <planeGeometry args={[0.05, 0.34]} /><meshBasicMaterial color="#17142e" /></mesh>
        <mesh position={[0.1, 4.52, 0.36]} rotation={[0, 0, 1.9]}>
          <planeGeometry args={[0.04, 0.26]} /><meshBasicMaterial color="#17142e" /></mesh>
        <group position={[0, 3.55, 0.3]} rotation={[0, 0, Math.sin(frame * 0.11) * 0.3]}>
          <mesh position={[0, -0.75, 0]}><cylinderGeometry args={[0.03, 0.03, 1.5, 8]} />
            <meshStandardMaterial color="#ffd968" metalness={0.7} roughness={0.3} /></mesh>
          <mesh position={[0, -1.55, 0]}><circleGeometry args={[0.21, 18]} />
            <meshStandardMaterial color="#f3c848" metalness={0.7} roughness={0.3} /></mesh>
        </group>
        <Box pos={[0, 2.35, 0.32]} size={[0.78, 2.5, 0.04]} color="#3a2818" />
      </group>
      {/* console table + vase + fallen note (clue) */}
      <group position={[2.6, 0, -2.75]}>
        <Box pos={[0, 1.08, 0]} size={[2.4, 0.13, 0.75]} color="#8a5a33" />
        {[[-1.05], [1.05]].map(([x], i) => <Box key={i} pos={[x, 0.54, 0]} size={[0.13, 1.08, 0.6]} color="#6e4525" />)}
        <mesh position={[-0.7, 1.48, 0]} castShadow><cylinderGeometry args={[0.2, 0.3, 0.68, 14]} />
          <meshStandardMaterial color="#2fb9d8" roughness={0.45} /></mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[-0.7 + (i - 1) * 0.22, 2.05 + (i % 2) * 0.18, 0]} castShadow>
            <sphereGeometry args={[0.19, 12, 9]} />
            <meshStandardMaterial color={['#ff5a8a', '#ffd968', '#ff8ae2'][i]} roughness={0.9} /></mesh>
        ))}
        <Box pos={[0.55, 1.22, 0.05]} size={[0.85, 0.14, 0.6]} color="#a11f31" rotY={0.24} />
      </group>
      <mesh position={[1.15, 0.045, -1.55]} rotation={[-Math.PI / 2 + 0.22, 0, -0.35]} renderOrder={3}>
        <planeGeometry args={[0.72, 0.9]} />
        <meshStandardMaterial roughness={0.92} map={canvasTex('hall-note', 320, 400, (c) => {
          c.fillStyle = '#d8d2c2'; c.fillRect(0, 0, 320, 400);
          c.lineWidth = 10; c.strokeStyle = OUTLINE; c.strokeRect(8, 8, 304, 384);
          c.textAlign = 'center'; c.fillStyle = '#7a2a6e';
          c.font = '900 62px "Noto Sans", sans-serif'; c.fillText('1962', 160, 120);
          c.fillStyle = '#33406e'; c.font = '700 42px "Noto Sans", sans-serif';
          c.fillText('the wedding', 160, 205); c.fillText('year', 160, 262);
          c.fillStyle = '#a11f31'; c.font = '900 46px "Noto Sans", sans-serif';
          c.fillText('— ROSE', 160, 344);
        })} />
      </mesh>
      {/* door at hallway end + cat flap */}
      <group position={[6.7, 0, -3.3]}>
        <Box pos={[0, 2.5, 0]} size={[1.9, 5.0, 0.22]} color="#7a4a8a" />
        <Box pos={[0, 3.7, 0.13]} size={[1.45, 1.9, 0.05]} color="#8a5a9a" />
        <Box pos={[0, 0.55, 0.14]} size={[0.85, 0.85, 0.06]} color="#5e3a6e" />
        <mesh position={[-0.72, 2.45, 0.2]}><sphereGeometry args={[0.1, 12, 9]} />
          <meshStandardMaterial color="#ffd968" metalness={0.7} roughness={0.3} /></mesh>
      </group>
      <Sign pos={[-0.9, 5.95, -3.4]} size={[2.2, 1.1]} spec={signSpec('family')} />
      <Sign pos={[3.9, 5.85, -3.4]} size={[1.9, 1.05]} spec={signSpec('mochi-sign')} />
      <Sign pos={[-5.1, 5.85, -3.4]} size={[1.9, 1.05]} spec={signSpec('est')} />
      <PlantUnit pos={[5.9, 0, -1.2]} frame={frame} />
      <LampUnit pos={[-5.3, 0, -0.9]} frame={frame} color="#ff9a8a" />
      {FG_OCCLUDERS.filter((o) => o.set === 3 && !o.name.startsWith('ceiling')).map((o) => (
        <mesh key={o.name} position={o.pos} receiveShadow>
          <boxGeometry args={o.size} />
          <meshStandardMaterial color="#8a5a6e" roughness={0.92} />
        </mesh>
      ))}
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
  const env = set === 1 ? {bg: '#3a2a3d', fog: '#4a3448', near: 20, far: 62}
    : set === 2 ? {bg: '#24382e', fog: '#2e4638', near: 20, far: 62}
      : set === 3 ? {bg: '#322244', fog: '#3d2a52', near: 18, far: 58}
        : {bg: '#3d2436', fog: '#4c2e42', near: 20, far: 62};
  scene.background = new THREE.Color(env.bg);
  scene.fog = new THREE.Fog(env.fog, env.near, env.far);
  gl.toneMapping = THREE.ACESFilmicToneMapping; // ACES, never Neutral
  gl.toneMappingExposure = LIGHTING[set].exposure;
  return null;
};
const CAPTION_COLOR: Record<Who, string> = {leo: '#7ae6f7', mochi: '#ff8ae2', rose: '#ffb8d8'};

export const CerpungGrandma: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const state = poseAt(frame);
  const set = state.set;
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
        <hemisphereLight args={[set === 2 ? '#e8f7e8' : '#ffe3c8',
          set === 3 ? '#33284a' : '#4a3448', LIGHTING[set].hemiIntensity]} />
        <directionalLight position={LIGHTING[set].keyPos} intensity={LIGHTING[set].keyIntensity}
          color={LIGHTING[set].keyColor} castShadow
          shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14}
          shadow-camera-top={16} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
        <directionalLight position={[-LIGHTING[set].keyPos[0], 8, -6]}
          intensity={LIGHTING[set].fillIntensity} color={LIGHTING[set].fillColor} />
        {set === 1 && <LivingRoom frame={frame} state={state} payoff={false} />}
        {set === 2 && <Kitchen frame={frame} state={state} />}
        {set === 3 && <Hallway frame={frame} state={state} />}
        {set === 4 && <LivingRoom frame={frame} state={state} payoff />}
        {/* Mochi sparkle trail in the payoff */}
        {set === 4 && state.chars.mochi && Array.from({length: 14}, (_, i) => {
          const p = state.chars.mochi!;
          const age = (frame + i * 5) % 70;
          return (
            <Halo key={i} position={[p.pos[0] + age * 0.03, 0.6 + Math.sin(age * 0.4 + i) * 0.35, p.pos[2] - age * 0.02]}
              scale={0.32 * (1 - age / 70)} color="#ff8ae2" opacity={0.5 * (1 - age / 70)} />
          );
        })}
        {(['rose', 'mochi', 'leo'] as Who[]).map((who) => {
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
          background: set === 2
          ? 'linear-gradient(180deg, rgba(120,220,180,0.10) 0%, rgba(0,0,0,0) 36%, rgba(0,0,0,0) 70%, rgba(240,180,60,0.10) 100%)'
          : set === 3
            ? 'linear-gradient(180deg, rgba(150,90,200,0.16) 0%, rgba(0,0,0,0) 34%, rgba(0,0,0,0) 66%, rgba(255,150,80,0.14) 100%)'
            : 'linear-gradient(180deg, rgba(255,170,90,0.14) 0%, rgba(0,0,0,0) 36%, rgba(0,0,0,0) 70%, rgba(220,90,120,0.12) 100%)'}} />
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
