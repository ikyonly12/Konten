// CerpungParking — 48s "The $1,000,000 Vending Machine" (NEW script).
// Bright morning town square, parking meter kiosk hero, police car
// evidence, reveals gated by time, queue behind principals only.
// Insert text upper frame (caption never overlaps). Data: cerpungParkingData.
import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Halo, Post, radialTexture} from './CerpungStoryTest';
import {
  CAPTION_ANCHOR, CARD_H, CARD_W, CharState, FrameState, LIGHTING, MACHINE,
  QUEUE_SPOTS, PARK_FPS, PARK_FRAMES, Who, fkPoints, isBlinking, mulberry, poseAt,
} from './cerpungParkingData';
import {clamp01, lerp, mulberry32} from '../lib/rng';

export {PARK_FPS, PARK_FRAMES};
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
  maya: {skin: '#c98a5e', skinShade: '#ad6f45', hair: '#2a1c14', top: ['#2a6db3', '#1d4e89'],
    sleeve: '#2563a3', pants: '#232c4e', shoe: '#2a1c14', rim: '#ffd968'},
  ben: {skin: '#f0b98c', skinShade: '#dd9a68', hair: '#6e4525', top: ['#2e9e5b', '#1f7a44'],
    sleeve: '#278a4e', pants: '#3a4a6e', shoe: '#5e3c22', rim: '#7ae6f7'},
  ceo: {skin: '#f8c69c', skinShade: '#efa97e', hair: '#9aa0ad', top: ['#33406e', '#232c4e'],
    sleeve: '#2a365c', pants: '#232c4e', shoe: '#2a1c14', rim: '#ff8ae2'},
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
  const t = frame / PARK_FPS;
  const {w, handAng} = fkPoints('R', s.armR);
  if (s.prop === 'paper') {
    c.save(); c.translate(420 + s.turn * 14, 352); c.scale(0.74, 0.74); c.rotate(-0.04 + Math.sin(frame * 0.11) * 0.012);
    rr(c, -150, -190, 300, 380, 12); fs(c, '#f7f0dc', 10);
    c.fillStyle = '#33406e'; c.textAlign = 'center';
    c.font = '900 34px "Noto Sans", sans-serif'; c.fillText('TOWN', 0, -138);
    c.fillText('MEMO', 0, -96);
    c.font = '800 23px "Noto Sans", sans-serif'; c.fillStyle = '#7a8095';
    for (let i = 0; i < 4; i++) c.fillText('· · · · · · · · ·', 0, -48 + i * 36);
    c.fillStyle = '#0d3a66'; c.font = '900 30px "Noto Sans", sans-serif';
    c.fillText('QUOTA: 100 / DAY', 0, 44);
    if (t >= 12.9) { // fee reveal only from its beat (no leak)
      rr(c, -136, 96, 272, 72, 8); c.fillStyle = '#ffe27a'; c.fill();
      c.fillStyle = '#a11f31'; c.font = '900 25px "Noto Sans", sans-serif';
      c.fillText('PROCESSOR TAKES', 0, 126); c.fillText('40% EVERY TIME', 0, 156);
    }
    c.restore();
  } else if (s.prop === 'coin') {
    const px = w.x + 30, py = w.y - 142 + Math.sin(frame * 0.3) * 4;
    const gl = c.createRadialGradient(px - 14, py - 16, 6, px, py, 58);
    gl.addColorStop(0, '#ffeeb0'); gl.addColorStop(0.7, '#f5c542'); gl.addColorStop(1, '#c98a1b');
    circle(c, px, py, 54, gl as unknown as string, 10);
    c.fillStyle = '#8a5a10'; c.textAlign = 'center';
    c.font = '900 52px "Noto Sans", sans-serif'; c.fillText('25¢', px, py + 19);
    drawHand(c, s.who, w, handAng, 'R', 0.4, 0); // fingers under coin palm
  } else if (s.prop === 'gum') {
    c.save(); c.translate(w.x + 24, w.y - 30); c.rotate(0.2);
    rr(c, -42, -64, 84, 128, 10); fs(c, '#ffd1e0', 8);
    c.fillStyle = '#a11f31'; c.textAlign = 'center';
    c.font = '900 24px "Noto Sans", sans-serif'; c.fillText('TICKET', 0, -24);
    c.font = '900 34px "Noto Sans", sans-serif'; c.fillText('$1,000', 0, 22);
    c.restore();
    drawHand(c, s.who, w, handAng, 'R', 0, 1);
  } else if (s.prop === 'tray') {
    c.save(); c.translate(420, 612);
    rr(c, -190, -16, 380, 34, 14); fs(c, '#e8ecf4', 9);
    for (let i = 0; i < 5; i++) {
      c.save(); c.translate(-90 + i * 44, -58 - (i % 2) * 14); c.rotate((i - 2) * 0.14);
      rr(c, -34, -52, 68, 104, 8); fs(c, '#ffd1e0', 7);
      rr(c, -24, -38, 48, 14, 4); c.fillStyle = '#a11f31'; c.fill(); c.restore();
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
      c.textAlign = 'center'; c.fillText('ROSA', 532, 537);
    } else if (s.who === 'ben') {
      rr(c, 486, 500, 92, 52, 10); fs(c, '#f7f0dc', 7);
      c.fillStyle = '#1f7a44'; c.font = '900 32px "Noto Sans", sans-serif';
      c.textAlign = 'center'; c.fillText('SAM', 532, 537);
      rr(c, 350, 585, 140, 92, 18); fs(c, '#1f7a44', 8); // clerk pocket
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
    fs(c, grad(c, hy - 180, hy - 40, '#7a4a28', '#5e3c22'), 11);
    
  } else if (s.who === 'maya') {
    circle(c, hx - t * 66, hy - headR + 16, 46, spec.hair, 11);
    if (!s.back) {
      c.beginPath(); c.arc(hx, hy - 30, headR - 2, Math.PI * 1.03, Math.PI * 1.97);
      c.quadraticCurveTo(hx, hy - 128, hx - headR + 6, hy - 52); c.closePath();
      fs(c, grad(c, hy - 180, hy - 50, '#1d4e89', '#123a66'), 11);
      rr(c, hx - 30 + t * 52, hy - 92, 190, 36, 16); fs(c, '#0d2c4e', 10);
      circle(c, hx + t * 20, hy - headR + 26, 21, '#ffd968', 7);
    }
    if (!s.back) {
      c.beginPath(); c.arc(hx, hy - 22, headR - 4, Math.PI * 1.02, Math.PI * 1.98);
      c.quadraticCurveTo(hx + 40, hy - 100, hx - 30, hy - 108);
      c.quadraticCurveTo(hx - 96, hy - 92, hx - headR + 6, hy - 34);
      c.closePath(); fs(c, grad(c, hy - 170, hy - 40, '#3a2618', '#241610'), 11);
    }
  } else if (s.who === 'ceo' && !s.back) {
    for (const sg of [-1, 1]) {
      c.beginPath(); c.arc(hx + sg * (headR - 34), hy - 62, 30, 0, Math.PI * 2);
      fs(c, spec.hair, 9);
    }
  }
  if (!s.back) drawFace(c, s, hx, hy + 6, frame);
  drawArm(c, s, 'L'); // near arm in front of torso
  drawProp(c, s, frame);
}
function charTexture(s: CharState, frame: number): THREE.CanvasTexture {
  const q = (v: number) => Math.round(v * 20) / 20;
  const key = ['park', s.who, q(s.expr.brow), q(s.expr.eye), q(s.expr.mouth),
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
const floorTex = () => canvasTex('park-floor', 512, 512, (c) => {
  c.fillStyle = '#ddd6c4'; c.fillRect(0, 0, 512, 512);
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
const skyTex = () => canvasTex('park-sky', 512, 512, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#7ec8f7'); g.addColorStop(0.65, '#bfe9ff'); g.addColorStop(1, '#fdf3dd');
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
  canvasTex(`parkdisp|${text}`, 640, 340, (c) => {
    c.fillStyle = alert ? '#ffd9d9' : '#cfe9ff'; c.fillRect(0, 0, 640, 340);
    c.strokeStyle = alert ? '#e63b4e' : '#1466b8'; c.lineWidth = 12;
    c.strokeRect(12, 12, 616, 316);
    c.fillStyle = alert ? '#a11f31' : '#0d3a66'; c.textAlign = 'center';
    c.font = '900 46px "Noto Sans", sans-serif';
    c.fillText(text === '$40,000' ? 'OWED BY TOWN HALL'
      : alert ? 'TOWN BANKRUPT' : 'PARKING FINE', 320, 86);
    let size = 158;
    c.font = `900 ${size}px "Noto Sans", sans-serif`;
    const w = c.measureText(text).width;
    if (w > 640 * 0.86) size = Math.floor(size * 640 * 0.86 / w);
    c.font = `900 ${size}px "Noto Sans", sans-serif`;
    c.fillStyle = alert ? '#e63b4e' : '#a11f31';
    c.fillText(text, 320, 252);
  });
const TICKET_PINKS = ['#ff8fb3', '#ffd1e0', '#fff3f7', '#ff6f9c'];
const ParkingKiosk: React.FC<{state: FrameState; frame: number}> = ({state, frame}) => {
  const t = state.t;
  const flip = t >= 31.88 && t < 32.1 ? Math.abs(Math.cos((t - 31.88) / 0.22 * Math.PI)) : 1;
  const print1 = clamp01((t - 0.7) / 0.45), print2 = clamp01((t - 6.3) / 0.5);
  const ticketCount = t < 6.3 ? 3 : t < 9.5 ? 7 : t < 24.4 ? 11 : 16;
  return (
    <group position={[MACHINE.x, 0, MACHINE.z]}>
      {/* smart parking meter kiosk (hero landmark) */}
      <Box pos={[0, 1.8, 0]} size={[MACHINE.w, MACHINE.h, 0.92]} color="#1466b8" rough={0.55} />
      <Box pos={[0, 3.72, 0]} size={[2.34, 0.24, 1.0]} color="#0d4a86" rough={0.5} />
      <mesh position={[0, 3.42, 0.48]} renderOrder={3}>
        <planeGeometry args={[1.95, 0.42]} />
        <meshBasicMaterial map={signTex('parking', 'PARKING', '', '#ffd968', '#0d3a66')} />
      </mesh>
      {/* ticket board: pink tickets accumulate (cause->effect visible) */}
      <Box pos={[-0.5, 2.05, 0.4]} size={[1.08, 2.3, 0.1]} color="#eaf4ff" rough={0.4} />
      {Array.from({length: 16}, (_, i) => {
        const col = i % 4, row = Math.floor(i / 4);
        const on = i < ticketCount;
        return (
          <group key={i} position={[-0.86 + col * 0.26, 2.92 - row * 0.52, 0.47]}
            rotation={[0, 0, ((i * 37) % 13 - 6) * 0.03]}>
            <Box pos={[0, 0, 0]} size={[0.21, 0.4, 0.03]}
              color={on ? TICKET_PINKS[i % 4] : '#d5e4f2'} rough={0.85} />
            {on && <Box pos={[0, 0.1, 0.02]} size={[0.15, 0.05, 0.01]} color="#a11f31" />}
          </group>
        );
      })}
      {/* printed ticket sliding out (hook + quota beat) */}
      {(t < 2.4 || (t >= 6.2 && t < 7.6)) && (
        <group position={[0.42, 1.62 - (t < 2.4 ? print1 : print2) * 0.34, 0.52]}
          rotation={[0, 0, 0.05]}>
          <Box pos={[0, 0, 0]} size={[0.52, 0.72, 0.03]} color="#ffd1e0" rough={0.85} />
          <Box pos={[0, 0.18, 0.02]} size={[0.4, 0.1, 0.01]} color="#a11f31" />
          <Box pos={[0, -0.05, 0.02]} size={[0.4, 0.05, 0.01]} color="#7a8095" />
          <Box pos={[0, -0.18, 0.02]} size={[0.4, 0.05, 0.01]} color="#7a8095" />
        </group>
      )}
      {/* display (reveal-gated text, bright screen: no dark insert) */}
      <group position={[0.4, 2.78, 0.58]} scale={[1, flip, 1]}>
        <mesh renderOrder={6}>
          <planeGeometry args={[1.02, 0.54]} />
          <meshBasicMaterial map={displayTex(state.display, t >= 45.4)}
            color={new THREE.Color(0.92, 0.92, 0.92)} toneMapped={false} />
        </mesh>
        {state.burst > 0.03 && <Halo position={[0, 0, 0.3]} scale={1.9} color="#ffd968" opacity={0.5 * state.burst} />}
      </group>
      {/* coin slot + label + buttons (full slot readable, crop fix) */}
      <Box pos={[0.83, 2.18, 0.47]} size={[0.34, 0.5, 0.06]} color="#d8dee8" rough={0.35} />
      <Box pos={[0.83, 2.3, 0.51]} size={[0.05, 0.22, 0.03]} color="#17142e" />
      <mesh position={[0.83, 2.02, 0.51]}><circleGeometry args={[0.06, 20]} />
        <meshBasicMaterial color="#39d5f0" /></mesh>
      <mesh position={[0.83, 1.86, 0.5]} renderOrder={3}>
        <planeGeometry args={[0.34, 0.13]} />
        <meshBasicMaterial map={signTex('coins', 'COINS', '', '#ffffff', '#0d3a66')} />
      </mesh>
      {[0, 1, 2].map((r) => [0, 1, 2].map((col) => (
        <Box key={`${r}-${col}`} pos={[0.28 + col * 0.17, 2.3 - r * 0.17, 0.48]}
          size={[0.12, 0.12, 0.04]} color="#f0f2f8" rough={0.5} />
      )))}
      <Box pos={[0.42, 1.98, 0.48]} size={[0.62, 0.09, 0.05]} color="#17142e" />
      <Box pos={[-0.1, 0.55, 0.44]} size={[1.7, 0.72, 0.1]} color="#0d4a86" rough={0.6} />
      <Box pos={[-0.1, 0.88, 0.5]} size={[1.7, 0.07, 0.05]} color="#ffd968" />
      <mesh position={[-0.1, 0.55, 0.51]} renderOrder={3}>
        <planeGeometry args={[1.4, 0.34]} />
        <meshBasicMaterial map={signTex('payhere', 'PAY FINES HERE', '', '#ffffff', '#a11f31')} />
      </mesh>
    </group>
  );
};
const LedgerInsert: React.FC<{state: FrameState}> = ({state}) => {
  const grow = clamp01((state.t - 24.4) / 1.0);
  const tex = canvasTex('parkledger', 640, 800, (c) => {
    c.fillStyle = '#fff8e8'; c.fillRect(0, 0, 640, 800);
    c.fillStyle = '#0d3a66'; c.textAlign = 'center';
    c.font = '900 56px "Noto Sans", sans-serif'; c.fillText('TOWN LEDGER', 320, 84);
    c.font = '800 38px "Noto Sans", sans-serif'; c.fillStyle = '#7a8095';
    c.fillText('tickets written', 320, 168);
    c.fillStyle = '#a11f31'; c.font = '900 104px "Noto Sans", sans-serif';
    c.fillText('10,000', 320, 282);
    c.fillStyle = '#7a8095'; c.font = '800 38px "Noto Sans", sans-serif';
    c.fillText('town owes itself', 320, 386);
    c.fillStyle = '#a11f31'; c.font = '900 92px "Noto Sans", sans-serif';
    c.fillText('$1,000,000', 320, 488);
    c.strokeStyle = '#1466b8'; c.lineWidth = 8; c.strokeRect(96, 528, 448, 92);
    c.fillStyle = '#1466b8'; c.font = '900 50px "Noto Sans", sans-serif';
    c.fillText('PAID TO ITSELF', 320, 590);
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
const PoliceCar: React.FC<{x: number; z: number; rotY?: number; tickets: number; body?: string; label?: string}> =
({x, z, rotY = 0, tickets, body = '#f4f8fc', label = 'POLICE'}) => (
  <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
    <Box pos={[0, 0.62, 0]} size={[3.1, 0.72, 1.35]} color={body} rough={0.45} />
    <Box pos={[-0.15, 1.22, 0]} size={[1.7, 0.62, 1.24]} color="#bfe3ff" rough={0.25} />
    <Box pos={[-0.15, 1.56, 0]} size={[1.8, 0.1, 1.3]} color={body} rough={0.45} />
    <Box pos={[0, 0.62, 0.69]} size={[3.12, 0.3, 0.03]} color="#1466b8" />
    <mesh position={[0, 0.62, 0.71]} renderOrder={3}>
      <planeGeometry args={[1.5, 0.3]} />
      <meshBasicMaterial map={signTex(`car${label}`, label, '', '#1466b8', '#ffffff')} />
    </mesh>
    {[-1.05, 1.05].map((wx) => [-0.62, 0.62].map((wz) => (
      <mesh key={`${wx}${wz}`} position={[wx, 0.34, wz]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 0.22, 20]} />
        <meshStandardMaterial color="#232c4e" roughness={0.7} />
      </mesh>
    )))}
    <Box pos={[-0.42, 1.68, 0]} size={[0.5, 0.14, 0.4]} color="#e63b4e" rough={0.3} />
    <Box pos={[0.14, 1.68, 0]} size={[0.5, 0.14, 0.4]} color="#1466b8" rough={0.3} />
    {Array.from({length: tickets}, (_, i) => (
      <group key={i} position={[0.55 - i * 0.34, 1.28 + (i % 2) * 0.1, 0.64]}
        rotation={[0, 0, ((i * 29) % 11 - 5) * 0.04]}>
        <Box pos={[0, 0, 0]} size={[0.3, 0.42, 0.02]} color="#ffd1e0" rough={0.85} />
        <Box pos={[0, 0.11, 0.015]} size={[0.22, 0.07, 0.01]} color="#a11f31" />
      </group>
    ))}
  </group>
);
const EXTRA_TOPS = ['#7a5cff', '#39d5f0', '#ff5d8f', '#7ac74f', '#ffb020', '#5d8fff'];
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
    rr(c, 548, 596, 74, 104, 12); fs(c, '#ffd1e0', 9); // pink ticket in hand
    rr(c, 560, 614, 50, 14, 4); c.fillStyle = '#a11f31'; c.fill();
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
    const drift = (frame / PARK_FPS) * (0.05 + d * 0.06);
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
      2.78 + Math.sin(ang) * rad * 0.8 - burst * burst * 0.7, -0.6 + cc * 0.5);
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
const Set: React.FC<{state: FrameState; frame: number}> = ({state, frame}) => {
  const t = state.t;
  const pinkCars = t < 6.3 ? 1 : t < 9.5 ? 3 : 5;
  return (
  <group>
    {/* light concrete square with parking bays (bright value, textured) */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1]} receiveShadow>
      <planeGeometry args={[34, 26]} />
      <meshStandardMaterial map={floorTex()} roughness={0.9} />
    </mesh>
    {[-3.4, -1.15, 1.1, 3.35].map((x) => (
      <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.014, -0.4]}>
        <planeGeometry args={[0.14, 5.2]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    ))}
    {/* sky + sun glow camera-left (one lighting truth) */}
    <mesh position={[0, 7.5, -9]}>
      <planeGeometry args={[44, 16]} />
      <meshBasicMaterial map={skyTex()} />
    </mesh>
    <Halo position={[-6.5, 7.6, -8.4]} scale={5.5} color="#fff2d8" opacity={0.55} />
    {/* TOWN HALL landmark facade: bay grammar, columns, gable roof */}
    <group position={[-0.6, 0, -5.4]}>
      <Box pos={[0, 2.6, 0]} size={[9.6, 5.2, 0.5]} color="#fdeed3" />
      <Box pos={[0, 5.32, 0.1]} size={[10.0, 0.3, 0.9]} color="#c65a3a" />
      <mesh position={[0, 5.95, 0]} scale={[1, 1, 0.16]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[4.4, 1.25, 4]} />
        <meshStandardMaterial color="#d97a52" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 4.62, 0.28]} renderOrder={3}>
        <planeGeometry args={[3.4, 0.72]} />
        <meshBasicMaterial map={signTex('townhall', 'TOWN HALL', '', '#0d3a66', '#ffd968')} />
      </mesh>
      {[-3.6, -1.8, 1.8, 3.6].map((x) => (
        <group key={x} position={[x, 0, 0.32]}>
          <mesh position={[0, 2.5, 0]}><cylinderGeometry args={[0.17, 0.19, 4.4, 12]} />
            <meshStandardMaterial color="#fff8e8" roughness={0.8} /></mesh>
          <Box pos={[0, 4.78, 0]} size={[0.52, 0.18, 0.4]} color="#e8d9bd" />
        </group>
      ))}
      {[-2.7, 2.7].map((x) => (
        <group key={x} position={[x, 2.9, 0.27]}>
          <mesh><planeGeometry args={[1.1, 1.7]} />
            <meshBasicMaterial color={new THREE.Color(0.82, 0.94, 1.05)} toneMapped={false} /></mesh>
          <Box pos={[0, 0, 0.03]} size={[0.07, 1.7, 0.04]} color="#ffffff" />
          <Box pos={[0, 0, 0.03]} size={[1.1, 0.07, 0.04]} color="#ffffff" />
        </group>
      ))}
      <Box pos={[0, 1.55, 0.27]} size={[1.3, 3.1, 0.12]} color="#8a5a3b" />
      <mesh position={[0, 3.55, 0.3]}><circleGeometry args={[0.4, 28]} />
        <meshBasicMaterial color="#ffffff" /></mesh>
      <Box pos={[0, 3.66, 0.33]} size={[0.05, 0.28, 0.02]} color="#17142e" />
      <Box pos={[0.1, 3.55, 0.33]} size={[0.24, 0.05, 0.02]} color="#a11f31" />
    </group>
    {/* shops left/right: coherent zones, signage tells the story */}
    {([[-5.6, 'BAKERY', '#ff8fb3', '#7a1f3d'], [5.2, 'CAFE', '#12b5a5', '#ffffff']] as const).map(
      ([x, name, bg, fg]) => (
      <group key={name} position={[x, 0, -4.7]}>
        <Box pos={[0, 1.9, 0]} size={[3.0, 3.8, 0.5]} color="#fdf0d8" />
        <Box pos={[0, 3.95, 0.1]} size={[3.3, 0.32, 0.8]} color="#c65a3a" />
        <mesh position={[0, 3.35, 0.28]} renderOrder={3}>
          <planeGeometry args={[1.9, 0.55]} />
          <meshBasicMaterial map={signTex(name, name, '', bg, fg)} />
        </mesh>
        <mesh position={[0, 1.85, 0.27]}>
          <planeGeometry args={[2.0, 1.7]} />
          <meshBasicMaterial color={new THREE.Color(0.86, 0.96, 1.04)} toneMapped={false} />
        </mesh>
        <Box pos={[0, 2.85, 0.45]} size={[2.5, 0.12, 0.9]} color={bg} />
      </group>
    ))}
    {/* trees + lamps (dappled daylight dressing) */}
    {[-4.3, 4.1].map((x, i) => (
      <group key={x} position={[x, 0, -3.1]}>
        <mesh position={[0, 1.1, 0]}><cylinderGeometry args={[0.14, 0.2, 2.2, 10]} />
          <meshStandardMaterial color="#8a5a3b" roughness={0.95} /></mesh>
        {[[0, 3.0, 0, 1.05], [-0.65, 2.55, 0.15, 0.72], [0.65, 2.6, -0.1, 0.78]].map(
          ([cx, cy, cz, r], j) => (
          <mesh key={j} position={[cx, cy + Math.sin(frame * 0.03 + i + j) * 0.03, cz]}>
            <sphereGeometry args={[r, 16, 12]} />
            <meshStandardMaterial color={j ? '#3fae62' : '#2e9e5b'} roughness={0.95} flatShading />
          </mesh>
        ))}
      </group>
    ))}
    {/* town vehicles: police car (hero evidence) + fire truck + mayor car */}
    <PoliceCar x={-2.45} z={-3.0} rotY={0.1} tickets={Math.min(pinkCars, 4)} />
    <PoliceCar x={3.55} z={-3.2} tickets={t < 9.5 ? 0 : 3} body="#e63b4e" label="FIRE" />
    {/* queue rope to the meter */}
    {[-2.2, -0.9, 0.4].map((x) => (
      <group key={x} position={[x, 0, -2.05]}>
        <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.035, 0.035, 1.0, 10]} />
          <meshStandardMaterial color="#8a93a8" roughness={0.35} /></mesh>
        <mesh position={[0, 1.02, 0]}><sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial color="#ffd968" roughness={0.3} /></mesh>
      </group>
    ))}
    {[-1.55, -0.25].map((x) => (
      <mesh key={x} position={[x, 0.92, -2.05]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 1.3, 10]} />
        <meshStandardMaterial color="#1466b8" roughness={0.8} />
      </mesh>
    ))}
    <ParkingKiosk state={state} frame={frame} />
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
export const CerpungParking: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const state = poseAt(frame);
  const cap = state.caption;
  const capScale = cap ? (cap.highlight ? 1.22 : 1) + 0.12 * Math.max(0, 1 - cap.wordAge / 5) : 1;
  return (
    <AbsoluteFill style={{backgroundColor: '#bfe9ff'}}>
      <ThreeCanvas width={width} height={height} shadows
        gl={{antialias: true, powerPreference: 'high-performance'}}
        camera={{fov: 46, near: 0.1, far: 120, position: [0, 3, 12]}}
        onCreated={({gl, scene}) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = LIGHTING.exposure;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          scene.background = new THREE.Color('#bfe9ff');
          scene.fog = new THREE.Fog('#d8f0ff', 24, 64);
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
      <Audio src={staticFile('cerpung-parking-48s.m4a')} />
    </AbsoluteFill>
  );
};
