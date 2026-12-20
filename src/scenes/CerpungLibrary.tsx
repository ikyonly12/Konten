// CerpungLibrary — 48s "The Library Fine That Bought the Library" (NEW
// script, iterasi 3). Bright library interior, overdue-book hero evidence,
// reveals gated, patrons behind principals only. Insert text upper frame
// (caption never overlaps). Data: cerpungLibraryData.
import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Halo, Post, radialTexture} from './CerpungStoryTest';
import {
  CAPTION_ANCHOR, CARD_H, CARD_W, CharState, FrameState, LIGHTING, MACHINE,
  QUEUE_SPOTS, LIB_FPS, LIB_FRAMES, Who, fkPoints, isBlinking, mulberry, poseAt,
} from './cerpungLibraryData';
import {clamp01, lerp, mulberry32} from '../lib/rng';

export {LIB_FPS, LIB_FRAMES};
const OUTLINE = '#1d1836';
const W = CARD_W, H = CARD_H;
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

/* ================= cast ================= */
type CastSpec = {skin: string; skinShade: string; hair: string; top: [string, string];
  sleeve: string; pants: string; shoe: string; rim: string};
const CAST: Record<Who, CastSpec> = {
  maya: {skin: '#c98a5e', skinShade: '#ad6f45', hair: '#2a1c14', top: ['#2bb3a3', '#1d8a7d'],
    sleeve: '#25a08f', pants: '#7a6a9e', shoe: '#8a5a3b', rim: '#ffd968'},
  ben: {skin: '#f0b98c', skinShade: '#dd9a68', hair: '#c9ccd4', top: ['#ffb020', '#f08c1a'],
    sleeve: '#f59e1b', pants: '#8a93b8', shoe: '#8a5a3b', rim: '#7ae6f7'},
  ceo: {skin: '#f8c69c', skinShade: '#efa97e', hair: '#9aa0ad', top: ['#a8b8d8', '#8498c4'],
    sleeve: '#96a8cc', pants: '#6e7ea8', shoe: '#5e3c22', rim: '#ff8ae2'},
};
function drawHand(c: CanvasRenderingContext2D, who: Who, w: {x: number; y: number},
  handAng: number, side: 'L' | 'R', spread: number, grip: number) {
  const sgn = side === 'L' ? -1 : 1;
  const ux = sgn * Math.sin(handAng), uy = Math.cos(handAng);
  const px = -uy, py = ux, skin = CAST[who].skin;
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
    capsule(c, base.x, base.y, base.x + ux * len + px * t * 10 * fan,
      base.y + uy * len + py * t * 10 * fan, skin, 16);
  }
  const tb = {x: palm.x - px * sgn * 24 + ux * 2, y: palm.y - py * sgn * 24 + uy * 2};
  capsule(c, tb.x, tb.y, tb.x + ux * 28 - px * sgn * 18, tb.y + uy * 28 - py * sgn * 18, skin, 17);
  circle(c, palm.x, palm.y, 31, skin, 9);
}
function drawArm(c: CanvasRenderingContext2D, s: CharState, side: 'L' | 'R', withHand = true) {
  const a = side === 'L' ? s.armL : s.armR, spec = CAST[s.who];
  const {s: sh, e, w, handAng} = fkPoints(side, a);
  capsule(c, sh.x, sh.y, e.x, e.y, spec.sleeve, 72);
  capsule(c, e.x, e.y, w.x, w.y, spec.sleeve, 60);
  circle(c, e.x, e.y, 25, spec.sleeve, 7); // elbow cap: joint never naked
  const sgn = side === 'L' ? -1 : 1;
  const ux = sgn * Math.sin(handAng), uy = Math.cos(handAng);
  capsule(c, w.x - ux * 24, w.y - uy * 24, w.x + ux * 6, w.y + uy * 6, '#f0e0c2', 62);
  if (withHand) drawHand(c, s.who, w, handAng, side, a.spread, a.grip);
}
function drawLegs(c: CanvasRenderingContext2D, s: CharState) {
  const spec = CAST[s.who], dir = Math.sign(s.turn) || 1;
  const hipL = {x: 362, y: 700}, hipR = {x: 478, y: 700}, amt = s.walkAmt;
  let fL, fR, kL, kR;
  if (amt > 0.05) {
    const ph = s.walkPhase * Math.PI * 2, stride = 58, lift = 20;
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
    rr(c, f.x - 48 + dir * 10, f.y + 8, 104, 14, 6); c.fillStyle = '#ffffff'; c.fill();
  }
}
function drawFace(c: CanvasRenderingContext2D, s: CharState, cx: number, cy: number, frame: number) {
  const e = s.expr, t = s.turn;
  const blink = isBlinking(frame, s.who === 'maya' ? 31 : s.who === 'ben' ? 57 : 83) && e.eye > 0.4;
  if (e.blush > 0.03) for (const sg of [-1, 1]) {
    c.beginPath(); c.arc(cx + sg * 88, cy + 52, 30, 0, Math.PI * 2);
    c.fillStyle = `rgba(244,120,120,${0.5 * e.blush})`; c.fill();
  }
  for (const sg of [-1, 1]) {
    const far = Math.sign(t) === -sg && Math.abs(t) > 0.2;
    const x = cx + sg * 56 * (far ? 0.74 : 1) + t * 20;
    const r = 27 * (far ? 0.84 : 1) * (0.75 + e.eye * 0.35);
    if (blink || e.eye < 0.42) {
      c.beginPath(); c.arc(x, cy - r * 0.3, r * 0.95, Math.PI * 0.15, Math.PI * 0.85);
      c.lineWidth = 11; c.strokeStyle = OUTLINE; c.lineCap = 'round'; c.stroke();
    } else {
      c.beginPath(); c.ellipse(x, cy, r * 0.84, r, 0, 0, Math.PI * 2); fs(c, '#f4f8fc', 7);
      // pupil travel +-0.5 eye radius: eyeline readable on phone (audit P0-4)
      const lookX = s.pupil.x * r * 0.5, lookY = s.pupil.y * r * 0.38 + 2;
      circle(c, x + lookX, cy + lookY, r * 0.48, '#20203c', 0.1);
      circle(c, x + lookX + r * 0.17, cy + lookY - r * 0.16, r * 0.17, '#ffffff', 0.1);
    }
    const browY = cy - 60 - e.brow * 15;
    const inner = e.brow < 0 ? -e.brow * 17 : 0; // angry/worried inner down
    c.beginPath();
    c.moveTo(x - sg * 36, browY + (sg === 1 ? inner : 0));
    c.quadraticCurveTo(x, browY - 14, x + sg * 36, browY + (sg === -1 ? inner : 0));
    c.lineWidth = 13; c.strokeStyle = CAST[s.who].hair; c.lineCap = 'round'; c.stroke();
  }
  if (s.who === 'ceo') for (const sg of [-1, 1]) {
    c.beginPath(); c.arc(cx + sg * 56 + t * 20, cy, 38, 0, Math.PI * 2);
    c.lineWidth = 8; c.strokeStyle = '#232c4e'; c.stroke();
  }
  if (s.who === 'maya') for (const sg of [-1, 1]) {
    c.beginPath(); c.arc(cx + sg * 56 + t * 20, cy, 40, 0, Math.PI * 2);
    c.lineWidth = 7; c.strokeStyle = '#7a1f3d'; c.stroke();
  }
  if (s.who === 'ben') { // Walter: gray mustache (40 years later)
    c.beginPath(); c.ellipse(cx + t * 24, cy + 76, 44, 15, 0, 0, Math.PI * 2);
    fs(c, '#c9ccd4', 6);
  }
  c.beginPath(); c.ellipse(cx + t * 26, cy + 42, 13, 17, 0, 0, Math.PI * 2);
  fs(c, CAST[s.who].skinShade, 6);
  // mouth: viseme shape x envelope amplitude; listener = morph mouth
  const mx = cx + t * 24, my = cy + 94, lip = '#5b2430', amp = s.mouth;
  if (s.speaking && amp > 0.1) {
    if (s.viseme === 'closed') {
      c.beginPath(); c.moveTo(mx - 30, my + 6); c.lineTo(mx + 30, my + 6);
      c.lineWidth = 11; c.strokeStyle = lip; c.lineCap = 'round'; c.stroke();
    } else if (s.viseme === 'oo') {
      c.beginPath(); c.ellipse(mx, my + 10, 17 + amp * 6, 20 + amp * 16, 0, 0, Math.PI * 2);
      fs(c, lip, 8);
    } else if (s.viseme === 'ee') {
      c.beginPath(); c.ellipse(mx, my + 6, 38 + amp * 8, 10 + amp * 13, 0, 0, Math.PI * 2);
      fs(c, lip, 8);
      rr(c, mx - 34, my - 2, 68, 12, 6); fs(c, '#ffffff', 5);
    } else {
      c.beginPath(); c.ellipse(mx, my + 9, 24 + amp * 9, 10 + amp * 31, 0, 0, Math.PI * 2);
      fs(c, lip, 8);
      c.beginPath(); c.ellipse(mx, my + 21 + amp * 12, 15, 9, 0, 0, Math.PI);
      c.fillStyle = '#e77d8c'; c.fill();
      rr(c, mx - 24, my - 2, 48, 13, 6); fs(c, '#ffffff', 5);
    }
  } else if (e.mouth > 0.62) {
    c.beginPath(); c.ellipse(mx, my, 46, 40, 0, 0, Math.PI); fs(c, lip, 8);
    rr(c, mx - 42, my - 4, 84, 20, 8); fs(c, '#ffffff', 6);
  } else if (e.mouth < -0.28) {
    c.beginPath(); c.ellipse(mx, my + 10, 23, 29, 0, 0, Math.PI * 2); fs(c, lip, 8);
  } else if (e.mouth < -0.08) {
    c.beginPath(); c.arc(mx, my + 32, 30, Math.PI * 1.18, Math.PI * 1.82);
    c.lineWidth = 10; c.strokeStyle = lip; c.lineCap = 'round'; c.stroke();
  } else {
    c.beginPath(); c.arc(mx, my - 10 + e.mouth * 6, 32, Math.PI * 0.16, Math.PI * 0.84);
    c.lineWidth = 10; c.strokeStyle = lip; c.lineCap = 'round'; c.stroke();
  }
  if (e.sweat > 0.25) {
    c.beginPath(); c.ellipse(cx + 120, cy - 64, 13, 20, 0.3, 0, Math.PI * 2);
    fs(c, 'rgba(150,210,255,0.95)', 5);
  }
}
function drawProp(c: CanvasRenderingContext2D, s: CharState, frame: number) {
  if (s.prop === 'none') return;
  const t = frame / LIB_FPS;
  const {w, handAng} = fkPoints('R', s.armR);
  if (s.prop === 'paper') { // town charter (fee reveal gated 10.8s)
    c.save(); c.translate(420 + s.turn * 14, 390); c.scale(0.62, 0.62); c.rotate(-0.04 + Math.sin(frame * 0.11) * 0.012);
    rr(c, -150, -190, 300, 380, 12); fs(c, '#fff8e8', 10);
    c.fillStyle = '#0d3a66'; c.textAlign = 'center';
    c.font = '900 32px "Noto Sans", sans-serif'; c.fillText('TOWN', 0, -138);
    c.fillText('CHARTER', 0, -96);
    c.font = '800 23px "Noto Sans", sans-serif'; c.fillStyle = '#7a8095';
    for (let i = 0; i < 3; i++) c.fillText('· · · · · · · · ·', 0, -52 + i * 34);
    c.fillStyle = '#0d3a66'; c.font = '900 30px "Noto Sans", sans-serif';
    c.fillText('FINE: $0.10 / DAY', 0, 40);
    if (t >= 10.8) {
      rr(c, -140, 92, 280, 76, 8); c.fillStyle = '#ffe27a'; c.fill();
      c.fillStyle = '#a11f31'; c.font = '900 27px "Noto Sans", sans-serif';
      c.fillText('+ $500 FEE', 0, 124); c.fillText('EVERY MONTH', 0, 156);
    }
    c.restore();
  } else if (s.prop === 'coin') { // library key in palm (payoff)
    const px = w.x + 30, py = w.y - 130 + Math.sin(frame * 0.3) * 4;
    const gl = c.createRadialGradient(px - 14, py - 16, 6, px, py, 70);
    gl.addColorStop(0, '#ffeeb0'); gl.addColorStop(0.7, '#f5c542'); gl.addColorStop(1, '#c98a1b');
    circle(c, px - 34, py - 30, 30, gl as unknown as string, 9);
    circle(c, px - 34, py - 30, 13, '#fff8e8', 7);
    capsule(c, px - 12, py - 12, px + 52, py + 40, '#f5c542', 20);
    capsule(c, px + 34, py + 24, px + 34, py + 52, '#f5c542', 16);
    capsule(c, px + 54, py + 40, px + 54, py + 64, '#f5c542', 16);
    drawHand(c, s.who, w, handAng, 'R', 0.4, 0);
  } else if (s.prop === 'gum') { // deed card
    c.save(); c.translate(w.x + 24, w.y - 40); c.rotate(0.16);
    rr(c, -78, -58, 156, 116, 10); fs(c, '#fff8e8', 8);
    c.fillStyle = '#0d3a66'; c.textAlign = 'center';
    c.font = '900 25px "Noto Sans", sans-serif'; c.fillText('DEED', 0, -22);
    c.fillStyle = '#a11f31'; c.font = '900 23px "Noto Sans", sans-serif';
    c.fillText('LIBRARY', 0, 12);
    circle(c, 44, 36, 17, '#e63b4e', 6);
    c.restore();
    drawHand(c, s.who, w, handAng, 'R', 0, 1);
  } else if (s.prop === 'tray') { // stack of returned books
    c.save(); c.translate(420, 612);
    const cols = ['#ff8fb3', '#39d5f0', '#7ac74f', '#ffb020', '#b79cff'];
    for (let i = 0; i < 5; i++) {
      c.save(); c.translate(-8 + (i % 2) * 16, -26 - i * 34); c.rotate((i - 2) * 0.03);
      rr(c, -150, -17, 300, 34, 8); fs(c, cols[i], 8);
      rr(c, -150, -17, 42, 34, 8); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fill();
      c.restore();
    }
    c.restore();
  }
}
function drawCharacter(c: CanvasRenderingContext2D, s: CharState, frame: number) {
  const spec = CAST[s.who], t = s.turn;
  drawArm(c, s, 'R', s.prop === 'none'); // far arm behind torso
  drawLegs(c, s);
  c.beginPath();
  c.moveTo(282 + t * 14, 404);
  c.quadraticCurveTo(420 + t * 10, 362, 558 + t * 14, 404);
  c.quadraticCurveTo(590, 560, 596, 700);
  c.quadraticCurveTo(420, 728, 244, 700);
  c.quadraticCurveTo(250, 560, 282 + t * 14, 404);
  c.closePath();
  fs(c, grad(c, 370, 730, spec.top[0], spec.top[1]), 13);
  if (!s.back) {
    if (s.who === 'maya') {
      rr(c, 486, 500, 92, 52, 10); fs(c, '#f7f0dc', 7);
      c.fillStyle = '#123a66'; c.font = '900 29px "Noto Sans", sans-serif';
      c.textAlign = 'center'; c.font = '900 24px "Noto Sans", sans-serif'; c.fillText('ORTIZ', 532, 537);
    } else if (s.who === 'ben') {
      rr(c, 486, 500, 92, 52, 10); fs(c, '#f7f0dc', 7);
      c.fillStyle = '#1f7a44'; c.font = '900 32px "Noto Sans", sans-serif';
      c.textAlign = 'center'; c.font = '900 21px "Noto Sans", sans-serif'; c.fillText('WALTER', 532, 537);
      rr(c, 350, 585, 140, 92, 18); fs(c, '#e07b12', 8); // sweater pocket
      capsule(c, 392 + t * 12, 410, 404 + t * 12, 500, '#ffffff', 11);
      capsule(c, 448 + t * 12, 410, 436 + t * 12, 500, '#ffffff', 11);
    } else {
      c.beginPath(); c.moveTo(360 + t * 12, 398); c.lineTo(420 + t * 12, 560);
      c.lineTo(480 + t * 12, 398); c.lineTo(512 + t * 12, 398); c.lineTo(420 + t * 12, 700);
      c.lineTo(328 + t * 12, 398); c.closePath(); fs(c, '#f0f2f8', 9);
      c.beginPath(); c.moveTo(404 + t * 12, 420); c.lineTo(436 + t * 12, 420);
      c.lineTo(430 + t * 12, 580); c.lineTo(420 + t * 12, 622); c.lineTo(410 + t * 12, 580);
      c.closePath(); fs(c, '#a11f31', 8);
      rr(c, 500, 516, 56, 40, 8); fs(c, '#ffd968', 7);
      c.save(); c.translate(420 + t * 12, 540); c.rotate(0.62);
      rr(c, -190, -26, 380, 52, 10); fs(c, '#e63b4e', 8);
      rr(c, -190, -6, 380, 12, 4); c.fillStyle = '#ffd968'; c.fill(); c.restore();
    }
  }
  circle(c, 318 + t * 8, 446, 37, spec.sleeve, 9);
  circle(c, 522 + t * 8, 446, 37, spec.sleeve, 9);
  const hx = 420 + t * 26, hy = 238, headR = 144; // head ~34% of card height
  if (s.who === 'maya') {
    const sway = Math.sin(frame * 0.24) * 8;
    capsule(c, hx - t * 90, hy - 92, hx - t * 128 + sway, hy + 128, spec.hair, 62);
    circle(c, hx - t * 128 + sway, hy + 138, 30, spec.hair, 9);
  }
  circle(c, hx - headR + 6, hy + 16, 27, spec.skin, 9);
  circle(c, hx + headR - 6, hy + 16, 27, spec.skin, 9);
  const fg = c.createRadialGradient(hx + 52, hy - 62, 30, hx, hy, headR + 30);
  fg.addColorStop(0, spec.skin); fg.addColorStop(0.72, spec.skin); fg.addColorStop(1, spec.skinShade);
  circle(c, hx, hy, headR, s.back ? spec.hair : fg as unknown as string, 13);
  if (s.who === 'ben' && !s.back) {
    c.beginPath(); c.arc(hx, hy - 34, headR - 6, Math.PI * 1.04, Math.PI * 1.96);
    c.quadraticCurveTo(hx, hy - 118, hx - headR + 8, hy - 46); c.closePath();
    fs(c, grad(c, hy - 180, hy - 40, '#e3e6ee', '#b9bec9'), 11);
    
  } else if (s.who === 'maya') {
    circle(c, hx - t * 66, hy - headR + 16, 46, spec.hair, 11);
    if (!s.back) {
      c.beginPath(); c.arc(hx, hy - 30, headR - 2, Math.PI * 1.03, Math.PI * 1.97);
      c.quadraticCurveTo(hx, hy - 128, hx - headR + 6, hy - 52); c.closePath();
      fs(c, grad(c, hy - 180, hy - 50, '#3a2618', '#241610'), 11);
      rr(c, hx - 108, hy - 104, 216, 26, 13); fs(c, '#ffd968', 8); // librarian headband
      circle(c, hx - 96, hy - 88, 16, '#ff8fb3', 6);
    }
    if (!s.back) {
      c.beginPath(); c.arc(hx, hy - 22, headR - 4, Math.PI * 1.02, Math.PI * 1.98);
      c.quadraticCurveTo(hx + 40, hy - 100, hx - 30, hy - 108);
      c.quadraticCurveTo(hx - 96, hy - 92, hx - headR + 6, hy - 34);
      c.closePath(); fs(c, grad(c, hy - 170, hy - 40, '#3a2618', '#241610'), 11);
    }
  } else if (s.who === 'ceo' && !s.back) {
    c.beginPath(); c.arc(hx, hy - 58, headR - 14, Math.PI * 1.12, Math.PI * 1.88);
    c.quadraticCurveTo(hx, hy - 128, hx - headR + 26, hy - 66); c.closePath();
    fs(c, spec.hair, 9);
  }
  if (!s.back) drawFace(c, s, hx, hy + 6, frame);
  drawArm(c, s, 'L'); // near arm in front of torso
  drawProp(c, s, frame);
}
function charTexture(s: CharState, frame: number): THREE.CanvasTexture {
  const q = (v: number) => Math.round(v * 20) / 20;
  const key = ['lib', s.who, q(s.expr.brow), q(s.expr.eye), q(s.expr.mouth),
    q(s.turn), q(s.pupil.x), q(s.pupil.y),
    q(s.armL.shoulder), q(s.armL.elbow), q(s.armL.wrist),
    q(s.armR.shoulder), q(s.armR.elbow), q(s.armR.wrist),
    s.mouth.toFixed(2), s.viseme, s.prop, s.back ? 1 : 0,
    Math.round(s.walkPhase * 6), Math.round(frame / 3), Math.round(s.blur * 20)].join('|');
  return canvasTex(key, W, H, (c) => {
    if (s.blur > 0.04) {
      const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
      drawCharacter(tmp.getContext('2d')!, s, frame);
      c.filter = `blur(${(s.blur * 8).toFixed(1)}px)`;
      c.drawImage(tmp, 0, 0);
    } else drawCharacter(c, s, frame);
  });
}
const Character: React.FC<{s: CharState; frame: number}> = ({s, frame}) => {
  const tex = charTexture(s, frame);
  const shadowTex = useMemo(() => radialTexture('rgba(20,24,60,0.95)', 'rgba(20,24,60,0)'), []);
  const h = s.height, w = h * (W / H);
  const rimDir: [number, number] = [-0.62, 0.78]; // from window key, left-up
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uMap: {value: tex}, uRim: {value: new THREE.Color(CAST[s.who].rim)},
      uDir: {value: new THREE.Vector2(rimDir[0], rimDir[1])},
      uRimAmt: {value: 0.62},
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `
      uniform sampler2D uMap; uniform vec3 uRim; uniform vec2 uDir; uniform float uRimAmt; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(uMap, vUv);
        if (c.a < 0.03) discard;
        float aOut = texture2D(uMap, vUv + uDir * vec2(0.0075, 0.006)).a;
        float rimBand = clamp((c.a - aOut) * 1.8, 0.0, 1.0);
        vec3 col = c.rgb * (0.94 + vUv.y * 0.08);
        col = mix(col, uRim, rimBand * uRimAmt);
        gl_FragColor = vec4(col, c.a);
      }`,
    transparent: true,
  }), [tex, s.who]);
  const breath = 1 + 0.011 * Math.sin((frame * Math.PI * 2) / 84 + (s.who === 'maya' ? 0 : 2.1));
  const sy = s.squash * breath, sx = 1 - (sy - 1) * 0.65;
  const sd: [number, number] = [0.55, 0.35]; // shadow away from window key
  return (
    <group position={s.pos}>
      <mesh position={[sd[0] * 0.22, 0.016, sd[1] * 0.22]} rotation={[-Math.PI / 2, 0, 0.6]} renderOrder={1}>
        <planeGeometry args={[w * 1.9, w * 0.95]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={LIGHTING.contactPenumbra} depthWrite={false} />
      </mesh>
      <mesh position={[sd[0] * 0.1, 0.022, sd[1] * 0.1]} rotation={[-Math.PI / 2, 0, 0.6]} renderOrder={1}>
        <planeGeometry args={[w * 1.28, w * 0.58]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={LIGHTING.contactCore} depthWrite={false} />
      </mesh>
      <group rotation={[0, s.turn * 0.16, s.lean]} position={[0, s.bob, 0]}>
        <group scale={[sx, sy, 1]}>
          <mesh position={[0.035, h / 2, -0.05]} scale={[1.028, 1.02, 1]} renderOrder={2}>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial map={tex} color={CAST[s.who].rim} transparent
              opacity={LIGHTING.glowCap} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0, h / 2, 0]} material={mat} renderOrder={4}>
            <planeGeometry args={[w, h]} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/* ================= set ================= */
const Box: React.FC<{pos: [number, number, number]; size: [number, number, number];
  color: string; map?: THREE.Texture; rotY?: number; rough?: number; emissive?: string}> =
({pos, size, color, map, rotY = 0, rough = 0.92, emissive}) => (
  <mesh position={pos} rotation={[0, rotY, 0]} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} map={map} roughness={rough}
      emissive={emissive ?? '#000000'} emissiveIntensity={emissive ? 0.55 : 0} />
  </mesh>
);
const floorTex = () => canvasTex('lib-floor', 512, 512, (c) => {
  c.fillStyle = '#f3e3c2'; c.fillRect(0, 0, 512, 512);
  const rng = mulberry32(77);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = rng() < 0.5 ? 'rgba(180,140,90,0.16)' : 'rgba(255,250,235,0.2)';
    c.fillRect(rng() * 512, rng() * 512, 26, 3);
  }
  c.strokeStyle = 'rgba(150,115,75,0.55)'; c.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    c.beginPath(); c.moveTo(0, i * 128); c.lineTo(512, i * 128); c.stroke();
    c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, 512); c.stroke();
  }
}, [7, 7]);
const skyTex = () => canvasTex('lib-sky', 512, 512, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#8fd4ff'); g.addColorStop(0.65, '#d8f2ff'); g.addColorStop(1, '#fff6e0');
  c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  c.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [x, y, r] of [[90, 90, 46], [150, 78, 58], [360, 120, 52], [425, 105, 42], [250, 60, 38]] as const) {
    c.beginPath(); c.ellipse(x, y, r * 1.5, r * 0.62, 0, 0, Math.PI * 2); c.fill();
  }
});
const signTex = (id: string, text: string, sub: string, bg: string, fg: string) =>
  canvasTex(`psign|${id}`, 768, 300, (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, 768, 300);
    c.lineWidth = 14; c.strokeStyle = fg; c.strokeRect(10, 10, 748, 280);
    c.fillStyle = fg; c.textAlign = 'center';
    let size = 118;
    c.font = `900 ${size}px "Noto Sans", sans-serif`;
    const w = c.measureText(text).width;
    if (w > 768 * 0.84) size = Math.floor(size * 768 * 0.84 / w);
    c.font = `900 ${size}px "Noto Sans", sans-serif`;
    c.fillText(text, 384, sub ? 138 : 178);
    if (sub) { c.font = '800 52px "Noto Sans", sans-serif'; c.fillText(sub, 384, 232); }
  });
const displayTex = (text: string, alert: boolean) =>
  canvasTex(`libdisp|${text}`, 640, 340, (c) => {
    const zero = text === '$0.00', deed = text === 'DEED';
    c.fillStyle = zero ? '#d9f7d9' : deed ? '#fff3cf' : alert ? '#ffd9d9' : '#e3f2ff';
    c.fillRect(0, 0, 640, 340);
    c.strokeStyle = zero ? '#2e9e5b' : '#e63b4e'; c.lineWidth = 12;
    c.strokeRect(12, 12, 616, 316);
    c.fillStyle = '#0d3a66'; c.textAlign = 'center';
    c.font = '900 44px "Noto Sans", sans-serif';
    c.fillText(text === '$241,460' ? 'FINE DUE — ONE BOOK'
      : text === '$0.10' ? 'FINE PER DAY (1986)'
      : text === '$500' ? 'CHARTER FEE / MONTH'
      : text === '$200,000' ? 'BUILDING VALUE'
      : deed ? 'TOWN PAYS WITH' : 'ALL FINES', 320, 84);
    let size = deed ? 120 : 132;
    const label = deed ? 'THE LIBRARY' : text;
    c.font = `900 ${size}px "Noto Sans", sans-serif`;
    const w = c.measureText(label).width;
    if (w > 640 * 0.88) size = Math.floor(size * 640 * 0.88 / w);
    c.font = `900 ${size}px "Noto Sans", sans-serif`;
    c.fillStyle = zero ? '#1f7a44' : '#e63b4e';
    c.fillText(label, 320, 248);
  });
const STAMP_COLS = ['#ff8fb3', '#ffd1e0', '#fff3f7', '#ffb020'];
const LibraryCounter: React.FC<{state: FrameState; frame: number}> = ({state, frame}) => {
  const t = state.t;
  const flip = (t >= 37.0 && t < 37.22) || (t >= 43.2 && t < 43.42)
    ? Math.abs(Math.cos(((t % 1)) / 0.22 * Math.PI)) : 1;
  // fee stamps accumulate on the board (cause->effect: months passing)
  const stampCount = t < 6.3 ? 2 : t < 10.8 ? 5 : t < 15.7 ? 9 : t < 24.4 ? 13 : 16;
  const bookBob = Math.sin(frame * 0.14) * 0.02;
  return (
    <group position={[MACHINE.x, 0, MACHINE.z]}>
      {/* bright wood returns counter (hero landmark) */}
      <Box pos={[0, 1.55, 0]} size={[MACHINE.w, 3.1, 0.92]} color="#f2d5a7" rough={0.7} />
      <Box pos={[0, 3.22, 0]} size={[2.4, 0.22, 1.06]} color="#e8b877" rough={0.6} />
      <Box pos={[0, 0.42, 0.44]} size={[1.95, 0.66, 0.1]} color="#e0aa6e" rough={0.7} />
      <mesh position={[0, 3.62, 0.42]} renderOrder={3}>
        <planeGeometry args={[2.0, 0.44]} />
        <meshBasicMaterial map={signTex('returns', 'RETURNS', '', '#2bb3a3', '#ffffff')} />
      </mesh>
      {/* month-stamp board: 480 months of fees made visible */}
      <Box pos={[-0.52, 2.0, 0.42]} size={[1.06, 2.2, 0.1]} color="#fff8e8" rough={0.5} />
      {Array.from({length: 16}, (_, i) => {
        const col = i % 4, row = Math.floor(i / 4);
        const on = i < stampCount;
        return (
          <group key={i} position={[-0.88 + col * 0.26, 2.82 - row * 0.52, 0.49]}
            rotation={[0, 0, ((i * 37) % 13 - 6) * 0.03]}>
            <Box pos={[0, 0, 0]} size={[0.21, 0.4, 0.03]}
              color={on ? STAMP_COLS[i % 4] : '#f3e6cf'} rough={0.85} />
            {on && <Box pos={[0, 0.1, 0.02]} size={[0.15, 0.05, 0.01]} color="#a11f31" />}
          </group>
        );
      })}
      {/* HERO overdue book + DUE 1986 slip: hook evidence, not text alone */}
      <group position={[0.0, 3.38 + bookBob, 0.62]} rotation={[-0.18, -0.14, 0.05]} scale={[1.18, 1.18, 1.18]}>
        <Box pos={[0, 0, 0]} size={[0.72, 0.95, 0.14]} color="#e63b4e" rough={0.55} />
        <Box pos={[0.05, 0, 0.075]} size={[0.6, 0.82, 0.02]} color="#ffe9c9" rough={0.8} />
        <mesh position={[0.05, 0.18, 0.09]} renderOrder={4}>
          <planeGeometry args={[0.56, 0.34]} />
          <meshBasicMaterial map={signTex('due1986', 'DUE 1986', '', '#ffffff', '#a11f31')} />
        </mesh>
        <mesh position={[0.05, -0.22, 0.09]} renderOrder={4}>
          <planeGeometry args={[0.5, 0.24]} />
          <meshBasicMaterial map={signTex('booktitle', 'THE LONG', 'WEEKEND', '#ffd968', '#0d3a66')} />
        </mesh>
      </group>
      {/* display (reveal-gated, bright screen) */}
      <group position={[0.4, 2.62, 0.58]} scale={[1, flip, 1]}>
        <mesh renderOrder={6}>
          <planeGeometry args={[1.06, 0.56]} />
          <meshBasicMaterial map={displayTex(state.display, t >= 32.2)}
            color={new THREE.Color(0.97, 0.97, 0.97)} toneMapped={false} />
        </mesh>
        {state.burst > 0.03 && <Halo position={[0, 0, 0.3]} scale={1.9} color="#ffd968" opacity={0.5 * state.burst} />}
      </group>
      {/* book return slot: FULL slot + label in frame (crop fix) */}
      <Box pos={[0.82, 1.98, 0.47]} size={[0.42, 0.62, 0.06]} color="#8a93a8" rough={0.35} />
      <Box pos={[0.82, 2.12, 0.51]} size={[0.3, 0.07, 0.03]} color="#3a3f52" />
      <mesh position={[0.82, 1.78, 0.51]} renderOrder={3}>
        <planeGeometry args={[0.4, 0.15]} />
        <meshBasicMaterial map={signTex('bookreturn', 'BOOKS', '', '#ffffff', '#0d3a66')} />
      </mesh>
      {/* stamp pad + bell + book stack on counter */}
      <Box pos={[0.18, 1.32, 0.5]} size={[0.5, 0.09, 0.3]} color="#e63b4e" rough={0.6} />
      <mesh position={[0.72, 1.4, 0.5]}><sphereGeometry args={[0.11, 16, 12]} />
        <meshStandardMaterial color="#ffd968" roughness={0.3} /></mesh>
      {[0, 1, 2].map((i) => (
        <Box key={i} pos={[-0.62 + i * 0.05, 1.24 + i * 0.17, 0.48]}
          size={[0.62, 0.15, 0.44]} color={['#39d5f0', '#7ac74f', '#ffb020'][i]} rough={0.7} />
      ))}
      <mesh position={[0, 0.42, 0.51]} renderOrder={3}>
        <planeGeometry args={[1.55, 0.38]} />
        <meshBasicMaterial map={signTex('payfine', 'PAY FINES HERE', '', '#ffffff', '#a11f31')} />
      </mesh>
    </group>
  );
};
const LedgerInsert: React.FC<{state: FrameState}> = ({state}) => {
  const grow = clamp01((state.t - 24.4) / 1.0);
  const tex = canvasTex('libappraisal', 640, 800, (c) => {
    c.fillStyle = '#fff8e8'; c.fillRect(0, 0, 640, 800);
    c.fillStyle = '#0d3a66'; c.textAlign = 'center';
    c.font = '900 54px "Noto Sans", sans-serif'; c.fillText('APPRAISAL', 320, 84);
    c.font = '800 38px "Noto Sans", sans-serif'; c.fillStyle = '#7a8095';
    c.fillText('the building is worth', 320, 168);
    c.fillStyle = '#1f7a44'; c.font = '900 96px "Noto Sans", sans-serif';
    c.fillText('$200,000', 320, 280);
    c.fillStyle = '#7a8095'; c.font = '800 38px "Noto Sans", sans-serif';
    c.fillText('the fine is', 320, 384);
    c.fillStyle = '#a11f31'; c.font = '900 96px "Noto Sans", sans-serif';
    c.fillText('$241,460', 320, 486);
    c.strokeStyle = '#e63b4e'; c.lineWidth = 8; c.strokeRect(86, 526, 468, 92);
    c.fillStyle = '#e63b4e'; c.font = '900 48px "Noto Sans", sans-serif';
    c.fillText('FINE > BUILDING', 320, 588);
    /* lower band intentionally blank: caption zone (audit vending fix) */
  });
  return (
    <group position={[1.5, 2.28 + grow * 0.18, -0.95]} rotation={[0.05, 0, 0.02]}>
      <mesh renderOrder={6} scale={[1, Math.max(grow, 0.05), 1]}>
        <planeGeometry args={[1.38, 1.72]} />
        <meshBasicMaterial map={tex} />
      </mesh>
    </group>
  );
};
const EXTRA_TOPS = ['#b79cff', '#39d5f0', '#ff8fb3', '#7ac74f', '#ffb020', '#7ab8ff'];
const Extra: React.FC<{i: number; frame: number; t: number}> = ({i, frame, t}) => {
  const pos = QUEUE_SPOTS[i];
  const tex = canvasTex(`pextra|${i}`, W, H, (c) => {
    const skin = ['#f0b98c', '#c98a5e', '#8a5a3b', '#f8c69c'][i % 4];
    const hair = ['#2a1c14', '#6e4525', '#111111', '#9aa0ad'][i % 4];
    capsule(c, 318, 452, 262, 640, EXTRA_TOPS[i], 66);
    capsule(c, 522, 452, 578, 640, EXTRA_TOPS[i], 66);
    capsule(c, 362, 700, 350, 850, '#33406e', 50);
    capsule(c, 478, 700, 490, 850, '#33406e', 50);
    c.beginPath(); c.moveTo(282, 404); c.quadraticCurveTo(420, 362, 558, 404);
    c.quadraticCurveTo(590, 560, 596, 700); c.quadraticCurveTo(420, 728, 244, 700);
    c.quadraticCurveTo(250, 560, 282, 404); c.closePath();
    fs(c, EXTRA_TOPS[i], 13);
    circle(c, 420, 238, 140, skin, 13);
    c.beginPath(); c.arc(420, 216, 136, Math.PI * 1.03, Math.PI * 1.97);
    c.quadraticCurveTo(420, 130, 292, 200); c.closePath(); fs(c, hair, 11);
    for (const sg of [-1, 1]) {
      circle(c, 420 + sg * 54, 244, 15, '#20203c', 0.1);
      c.beginPath(); c.moveTo(420 + sg * 88, 196); c.lineTo(420 + sg * 22, 186);
      c.lineWidth = 12; c.strokeStyle = hair; c.lineCap = 'round'; c.stroke();
    }
    c.beginPath(); c.arc(420, 322, 34, Math.PI * 0.15, Math.PI * 0.85);
    c.lineWidth = 10; c.strokeStyle = '#5b2430'; c.stroke();
    rr(c, 548, 596, 74, 104, 12); fs(c, ['#e63b4e','#2bb3a3','#ffb020','#39d5f0','#7ac74f','#ff8fb3'][i], 9); // book in hand
    rr(c, 560, 614, 50, 14, 4); c.fillStyle = '#fff8e8'; c.fill();
  });
  const bob = Math.abs(Math.sin(frame * 0.16 + i * 1.7)) * 0.05;
  const frozen = t >= 19.05 && t < 22.3;
  return (
    <group position={[pos[0], frozen ? 0 : bob, pos[2]]}>
      <mesh position={[0, 1.24, 0]} renderOrder={3}>
        <planeGeometry args={[2.17, 2.48]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
    </group>
  );
};
const Dust: React.FC<{frame: number; burst: number}> = ({frame, burst}) => {
  const N = 260;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    return g;
  }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const rng = mulberry(4242);
  const seeds = useMemo(() => Array.from({length: N}, () => [rng(), rng(), rng(), rng()]), []);
  seeds.forEach(([a, b, cc, d], i) => {
    const drift = (frame / LIB_FPS) * (0.05 + d * 0.06);
    pos.setXYZ(i, -4.5 + ((a + drift) % 1) * 9, 0.4 + b * 4.4 + Math.sin(frame * 0.05 + i) * 0.08,
      -3 + cc * 4.5);
  });
  pos.needsUpdate = true;
  const burstGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(180 * 3), 3));
    return g;
  }, []);
  const bp = burstGeo.attributes.position as THREE.BufferAttribute;
  const brng = mulberry(99);
  const bseeds = useMemo(() => Array.from({length: 180}, () => [brng(), brng(), brng()]), []);
  bseeds.forEach(([a, b, cc], i) => {
    const ang = a * Math.PI * 2, rad = burst * (0.4 + b * 1.7);
    bp.setXYZ(i, MACHINE.x + 0.4 + Math.cos(ang) * rad,
      2.62 + Math.sin(ang) * rad * 0.8 - burst * burst * 0.7, -0.6 + cc * 0.5);
  });
  bp.needsUpdate = true;
  return (
    <>
      <points geometry={geo} frustumCulled={false} renderOrder={7}>
        <pointsMaterial color="#fff3cf" size={0.024} transparent opacity={0.26} depthWrite={false} />
      </points>
      {burst > 0.02 && (
        <points geometry={burstGeo} frustumCulled={false} renderOrder={10}>
          <pointsMaterial color="#ffd968" size={0.09} transparent opacity={burst} depthWrite={false} alphaMap={radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)')} />
        </points>
      )}
    </>
  );
};
const BOOK_COLS = ['#ff8fb3', '#39d5f0', '#7ac74f', '#ffb020', '#b79cff', '#ff7a59', '#2bb3a3', '#ffd968'];
const Shelf: React.FC<{x: number; z: number; rotY?: number; seed: number}> = ({x, z, rotY = 0, seed}) => (
  <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
    <Box pos={[0, 2.3, -0.18]} size={[2.3, 4.6, 0.16]} color="#e8b877" rough={0.75} />
    {[0.55, 1.65, 2.75, 3.85].map((y, row) => (
      <group key={y}>
        <Box pos={[0, y - 0.42, 0.05]} size={[2.3, 0.1, 0.5]} color="#d99e5f" rough={0.7} />
        {Array.from({length: 9}, (_, i) => {
          const h = 0.62 + ((i * 7 + row * 3 + seed) % 4) * 0.09;
          return (
            <Box key={i} pos={[-0.98 + i * 0.245, y - 0.37 + h / 2, 0.05]}
              size={[0.19, h, 0.34]} color={BOOK_COLS[(i + row * 3 + seed) % 8]} rough={0.8} />
          );
        })}
      </group>
    ))}
    <Box pos={[0, 4.68, 0]} size={[2.44, 0.18, 0.56]} color="#d99e5f" rough={0.7} />
  </group>
);
const Set: React.FC<{state: FrameState; frame: number}> = ({state, frame}) => {
  const t = state.t;
  return (
  <group>
    {/* light wood floor (bright value) */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1]} receiveShadow>
      <planeGeometry args={[34, 26]} />
      <meshStandardMaterial map={floorTex()} roughness={0.9} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -0.6]}>
      <planeGeometry args={[7.5, 4.6]} />
      <meshBasicMaterial color="#ffe9c9" />
    </mesh>
    {/* cream back wall + tall windows (visible light source, camera-left) */}
    <Box pos={[0, 4.2, -6.2]} size={[26, 8.6, 0.4]} color="#fff3dd" rough={0.95} />
    {[-4.6, -1.55, 1.55, 4.6].map((x) => (
      <group key={x} position={[x, 4.35, -5.95]}>
        <mesh><planeGeometry args={[2.2, 5.4]} />
          <meshBasicMaterial map={skyTex()} /></mesh>
        <Box pos={[0, 0, 0.04]} size={[0.09, 5.4, 0.05]} color="#ffffff" />
        <Box pos={[0, 0.9, 0.04]} size={[2.2, 0.09, 0.05]} color="#ffffff" />
        <Box pos={[0, -0.9, 0.04]} size={[2.2, 0.09, 0.05]} color="#ffffff" />
        <Box pos={[0, 2.74, 0.04]} size={[2.36, 0.14, 0.06]} color="#e8b877" />
        <Box pos={[0, -2.74, 0.04]} size={[2.36, 0.14, 0.06]} color="#e8b877" />
      </group>
    ))}
    <Halo position={[-4.6, 6.2, -5.6]} scale={4.6} color="#fff2d8" opacity={0.5} />
    <mesh position={[0, 7.15, -5.9]} renderOrder={3}>
      <planeGeometry args={[5.6, 0.95]} />
      <meshBasicMaterial map={signTex('library', 'PUBLIC LIBRARY', '', '#0d6e63', '#ffffff')} />
    </mesh>
    {/* bookshelves: coherent zones left/right/center-back */}
    <Shelf x={-4.35} z={-4.55} seed={1} />
    <Shelf x={4.35} z={-4.55} seed={3} />
    <Shelf x={-6.4} z={-2.6} rotY={0.5} seed={5} />
    <Shelf x={6.4} z={-2.6} rotY={-0.5} seed={2} />
    {/* wall clock + reading table with lamp + plant + globe */}
    <group position={[0, 5.9, -5.9]}>
      <mesh><circleGeometry args={[0.52, 28]} /><meshBasicMaterial color="#ffffff" /></mesh>
      <Box pos={[0, 0.16, 0.03]} size={[0.06, 0.38, 0.02]} color="#3a3f52" />
      <Box pos={[0.14, 0, 0.03]} size={[0.32, 0.06, 0.02]} color="#e63b4e" />
    </group>
    <group position={[-3.1, 0, -2.2]}>
      <Box pos={[0, 1.02, 0]} size={[2.2, 0.12, 1.0]} color="#e8b877" rough={0.65} />
      {[-0.95, 0.95].map((x) => <Box key={x} pos={[x, 0.5, 0]} size={[0.12, 1.0, 0.8]} color="#d99e5f" />)}
      <Box pos={[-0.5, 1.2, 0]} size={[0.7, 0.14, 0.5]} color="#39d5f0" rough={0.7} />
      <Box pos={[0.35, 1.18, 0.1]} size={[0.6, 0.12, 0.44]} color="#ff8fb3" rough={0.7} />
      <mesh position={[0.85, 1.45, -0.2]}><coneGeometry args={[0.3, 0.42, 16]} />
        <meshStandardMaterial color="#2bb3a3" roughness={0.6} /></mesh>
      <Halo position={[0.85, 1.32, -0.1]} scale={0.85} color="#ffe9b0" opacity={0.4} />
    </group>
    <group position={[3.35, 0, -2.5]}>
      <mesh position={[0, 1.55, 0]}><sphereGeometry args={[0.52, 20, 16]} />
        <meshStandardMaterial color="#8fd4ff" roughness={0.55} flatShading /></mesh>
      <mesh position={[0.18, 1.72, 0.42]}><sphereGeometry args={[0.2, 12, 10]} />
        <meshStandardMaterial color="#7ac74f" roughness={0.8} flatShading /></mesh>
      <Box pos={[0, 0.85, 0]} size={[0.14, 0.7, 0.14]} color="#8a5a3b" />
      <Box pos={[0, 0.42, 0]} size={[0.7, 0.1, 0.7]} color="#d99e5f" />
    </group>
    {[-5.6, 5.6].map((x, i) => (
      <group key={x} position={[x, 0, -3.4]}>
        <mesh position={[0, 0.42, 0]}><cylinderGeometry args={[0.36, 0.28, 0.84, 14]} />
          <meshStandardMaterial color="#ff9d76" roughness={0.85} /></mesh>
        {[[0, 1.5, 0, 0.62], [-0.42, 1.2, 0.1, 0.44], [0.42, 1.24, -0.08, 0.48]].map(
          ([cx, cy, cz, r], j) => (
          <mesh key={j} position={[cx, cy + Math.sin(frame * 0.03 + i + j) * 0.02, cz]}>
            <sphereGeometry args={[r, 14, 10]} />
            <meshStandardMaterial color={j ? '#5ec46e' : '#3fae62'} roughness={0.95} flatShading />
          </mesh>
        ))}
      </group>
    ))}
    {/* queue rope to the counter (patrons behind principals) */}
    {[-2.2, -0.9, 0.4].map((x) => (
      <group key={x} position={[x, 0, -2.05]}>
        <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.035, 0.035, 1.0, 10]} />
          <meshStandardMaterial color="#b8c0d4" roughness={0.35} /></mesh>
        <mesh position={[0, 1.02, 0]}><sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial color="#ffd968" roughness={0.3} /></mesh>
      </group>
    ))}
    {[-1.55, -0.25].map((x) => (
      <mesh key={x} position={[x, 0.92, -2.05]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 1.3, 10]} />
        <meshStandardMaterial color="#2bb3a3" roughness={0.8} />
      </mesh>
    ))}
    <LibraryCounter state={state} frame={frame} />
    {state.shot.insert === 'counter' && <LedgerInsert state={state} />}
    {(state.shot.kind === 'wide' || state.shot.kind === 'medium') &&
      Array.from({length: state.queue}, (_, i) => (
      <Extra key={i} i={i} frame={frame} t={state.t} />
    ))}
    <Dust frame={frame} burst={state.burst} />
  </group>
  );
};
const CameraRig: React.FC<{state: FrameState}> = ({state}) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...state.camPos);
  camera.lookAt(...state.camLook);
  return null;
};
const CAPTION_COLOR: Record<Who, string> = {maya: '#12e0cc', ben: '#ffb020', ceo: '#ff8ae2'};
export const CerpungLibrary: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const state = poseAt(frame);
  const cap = state.caption;
  const capScale = cap ? (cap.highlight ? 1.22 : 1) + 0.12 * Math.max(0, 1 - cap.wordAge / 5) : 1;
  return (
    <AbsoluteFill style={{backgroundColor: '#d8f2ff'}}>
      <ThreeCanvas width={width} height={height} shadows
        gl={{antialias: true, powerPreference: 'high-performance'}}
        camera={{fov: 46, near: 0.1, far: 120, position: [0, 3, 12]}}
        onCreated={({gl, scene}) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = LIGHTING.exposure;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          scene.background = new THREE.Color('#fff3dd');
          scene.fog = new THREE.Fog('#fff3dd', 24, 64);
        }}>
        <CameraRig state={state} />
        <hemisphereLight args={['#fff3d8', '#8a7a5a', LIGHTING.hemiIntensity]} />
        <directionalLight position={LIGHTING.keyPos} intensity={LIGHTING.keyIntensity}
          color={LIGHTING.keyColor} castShadow
          shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14}
          shadow-camera-top={16} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
        <directionalLight position={[9, 8, 6]} intensity={LIGHTING.fillIntensity}
          color={LIGHTING.fillColor} />
        <Set state={state} frame={frame} />
        {(['ceo', 'maya', 'ben'] as Who[]).map((who) => {
          const c = state.chars[who];
          return c ? <Character key={who} s={c} frame={frame} /> : null;
        })}
        <Post strength={LIGHTING.bloomStrength} threshold={LIGHTING.bloomThreshold} vignette={0.14} />
      </ThreeCanvas>
      <div style={{position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(255,220,150,0.10) 0%, rgba(0,0,0,0) 36%, rgba(0,0,0,0) 72%, rgba(255,170,90,0.08) 100%)'}} />
      {cap && (
        <div style={{position: 'absolute', left: CAPTION_ANCHOR.x, top: CAPTION_ANCHOR.y,
          width: 760, height: 200, transform: `translate(-50%, -50%) scale(${capScale})`,
          pointerEvents: 'none'}}>
          <svg width={760} height={200} viewBox="0 0 760 200">
            <text x={380} y={96} textAnchor="middle" dominantBaseline="middle"
              fontFamily='"Noto Sans", sans-serif' fontWeight={900}
              fontSize={Math.min(98, 620 / Math.max(1, cap.word.length * 0.62))}
              fill={cap.highlight ? '#ffe27a' : CAPTION_COLOR[cap.speaker]}
              stroke="#1d1836" strokeWidth={17} strokeLinejoin="round"
              paintOrder="stroke">{cap.word}</text>
          </svg>
          <div style={{height: 10, borderRadius: 5, margin: '-36px auto 0', width: 180,
            backgroundColor: CAPTION_COLOR[cap.speaker], boxShadow: '0 4px 0 #1d1836'}} />
        </div>
      )}
      <Audio src={staticFile('cerpung-library-48s.m4a')} />
    </AbsoluteFill>
  );
};
