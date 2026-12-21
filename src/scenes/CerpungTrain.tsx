// CerpungTrain — 65s benchmark "The Last Stop Isn't on the Map".
// Basis: CerpungLibrary card engine (FK 3-segment arms w/ elbow+wrist lag,
// rim shader per character, contact shadows, static center caption) copied
// and re-skinned for a living snowy night train. Data: cerpungTrainData.
// AUDIO: public/cerpung-train-65s.m4a (Pocket/Kokoro VO + music/SFX, -14 LUFS).
import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Halo, Post, radialTexture} from './CerpungStoryTest';
import {
  CAPTION_ANCHOR, CARD_H, CARD_W, CharState, FrameState, LIGHTING,
  TRAIN_FPS, TRAIN_FRAMES, Who, fkPoints, isBlinking, mulberry, poseAt,
} from './cerpungTrainData';
import {mulberry32} from '../lib/rng';

export {TRAIN_FPS, TRAIN_FRAMES};
const OUTLINE = '#141126';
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
  elias: {skin: '#f0b98c', skinShade: '#dd9a68', hair: '#e8eaf2', top: ['#2b4a8f', '#1c3266'],
    sleeve: '#24407c', pants: '#1c2a4e', shoe: '#3a2a1c', rim: '#ffb45e'},
  vex: {skin: '#e8a878', skinShade: '#cf8757', hair: '#191921', top: ['#8f2438', '#621627'],
    sleeve: '#7c1e30', pants: '#2a2438', shoe: '#191921', rim: '#ff5a6e'},
  bram: {skin: '#c98a5e', skinShade: '#ad6f45', hair: '#2a1c14', top: ['#4a5568', '#333d4e'],
    sleeve: '#404a5c', pants: '#2c3444', shoe: '#191921', rim: '#ff9d3c'},
  sable: {skin: '#8a5a3b', skinShade: '#71482e', hair: '#111111', top: ['#3d5a4c', '#2a4236'],
    sleeve: '#35503f', pants: '#24382c', shoe: '#191921', rim: '#5ee8a8'},
  rosa: {skin: '#d99a68', skinShade: '#bd7f50', hair: '#3a2618', top: ['#2bb3a3', '#1d8a7d'],
    sleeve: '#25a08f', pants: '#33549e', shoe: '#5e3c22', rim: '#7ae6f7'},
  wren: {skin: '#f8c69c', skinShade: '#efa97e', hair: '#6e3a1c', top: ['#ffb020', '#f08c1a'],
    sleeve: '#f59e1b', pants: '#7a3a5e', shoe: '#e63b4e', rim: '#ffe27a'},
  milo: {skin: '#f8c69c', skinShade: '#efa97e', hair: '#2a1c14', top: ['#7ab8ff', '#4a8fe8'],
    sleeve: '#6aa8f2', pants: '#a8d8ff', shoe: '#ff8fb3', rim: '#a8e6ff'},
};
const MASKED: Who[] = ['vex', 'bram', 'sable'];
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
  const masked = MASKED.includes(s.who);
  const blink = isBlinking(frame, s.who.length * 17 + 31) && e.eye > 0.4;
  if (e.blush > 0.03 && !masked) for (const sg of [-1, 1]) {
    c.beginPath(); c.arc(cx + sg * 88, cy + 52, 30, 0, Math.PI * 2);
    c.fillStyle = `rgba(244,120,120,${0.5 * e.blush})`; c.fill();
  }
  for (const sg of [-1, 1]) {
    const far = Math.sign(t) === -sg && Math.abs(t) > 0.2;
    const x = cx + sg * 56 * (far ? 0.74 : 1) + t * 20;
    const r = 27 * (far ? 0.84 : 1) * (0.75 + e.eye * 0.35);
    if (blink || e.eye < 0.42) {
      c.beginPath(); c.arc(x, cy - r * 0.3, r * 0.95, Math.PI * 0.15, Math.PI * 0.85);
      c.lineWidth = 11; c.strokeStyle = masked ? '#ffffff' : OUTLINE; c.lineCap = 'round'; c.stroke();
    } else {
      c.beginPath(); c.ellipse(x, cy, r * 0.84, r, 0, 0, Math.PI * 2); fs(c, '#f4f8fc', 7);
      const lookX = s.pupil.x * r * 0.5, lookY = s.pupil.y * r * 0.38 + 2;
      circle(c, x + lookX, cy + lookY, r * 0.48, '#20203c', 0.1);
      circle(c, x + lookX + r * 0.17, cy + lookY - r * 0.16, r * 0.17, '#ffffff', 0.1);
    }
    if (!masked) {
      const browY = cy - 60 - e.brow * 15;
      const inner = e.brow < 0 ? -e.brow * 17 : 0;
      c.beginPath();
      c.moveTo(x - sg * 36, browY + (sg === 1 ? inner : 0));
      c.quadraticCurveTo(x, browY - 14, x + sg * 36, browY + (sg === -1 ? inner : 0));
      c.lineWidth = 13; c.strokeStyle = CAST[s.who].hair; c.lineCap = 'round'; c.stroke();
    }
  }
  if (s.who === 'elias') for (const sg of [-1, 1]) {
    c.beginPath(); c.arc(cx + sg * 56 + t * 20, cy, 40, 0, Math.PI * 2);
    c.lineWidth = 7; c.strokeStyle = '#c9a24a'; c.stroke();
  }
  if (!masked) {
    c.beginPath(); c.ellipse(cx + t * 26, cy + 42, 13, 17, 0, 0, Math.PI * 2);
    fs(c, CAST[s.who].skinShade, 6);
  }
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
  if (s.prop === 'none' || s.prop === 'cat') return;
  const {w, handAng} = fkPoints('R', s.armR);
  if (s.prop === 'map') { // route map: OLD BRIDGE vs MILL CREEK dot
    c.save(); c.translate(420 + s.turn * 14, 478); c.scale(0.6, 0.6);
    c.rotate(-0.04 + Math.sin(frame * 0.11) * 0.012);
    rr(c, -185, -175, 370, 350, 12); fs(c, '#e3d3ae', 10);
    c.strokeStyle = '#8a93a8'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-160, 90); c.quadraticCurveTo(-40, 40, 30, 10); c.stroke();
    c.beginPath(); c.moveTo(30, 10); c.quadraticCurveTo(90, -50, 150, -95); c.stroke();
    c.beginPath(); c.moveTo(30, 10); c.quadraticCurveTo(95, 55, 155, 105); c.stroke();
    circle(c, 30, 10, 13, '#20203c', 5);
    c.textAlign = 'center'; c.fillStyle = '#a11f31';
    c.font = '900 34px "Noto Sans", sans-serif'; c.fillText('OLD BRIDGE', 60, -128);
    c.font = '800 24px "Noto Sans", sans-serif'; c.fillText('WEIGHT LIMIT', 60, -92);
    // cracked bridge glyph
    c.strokeStyle = '#a11f31'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(95, -78); c.lineTo(118, -52); c.lineTo(104, -34); c.lineTo(128, -12); c.stroke();
    c.fillStyle = '#1f7a44'; c.font = '900 32px "Noto Sans", sans-serif';
    c.fillText('MILL CREEK', 72, 152);
    circle(c, 155, 105, 12, '#1f7a44', 5);
    c.fillStyle = '#0d3a66'; c.font = '800 24px "Noto Sans", sans-serif';
    c.fillText('MILE 9', -108, 128);
    c.restore();
  } else if (s.prop === 'lantern') { // brass lantern, warm source in hand
    const px = w.x + 34, py = w.y + 66 + Math.sin(frame * 0.23) * 6;
    const gl = c.createRadialGradient(px, py, 8, px, py, 130);
    gl.addColorStop(0, 'rgba(255,214,120,0.95)'); gl.addColorStop(1, 'rgba(255,170,60,0)');
    c.beginPath(); c.arc(px, py, 130, 0, Math.PI * 2); c.fillStyle = gl; c.fill();
    capsule(c, w.x, w.y, px, py - 62, '#8a6a2a', 13);
    rr(c, px - 46, py - 62, 92, 128, 16); fs(c, '#c9a24a', 10);
    rr(c, px - 32, py - 44, 64, 92, 12); fs(c, '#ffe9a8', 7);
    c.beginPath(); c.ellipse(px, py + 4 + Math.sin(frame * 0.5) * 3, 17, 30, 0, 0, Math.PI * 2);
    fs(c, '#ff9d3c', 5);
    rr(c, px - 52, py + 62, 104, 20, 8); fs(c, '#8a6a2a', 8);
    drawHand(c, s.who, w, handAng, 'R', 0, 1);
  } else if (s.prop === 'key') { // big brake key
    const px = w.x + 30, py = w.y - 120 + Math.sin(frame * 0.3) * 4;
    const gl = c.createRadialGradient(px - 14, py - 16, 6, px, py, 80);
    gl.addColorStop(0, '#ffeeb0'); gl.addColorStop(0.7, '#f5c542'); gl.addColorStop(1, '#c98a1b');
    circle(c, px - 36, py - 32, 34, gl as unknown as string, 10);
    circle(c, px - 36, py - 32, 15, '#fff8e8', 7);
    capsule(c, px - 12, py - 12, px + 58, py + 44, '#f5c542', 22);
    capsule(c, px + 38, py + 26, px + 38, py + 58, '#f5c542', 17);
    capsule(c, px + 60, py + 44, px + 60, py + 70, '#f5c542', 17);
    drawHand(c, s.who, w, handAng, 'R', 0.4, 1);
  } else if (s.prop === 'note') {
    c.save(); c.translate(w.x + 26, w.y - 46); c.rotate(0.14);
    rr(c, -72, -52, 144, 104, 10); fs(c, '#fff8e8', 8);
    c.fillStyle = '#0d3a66'; c.textAlign = 'center';
    c.font = '900 26px "Noto Sans", sans-serif'; c.fillText('SLOW', 0, -14);
    c.fillStyle = '#a11f31'; c.fillText('MILE 9', 0, 22);
    c.restore();
    drawHand(c, s.who, w, handAng, 'R', 0, 1);
  } else if (s.prop === 'bag') { // money bag held low
    const px = 420, py = 668 + Math.sin(frame * 0.2) * 5;
    c.beginPath(); c.ellipse(px, py, 118, 104, 0, 0, Math.PI * 2);
    fs(c, grad(c, py - 110, py + 110, '#7ac74f', '#4a8f35'), 12);
    rr(c, px - 44, py - 128, 88, 44, 14); fs(c, '#c9a24a', 9);
    c.fillStyle = '#ffffff'; c.textAlign = 'center';
    c.font = '900 92px "Noto Sans", sans-serif'; c.fillText('$', px, py + 34);
  }
}
function drawCharacter(c: CanvasRenderingContext2D, s: CharState, frame: number) {
  const spec = CAST[s.who], t = s.turn;
  drawArm(c, s, 'R', s.prop === 'none');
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
    if (s.who === 'elias') { // uniform: gold buttons + badge + belt
      for (let i = 0; i < 4; i++) circle(c, 420 + t * 12, 452 + i * 58, 13, '#ffd968', 6);
      rr(c, 492, 472, 64, 44, 9); fs(c, '#ffd968', 7);
      c.fillStyle = '#1c3266'; c.font = '900 26px "Noto Sans", sans-serif';
      c.textAlign = 'center'; c.fillText('E', 524, 504);
      rr(c, 258, 648, 324, 42, 10); fs(c, '#141c33', 8);
      rr(c, 392, 654, 56, 30, 7); fs(c, '#ffd968', 6);
    } else if (s.who === 'vex') { // coat lapels + belt
      c.beginPath(); c.moveTo(360 + t * 12, 398); c.lineTo(420 + t * 12, 545);
      c.lineTo(480 + t * 12, 398); c.lineTo(516 + t * 12, 398); c.lineTo(420 + t * 12, 700);
      c.lineTo(324 + t * 12, 398); c.closePath(); fs(c, '#2a2438', 9);
      rr(c, 258, 648, 324, 42, 10); fs(c, '#191921', 8);
      rr(c, 392, 654, 56, 30, 7); fs(c, '#c9ccd4', 6);
    } else if (s.who === 'bram' || s.who === 'sable') { // colored scarf
      const scarf = s.who === 'bram' ? '#ff8c1a' : '#2ee8a8';
      rr(c, 322 + t * 12, 392, 196, 52, 24); fs(c, scarf, 9);
      rr(c, 452 + t * 12, 432, 52, 128, 14); fs(c, scarf, 9);
      rr(c, 452 + t * 12, 528, 52, 20, 6); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fill();
    } else if (s.who === 'rosa') { // overalls bib + straps + gloves hint
      rr(c, 336 + t * 12, 468, 168, 196, 16); fs(c, '#33549e', 10);
      capsule(c, 368 + t * 12, 404, 368 + t * 12, 480, '#33549e', 34);
      capsule(c, 472 + t * 12, 404, 472 + t * 12, 480, '#33549e', 34);
      circle(c, 368 + t * 12, 492, 14, '#ffd968', 6);
      circle(c, 472 + t * 12, 492, 14, '#ffd968', 6);
      rr(c, 386 + t * 12, 548, 68, 56, 10); fs(c, '#2a4585', 8);
    } else if (s.who === 'wren') { // red scarf + zipper
      capsule(c, 420 + t * 12, 430, 420 + t * 12, 690, '#c97a12', 13);
      rr(c, 322 + t * 12, 392, 196, 52, 24); fs(c, '#e63b4e', 9);
      rr(c, 330 + t * 12, 432, 52, 118, 14); fs(c, '#e63b4e', 9);
    } else if (s.who === 'milo') { // pajama stripes under oversized coat
      for (let i = 0; i < 4; i++) {
        rr(c, 262, 478 + i * 56, 316, 24, 10);
        c.fillStyle = 'rgba(255,255,255,0.75)'; c.fill();
      }
      circle(c, 420 + t * 12, 470, 13, '#ffffff', 6);
      circle(c, 420 + t * 12, 540, 13, '#ffffff', 6);
    }
  }
  circle(c, 318 + t * 8, 446, 37, spec.sleeve, 9);
  circle(c, 522 + t * 8, 446, 37, spec.sleeve, 9);
  const hx = 420 + t * 26, hy = 238, headR = 144;
  if (s.who === 'wren' || s.who === 'rosa') { // ponytail sway
    const sway = Math.sin(frame * 0.24) * 8;
    capsule(c, hx - t * 90, hy - 92, hx - t * 128 + sway, hy + 128, spec.hair, 62);
    circle(c, hx - t * 128 + sway, hy + 138, 30, spec.hair, 9);
  }
  circle(c, hx - headR + 6, hy + 16, 27, spec.skin, 9);
  circle(c, hx + headR - 6, hy + 16, 27, spec.skin, 9);
  const fg = c.createRadialGradient(hx + 52, hy - 62, 30, hx, hy, headR + 30);
  fg.addColorStop(0, spec.skin); fg.addColorStop(0.72, spec.skin); fg.addColorStop(1, spec.skinShade);
  circle(c, hx, hy, headR, s.back ? spec.hair : fg as unknown as string, 13);
  if (!s.back && MASKED.includes(s.who)) {
    // mask band across eyes; Vex = black/white split, Bram/Sable plain
    c.save();
    c.beginPath(); c.arc(hx, hy, headR - 4, 0, Math.PI * 2); c.clip();
    if (s.who === 'vex') {
      c.fillStyle = '#23232e'; c.fillRect(hx - headR, hy - 86, headR, 168);
      c.fillStyle = '#d5d5e2'; c.fillRect(hx, hy - 86, headR, 168);
    } else {
      c.fillStyle = s.who === 'bram' ? '#e8e2d4' : '#2a2a38';
      c.fillRect(hx - headR, hy - 86, headR * 2, 168);
    }
    c.restore();
    c.beginPath(); c.arc(hx, hy, headR - 4, Math.PI * 1.18, Math.PI * 1.82);
    c.lineWidth = 12; c.strokeStyle = OUTLINE; c.stroke();
    c.beginPath(); c.moveTo(hx - headR + 14, hy + 82);
    c.quadraticCurveTo(hx, hy + 112, hx + headR - 14, hy + 82);
    c.lineWidth = 11; c.strokeStyle = OUTLINE; c.stroke();
    // hood / hair cap above mask
    c.beginPath(); c.arc(hx, hy - 40, headR - 8, Math.PI * 1.05, Math.PI * 1.95);
    c.quadraticCurveTo(hx, hy - 122, hx - headR + 12, hy - 52); c.closePath();
    fs(c, spec.hair, 11);
  } else if (!s.back && s.who === 'elias') {
    // white beard (mouth stays visible above it) + conductor cap
    c.beginPath(); c.ellipse(hx + t * 18, hy + 128, 104, 66, 0, 0, Math.PI);
    fs(c, grad(c, hy + 60, hy + 200, '#f4f6fb', '#c9ccd4'), 10);
    c.beginPath(); c.ellipse(hx + t * 22, hy + 74, 52, 17, 0, 0, Math.PI * 2);
    fs(c, '#e8eaf2', 7); // mustache
    rr(c, hx - 118, hy - headR - 6, 236, 74, 26); fs(c, '#1c3266', 11);
    rr(c, hx - 132, hy - headR + 58, 264, 30, 14); fs(c, '#141c33', 9);
    circle(c, hx, hy - headR + 30, 20, '#ffd968', 7);
  } else if (!s.back && s.who === 'rosa') {
    c.beginPath(); c.arc(hx, hy - 30, headR - 2, Math.PI * 1.03, Math.PI * 1.97);
    c.quadraticCurveTo(hx, hy - 128, hx - headR + 6, hy - 52); c.closePath();
    fs(c, grad(c, hy - 180, hy - 50, '#4a3220', '#2c1c10'), 11);
    rr(c, hx - 112, hy - headR + 2, 224, 62, 24); fs(c, '#33549e', 11); // engineer cap
    rr(c, hx - 30, hy - headR + 56, 176, 26, 12); fs(c, '#24407c', 9);
    circle(c, hx - 62, hy - headR + 32, 16, '#ffd968', 6);
  } else if (!s.back && s.who === 'wren') {
    circle(c, hx - t * 66, hy - headR + 16, 46, spec.hair, 11);
    c.beginPath(); c.arc(hx, hy - 28, headR - 2, Math.PI * 1.03, Math.PI * 1.97);
    c.quadraticCurveTo(hx + 40, hy - 102, hx - 30, hy - 110);
    c.quadraticCurveTo(hx - 96, hy - 92, hx - headR + 6, hy - 34);
    c.closePath(); fs(c, grad(c, hy - 170, hy - 40, '#8a4c24', '#5e3013'), 11);
    rr(c, hx - 108, hy - 106, 216, 26, 13); fs(c, '#e63b4e', 8);
  } else if (!s.back && s.who === 'milo') {
    c.beginPath(); c.arc(hx, hy - 34, headR - 4, Math.PI * 1.04, Math.PI * 1.96);
    c.quadraticCurveTo(hx + 60, hy - 96, hx - 20, hy - 104);
    c.quadraticCurveTo(hx - 100, hy - 88, hx - headR + 8, hy - 44);
    c.closePath(); fs(c, grad(c, hy - 175, hy - 45, '#3a2618', '#241610'), 11);
    circle(c, hx + 40, hy - 128, 26, spec.hair, 9); // cowlick tuft
  }
  if (!s.back) drawFace(c, s, hx, hy + 6, frame);
  drawArm(c, s, 'L');
  drawProp(c, s, frame);
  // snow dusting on shoulders/hat (night snow world)
  c.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [sx, sy, sr] of [[318, 414, 30], [522, 414, 30], [420, 96, 44]] as const) {
    c.beginPath(); c.ellipse(sx + t * 10, sy, sr, sr * 0.36, 0, Math.PI, Math.PI * 2); c.fill();
  }
}
function charTexture(s: CharState, frame: number): THREE.CanvasTexture {
  const q = (v: number) => Math.round(v * 20) / 20;
  const key = ['train', s.who, q(s.expr.brow), q(s.expr.eye), q(s.expr.mouth),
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
  const shadowTex = useMemo(() => radialTexture('rgba(4,8,28,0.95)', 'rgba(4,8,28,0)'), []);
  const h = s.height, w = h * (W / H);
  const rimDir: [number, number] = [0.62, 0.78]; // warm lantern/window side
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uMap: {value: tex}, uRim: {value: new THREE.Color(CAST[s.who].rim)},
      uDir: {value: new THREE.Vector2(rimDir[0], rimDir[1])},
      uRimAmt: {value: 0.85},
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `
      uniform sampler2D uMap; uniform vec3 uRim; uniform vec2 uDir; uniform float uRimAmt; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(uMap, vUv);
        if (c.a < 0.03) discard;
        float aOut = texture2D(uMap, vUv + uDir * vec2(0.0075, 0.006)).a;
        float rimBand = clamp((c.a - aOut) * 1.8, 0.0, 1.0);
        vec3 col = c.rgb * (0.9 + vUv.y * 0.12);
        col = mix(col, uRim, rimBand * uRimAmt);
        gl_FragColor = vec4(col, c.a);
      }`,
    transparent: true,
  }), [tex, s.who]);
  const breath = 1 + 0.011 * Math.sin((frame * Math.PI * 2) / 84 + s.who.length);
  const sy = s.squash * breath, sx = 1 - (sy - 1) * 0.65;
  const sd: [number, number] = [-0.5, 0.35];
  const puff = Math.max(0, Math.sin(frame * 0.075 + s.who.length * 2.1));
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
          <mesh position={[-0.035, h / 2, -0.05]} scale={[1.028, 1.02, 1]} renderOrder={2}>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial map={tex} color={CAST[s.who].rim} transparent
              opacity={LIGHTING.glowCap} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0, h / 2, 0]} material={mat} renderOrder={4}>
            <planeGeometry args={[w, h]} />
          </mesh>
        </group>
      </group>
      {/* breath vapor in cold air */}
      {puff > 0.55 && (
        <Halo position={[s.turn * 0.55 + 0.3, h * 0.78, 0.25]} scale={0.34 + puff * 0.3}
          color="#d8e8ff" opacity={(puff - 0.55) * 0.55} />
      )}
      {s.prop === 'lantern' && (
        <Halo position={[0.85, h * 0.42, 0.3]} scale={1.7} color="#ffb45e" opacity={0.5} />
      )}
    </group>
  );
};

/* ================= set primitives ================= */
const Box: React.FC<{pos: [number, number, number]; size: [number, number, number];
  color: string; map?: THREE.Texture; rotY?: number; rotZ?: number; rough?: number; emissive?: string}> =
({pos, size, color, map, rotY = 0, rotZ = 0, rough = 0.92, emissive}) => (
  <mesh position={pos} rotation={[0, rotY, rotZ]} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} map={map} roughness={rough}
      emissive={emissive ?? '#000000'} emissiveIntensity={emissive ? 0.85 : 0} />
  </mesh>
);
const signTex = (id: string, text: string, sub: string, bg: string, fg: string) =>
  canvasTex(`tsign|${id}`, 900, 330, (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, 900, 330);
    c.lineWidth = 16; c.strokeStyle = fg; c.strokeRect(12, 12, 876, 306);
    c.fillStyle = fg; c.textAlign = 'center';
    let size = 128;
    c.font = `900 ${size}px "Noto Sans", sans-serif`;
    const w = c.measureText(text).width;
    if (w > 900 * 0.86) size = Math.floor(size * 900 * 0.86 / w);
    c.font = `900 ${size}px "Noto Sans", sans-serif`;
    c.fillText(text, 450, sub ? 152 : 198);
    if (sub) { c.font = '800 58px "Noto Sans", sans-serif'; c.fillText(sub, 450, 258); }
    // snow cap on sign
    c.fillStyle = 'rgba(255,255,255,0.92)';
    c.beginPath(); c.ellipse(450, 6, 470, 34, 0, 0, Math.PI); c.fill();
  });
const Sign: React.FC<{id: string; text: string; sub?: string; bg?: string; fg?: string;
  pos: [number, number, number]; w?: number}> =
({id, text, sub = '', bg = '#1c3266', fg = '#ffe9a8', pos, w = 3.2}) => (
  <mesh position={pos} renderOrder={3}>
    <planeGeometry args={[w, w * 330 / 900]} />
    <meshBasicMaterial map={signTex(id, text, sub, bg, fg)} />
  </mesh>
);
const Pine: React.FC<{pos: [number, number, number]; s?: number; tone?: string}> =
({pos, s = 1, tone = '#173d33'}) => (
  <group position={pos} scale={[s, s, s]}>
    <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.09, 0.13, 1, 8]} />
      <meshStandardMaterial color="#4a3220" roughness={0.95} /></mesh>
    {[1.5, 2.35, 3.1].map((y, i) => (
      <group key={y}>
        <mesh position={[0, y, 0]}><coneGeometry args={[1.05 - i * 0.27, 1.7, 10]} />
          <meshStandardMaterial color={tone} roughness={0.95} flatShading /></mesh>
        <mesh position={[0, y + 0.52, 0]}><coneGeometry args={[(1.05 - i * 0.27) * 0.55, 0.8, 10]} />
          <meshStandardMaterial color="#eaf2ff" roughness={0.9} flatShading /></mesh>
      </group>
    ))}
  </group>
);
/** Scrolling background row (parallax): items wrap around, pure fn of scroll. */
const ScrollRow: React.FC<{scroll: number; speed: number; spacing: number; z: number;
  y?: number; children: (i: number, x: number) => React.ReactNode; count?: number}> =
({scroll, speed, spacing, z, y = 0, children, count = 9}) => {
  const off = ((scroll * speed) % spacing + spacing) % spacing;
  return (
    <group position={[0, y, z]}>
      {Array.from({length: count}, (_, i) => {
        const x = (i - Math.floor(count / 2)) * spacing - off;
        return <group key={i} position={[x, 0, 0]}>{children(i, x)}</group>;
      })}
    </group>
  );
};
const WaterTower: React.FC<{pos: [number, number, number]; s?: number}> = ({pos, s = 1}) => (
  <group position={pos} scale={[s, s, s]}>
    {[-0.7, 0.7].map((x) => [-0.5, 0.5].map((z) => (
      <mesh key={`${x}${z}`} position={[x, 2.2, z]} rotation={[z * 0.18, 0, -x * 0.18]}>
        <cylinderGeometry args={[0.09, 0.09, 4.6, 8]} />
        <meshStandardMaterial color="#3a3f52" roughness={0.8} /></mesh>
    )))}
    <mesh position={[0, 5.3, 0]}><cylinderGeometry args={[1.25, 1.05, 1.9, 14]} />
      <meshStandardMaterial color="#6e4a35" roughness={0.9} flatShading /></mesh>
    <mesh position={[0, 6.55, 0]}><coneGeometry args={[1.45, 0.85, 14]} />
      <meshStandardMaterial color="#eaf2ff" roughness={0.9} flatShading /></mesh>
    <mesh position={[0, 5.3, 1.16]} renderOrder={3}>
      <planeGeometry args={[1.7, 0.62]} />
      <meshBasicMaterial map={signTex('wt', 'MILL CREEK', '', '#5e3c22', '#ffe9a8')} />
    </mesh>
    <Halo position={[0, 7.15, 0]} scale={0.55} color="#ff5a6e" opacity={0.8} />
  </group>
);
const ClockTower: React.FC<{pos: [number, number, number]; frame: number; s?: number}> =
({pos, frame, s = 1}) => {
  const sec = (frame / TRAIN_FPS) % 60;
  const ang = -sec / 60 * Math.PI * 2;
  return (
    <group position={pos} scale={[s, s, s]}>
      <Box pos={[0, 3.1, 0]} size={[1.5, 6.2, 1.2]} color="#4a3a52" rough={0.95} />
      <mesh position={[0, 6.75, 0]}><coneGeometry args={[1.25, 1.15, 4]} />
        <meshStandardMaterial color="#eaf2ff" roughness={0.9} flatShading /></mesh>
      <mesh position={[0, 5.35, 0.62]}><circleGeometry args={[0.58, 28]} />
        <meshBasicMaterial color="#fff3d8" /></mesh>
      <mesh position={[0, 5.35, 0.64]} rotation={[0, 0, ang]}>
        <boxGeometry args={[0.05, 0.5, 0.02]} />
        <meshBasicMaterial color="#e63b4e" /></mesh>
      <mesh position={[0.16, 5.5, 0.64]} rotation={[0, 0, -0.9]}>
        <boxGeometry args={[0.07, 0.4, 0.02]} />
        <meshBasicMaterial color="#20203c" /></mesh>
      <Halo position={[0, 5.35, 0.8]} scale={1.7} color="#ffe9a8" opacity={0.35} />
    </group>
  );
};
const SignalLamp: React.FC<{pos: [number, number, number]; frame: number; phase?: number}> =
({pos, frame, phase = 0}) => {
  const on = Math.sin(frame * 0.14 + phase) > 0;
  return (
    <group position={pos}>
      <mesh position={[0, 1.5, 0]}><cylinderGeometry args={[0.06, 0.06, 3, 8]} />
        <meshStandardMaterial color="#3a3f52" roughness={0.7} /></mesh>
      <Box pos={[0, 3.25, 0]} size={[0.42, 0.95, 0.3]} color="#191921" />
      <mesh position={[0, 3.48, 0.17]}><circleGeometry args={[0.13, 16]} />
        <meshBasicMaterial color={on ? '#ff4040' : '#5e1c24'} /></mesh>
      <mesh position={[0, 3.05, 0.17]}><circleGeometry args={[0.13, 16]} />
        <meshBasicMaterial color={on ? '#1c4e33' : '#2ee88a'} /></mesh>
      <Halo position={[0, on ? 3.48 : 3.05, 0.35]} scale={0.85}
        color={on ? '#ff4040' : '#2ee88a'} opacity={0.75} />
    </group>
  );
};

/* ================= particles: snow x3, steam, sparks ================= */
const Snow: React.FC<{frame: number; speed: number}> = ({frame, speed}) => {
  const layers = [
    {n: 420, size: 0.035, op: 0.55, z: -6, fall: 0.55, drift: 1.6},
    {n: 320, size: 0.065, op: 0.8, z: -2.5, fall: 0.95, drift: 3.2},
    {n: 130, size: 0.13, op: 0.5, z: 1.6, fall: 1.5, drift: 5.5}, // near, soft
  ];
  return (
    <>
      {layers.map((L, li) => {
        const geo = new THREE.BufferGeometry();
        const arr = new Float32Array(L.n * 3);
        const rng = mulberry(7000 + li * 131);
        const t = frame / TRAIN_FPS;
        for (let i = 0; i < L.n; i++) {
          const a = rng(), b = rng(), cc = rng();
          const y = 8.5 - ((b * 8.5 + t * L.fall) % 8.5);
          const x = -8 + ((a * 16 + t * L.drift * (0.35 + speed) + Math.sin(t * 1.7 + i) * 0.25) % 16);
          arr.set([x, y, L.z + cc * 1.6], i * 3);
        }
        geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
        return (
          <points key={li} geometry={geo} frustumCulled={false} renderOrder={8 + li}>
            <pointsMaterial color="#ffffff" size={L.size} transparent opacity={L.op}
              depthWrite={false} alphaMap={radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)')} />
          </points>
        );
      })}
    </>
  );
};
const Steam: React.FC<{frame: number; pos: [number, number, number]; amt?: number; drift?: number}> =
({frame, pos, amt = 1, drift = -1}) => (
  <group position={pos}>
    {Array.from({length: 9}, (_, i) => {
      const ph = ((frame / TRAIN_FPS) * 0.55 + i / 9) % 1;
      return (
        <Halo key={i}
          position={[drift * ph * 1.7 + Math.sin(ph * 9 + i) * 0.18, ph * 1.75, 0]}
          scale={(0.45 + ph * 1.6) * amt} color="#c8d6ec"
          opacity={0.17 * (1 - ph) * Math.min(1, ph * 6)} />
      );
    })}
  </group>
);
const Sparks: React.FC<{frame: number; pos: [number, number, number]; amt: number}> =
({frame, pos, amt}) => {
  if (amt <= 0) return null;
  const geo = new THREE.BufferGeometry();
  const N = 110, arr = new Float32Array(N * 3);
  const rng = mulberry(31337);
  const t = frame / TRAIN_FPS;
  for (let i = 0; i < N; i++) {
    const a = rng(), b = rng();
    const ph = (t * 2.6 + a) % 1;
    arr.set([pos[0] + (b - 0.3) * ph * 3.4, pos[1] + ph * (1 - ph) * 1.5 * (0.4 + b),
      pos[2] + (a - 0.5) * 0.5], i * 3);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  return (
    <points geometry={geo} frustumCulled={false} renderOrder={11}>
      <pointsMaterial color="#ffb020" size={0.075} transparent opacity={0.95 * amt}
        depthWrite={false} blending={THREE.AdditiveBlending}
        alphaMap={radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)')} />
    </points>
  );
};

/* ================= background passengers ================= */
const EXTRA_TOPS = ['#b79cff', '#39d5f0', '#ff8fb3', '#7ac74f', '#ffb020', '#7ab8ff', '#ff7a59', '#2ee8a8'];
const Extra: React.FC<{i: number; frame: number; frozen: boolean}> = ({i, frame, frozen}) => {
  const spots: [number, number][] = [[-2.75, -2.0], [-1.7, -2.35], [-0.55, -2.05],
    [0.6, -2.4], [1.75, -2.05], [2.8, -2.35], [-3.6, -2.6], [3.65, -2.6]];
  const [x, z] = spots[i % spots.length];
  const tex = canvasTex(`textra|${i}`, W, H, (c) => {
    const skin = ['#f0b98c', '#c98a5e', '#8a5a3b', '#f8c69c'][i % 4];
    const hair = ['#2a1c14', '#6e4525', '#111111', '#9aa0ad'][i % 4];
    capsule(c, 318, 452, 262, 640, EXTRA_TOPS[i % 8], 66);
    capsule(c, 522, 452, 578, 640, EXTRA_TOPS[i % 8], 66);
    capsule(c, 362, 700, 350, 850, '#33406e', 50);
    capsule(c, 478, 700, 490, 850, '#33406e', 50);
    c.beginPath(); c.moveTo(282, 404); c.quadraticCurveTo(420, 362, 558, 404);
    c.quadraticCurveTo(590, 560, 596, 700); c.quadraticCurveTo(420, 728, 244, 700);
    c.quadraticCurveTo(250, 560, 282, 404); c.closePath();
    fs(c, EXTRA_TOPS[i % 8], 13);
    rr(c, 322, 392, 196, 46, 22); fs(c, ['#e63b4e', '#ffd968', '#2bb3a3', '#ff8fb3'][i % 4], 8);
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
  });
  // whisper lean toward neighbour / frozen still / sleepy nod, per index
  const lean = frozen ? 0 : Math.sin(frame * 0.05 + i * 1.9) * 0.045;
  const bob = frozen ? 0 : Math.abs(Math.sin(frame * 0.11 + i * 1.7)) * 0.035;
  return (
    <group position={[x, bob, z]} rotation={[0, 0, lean]}>
      <mesh position={[0, 1.18, 0]} renderOrder={3}>
        <planeGeometry args={[2.07, 2.36]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
    </group>
  );
};
const Cat: React.FC<{pos: [number, number, number]; frame: number; s?: number}> =
({pos, frame, s = 1}) => {
  const tail = Math.round(Math.sin(frame * 0.18) * 3);
  const tex = canvasTex(`biscuit|${tail}`, 512, 512, (c) => {
    const sway = tail * 14;
    capsule(c, 330, 400, 430 + sway, 300 - Math.abs(sway), '#f08c1a', 44); // tail flick
    circle(c, 430 + sway, 292 - Math.abs(sway), 30, '#ffb020', 9);
    c.beginPath(); c.ellipse(250, 380, 130, 105, 0, 0, Math.PI * 2);
    fs(c, grad(c, 270, 490, '#ffb020', '#e07b12'), 12);
    for (const dx of [-70, 0, 70]) { // stripes
      c.beginPath(); c.moveTo(250 + dx, 300); c.quadraticCurveTo(250 + dx + 12, 380, 250 + dx, 460);
      c.lineWidth = 17; c.strokeStyle = 'rgba(160,80,10,0.65)'; c.lineCap = 'round'; c.stroke();
    }
    capsule(c, 185, 455, 175, 500, '#f59e1b', 46);
    capsule(c, 315, 455, 325, 500, '#f59e1b', 46);
    circle(c, 250, 215, 108, '#ffb020', 12);
    for (const sg of [-1, 1]) { // ears
      c.beginPath(); c.moveTo(250 + sg * 78, 140); c.lineTo(250 + sg * 108, 52);
      c.lineTo(250 + sg * 30, 102); c.closePath(); fs(c, '#f59e1b', 10);
      c.beginPath(); c.moveTo(250 + sg * 72, 126); c.lineTo(250 + sg * 88, 80);
      c.lineTo(250 + sg * 46, 104); c.closePath(); c.fillStyle = '#ff8fb3'; c.fill();
      circle(c, 250 + sg * 42, 208, 17, '#20203c', 0.1);
      circle(c, 250 + sg * 42 + 6, 201, 6, '#ffffff', 0.1);
    }
    c.beginPath(); c.ellipse(250, 248, 13, 9, 0, 0, Math.PI * 2); fs(c, '#e63b6e', 5);
    c.beginPath(); c.arc(250, 262, 26, Math.PI * 0.15, Math.PI * 0.85);
    c.lineWidth = 8; c.strokeStyle = '#7a3a12'; c.stroke();
    for (const sg of [-1, 1]) for (let i = 0; i < 3; i++) { // whiskers
      c.beginPath(); c.moveTo(250 + sg * 52, 240 + i * 13);
      c.lineTo(250 + sg * 138, 228 + i * 20);
      c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.stroke();
    }
    // collar + bell + note tube
    c.beginPath(); c.arc(250, 300, 82, Math.PI * 0.12, Math.PI * 0.88);
    c.lineWidth = 24; c.strokeStyle = '#e63b4e'; c.stroke();
    circle(c, 250, 384, 22, '#ffd968', 7);
    c.save(); c.translate(330, 356); c.rotate(0.5);
    rr(c, -17, -52, 34, 104, 15); fs(c, '#c9ccd4', 8);
    rr(c, -17, -52, 34, 24, 10); fs(c, '#e63b4e', 7);
    c.restore();
  });
  const bob = Math.abs(Math.sin(frame * 0.14)) * 0.03;
  return (
    <group position={[pos[0], pos[1] + bob, pos[2]]} scale={[s, s, s]}>
      <mesh position={[0, 0.42, 0]} renderOrder={5}>
        <planeGeometry args={[0.95, 0.95]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
      <Halo position={[0, 0.45, -0.06]} scale={1.15} color="#ffb020" opacity={0.28} />
    </group>
  );
};

/* ================= interior car (dining / passenger / baggage / loco) == */
const windowTex = (scroll: number, seed: number) => {
  const q = Math.round(scroll * 2) % 24;
  return canvasTex(`twin|${seed}|${q}`, 512, 640, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 640);
    g.addColorStop(0, '#101f42'); g.addColorStop(0.6, '#1e3866'); g.addColorStop(1, '#5a76a8');
    c.fillStyle = g; c.fillRect(0, 0, 512, 640);
    circle(c, 408, 96, 30, '#cfd8ea', 0.1); // moon
    const rng = mulberry32(seed);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) c.fillRect(rng() * 512, rng() * 300, 3, 3);
    // scrolling pines (two depths)
    for (const [tone, base, hMax, sp] of [['#1d4a63', 470, 190, 0.5], ['#10283c', 560, 300, 1]] as const) {
      c.fillStyle = tone;
      for (let i = 0; i < 7; i++) {
        const x = ((i * 97 + seed * 31 - q * 22 * sp) % 640 + 640) % 640 - 64;
        const h = hMax * (0.7 + ((i * 37 + seed) % 10) / 22);
        c.beginPath(); c.moveTo(x, base - h); c.lineTo(x - h * 0.34, base);
        c.lineTo(x + h * 0.34, base); c.closePath(); c.fill();
        c.fillStyle = 'rgba(220,232,250,0.75)';
        c.beginPath(); c.moveTo(x, base - h); c.lineTo(x - h * 0.09, base - h * 0.8);
        c.lineTo(x + h * 0.09, base - h * 0.8); c.closePath(); c.fill();
        c.fillStyle = tone;
      }
    }
    c.fillStyle = '#a9bede'; c.fillRect(0, 548, 512, 92); // snowfield
    // frost creeping from corners
    const fg = c.createRadialGradient(0, 640, 20, 0, 640, 330);
    fg.addColorStop(0, 'rgba(255,255,255,0.95)'); fg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = fg; c.fillRect(0, 310, 340, 330);
    const fg2 = c.createRadialGradient(512, 0, 20, 512, 0, 300);
    fg2.addColorStop(0, 'rgba(255,255,255,0.9)'); fg2.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = fg2; c.fillRect(220, 0, 292, 300);
  });
};
const Interior: React.FC<{state: FrameState; frame: number}> = ({state, frame}) => {
  const zone = state.shot.zone, t = state.t;
  const sway = Math.sin(t * 2.6) * 0.05 * state.speed;
  const wall = zone === 'baggage' ? '#7a5f47' : zone === 'loco' ? '#42536a' : '#8a4a5e';
  const trim = zone === 'baggage' ? '#c9a24a' : '#e8b877';
  const sign = zone === 'dining' ? ['DINING CAR', ''] : zone === 'baggage' ? ['BAGGAGE', '']
    : zone === 'loco' ? [t < 14.5 ? 'MILE 6' : 'MILE 9 LINE', '']
    : zone === 'passengerA' ? ['CAR A', '']
    : [t >= 20.5 && t < 23 ? 'MILE 8' : 'CAR B', '']; // countdown boards
  return (
    <group rotation={[0, 0, sway * 0.35]}>
      {/* floor + carpet runner */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1]} receiveShadow>
        <planeGeometry args={[30, 20]} />
        <meshStandardMaterial color="#4a3226" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -0.4]}>
        <planeGeometry args={[9, 3.4]} /><meshBasicMaterial color="#6e1c2c" />
      </mesh>
      {/* back wall + wainscot + ceiling beam */}
      <Box pos={[0, 4.4, -4.6]} size={[24, 9, 0.4]} color={wall} rough={0.95} />
      <Box pos={[0, 1.05, -4.35]} size={[24, 2.1, 0.14]} color="#3a2a33" rough={0.9} />
      <Box pos={[0, 6.55, -4.3]} size={[24, 0.5, 0.3]} color={trim} rough={0.7} />
      {/* arched windows: night pines scrolling, warm frame glow */}
      {[-4.4, -1.5, 1.5, 4.4].map((x, i) => (
        <group key={x} position={[x, 4.15, -4.38]}>
          <mesh><planeGeometry args={[2.05, 3.5]} />
            <meshBasicMaterial map={windowTex(state.scroll, 11 + i * 7)} /></mesh>
          <Box pos={[0, 1.82, 0.04]} size={[2.3, 0.18, 0.08]} color={trim} />
          <Box pos={[0, -1.82, 0.04]} size={[2.3, 0.18, 0.08]} color={trim} />
          <Box pos={[-1.1, 0, 0.04]} size={[0.16, 3.7, 0.08]} color={trim} />
          <Box pos={[1.1, 0, 0.04]} size={[0.16, 3.7, 0.08]} color={trim} />
          <Box pos={[0, 0, 0.04]} size={[0.09, 3.5, 0.05]} color={trim} />
          <Halo position={[0, 0, 0.25]} scale={3.0} color="#ffb45e" opacity={0.07} />
        </group>
      ))}
      <Sign id={`car-${zone}`} text={sign[0]} sub={sign[1]} pos={[0, 5.52, -4.18]} w={2.6} />
      {/* hanging lamps sway with the car (visible warm source) */}
      {[-2.9, 0, 2.9].map((x, i) => (
        <group key={x} position={[x, 6.8, -1.9]} rotation={[0, 0, Math.sin(t * 2.6 + i) * 0.09 * (0.4 + state.speed)]}>
          <mesh position={[0, -0.55, 0]}><cylinderGeometry args={[0.025, 0.025, 1.1, 6]} />
            <meshStandardMaterial color="#191921" /></mesh>
          <mesh position={[0, -1.25, 0]}><coneGeometry args={[0.42, 0.45, 14]} />
            <meshStandardMaterial color="#2bb3a3" roughness={0.5} /></mesh>
          <mesh position={[0, -1.42, 0]}><sphereGeometry args={[0.17, 14, 12]} />
            <meshBasicMaterial color="#ffe9a8" /></mesh>
          <Halo position={[0, -1.42, 0.15]} scale={1.6} color="#ffb45e" opacity={0.34} />
        </group>
      ))}
      {zone === 'dining' && (
        <group>
          {[-2.6, 2.6].map((x) => (
            <group key={x} position={[x, 0, -1.55]}>
              <Box pos={[0, 1.12, 0]} size={[2.1, 0.12, 1.15]} color="#f7ecd2" rough={0.6} />
              <Box pos={[0, 0.55, 0]} size={[0.16, 1.1, 0.8]} color="#5e3c22" />
              <mesh position={[-0.55, 1.32, 0.1]}><cylinderGeometry args={[0.14, 0.11, 0.24, 12]} />
                <meshStandardMaterial color="#ffffff" roughness={0.4} /></mesh>
              <Steam frame={frame + x * 40} pos={[-0.55, 1.5, 0.1]} amt={0.32} drift={0.25} />
              <mesh position={[0.45, 1.26, -0.15]}><cylinderGeometry args={[0.3, 0.3, 0.07, 16]} />
                <meshStandardMaterial color="#ffffff" roughness={0.4} /></mesh>
              <mesh position={[0.45, 1.36, -0.15]}><sphereGeometry args={[0.19, 12, 10]} />
                <meshStandardMaterial color="#e8a84a" roughness={0.8} flatShading /></mesh>
              <Box pos={[-1.25, 0.62, 0]} size={[0.55, 1.25, 1.05]} color="#8f2438" rough={0.85} />
              <Box pos={[1.25, 0.62, 0]} size={[0.55, 1.25, 1.05]} color="#8f2438" rough={0.85} />
            </group>
          ))}
          {/* center table edge low in frame (never occludes: below caption) */}
          <group position={[0, 0, -0.05]}>
            <Box pos={[0, 1.12, 0]} size={[2.0, 0.12, 0.95]} color="#e8dcc0" rough={0.6} />
            <Box pos={[0, 0.55, 0]} size={[0.16, 1.1, 0.7]} color="#5e3c22" />
            <mesh position={[0.7, 1.32, 0]}><cylinderGeometry args={[0.14, 0.11, 0.24, 12]} />
              <meshStandardMaterial color="#ffffff" roughness={0.4} /></mesh>
            <Steam frame={frame} pos={[0.7, 1.5, 0]} amt={0.3} drift={0.2} />
          </group>
        </group>
      )}
      {(zone === 'passengerA' || zone === 'passengerB') && (
        <group>
          {[-3.4, -1.15, 1.15, 3.4].map((x, i) => (
            <group key={x} position={[x, 0, -2.9]}>
              <Box pos={[0, 1.05, 0]} size={[1.7, 1.5, 0.35]} color={i % 2 ? '#2b6e8f' : '#8f2438'} rough={0.9} />
              <Box pos={[0, 0.55, 0.35]} size={[1.7, 0.28, 0.85]} color={i % 2 ? '#3585ab' : '#a82e44'} rough={0.9} />
              <Box pos={[0, 1.92, 0]} size={[1.7, 0.16, 0.4]} color="#e8b877" rough={0.7} />
            </group>
          ))}
          {/* luggage rack with suitcases */}
          <Box pos={[0, 5.55, -4.05]} size={[11, 0.1, 0.7]} color="#8a6a2a" rough={0.6} />
          {[-4.2, -2.6, -0.9, 0.9, 2.6, 4.2].map((x, i) => (
            <Box key={x} pos={[x, 5.92, -4.05]} size={[1.15, 0.62, 0.55]}
              color={EXTRA_TOPS[i % 8]} rough={0.85} />
          ))}
          {/* brake key panel (Milo's target) */}
          <group position={[0.15, 1.55, -3.1]}>
            <Box pos={[0, 0, 0]} size={[0.85, 1.35, 0.18]} color="#a11f31" rough={0.55} />
            <mesh position={[0, 0.32, 0.12]} renderOrder={3}>
              <planeGeometry args={[0.72, 0.3]} />
              <meshBasicMaterial map={signTex('brake', 'BRAKE', '', '#ffffff', '#a11f31')} />
            </mesh>
            <mesh position={[0, -0.28, 0.14]} rotation={[0, 0, t > 53.4 && t < 55 ? (t - 53.4) * 1.75 : t >= 55 ? 2.8 : 0]}>
              <torusGeometry args={[0.24, 0.055, 10, 22]} />
              <meshStandardMaterial color="#ffd968" roughness={0.35} />
            </mesh>
          </group>
        </group>
      )}
      {zone === 'baggage' && (
        <group>
          {/* money bag stack + crates + trunk */}
          {[[-2.9, 0.55], [-1.7, 0.55], [-2.3, 1.5], [2.9, 0.55], [3.9, 0.55]].map(([x, y], i) => (
            <group key={i} position={[x + Math.sin(t * 2.6 + i) * 0.03 * state.speed, y, -2.6]}>
              <mesh><sphereGeometry args={[0.62, 16, 13]} />
                <meshStandardMaterial color="#5ea84a" roughness={0.85} flatShading /></mesh>
              <mesh position={[0, 0.68, 0]}><coneGeometry args={[0.3, 0.42, 10]} />
                <meshStandardMaterial color="#c9a24a" roughness={0.8} flatShading /></mesh>
              <mesh position={[0, 0, 0.6]} renderOrder={3}>
                <planeGeometry args={[0.55, 0.55]} />
                <meshBasicMaterial map={signTex('dollar', '$', '', '#5ea84a', '#ffffff')} transparent />
              </mesh>
            </group>
          ))}
          {[[-4.3, 0.6], [4.5, 0.6], [4.5, 1.75]].map(([x, y], i) => (
            <group key={i} position={[x, y, -3.1]}>
              <Box pos={[0, 0, 0]} size={[1.25, 1.15, 0.9]} color="#8a6a45" rough={0.9} />
              <Box pos={[0, 0, 0.47]} size={[1.25, 0.14, 0.04]} color="#5e452a" />
              <Box pos={[0, 0, 0.47]} size={[0.14, 1.15, 0.04]} color="#5e452a" />
            </group>
          ))}
          {/* door to dining car with window (Vex's re-hook view) */}
          <group position={[2.35, 0, -4.3]}>
            <Box pos={[0, 2.2, 0]} size={[1.35, 4.4, 0.16]} color="#4a3a2c" rough={0.85} />
            <mesh position={[0, 3.15, 0.1]}><planeGeometry args={[0.85, 1.25]} />
              <meshBasicMaterial map={windowTex(state.scroll + 3, 41)} /></mesh>
            <mesh position={[-0.48, 2.1, 0.14]}><sphereGeometry args={[0.09, 12, 10]} />
              <meshStandardMaterial color="#ffd968" roughness={0.3} /></mesh>
          </group>
        </group>
      )}
      {zone === 'loco' && (
        <group>
          {/* cab backhead: gauges with jitter needles, throttle lever, firebox */}
          <Box pos={[1.55, 2.3, -3.3]} size={[2.5, 4.6, 0.7]} color="#22282f" rough={0.6} />
          {[[1.0, 3.7], [1.95, 3.7], [1.5, 2.95]].map(([x, y], i) => (
            <group key={i} position={[x, y, -2.92]}>
              <mesh><circleGeometry args={[0.34, 24]} /><meshBasicMaterial color="#fff3d8" /></mesh>
              <mesh rotation={[0, 0, -0.8 + Math.sin(frame * 0.9 + i * 2) * 0.14 + (i === 2 ? state.speed * 0.9 : 0)]}>
                <boxGeometry args={[0.045, 0.3, 0.02]} /><meshBasicMaterial color="#e63b4e" /></mesh>
              <mesh position={[0, 0, 0.02]}><circleGeometry args={[0.05, 12]} />
                <meshBasicMaterial color="#20203c" /></mesh>
            </group>
          ))}
          <group position={[2.35, 1.7, -2.9]} rotation={[0, 0, t >= 34.6 ? -0.55 : -0.15]}>
            <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.05, 0.05, 1.1, 8]} />
              <meshStandardMaterial color="#c9ccd4" roughness={0.35} /></mesh>
            <mesh position={[0, 1.12, 0]}><sphereGeometry args={[0.14, 14, 12]} />
              <meshStandardMaterial color="#e63b4e" roughness={0.4} /></mesh>
          </group>
          <mesh position={[1.5, 1.25, -2.92]}><planeGeometry args={[1.05, 0.95]} />
            <meshBasicMaterial color="#ff7a2a" /></mesh>
          <Halo position={[1.5, 1.25, -2.6]} scale={2.2} color="#ff8c3c" opacity={0.65} />
          {/* windshield: snowdrift on main line + headlamp beam */}
          <group position={[-2.2, 4.0, -4.35]}>
            <mesh><planeGeometry args={[3.1, 2.9]} />
              <meshBasicMaterial map={windowTex(state.scroll, 77)} /></mesh>
            <mesh position={[0.5, -1.05, 0.06]}><sphereGeometry args={[1.15, 14, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.95} flatShading /></mesh>
            <mesh position={[-0.75, -1.2, 0.06]}><sphereGeometry args={[0.85, 14, 10]} />
              <meshStandardMaterial color="#eaf2ff" roughness={0.95} flatShading /></mesh>
          </group>
          <Steam frame={frame} pos={[2.9, 4.6, -3.2]} amt={0.8} drift={0.4} />
        </group>
      )}
      {(state.shot.extras ?? 0) > 0 && Array.from({length: state.shot.extras ?? 0}, (_, i) => (
        <Extra key={i} i={i} frame={frame} frozen={t >= 23 && t < 25} />
      ))}
    </group>
  );
};

/* ================= exterior: night, train, track ================= */
const Skyline: React.FC<{state: FrameState; frame: number}> = ({state, frame}) => (
  <group>
    {/* sky gradient + moon + stars */}
    <mesh position={[0, 7, -26]} renderOrder={0}>
      <planeGeometry args={[90, 34]} />
      <meshBasicMaterial map={canvasTex('tsky', 512, 512, (c) => {
        const g = c.createLinearGradient(0, 0, 0, 512);
        g.addColorStop(0, '#0a1738'); g.addColorStop(0.55, '#1d3568'); g.addColorStop(1, '#4a6ea8');
        c.fillStyle = g; c.fillRect(0, 0, 512, 512);
        const rng = mulberry32(5);
        c.fillStyle = '#ffffff';
        for (let i = 0; i < 260; i++) { const r = rng() * 2 + 0.6; c.beginPath(); c.arc(rng() * 512, rng() * 340, r, 0, Math.PI * 2); c.fill(); }
      })} fog={false} />
    </mesh>
    <mesh position={[-7.5, 10.5, -24]}><circleGeometry args={[1.15, 32]} />
      <meshBasicMaterial color="#f4f0dc" fog={false} /></mesh>
    <Halo position={[-7.5, 10.5, -23]} scale={6.5} color="#d8e8ff" opacity={0.5} />
    {/* far mountains + pines (layer 2) */}
    {[-13, -6.5, 0, 6.5, 13].map((x, i) => (
      <group key={x} position={[x, 0, -19 - (i % 2) * 2]}>
        <mesh position={[0, 3.6, 0]}><coneGeometry args={[5.2, 7.4, 7]} />
          <meshStandardMaterial color="#2a4470" roughness={1} flatShading /></mesh>
        <mesh position={[0, 6.3, 0]}><coneGeometry args={[1.9, 2.6, 7]} />
          <meshStandardMaterial color="#eaf2ff" roughness={0.95} flatShading /></mesh>
      </group>
    ))}
    <ScrollRow scroll={state.scroll} speed={0.55} spacing={3.4} z={-11} count={11}>
      {(i) => <Pine pos={[0, 0, 0]} s={1.15 + ((i * 29) % 5) * 0.16} tone="#1d4a42" />}
    </ScrollRow>
    <WaterTower pos={[6.8, 0, -13.5]} s={0.92} />
    {/* snow ground */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -4]} receiveShadow>
      <planeGeometry args={[80, 42]} />
      <meshStandardMaterial color="#b9c9e2" roughness={0.95} />
    </mesh>
    {/* telegraph poles BEHIND train (never occlude frame center) */}
    <ScrollRow scroll={state.scroll} speed={2.6} spacing={7.5} z={-5.6} count={7}>
      {() => (
        <group>
          <mesh position={[0, 2.6, 0]}><cylinderGeometry args={[0.07, 0.09, 5.2, 8]} />
            <meshStandardMaterial color="#3a2c20" roughness={0.95} /></mesh>
          <Box pos={[0, 4.85, 0]} size={[1.5, 0.12, 0.12]} color="#3a2c20" />
          <Box pos={[0, 5.3, 0]} size={[1.1, 0.12, 0.12]} color="#3a2c20" />
          <mesh position={[0, 5.55, 0]}><sphereGeometry args={[0.3, 10, 8]} />
            <meshStandardMaterial color="#ffffff" roughness={0.95} flatShading /></mesh>
        </group>
      )}
    </ScrollRow>
  </group>
);
const Car: React.FC<{x: number; color: string; label: string; frame: number; lit?: boolean}> =
({x, color, label, frame, lit = true}) => (
  <group position={[x, 0, -1.6]}>
    <Box pos={[0, 2.35, 0]} size={[4.3, 2.5, 1.7]} color={color} rough={0.65} />
    <Box pos={[0, 3.78, 0]} size={[4.5, 0.36, 1.95]} color="#2a2438" rough={0.8} />
    <Box pos={[0, 4.02, 0]} size={[4.5, 0.14, 1.95]} color="#ffffff" rough={0.95} />
    <Box pos={[0, 1.02, 0]} size={[4.3, 0.35, 1.75]} color="#191921" rough={0.8} />
    {[-1.55, -0.52, 0.52, 1.55].map((wx, i) => (
      <group key={wx} position={[wx, 2.62, 0.87]}>
        <mesh><planeGeometry args={[0.78, 1.05]} />
          <meshBasicMaterial color={lit ? (i % 2 ? '#f2c877' : '#e8a24e') : '#27457e'} /></mesh>
        <Box pos={[0, 0, 0.02]} size={[0.07, 1.05, 0.03]} color="#2a2438" />
        {lit && i % 2 === 0 && ( // passenger silhouette bobbing in window
          <mesh position={[0.12, -0.18 + Math.sin(frame * 0.12 + x + i) * 0.03, 0.03]}>
            <circleGeometry args={[0.2, 16]} /><meshBasicMaterial color="#5e3c22" /></mesh>
        )}
        <Halo position={[0, 0, 0.12]} scale={1.1} color="#ffb45e" opacity={lit ? 0.22 : 0.05} />
      </group>
    ))}
    <mesh position={[0, 1.62, 0.87]} renderOrder={3}>
      <planeGeometry args={[2.2, 0.5]} />
      <meshBasicMaterial map={signTex(`carlabel-${label}`, label, '', '#1c3266', '#ffe9a8')} />
    </mesh>
    {[-1.45, 1.45].map((wx) => (
      <group key={wx} position={[wx, 0.52, 0.75]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.52, 0.52, 0.16, 20]} />
          <meshStandardMaterial color="#22282f" roughness={0.45} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, frame * 0.22]} position={[0, 0, 0.1]}>
          <boxGeometry args={[0.92, 0.13, 0.05]} />
          <meshStandardMaterial color="#8a93a8" roughness={0.4} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, frame * 0.22 + Math.PI / 2]} position={[0, 0, 0.1]}>
          <boxGeometry args={[0.92, 0.13, 0.05]} />
          <meshStandardMaterial color="#8a93a8" roughness={0.4} /></mesh>
      </group>
    ))}
  </group>
);
const Loco: React.FC<{x: number; frame: number; state: FrameState}> = ({x, frame, state}) => (
  <group position={[x, 0, -1.6]}>
    <Box pos={[-0.4, 2.15, 0]} size={[3.4, 1.9, 1.7]} color="#24382c" rough={0.55} />
    <mesh position={[-2.35, 2.3, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.95, 0.95, 1.1, 18]} />
      <meshStandardMaterial color="#1c2c22" roughness={0.5} /></mesh>
    <Box pos={[1.55, 2.85, 0]} size={[1.5, 2.9, 1.8]} color="#2e4a3a" rough={0.6} />
    <Box pos={[1.55, 4.45, 0]} size={[1.75, 0.3, 2.05]} color="#191921" rough={0.8} />
    <Box pos={[1.55, 4.66, 0]} size={[1.75, 0.13, 2.05]} color="#ffffff" rough={0.95} />
    <mesh position={[1.25, 3.45, 0.92]}><planeGeometry args={[0.85, 0.95]} />
      <meshBasicMaterial color="#ffd98a" /></mesh>
    <Halo position={[1.25, 3.45, 1.1]} scale={1.5} color="#ffb45e" opacity={0.45} />
    <mesh position={[-1.5, 3.75, 0]}><cylinderGeometry args={[0.24, 0.34, 1.15, 12]} />
      <meshStandardMaterial color="#191921" roughness={0.6} /></mesh>
    <mesh position={[-0.35, 3.45, 0]}><sphereGeometry args={[0.42, 14, 12]} />
      <meshStandardMaterial color="#c9a24a" roughness={0.35} /></mesh>
    {/* headlamp + beam sweeping snow */}
    <mesh position={[-3.05, 2.85, 0.5]}><sphereGeometry args={[0.3, 16, 12]} />
      <meshBasicMaterial color="#fff3c8" /></mesh>
    <Halo position={[-3.2, 2.85, 0.7]} scale={2.6} color="#ffe9a8" opacity={0.85} />
    <mesh position={[-5.6, 2.15, 0.5]} rotation={[0, 0, 1.32]}>
      <coneGeometry args={[1.7, 5.4, 18, 1, true]} />
      <meshBasicMaterial color="#ffe9a8" transparent opacity={0.13}
        blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    {/* cowcatcher + wheels */}
    <mesh position={[-2.95, 0.75, 0]} rotation={[0, 0, -0.6]}>
      <boxGeometry args={[1.5, 0.16, 1.7]} />
      <meshStandardMaterial color="#8f2438" roughness={0.7} /></mesh>
    {[-1.7, -0.2, 1.35].map((wx, i) => (
      <group key={wx} position={[wx, i === 2 ? 0.68 : 0.58, 0.78]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[i === 2 ? 0.68 : 0.58, i === 2 ? 0.68 : 0.58, 0.16, 22]} />
          <meshStandardMaterial color="#22282f" roughness={0.45} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, frame * 0.22]} position={[0, 0, 0.1]}>
          <boxGeometry args={[1.05, 0.14, 0.05]} />
          <meshStandardMaterial color="#a11f31" roughness={0.4} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, frame * 0.22 + Math.PI / 2]} position={[0, 0, 0.1]}>
          <boxGeometry args={[1.05, 0.14, 0.05]} />
          <meshStandardMaterial color="#a11f31" roughness={0.4} /></mesh>
      </group>
    ))}
    <Steam frame={frame} pos={[-1.5, 4.45, 0]} amt={0.45 + state.speed * 0.55} drift={1.6} />
    <Sparks frame={frame} pos={[0.4, 0.25, 0.95]} amt={state.spark} />
  </group>
);
const Track: React.FC<{z?: number; rotY?: number; x?: number; len?: number}> =
({z = -1.6, rotY = 0, x = 0, len = 46}) => (
  <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
    <Box pos={[0, 0.1, 0]} size={[len, 0.2, 2.1]} color="#8a93a8" rough={1} />
    <Box pos={[0, 0.22, 0]} size={[len, 0.1, 1.9]} color="#eaf2ff" rough={0.95} />
    {[-0.62, 0.62].map((dz) => (
      <Box key={dz} pos={[0, 0.3, dz]} size={[len, 0.09, 0.14]} color="#c9ccd4" rough={0.3} />
    ))}
    {Array.from({length: 21}, (_, i) => (
      <Box key={i} pos={[-len / 2 + i * (len / 20), 0.24, 0]} size={[0.34, 0.08, 1.85]} color="#4a3220" rough={1} />
    ))}
  </group>
);

const Exterior: React.FC<{state: FrameState; frame: number}> = ({state, frame}) => {
  const zone = state.shot.zone, t = state.t;
  // split animation: front section pulls left/up-branch after pin (41.3s)
  const split = Math.min(1, Math.max(0, (t - 41.3) / 5));
  return (
    <group>
      <Skyline state={state} frame={frame} />
      {zone === 'roof' && (
        <group>
          <Track />
          <group position={[0, 0, 0]}>
            <Car x={-4.6} color="#8f2438" label="DINING" frame={frame} />
            <Car x={0} color="#2b6e8f" label="BAGGAGE" frame={frame} />
            <Car x={4.6} color="#2b4a8f" label="CAR B" frame={frame} />
          </group>
          {/* roof vents + hatch + coupling gap close-up (s19) */}
          {[-2.3, 2.3].map((x) => (
            <group key={x} position={[x, 4.1, -1.6]}>
              <mesh><cylinderGeometry args={[0.34, 0.42, 0.4, 12]} />
                <meshStandardMaterial color="#3a3f52" roughness={0.6} /></mesh>
              <Steam frame={frame + x * 30} pos={[0, 0.3, 0]} amt={0.55} drift={1.4} />
            </group>
          ))}
          <Box pos={[0.35, 3.6, -1.15]} size={[0.42, 0.7, 0.42]} color="#22282f" rough={0.5} />
          <mesh position={[0.35, 4.15, -1.15]} rotation={[0, 0, t > 40.7 && t < 41.6 ? (t - 40.7) * 1.2 : 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.85, 10]} />
            <meshStandardMaterial color="#ffd968" roughness={0.3} /></mesh>
          <Sparks frame={frame} pos={[0.35, 3.6, -0.9]} amt={t >= 40 && t < 42 ? 0.8 : 0} />
          <SignalLamp pos={[-5.6, 0, -4.2]} frame={frame} />
        </group>
      )}
      {zone === 'switch' && (
        <group>
          <Track />
          <Track z={-3.4} rotY={0.16} x={-6} len={30} />
          {/* full train passing / splitting */}
          <group position={[-split * 3.2, split * 0.35, -split * 1.7]}>
            <Loco x={-5.4} frame={frame} state={state} />
            <Car x={-0.6} color="#2b6e8f" label="BAGGAGE" frame={frame} />
          </group>
          <group position={[split * 1.4, 0, 0]}>
            <Car x={3.6} color="#8f2438" label="DINING" frame={frame} />
            <Car x={8.2} color="#2b4a8f" label="CAR A" frame={frame} />
          </group>
          {/* MILE 9 sign + direction board (centered, never clipped) */}
          <group position={[1.62, 0, 0.1]}>
            <mesh position={[0, 1.7, 0]}><cylinderGeometry args={[0.07, 0.09, 3.4, 8]} />
              <meshStandardMaterial color="#3a2c20" roughness={0.95} /></mesh>
            <Sign id="mile9" text="MILE 9" pos={[0, 3.55, 0.06]} w={2.1} bg="#f7ecd2" fg="#1c3266" />
          </group>
          <group position={[-1.62, 0, 0.25]}>
            <mesh position={[0, 1.9, 0]}><cylinderGeometry args={[0.08, 0.1, 3.8, 8]} />
              <meshStandardMaterial color="#3a2c20" roughness={0.95} /></mesh>
            <Sign id="dir-old" text="← OLD BRIDGE" pos={[0, 3.9, 0.06]} w={2.55} bg="#5e3c22" fg="#ffe9a8" />
            <Sign id="dir-mill" text="MILL CREEK →" pos={[0, 2.95, 0.06]} w={2.55} bg="#1f7a44" fg="#ffffff" />
          </group>
          {/* switch stand with lever Elias throws */}
          <group position={[-0.35, 0, 0.55]}>
            <Box pos={[0, 0.45, 0]} size={[0.55, 0.9, 0.55]} color="#22282f" rough={0.6} />
            <group position={[0, 0.9, 0]} rotation={[0, 0, t >= 45.6 ? -0.7 : 0.7]}>
              <mesh position={[0, 0.65, 0]}><cylinderGeometry args={[0.045, 0.045, 1.3, 8]} />
                <meshStandardMaterial color="#c9ccd4" roughness={0.35} /></mesh>
              <mesh position={[0, 1.32, 0]}><sphereGeometry args={[0.15, 14, 12]} />
                <meshStandardMaterial color="#e63b4e" roughness={0.4} /></mesh>
            </group>
            <mesh position={[0, 1.55, 0.3]}><circleGeometry args={[0.16, 16]} />
              <meshBasicMaterial color={t >= 45.6 ? '#2ee88a' : '#ff4040'} /></mesh>
            <Halo position={[0, 1.55, 0.45]} scale={0.9} color={t >= 45.6 ? '#2ee88a' : '#ff4040'} opacity={0.8} />
          </group>
          <SignalLamp pos={[5.9, 0, -4.4]} frame={frame} phase={2} />
          <Sparks frame={frame} pos={[-1.2, 0.3, -0.6]} amt={state.spark} />
        </group>
      )}
      {zone === 'bridge' && (
        <group>
          {/* frozen river + weak truss bridge + snow buffer + truck below */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.55, -6]} receiveShadow>
            <planeGeometry args={[60, 16]} />
            <meshStandardMaterial color="#a8d8f2" roughness={0.35} />
          </mesh>
          <Track />
          <group position={[-4.5, 0, -4.6]} rotation={[0, 0.22, Math.sin(frame * 0.07) * 0.004]}>
            <Track z={0} len={24} />
            {[-7, -4.2, -1.4, 1.4, 4.2, 7].map((x) => (
              <group key={x} position={[x, 0, 0]}>
                <Box pos={[0, 2.1, -1.05]} size={[0.22, 4.2, 0.22]} color="#5e4a35" rough={0.9} />
                <Box pos={[0, 2.1, 1.05]} size={[0.22, 4.2, 0.22]} color="#5e4a35" rough={0.9} />
                <Box pos={[0, 4.25, 0]} size={[0.22, 0.22, 2.3]} color="#5e4a35" rough={0.9} />
              </group>
            ))}
            {[-5.6, -2.8, 0, 2.8, 5.6].map((x) => (
              <Box key={x} pos={[x, 2.1, -1.05]} size={[0.16, 5.1, 0.16]} color="#6e5840" rotZ={0.62} rough={0.9} />
            ))}
            <Sign id="weak" text="WEIGHT LIMIT" sub="ONE CAR" pos={[3.3, 4.95, 0]} w={2.7} bg="#f7ecd2" fg="#a11f31" />
          </group>
          {/* snow buffer at dead end */}
          <group position={[2.15, 0, -2.9]}>
            <mesh><sphereGeometry args={[1.5, 16, 12]} />
              <meshStandardMaterial color="#ffffff" roughness={0.95} flatShading /></mesh>
            <mesh position={[1.1, -0.3, 0.4]}><sphereGeometry args={[1.05, 14, 11]} />
              <meshStandardMaterial color="#eaf2ff" roughness={0.95} flatShading /></mesh>
            <Sign id="deadend" text="DEAD END" pos={[0, 2.05, 0.9]} w={2.0} bg="#a11f31" fg="#ffffff" />
          </group>
          {/* front section stopped / diverging */}
          <group position={[-split * 2.2, split * 0.3, -split * 1.4]}>
            <Loco x={-4.4} frame={frame} state={state} />
            <Car x={0.4} color="#2b6e8f" label="BAGGAGE" frame={frame} />
          </group>
          <group position={[split * 2.6, 0, 0.6]}>
            <Car x={5.4} color="#8f2438" label="DINING" frame={frame} lit={split > 0.2} />
          </group>
          {/* truck under bridge: headlights, flees at payoff */}
          <group position={[2.2 + (t > 55.8 ? (t - 55.8) * 2.6 : 0), -0.45, -7.6]}>
            <Box pos={[0, 0.85, 0]} size={[2.6, 1.15, 1.25]} color="#3a4a5e" rough={0.7} />
            <Box pos={[-1.75, 0.72, 0]} size={[0.95, 0.95, 1.2]} color="#2b6e8f" rough={0.6} />
            <mesh position={[-2.28, 0.78, 0.38]}><circleGeometry args={[0.16, 14]} />
              <meshBasicMaterial color="#fff3c8" /></mesh>
            <mesh position={[-2.28, 0.78, -0.38]}><circleGeometry args={[0.16, 14]} />
              <meshBasicMaterial color="#fff3c8" /></mesh>
            <Halo position={[-2.5, 0.78, 0]} scale={1.9} color="#ffe9a8" opacity={0.85} />
            {[-1.6, 0.85].map((wx) => (
              <mesh key={wx} position={[wx, 0.34, 0.62]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.34, 0.34, 0.14, 16]} />
                <meshStandardMaterial color="#191921" roughness={0.8} /></mesh>
            ))}
          </group>
          <Sparks frame={frame} pos={[1.2, 0.3, -0.7]} amt={state.spark} />
        </group>
      )}
      {zone === 'station' && (
        <group>
          <Track z={-3.2} />
          <Car x={-4.9} color="#8f2438" label="DINING" frame={frame} />
          <Car x={-0.3} color="#2b4a8f" label="CAR A" frame={frame} />
          <Steam frame={frame} pos={[2.6, 1.1, -2.2]} amt={0.9} drift={0.8} />
          {/* platform */}
          <Box pos={[0, 0.32, 0.9]} size={[17, 0.64, 3.4]} color="#8a7a68" rough={0.95} />
          <Box pos={[0, 0.68, 0.9]} size={[17, 0.09, 3.4]} color="#ffffff" rough={0.95} />
          {/* station house + clock tower + water tower landmarks */}
          <group position={[3.9, 0, -5.4]}>
            <Box pos={[0, 2.1, 0]} size={[4.6, 4.2, 2.2]} color="#6e4a35" rough={0.95} />
            <mesh position={[0, 4.85, 0]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[3.6, 1.5, 4]} />
              <meshStandardMaterial color="#eaf2ff" roughness={0.95} flatShading /></mesh>
            {[-1.4, 0, 1.4].map((x) => (
              <group key={x} position={[x, 2.5, 1.12]}>
                <mesh><planeGeometry args={[0.85, 1.5]} />
                  <meshBasicMaterial color="#ffd98a" /></mesh>
                <Halo position={[0, 0, 0.15]} scale={1.5} color="#ffb45e" opacity={0.45} />
              </group>
            ))}
          </group>
          <ClockTower pos={[-5.9, 0, -6.2]} frame={frame} s={0.95} />
          <WaterTower pos={[7.6, 0, -9.5]} s={0.8} />
          {/* hero sign, fully in frame */}
          <group position={[0.4, 0, -1.15]}>
            {[-1.7, 1.7].map((x) => (
              <mesh key={x} position={[x, 2.5, 0]}><cylinderGeometry args={[0.08, 0.1, 5, 8]} />
                <meshStandardMaterial color="#3a2c20" roughness={0.95} /></mesh>
            ))}
            <Sign id="millcreek" text="MILL CREEK" sub="CLOSED 1987" pos={[0, 5.15, 0.08]} w={3.9} />
            <Halo position={[0, 5.15, 0.4]} scale={4.6} color="#ffb45e" opacity={0.3} />
          </group>
          {/* platform lamps (flicker) + benches + luggage */}
          {[-3.6, 3.4].map((x, i) => {
            const flick = 0.75 + 0.25 * Math.sin(frame * 0.9 + i * 3) * Math.sin(frame * 0.23 + i);
            return (
              <group key={x} position={[x, 0.65, 0.4]}>
                <mesh position={[0, 1.7, 0]}><cylinderGeometry args={[0.06, 0.08, 3.4, 8]} />
                  <meshStandardMaterial color="#22282f" roughness={0.6} /></mesh>
                <mesh position={[0, 3.55, 0]}><sphereGeometry args={[0.27, 16, 12]} />
                  <meshBasicMaterial color="#ffe9a8" /></mesh>
                <Halo position={[0, 3.55, 0.2]} scale={2.4} color="#ffb45e" opacity={0.6 * flick} />
              </group>
            );
          })}
          {[-2.4, 2.2].map((x) => (
            <group key={x} position={[x, 0.72, -0.55]}>
              <Box pos={[0, 0.45, 0]} size={[1.9, 0.12, 0.55]} color="#5e3c22" rough={0.9} />
              <Box pos={[0, 0.95, -0.22]} size={[1.9, 0.65, 0.1]} color="#5e3c22" rough={0.9} />
              <Box pos={[0, 0.56, 0]} size={[1.9, 0.09, 0.55]} color="#ffffff" rough={0.95} />
            </group>
          ))}
          {(state.shot.extras ?? 0) > 0 && Array.from({length: state.shot.extras ?? 0}, (_, i) => (
            <group key={i} position={[0, 0.72, 1.15]}>
              <Extra i={i} frame={frame} frozen={false} />
            </group>
          ))}
        </group>
      )}
      <SignalLamp pos={[-6.4, 0, -4.6]} frame={frame} phase={4} />
    </group>
  );
};

const CameraRig: React.FC<{state: FrameState}> = ({state}) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...state.camPos);
  camera.lookAt(...state.camLook);
  return null;
};
const CAPTION_COLOR: Record<Who, string> = {
  elias: '#ffb45e', vex: '#ff5a6e', bram: '#ff9d3c', sable: '#5ee8a8',
  rosa: '#7ae6f7', wren: '#ffe27a', milo: '#a8e6ff',
};
export const CerpungTrain: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const state = poseAt(frame);
  const cap = state.caption;
  const capScale = cap ? (cap.highlight ? 1.22 : 1) + 0.12 * Math.max(0, 1 - cap.wordAge / 5) : 1;
  const exterior = ['roof', 'switch', 'bridge', 'station'].includes(state.shot.zone);
  return (
    <AbsoluteFill style={{backgroundColor: '#0a1738'}}>
      <ThreeCanvas width={width} height={height} shadows
        gl={{antialias: true, powerPreference: 'high-performance'}}
        camera={{fov: 46, near: 0.1, far: 140, position: [0, 3, 12]}}
        onCreated={({gl, scene}) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = LIGHTING.exposure;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          scene.background = new THREE.Color('#16264e');
          scene.fog = new THREE.Fog('#27457e', 26, 72);
        }}>
        <CameraRig state={state} />
        <hemisphereLight args={['#8fb4e8', '#2a3049', LIGHTING.hemiIntensity]} />
        <directionalLight position={LIGHTING.keyPos} intensity={LIGHTING.keyIntensity}
          color={LIGHTING.keyColor} castShadow
          shadow-mapSize={[2048, 2048]} shadow-camera-left={-16} shadow-camera-right={16}
          shadow-camera-top={18} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
        <pointLight position={[2.5, 4.2, 3.5]} intensity={LIGHTING.warmIntensity * 4.5}
          color={LIGHTING.warmColor} distance={22} decay={1.6} />
        <directionalLight position={[9, 8, 6]} intensity={LIGHTING.fillIntensity}
          color={LIGHTING.fillColor} />
        {exterior
          ? <Exterior state={state} frame={frame} />
          : <Interior state={state} frame={frame} />}
        {(Object.keys(state.chars) as Who[]).map((who) => {
          const c = state.chars[who];
          return c ? <Character key={who} s={c} frame={frame} /> : null;
        })}
        {state.shot.cat && <Cat pos={state.shot.cat} frame={frame} />}
        <Snow frame={frame} speed={state.speed} />
        <Post strength={LIGHTING.bloomStrength} threshold={LIGHTING.bloomThreshold} vignette={0.22} />
      </ThreeCanvas>
      {/* warm/cool grade wash (two-temperature) */}
      <div style={{position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(70,110,200,0.12) 0%, rgba(0,0,0,0) 38%, rgba(0,0,0,0) 70%, rgba(255,150,60,0.10) 100%)'}} />
      {cap && (
        <div style={{position: 'absolute', left: CAPTION_ANCHOR.x, top: CAPTION_ANCHOR.y,
          width: 760, height: 200, transform: `translate(-50%, -50%) scale(${capScale})`,
          pointerEvents: 'none'}}>
          <svg width={760} height={200} viewBox="0 0 760 200">
            <text x={380} y={96} textAnchor="middle" dominantBaseline="middle"
              fontFamily='"Noto Sans", sans-serif' fontWeight={900}
              fontSize={Math.min(98, 620 / Math.max(1, cap.word.length * 0.62))}
              fill={cap.highlight ? '#ffe27a' : CAPTION_COLOR[cap.speaker]}
              stroke="#141126" strokeWidth={17} strokeLinejoin="round"
              paintOrder="stroke">{cap.word}</text>
          </svg>
          <div style={{height: 10, borderRadius: 5, margin: '-36px auto 0', width: 180,
            backgroundColor: CAPTION_COLOR[cap.speaker], boxShadow: '0 4px 0 #141126'}} />
        </div>
      )}
      {state.t < 1.5 && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 210, textAlign: 'center',
          pointerEvents: 'none', fontFamily: '"Noto Sans", sans-serif', fontWeight: 900,
          fontSize: 92, letterSpacing: 2, color: '#ffe27a',
          textShadow: '0 6px 0 #141126, 0 0 34px rgba(0,0,0,0.55)'}}>
          THE BRIDGE CAN'T HOLD
        </div>
      )}
      <Audio src={staticFile('cerpung-train-65s.m4a')} />
    </AbsoluteFill>
  );
};
