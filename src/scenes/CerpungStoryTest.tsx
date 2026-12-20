// Cerpung storytelling test: 4 dialogue shots, 2D card characters (procedural
// canvas textures, thick outline, per-character rim light + glow, contact
// shadow) acting in a 3D snowy night pier world. Pure function of frame:
// seeded RNG only, no wall clock / Math.random.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {clamp01, lerp, mulberry32} from '../lib/rng';

export const CERPS_FPS = 30;
export const CERPS_FRAMES = 240; // 4 shots x 60 frames
const SEED = 20261221;
const OUTLINE = '#15142b';

export type Condition = 'night' | 'day' | 'dusk' | 'interior';
type Palette = {
  skyTop: string; skyMid: string; skyHor: string; warmGlow: number;
  hill: string; hillSnow: string; sea: string; snow: string; shore: string;
  pine: string; pineSnow: string; fog: string; bg: string;
  hemiSky: string; hemiGround: string; hemi: number;
  sunColor: string; sun: number; sunPos: [number, number, number];
  fill: number; exposure: number; bloom: number; bloomThresh: number;
  streakWarm: string; streakCool: string; streakOpacity: number;
};
export const PALETTES: Record<Exclude<Condition, 'interior'>, Palette> = {
  night: {
    skyTop: '#090e2a', skyMid: '#18224e', skyHor: '#252e5e', warmGlow: 0.13,
    hill: '#2a3560', hillSnow: '#93aed6', sea: '#12224a', snow: '#b4c9e6', shore: '#9db6da',
    pine: '#173f45', pineSnow: '#b9cdea', fog: '#232e58', bg: '#1a2247',
    hemiSky: '#8fb4ff', hemiGround: '#1c2440', hemi: 0.6,
    sunColor: '#a9c6ff', sun: 1.35, sunPos: [9, 15, 7], fill: 0.5,
    exposure: 1.0, bloom: 0.38, bloomThresh: 0.88,
    streakWarm: '#ffab4a', streakCool: '#9fc4ff', streakOpacity: 1,
  },
  day: {
    skyTop: '#3f8fd2', skyMid: '#7db9e8', skyHor: '#cfe8f7', warmGlow: 0.12,
    hill: '#5d84b8', hillSnow: '#ffffff', sea: '#2e7fa8', snow: '#f4f9ff', shore: '#e8f2fc',
    pine: '#1f6a5e', pineSnow: '#ffffff', fog: '#bcd9ee', bg: '#a8d2f0',
    hemiSky: '#cfe8ff', hemiGround: '#8aa8c8', hemi: 1.05,
    sunColor: '#fff0c4', sun: 2.6, sunPos: [12, 16, 9], fill: 0.35,
    exposure: 1.02, bloom: 0.16, bloomThresh: 0.88,
    streakWarm: '#ffffff', streakCool: '#dff2ff', streakOpacity: 0.5,
  },
  dusk: {
    skyTop: '#2c2a5e', skyMid: '#7a4470', skyHor: '#f2824d', warmGlow: 0.55,
    hill: '#3c3468', hillSnow: '#e8b8c8', sea: '#2c3468', snow: '#d9c2e0', shore: '#bfa8cc',
    pine: '#1d3a4a', pineSnow: '#e8c8d8', fog: '#5e4468', bg: '#4a3860',
    hemiSky: '#b88ac8', hemiGround: '#33284a', hemi: 0.65,
    sunColor: '#ff9a5c', sun: 1.9, sunPos: [13, 6, 6], fill: 0.4,
    exposure: 1.02, bloom: 0.42, bloomThresh: 0.85,
    streakWarm: '#ff8a4d', streakCool: '#c89ad8', streakOpacity: 1.1,
  },
};

/* ------------------------------------------------------------------ */
/* Procedural character cards (canvas -> texture)                      */
/* ------------------------------------------------------------------ */
type Eyes = 'open' | 'wide' | 'happy';
type KeeperPose = 'point' | 'explain' | 'listen' | 'back';
type KidPose = 'ask' | 'wow' | 'lantern' | 'listen';
type CharSpec = {
  who: 'keeper' | 'kid';
  pose: KeeperPose | KidPose;
  mouth: number; // 0 closed .. 1 wide open (lip-sync)
  eyes: Eyes;
  browsUp: boolean;
};

const W = 640;
const H = 880;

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

const drawEyes = (c: CanvasRenderingContext2D, cx: number, cy: number, dx: number, r: number, eyes: Eyes, look = 0) => {
  for (const s of [-1, 1]) {
    const x = cx + s * dx;
    if (eyes === 'happy') {
      c.beginPath();
      c.arc(x, cy + r * 0.35, r * 0.95, Math.PI * 1.12, Math.PI * 1.88);
      c.lineWidth = 11;
      c.strokeStyle = OUTLINE;
      c.lineCap = 'round';
      c.stroke();
    } else {
      const er = eyes === 'wide' ? r * 1.28 : r;
      c.beginPath();
      c.ellipse(x, cy, er * 0.82, er, 0, 0, Math.PI * 2);
      fillStroke(c, '#e6eef6', 8);
      circle(c, x + look, cy + er * 0.12, er * 0.46, '#20203c', 0.1);
      circle(c, x + look + er * 0.16, cy - er * 0.1, er * 0.16, '#ffffff', 0.1);
    }
  }
};
const drawMouth = (c: CanvasRenderingContext2D, x: number, y: number, mouth: number, smile = false) => {
  if (mouth < 0.08) {
    c.beginPath();
    if (smile) c.arc(x, y - 8, 30, Math.PI * 0.18, Math.PI * 0.82);
    else c.arc(x, y - 4, 22, Math.PI * 0.25, Math.PI * 0.75);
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
  c.beginPath(); // top teeth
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

function drawKeeper(c: CanvasRenderingContext2D, spec: CharSpec) {
  const pose = spec.pose as KeeperPose;
  // legs + boots
  rr(c, 248, 640, 58, 150, 20); fillStroke(c, '#2b3358');
  rr(c, 334, 640, 58, 150, 20); fillStroke(c, '#2b3358');
  rr(c, 222, 772, 104, 62, 24); fillStroke(c, '#3a2a33');
  rr(c, 316, 772, 104, 62, 24); fillStroke(c, '#3a2a33');
  rr(c, 222, 772, 104, 20, 10); c.fillStyle = '#e9f2fb'; c.fill();
  rr(c, 316, 772, 104, 20, 10); c.fillStyle = '#e9f2fb'; c.fill();

  const hands: Record<string, [number, number, number, number, number, number, number, number, number, number, number, number]> = {
    // L: shoulder, elbow, hand   R: shoulder, elbow, hand
    point:   [222, 405, 150, 520, 138, 618, 418, 405, 512, 392, 548, 268],
    explain: [222, 405, 128, 452, 104, 540, 418, 405, 520, 438, 540, 522],
    listen:  [222, 405, 148, 530, 156, 632, 418, 405, 494, 530, 486, 632],
    back:    [222, 405, 138, 540, 150, 656, 418, 405, 506, 540, 492, 656],
  };
  const hd = hands[pose];
  limb(c, hd[0], hd[1], hd[2], hd[3], hd[4], hd[5], '#14586e');
  limb(c, hd[6], hd[7], hd[8], hd[9], hd[10], hd[11], '#14586e');

  // coat
  c.beginPath();
  c.moveTo(212, 362);
  c.quadraticCurveTo(320, 322, 428, 362);
  c.quadraticCurveTo(462, 520, 470, 706);
  c.quadraticCurveTo(320, 736, 170, 706);
  c.quadraticCurveTo(178, 520, 212, 362);
  c.closePath();
  fillStroke(c, grad(c, 330, 730, '#1d7d99', '#0f4a63'), 14);
  // coat shading + snow dusting on shoulders
  c.beginPath();
  c.moveTo(392, 352); c.quadraticCurveTo(452, 520, 462, 700); c.quadraticCurveTo(420, 712, 396, 706);
  c.quadraticCurveTo(392, 520, 392, 352); c.closePath();
  c.fillStyle = 'rgba(10,30,60,0.25)'; c.fill();
  c.beginPath(); c.ellipse(238, 356, 52, 16, -0.25, 0, Math.PI * 2); c.fillStyle = '#d7e5f2'; c.fill();
  c.beginPath(); c.ellipse(404, 356, 52, 16, 0.25, 0, Math.PI * 2); c.fillStyle = '#d7e5f2'; c.fill();

  if (pose !== 'back') {
    // shirt V + buttons + belt + pockets
    c.beginPath(); c.moveTo(282, 356); c.lineTo(358, 356); c.lineTo(320, 452); c.closePath();
    fillStroke(c, '#f3e3c2', 9);
    for (const y of [492, 556]) circle(c, 320, y, 13, '#f3c848', 7);
    rr(c, 186, 614, 268, 44, 14); fillStroke(c, '#26304f', 10);
    rr(c, 292, 620, 56, 32, 8); fillStroke(c, '#f3c848', 8);
    rr(c, 206, 528, 66, 56, 12); fillStroke(c, '#17617a', 9);
    rr(c, 368, 528, 66, 56, 12); fillStroke(c, '#17617a', 9);
  } else {
    c.beginPath(); c.moveTo(320, 370); c.lineTo(320, 700);
    c.lineWidth = 9; c.strokeStyle = 'rgba(10,30,60,0.5)'; c.stroke();
    rr(c, 186, 614, 268, 44, 14); fillStroke(c, '#26304f', 10);
  }

  // hands (skin) + pointing finger
  circle(c, hd[4], hd[5], 34, '#f2b98a');
  circle(c, hd[10], hd[11], 34, '#f2b98a');
  if (pose === 'point') {
    limb(c, hd[10], hd[11] - 18, hd[10] + 22, hd[11] - 58, hd[10] + 34, hd[11] - 92, '#f2b98a', 26);
  }

  // scarf (cyan, his rim colour echoed)
  if (pose !== 'back') {
    rr(c, 356, 382, 62, 168, 22); fillStroke(c, '#37c8dc', 11);
    for (const y of [428, 470, 512]) { rr(c, 358, y, 58, 16, 6); c.fillStyle = '#1d8fa8'; c.fill(); }
  }
  rr(c, 228, 322, 184, 64, 30); fillStroke(c, grad(c, 322, 386, '#4fd8ec', '#25a8c4'), 12);

  // head
  circle(c, 204, 238, 30, '#f2b98a'); // ears
  circle(c, 436, 238, 30, '#f2b98a');
  circle(c, 320, 228, 120, '#f6c08e', 13);
  // white side hair puffs
  circle(c, 214, 196, 38, '#eef3f7', 9);
  circle(c, 426, 196, 38, '#eef3f7', 9);

  if (pose === 'back') {
    // back of head: hair mass under cap
    c.beginPath();
    c.arc(320, 238, 118, Math.PI * 0.02, Math.PI * 0.98);
    c.quadraticCurveTo(320, 392, 202, 238);
    c.closePath();
    fillStroke(c, grad(c, 200, 390, '#e2ebf4', '#b4c8dc'), 12);
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(238 + i * 42, 268);
      c.quadraticCurveTo(232 + i * 42, 330, 246 + i * 40, 366);
      c.lineWidth = 8; c.strokeStyle = '#a9c0d8'; c.lineCap = 'round'; c.stroke();
    }
  } else {
    // beard
    c.beginPath();
    c.moveTo(214, 210);
    c.quadraticCurveTo(206, 360, 268, 430);
    c.quadraticCurveTo(320, 478, 372, 430);
    c.quadraticCurveTo(434, 360, 426, 210);
    c.quadraticCurveTo(392, 322, 320, 330);
    c.quadraticCurveTo(248, 322, 214, 210);
    c.closePath();
    fillStroke(c, grad(c, 220, 470, '#e6eef6', '#b9cddd'), 12);
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(252 + i * 46, 356);
      c.quadraticCurveTo(246 + i * 46, 408, 262 + i * 42, 438);
      c.lineWidth = 7; c.strokeStyle = '#b7cadd'; c.lineCap = 'round'; c.stroke();
    }
    cheek(c, 240, 262, 26);
    cheek(c, 400, 262, 26);
    drawEyes(c, 320, 216, 50, 21, spec.eyes, pose === 'point' ? 7 : 2);
    // bushy white brows
    for (const s of [-1, 1]) {
      c.beginPath();
      const by = spec.browsUp ? 160 : 170;
      c.moveTo(320 + s * 82, by + 8);
      c.quadraticCurveTo(320 + s * 50, by - 16, 320 + s * 20, by + 4);
      c.lineWidth = 13; c.strokeStyle = '#dfe9f2'; c.lineCap = 'round'; c.stroke();
      c.beginPath();
      c.moveTo(320 + s * 82, by + 8);
      c.quadraticCurveTo(320 + s * 50, by - 16, 320 + s * 20, by + 4);
      c.lineWidth = 17; c.strokeStyle = 'rgba(21,20,43,0.0)'; c.stroke();
    }
    // nose + moustache + mouth inside beard
    c.beginPath(); c.ellipse(320, 262, 24, 30, 0, 0, Math.PI * 2); fillStroke(c, '#eda878', 9);
    c.beginPath(); c.ellipse(288, 306, 40, 18, 0.35, 0, Math.PI * 2); fillStroke(c, '#e6eef6', 8);
    c.beginPath(); c.ellipse(352, 306, 40, 18, -0.35, 0, Math.PI * 2); fillStroke(c, '#e6eef6', 8);
    drawMouth(c, 320, 344, spec.mouth, true);
  }

  // captain cap
  c.beginPath();
  c.arc(320, 178, 124, Math.PI, 0);
  c.quadraticCurveTo(320, 138, 196, 178);
  c.closePath();
  fillStroke(c, grad(c, 52, 182, '#2c4176', '#1b2a52'), 13);
  rr(c, 188, 158, 264, 40, 20); fillStroke(c, '#141f3d', 11);
  rr(c, 188, 158, 264, 14, 7); c.fillStyle = '#37c8dc'; c.fill();
  circle(c, 320, 116, 27, '#f3c848', 9);
  c.beginPath(); // tiny lighthouse glyph on badge
  c.moveTo(312, 130); c.lineTo(316, 104); c.lineTo(324, 104); c.lineTo(328, 130); c.closePath();
  c.fillStyle = '#7a4a12'; c.fill();
  c.beginPath(); c.ellipse(312, 60, 44, 12, -0.08, 0, Math.PI * 2); c.fillStyle = '#c9daf0'; c.fill();
}

function drawKid(c: CanvasRenderingContext2D, spec: CharSpec) {
  const pose = spec.pose as KidPose;
  rr(c, 252, 636, 54, 146, 20); fillStroke(c, '#33406e');
  rr(c, 334, 636, 54, 146, 20); fillStroke(c, '#33406e');
  rr(c, 224, 766, 102, 66, 24); fillStroke(c, '#c93b4a');
  rr(c, 316, 766, 102, 66, 24); fillStroke(c, '#c93b4a');
  rr(c, 224, 766, 102, 22, 10); c.fillStyle = '#f3e3c2'; c.fill();
  rr(c, 316, 766, 102, 22, 10); c.fillStyle = '#f3e3c2'; c.fill();

  const hands: Record<string, number[]> = {
    ask:     [226, 412, 150, 524, 142, 622, 414, 412, 508, 400, 542, 272],
    wow:     [226, 412, 128, 420, 150, 316, 414, 412, 512, 420, 490, 316],
    lantern: [226, 412, 196, 540, 258, 584, 414, 412, 444, 540, 382, 584],
    listen:  [226, 412, 152, 532, 158, 630, 414, 412, 490, 532, 484, 630],
  };
  const hd = hands[pose];
  limb(c, hd[0], hd[1], hd[2], hd[3], hd[4], hd[5], '#e06820', 72);
  limb(c, hd[6], hd[7], hd[8], hd[9], hd[10], hd[11], '#e06820', 72);

  // parka
  c.beginPath();
  c.moveTo(218, 372);
  c.quadraticCurveTo(320, 332, 422, 372);
  c.quadraticCurveTo(458, 530, 464, 700);
  c.quadraticCurveTo(320, 730, 176, 700);
  c.quadraticCurveTo(182, 530, 218, 372);
  c.closePath();
  fillStroke(c, grad(c, 340, 725, '#ff9a3c', '#e85d16'), 14);
  c.beginPath();
  c.moveTo(394, 360); c.quadraticCurveTo(448, 530, 456, 696); c.quadraticCurveTo(418, 706, 398, 700);
  c.quadraticCurveTo(394, 530, 394, 360); c.closePath();
  c.fillStyle = 'rgba(120,40,0,0.22)'; c.fill();
  // zipper + strap + patch + pockets + fur hem
  c.beginPath(); c.moveTo(320, 392); c.lineTo(320, 690);
  c.lineWidth = 10; c.strokeStyle = '#8a3c10'; c.stroke();
  c.beginPath(); c.moveTo(238, 392); c.lineTo(404, 640);
  c.lineWidth = 34; c.strokeStyle = '#177e8c'; c.stroke();
  c.beginPath(); c.moveTo(238, 392); c.lineTo(404, 640);
  c.lineWidth = 34; c.strokeStyle = 'rgba(255,255,255,0.12)'; c.stroke();
  circle(c, 252, 512, 30, '#f3c848', 9);
  c.beginPath(); // star patch
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? 9 : 20;
    const x = 252 + Math.cos(a) * rad, y = 512 + Math.sin(a) * rad;
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.closePath(); c.fillStyle = '#fff3cf'; c.fill();
  rr(c, 206, 566, 62, 52, 12); fillStroke(c, '#e06820', 9);
  rr(c, 372, 566, 62, 52, 12); fillStroke(c, '#e06820', 9);
  for (let i = 0; i < 7; i++) circle(c, 206 + i * 38, 700, 21, '#f0e0c2', 0.1);

  // mittens
  circle(c, hd[4], hd[5], 36, '#177e8c');
  circle(c, hd[10], hd[11], 36, '#177e8c');
  circle(c, hd[4], hd[5] - 8, 14, '#37c8dc', 0.1);
  circle(c, hd[10], hd[11] - 8, 14, '#37c8dc', 0.1);

  // scarf
  rr(c, 238, 330, 60, 150, 20); fillStroke(c, '#f3c848', 11);
  for (const y of [376, 416]) { rr(c, 240, y, 56, 15, 6); c.fillStyle = '#d99a1e'; c.fill(); }
  rr(c, 232, 318, 176, 58, 28); fillStroke(c, grad(c, 318, 376, '#ffd968', '#f0b62e'), 12);

  // hood (orange shell + cream fur ring) + face
  circle(c, 320, 222, 158, '#d9550f', 14);
  circle(c, 320, 222, 136, '#f0e0c2', 10);
  circle(c, 320, 230, 104, '#f8c69c', 12);
  // hair fringe
  c.beginPath();
  c.arc(320, 222, 102, Math.PI * 1.08, Math.PI * 1.92);
  c.quadraticCurveTo(372, 168, 338, 196);
  c.quadraticCurveTo(320, 158, 296, 194);
  c.quadraticCurveTo(264, 164, 222, 210);
  c.closePath();
  fillStroke(c, '#5a3620', 9);
  cheek(c, 248, 272, 24);
  cheek(c, 392, 272, 24);
  // freckles
  c.fillStyle = '#c47a4a';
  for (const [x, y] of [[262, 258], [282, 266], [358, 266], [378, 258]] as const) {
    c.beginPath(); c.arc(x, y, 4.5, 0, Math.PI * 2); c.fill();
  }
  drawEyes(c, 320, 232, 46, 23, spec.eyes, pose === 'ask' ? -6 : 0);
  for (const s of [-1, 1]) {
    c.beginPath();
    const by = spec.browsUp ? 188 : 198;
    c.moveTo(320 + s * 74, by + 6);
    c.quadraticCurveTo(320 + s * 46, by - 14, 320 + s * 20, by + 2);
    c.lineWidth = 11; c.strokeStyle = '#5a3620'; c.lineCap = 'round'; c.stroke();
  }
  c.beginPath(); c.ellipse(320, 268, 13, 16, 0, 0, Math.PI * 2); fillStroke(c, '#efa97e', 7);
  drawMouth(c, 320, 306, spec.mouth, true);
  // snow on hood top
  c.beginPath(); c.ellipse(312, 74, 50, 13, -0.08, 0, Math.PI * 2); c.fillStyle = '#c9daf0'; c.fill();
}

const texCache = new Map<string, THREE.CanvasTexture>();
function charTexture(spec: CharSpec): THREE.CanvasTexture {
  const key = `${spec.who}|${spec.pose}|${spec.mouth.toFixed(2)}|${spec.eyes}|${spec.browsUp}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  if (spec.who === 'keeper') drawKeeper(ctx, spec);
  else drawKid(ctx, spec);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  texCache.set(key, tex);
  return tex;
}

export function radialTexture(inner: string, outer: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  const rgb = inner.replace(/rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/, '$1,$2,$3');
  g.addColorStop(0, inner);
  g.addColorStop(0.35, `rgba(${rgb},0.42)`);
  g.addColorStop(0.7, `rgba(${rgb},0.12)`);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let softDot: THREE.CanvasTexture | null = null;
export function dotTexture(): THREE.CanvasTexture {
  if (!softDot) softDot = radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  return softDot;
}

/* ------------------------------------------------------------------ */
/* Card character with rim-light shader + glow silhouette + shadow     */
/* ------------------------------------------------------------------ */
const Card: React.FC<{
  spec: CharSpec;
  position: [number, number, number];
  height: number;
  rim: string;
  rimDir: [number, number];
  rotY?: number;
  tilt?: number;
  glowOpacity?: number;
  saturation?: number;
  edgeTint?: string;
  edgeAmt?: number;
  shadowOpacity?: number;
}> = ({spec, position, height, rim, rimDir, rotY = 0, tilt = 0,
  glowOpacity = 0.2, saturation = 1.0, edgeTint = '#15142b', edgeAmt = 0,
  shadowOpacity = 0.62}) => {
  const tex = charTexture(spec);
  const width = height * (W / H);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: {value: tex},
          uRim: {value: new THREE.Color(rim).multiplyScalar(1.22)},
          uSat: {value: saturation},
          uEdge: {value: new THREE.Color(edgeTint)},
          uEdgeAmt: {value: edgeAmt},
          uDir: {value: new THREE.Vector2(rimDir[0], rimDir[1])},
        },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform sampler2D uMap; uniform vec3 uRim; uniform vec2 uDir;
          uniform float uSat; uniform vec3 uEdge; uniform float uEdgeAmt; varying vec2 vUv;
          void main(){
            vec4 c = texture2D(uMap, vUv);
            if (c.a < 0.03) discard;
            // rim: interior pixels whose neighbour toward the rim side is outside the silhouette
            float aOut = texture2D(uMap, vUv + uDir * vec2(0.016, 0.012)).a;
            float aOut2 = texture2D(uMap, vUv + uDir * vec2(0.034, 0.026)).a;
            float rimBand = clamp((c.a - aOut) * 1.6, 0.0, 1.0) * 0.95
                          + clamp((c.a - aOut2) * 1.2, 0.0, 1.0) * 0.35;
            vec3 col = c.rgb * (0.9 + vUv.y * 0.09);           // gentle vertical GI gradient
            float grey = dot(col, vec3(0.299, 0.587, 0.114));
            col = mix(vec3(grey), col, uSat);                   // per-condition saturation
            float aEdge = min(min(texture2D(uMap, vUv + vec2(0.014, 0.0)).a,
                                  texture2D(uMap, vUv - vec2(0.014, 0.0)).a),
                              min(texture2D(uMap, vUv + vec2(0.0, 0.011)).a,
                                  texture2D(uMap, vUv - vec2(0.0, 0.011)).a));
            col = mix(col, uEdge, clamp((c.a - aEdge) * 1.8, 0.0, 1.0) * uEdgeAmt);
            col = mix(col, uRim, clamp(rimBand, 0.0, 1.0) * 0.8);
            gl_FragColor = vec4(col, c.a);
          }`,
        transparent: true,
      }),
    [tex, rim, rimDir, saturation, edgeTint, edgeAmt],
  );
  const shadowTex = useMemo(() => radialTexture('rgba(4,6,24,0.85)', 'rgba(4,6,24,0)'), []);
  return (
    <group position={position}>
      {/* contact shadow */}
      <mesh position={[0.08, 0.03, 0.12]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[width * 1.45, width * 0.5]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={shadowOpacity} depthWrite={false} />
      </mesh>
      <group rotation={[0, rotY, tilt]}>
        {/* glow silhouette */}
        <mesh position={[-rimDir[0] * 0.05, height / 2, -0.045]} scale={[1.032, 1.024, 1]} renderOrder={2}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial
            map={tex}
            color={new THREE.Color(rim).multiplyScalar(1.1)}
            transparent
            opacity={glowOpacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, height / 2, 0]} material={mat} renderOrder={3}>
          <planeGeometry args={[width, height]} />
        </mesh>
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* World: snowy night pier, lighthouse, moon, lamp, boat               */
/* ------------------------------------------------------------------ */
export const Halo: React.FC<{position: [number, number, number]; scale: number; color: string; opacity?: number}> = ({
  position, scale, color, opacity = 0.55,
}) => {
  const tex = useMemo(() => radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), []);
  return (
    <sprite position={position} scale={[scale, scale, 1]}>
      <spriteMaterial map={tex} color={color} transparent opacity={opacity}
        blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
    </sprite>
  );
};

export const Sky: React.FC<{condition: Exclude<Condition, 'interior'>}> = ({condition}) => {
  const pal = PALETTES[condition];
  const stars = useMemo(() => {
    const rng = mulberry32(SEED + 5);
    const pos = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i++) {
      pos.set([(rng() - 0.5) * 84, 5 + rng() * 30, -36 + rng() * 3], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  const clouds = useMemo(() => {
    const rng = mulberry32(SEED + 9);
    return Array.from({length: 7}, (_, i) => ({
      x: -16 + rng() * 32, y: 9.5 + rng() * 6.5, s: 1.6 + rng() * 2.2, key: i,
    }));
  }, []);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTop: {value: new THREE.Color(pal.skyTop)},
          uMid: {value: new THREE.Color(pal.skyMid)},
          uHor: {value: new THREE.Color(pal.skyHor)},
          uWarm: {value: pal.warmGlow},
        },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: `uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform float uWarm;
          varying vec2 vUv;
          void main(){
            vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.42, vUv.y));
            col = mix(col, uTop, smoothstep(0.42, 1.0, vUv.y));
            float warm = exp(-pow(distance(vUv, vec2(0.34, 0.14)) * 2.8, 2.0));
            col += vec3(0.55, 0.26, 0.06) * warm * uWarm;
            gl_FragColor = vec4(col, 1.0);
          }`,
        fog: false,
        depthWrite: false,
      }),
    [pal],
  );
  return (
    <group>
      <mesh position={[0, 17, -40]} material={mat} renderOrder={-10}>
        <planeGeometry args={[110, 58]} />
      </mesh>
      {condition !== 'day' && (
        <points geometry={stars}>
          <pointsMaterial size={0.16} map={dotTexture()} color="#dfe9ff" transparent
            opacity={condition === 'night' ? 0.9 : 0.35} fog={false}
            depthWrite={false} sizeAttenuation />
        </points>
      )}
      {condition === 'night' && (
        <group>
          <mesh position={[6.2, 15.2, -36]}>
            <circleGeometry args={[1.85, 48]} />
            <meshBasicMaterial color="#fff3cf" fog={false} />
          </mesh>
          {[[5.6, 15.7, 0.34], [6.8, 14.6, 0.26], [6.1, 14.2, 0.18]].map(([x, y, r], i) => (
            <mesh key={i} position={[x, y, -35.9]}>
              <circleGeometry args={[r, 24]} />
              <meshBasicMaterial color="#e8d9ae" fog={false} />
            </mesh>
          ))}
          <Halo position={[6.2, 15.2, -35.5]} scale={9} color="#bcd2ff" opacity={0.32} />
        </group>
      )}
      {condition !== 'night' && (
        <group>
          <mesh position={condition === 'day' ? [7.2, 11.8, -36] : [4.9, 5.3, -36]}>
            <circleGeometry args={[condition === 'day' ? 1.7 : 2.3, 48]} />
            <meshBasicMaterial color={condition === 'day' ? '#fff6d8' : '#ffb066'} fog={false} />
          </mesh>
          <Halo
            position={condition === 'day' ? [7.2, 11.8, -35.5] : [4.9, 5.3, -35.5]}
            scale={condition === 'day' ? 10 : 15}
            color={condition === 'day' ? '#ffe9a8' : '#ff8a4d'}
            opacity={condition === 'day' ? 0.35 : 0.5}
          />
          {clouds.map((cl) => (
            <group key={cl.key} position={[cl.x, cl.y, -34]}>
              {[[-1.1, 0, 1], [0, 0.35, 1.35], [1.15, 0.05, 0.95]].map(([x, y, r], i) => (
                <mesh key={i} position={[x * cl.s * 0.8, y * cl.s * 0.5, 0]}
                  scale={[cl.s * r, cl.s * r * 0.36, 0.6]}>
                  <sphereGeometry args={[1, 20, 14]} />
                  <meshBasicMaterial
                    color={condition === 'day' ? '#e8f2fc' : '#d98ca4'}
                    transparent opacity={0.94} fog={false} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      )}
      {/* distant snowy hills, kept low so they read as backdrop, not pyramids */}
      {[[-18, -36, 19, 5.2], [-4, -38, 22, 6.4], [11, -36, 19, 5.2], [23, -37, 16, 4.6]].map(([x, z, w, h], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, h / 2 - 1.6, 0]} scale={[1, 1, 0.45]}>
            <coneGeometry args={[w / 2, h, 7]} />
            <meshStandardMaterial color={pal.hill} roughness={1} flatShading />
          </mesh>
          <mesh position={[0, h - 1.6 - h * 0.15, 0]} scale={[1, 1, 0.45]}>
            <coneGeometry args={[w * 0.125, h * 0.27, 7]} />
            <meshStandardMaterial color={pal.hillSnow} roughness={0.9} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const Lighthouse: React.FC<{frame: number; lit: boolean; snow: string}> = ({frame, lit, snow}) => {
  const beamAng = Math.sin(frame * 0.011) * 0.16; // slow sweep, pure frame function
  const stripes = ['#e8e2d2', '#b83a44', '#e8e2d2', '#b83a44', '#e8e2d2'];
  return (
    <group position={[-7.4, 0, -19]}>
      {/* rocky island */}
      {[[-1.6, -1.0, 0.6, 2.4], [1.4, -1.2, -0.4, 2.0], [0, -0.7, 0.9, 2.8], [2.6, -1.5, 0.8, 1.5]].map(
        ([x, y, z, s], i) => (
          <mesh key={i} position={[x, y, z]} rotation={[i * 1.3, i * 2.1, 0]} scale={[s, s * 0.62, s]}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#46506e" roughness={1} flatShading />
          </mesh>
        ),
      )}
      <mesh position={[0, 0.32, 0.4]} scale={[2.5, 0.35, 2.0]}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color={snow} roughness={0.95} />
      </mesh>
      {/* tower */}
      {stripes.map((col, i) => (
        <mesh key={i} position={[0, 0.9 + i * 1.42, 0]}>
          <cylinderGeometry args={[1.28 - i * 0.13, 1.42 - i * 0.13, 1.46, 24]} />
          <meshStandardMaterial color={col} roughness={0.85} />
        </mesh>
      ))}
      {/* lit windows */}
      {[2.2, 4.9].map((y, i) => (
        <mesh key={i} position={[0.34, y, 1.06 - i * 0.14]} rotation={[0, 0.32, 0]}>
          <planeGeometry args={[0.34, 0.5]} />
          <meshBasicMaterial color={lit ? '#ffc46b' : '#5d7d99'} />
        </mesh>
      ))}
      {/* gallery + lamp room + roof */}
      <mesh position={[0, 8.12, 0]}>
        <cylinderGeometry args={[1.22, 1.22, 0.22, 24]} />
        <meshStandardMaterial color="#2c4176" roughness={0.8} />
      </mesh>
      <mesh position={[0, 8.72, 0]}>
        <cylinderGeometry args={[0.78, 0.78, 1.0, 18]} />
        <meshBasicMaterial color={lit ? '#ffd98a' : '#a8c4d8'} />
      </mesh>
      <mesh position={[0, 8.72, 0]}>
        <cylinderGeometry args={[0.86, 0.86, 1.06, 6, 1, true]} />
        <meshStandardMaterial color="#2c4176" roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 9.62, 0]}>
        <coneGeometry args={[1.18, 0.95, 20]} />
        <meshStandardMaterial color="#1b2447" roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0, 10.02, 0]} scale={[0.85, 0.22, 0.85]}>
        <sphereGeometry args={[1, 16, 10]} />
        <meshStandardMaterial color={snow} roughness={0.95} />
      </mesh>
      {lit && <Halo position={[0, 8.72, 0.6]} scale={5.2} color="#ffb84d" opacity={0.45} />}
      <pointLight position={[0, 8.72, 1.2]} intensity={lit ? 50 : 0} distance={34} decay={1.9} color="#ffb84d" />
      {/* rotating beam cone */}
      {lit && (
      <group position={[0, 8.72, 0]} rotation={[0, beamAng, 0]}>
        <mesh position={[7.6, -0.85, 0]} rotation={[0, 0, Math.PI / 2 + 0.11]}>
          <coneGeometry args={[1.55, 15.5, 24, 1, true]} />
          <meshBasicMaterial color="#ffd98a" transparent opacity={0.02}
            blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
        </mesh>
      </group>
      )}
    </group>
  );
};

export const SeaAndShore: React.FC<{frame: number; condition: Exclude<Condition, 'interior'>}> = ({frame, condition}) => {
  const pal = PALETTES[condition];
  const lit = condition !== 'day';
  const streaks = useMemo(() => {
    const rng = mulberry32(SEED + 21);
    return Array.from({length: 90}, (_, i) => {
      const warm = rng() < 0.45;
      return {
        x: warm ? -7.4 + (rng() - 0.5) * 5.5 : 4.6 + (rng() - 0.5) * 6.5,
        z: -7 - rng() * 22,
        len: 0.35 + rng() * 0.95,
        warm,
        ph: rng() * Math.PI * 2,
        key: i,
      };
    });
  }, []);
  const pines = useMemo(() => {
    const rng = mulberry32(SEED + 33);
    return Array.from({length: 16}, (_, i) => ({
      x: 8.5 + rng() * 9, z: -15 - rng() * 9, s: 0.8 + rng() * 1.3, key: i,
    }));
  }, []);
  return (
    <group>
      {/* sea */}
      <mesh position={[0, -1.18, -22]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[90, 42]} />
        <meshStandardMaterial color={pal.sea} roughness={0.32} metalness={0.25} />
      </mesh>
      {streaks.map((s) => (
        <mesh key={s.key}
          position={[s.x + Math.sin(frame * 0.05 + s.ph) * 0.22, -1.12, s.z]}
          rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[s.len, 0.07]} />
          <meshBasicMaterial color={s.warm ? pal.streakWarm : pal.streakCool} transparent
            opacity={(0.22 + 0.18 * (0.5 + 0.5 * Math.sin(frame * 0.09 + s.ph))) * pal.streakOpacity}
            blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {/* right snowy shore + pines + tiny houses */}
      <mesh position={[13.5, -1.5, -19]} scale={[8.5, 2.1, 6]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color={pal.shore} roughness={1} />
      </mesh>
      {pines.map((p) => (
        <group key={p.key} position={[p.x, -0.4, p.z]} scale={[p.s, p.s, p.s]}>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.14, 0.2, 1.0, 8]} />
            <meshStandardMaterial color="#3a2a33" roughness={1} />
          </mesh>
          {[0, 1, 2].map((j) => (
            <mesh key={j} position={[0, 1.5 + j * 0.95, 0]}>
              <coneGeometry args={[1.25 - j * 0.32, 1.7, 9]} />
              <meshStandardMaterial color={j === 2 ? pal.pineSnow : pal.pine} roughness={0.95} flatShading />
            </mesh>
          ))}
        </group>
      ))}
      {[[10.5, -14.5], [13.2, -16.5]].map(([x, z], i) => (
        <group key={i} position={[x, -0.35, z]} rotation={[0, -0.4, 0]}>
          <mesh position={[0, 0.75, 0]}>
            <boxGeometry args={[1.9, 1.5, 1.6]} />
            <meshStandardMaterial color="#4a3a52" roughness={0.95} />
          </mesh>
          <mesh position={[0, 1.85, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[1.65, 0.95, 4]} />
            <meshStandardMaterial color="#e6effa" roughness={0.95} flatShading />
          </mesh>
          <mesh position={[-0.42, 0.8, 0.82]}>
            <planeGeometry args={[0.42, 0.5]} />
            <meshBasicMaterial color={lit ? '#ffc46b' : '#5d7d99'} />
          </mesh>
          <mesh position={[0.45, 0.8, 0.82]}>
            <planeGeometry args={[0.42, 0.5]} />
            <meshBasicMaterial color={lit ? '#ffd98a' : '#5d7d99'} />
          </mesh>
        </group>
      ))}
      {/* small fishing boat with warm light */}
      <group position={[5.6, -1.05 + Math.sin(frame * 0.045) * 0.07, -12.5]}
        rotation={[Math.sin(frame * 0.04) * 0.03, -0.5, Math.sin(frame * 0.05 + 1) * 0.035]}>
        <mesh position={[0, 0.42, 0]}>
          <boxGeometry args={[2.9, 0.85, 1.15]} />
          <meshStandardMaterial color="#5a3040" roughness={0.9} />
        </mesh>
        <mesh position={[1.75, 0.42, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.58, 0.9, 4]} />
          <meshStandardMaterial color="#5a3040" roughness={0.9} flatShading />
        </mesh>
        <mesh position={[-0.5, 1.25, 0]}>
          <boxGeometry args={[1.25, 0.95, 0.95]} />
          <meshStandardMaterial color="#e8e2d2" roughness={0.9} />
        </mesh>
        <mesh position={[-0.5, 1.3, 0.49]}>
          <planeGeometry args={[0.62, 0.5]} />
          <meshBasicMaterial color={lit ? '#ffc46b' : '#5d7d99'} />
        </mesh>
        <mesh position={[0.85, 1.9, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 2.4, 6]} />
          <meshStandardMaterial color="#3a2a33" roughness={1} />
        </mesh>
        {lit && <Halo position={[0.85, 3.05, 0]} scale={1.5} color="#ffb84d" opacity={0.55} />}
        <mesh position={[0.85, 3.05, 0]}>
          <sphereGeometry args={[0.11, 12, 10]} />
          <meshBasicMaterial color={lit ? '#ffe2a8' : '#8aa8c8'} />
        </mesh>
      </group>
    </group>
  );
};

export const Pier: React.FC<{snow: string}> = ({snow}) => {
  const planks = useMemo(() => {
    const rng = mulberry32(SEED + 41);
    return Array.from({length: 20}, (_, i) => ({
      z: 6.4 - i * 0.68,
      tone: ['#4e3a48', '#58404a', '#46344a', '#5f463e'][Math.floor(rng() * 4)],
      snow: rng(),
      key: i,
    }));
  }, []);
  const snowPatches = useMemo(() => {
    const rng = mulberry32(SEED + 43);
    return Array.from({length: 26}, (_, i) => {
      const side = rng() < 0.5 ? -1 : 1;
      return {
        x: side * (2.7 + rng() * 1.5), z: 5.5 - rng() * 12,
        s: 0.45 + rng() * 0.95, key: i,
      };
    });
  }, []);
  return (
    <group>
      {planks.map((p) => (
        <mesh key={p.key} position={[0, -0.1, p.z]} receiveShadow>
          <boxGeometry args={[8.8, 0.2, 0.62]} />
          <meshStandardMaterial color={p.tone} roughness={0.92} />
        </mesh>
      ))}
      {snowPatches.map((s) => (
        <mesh key={s.key} position={[s.x, 0.015, s.z]} scale={[s.s, 0.09, s.s * 0.62]}>
          <sphereGeometry args={[1, 18, 12]} />
          <meshStandardMaterial color={snow} roughness={0.96} />
        </mesh>
      ))}
      {/* posts + rope */}
      {[-6, -3, 0, 3, 6].map((z) =>
        [-4.25, 4.25].map((x) => (
          <group key={`${x}-${z}`} position={[x, 0, z]}>
            <mesh position={[0, -0.15, 0]}>
              <cylinderGeometry args={[0.17, 0.2, 2.3, 10]} />
              <meshStandardMaterial color="#453040" roughness={1} />
            </mesh>
            <mesh position={[0, 1.04, 0]} scale={[0.24, 0.13, 0.24]}>
              <sphereGeometry args={[1, 14, 10]} />
              <meshStandardMaterial color={snow} roughness={0.95} />
            </mesh>
          </group>
        )),
      )}
      {[3.6, -3.6].map((x) => (
        <mesh key={x} position={[x, 0.45, 1.9]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.09, 10, 28]} />
          <meshStandardMaterial color="#a8895c" roughness={1} />
        </mesh>
      ))}
      {/* crates + barrel, left foreground */}
      <group position={[-3.55, 0, 2.1]} rotation={[0, 0.35, 0]}>
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[1.15, 1.0, 1.15]} />
          <meshStandardMaterial color="#7a5a42" roughness={0.95} />
        </mesh>
        <mesh position={[0.16, 1.34, 0.05]} rotation={[0, 0.4, 0]}>
          <boxGeometry args={[0.85, 0.7, 0.85]} />
          <meshStandardMaterial color="#8a684a" roughness={0.95} />
        </mesh>
        <mesh position={[0.16, 1.74, 0.05]} scale={[0.52, 0.1, 0.52]}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial color={snow} roughness={0.95} />
        </mesh>
      </group>
      <group position={[3.7, 0, 3.1]}>
        <mesh position={[0, 0.52, 0]}>
          <cylinderGeometry args={[0.44, 0.5, 1.05, 16]} />
          <meshStandardMaterial color="#31506e" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.08, 0]} scale={[0.46, 0.1, 0.46]}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial color={snow} roughness={0.95} />
        </mesh>
      </group>
      {/* foreground snow banks framing the bottom corners */}
      {[[-5.6, 6.8, 3.4], [5.8, 7.2, 3.8], [-6.4, 3.4, 2.4], [6.6, 2.8, 2.6]].map(([x, z, s], i) => (
        <mesh key={i} position={[x, -0.55, z]} scale={[s, s * 0.34, s * 0.8]}>
          <sphereGeometry args={[1, 22, 16]} />
          <meshStandardMaterial color={snow} roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

export const LampPost: React.FC<{frame: number; on: boolean; snow: string}> = ({frame, on, snow}) => {
  const flicker = 0.94 + 0.06 * Math.sin(frame * 0.7) * Math.sin(frame * 0.23 + 2);
  return (
    <group position={[3.65, 0, -2.6]}>
      <mesh position={[0, 1.9, 0]}>
        <cylinderGeometry args={[0.09, 0.13, 3.8, 10]} />
        <meshStandardMaterial color="#232c4e" roughness={0.7} metalness={0.4} />
      </mesh>
      <mesh position={[-0.42, 3.82, 0]} rotation={[0, 0, Math.PI / 2.25]}>
        <cylinderGeometry args={[0.06, 0.06, 1.15, 8]} />
        <meshStandardMaterial color="#232c4e" roughness={0.7} metalness={0.4} />
      </mesh>
      <mesh position={[-0.82, 3.62, 0]}>
        <coneGeometry args={[0.42, 0.4, 14]} />
        <meshStandardMaterial color="#1b2447" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[-0.82, 3.86, 0]} scale={[0.34, 0.09, 0.34]}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial color={snow} roughness={0.95} />
      </mesh>
      <mesh position={[-0.82, 3.38, 0]}>
        <sphereGeometry args={[0.27, 20, 16]} />
        <meshBasicMaterial color={on ? '#ffd98a' : '#c8d8e4'} />
      </mesh>
      {on && <Halo position={[-0.82, 3.38, 0.2]} scale={2.3 * flicker} color="#ffab4a" opacity={0.5} />}
      <pointLight position={[-0.82, 3.38, 0.4]} intensity={on ? 24 * flicker : 0} distance={17} decay={1.9} color="#ffab4a" />
      {/* warm pool on the snow/deck */}
      <mesh position={[-0.82, 0.04, 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.15, 32]} />
        <meshBasicMaterial color="#ff9a3c" transparent opacity={on ? 0.08 : 0}
          blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

export const Lantern: React.FC<{position: [number, number, number]; frame: number; lit?: boolean}> = ({position, frame, lit = true}) => {
  const flicker = 0.92 + 0.08 * Math.sin(frame * 0.9 + 1.3);
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.2, 0.24, 0.58, 8, 1, true]} />
        <meshBasicMaterial color={lit ? '#ffc46b' : '#b8cdd8'} transparent opacity={lit ? 0.92 : 0.75} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <sphereGeometry args={[0.13, 14, 12]} />
        <meshBasicMaterial color={lit ? '#fff0c0' : '#8aa8b8'} />
      </mesh>
      {[0.02, 0.58].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.27, 0.27, 0.07, 8]} />
          <meshStandardMaterial color="#232c4e" roughness={0.6} metalness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.78, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.17, 0.03, 8, 20, Math.PI]} />
        <meshStandardMaterial color="#232c4e" roughness={0.6} metalness={0.5} />
      </mesh>
      {lit && <Halo position={[0, 0.32, 0.15]} scale={1.45 * flicker} color="#ffab4a" opacity={0.5} />}
      <pointLight position={[0, 0.35, 0.35]} intensity={lit ? 8 * flicker : 0} distance={8} decay={1.9} color="#ffab4a" />
    </group>
  );
};

export const Snowfall: React.FC<{frame: number; opacity?: number}> = ({frame, opacity = 0.92}) => {
  const {base, geo} = useMemo(() => {
    const N = 850;
    const rng = mulberry32(SEED + 77);
    const base = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      base.set([(rng() - 0.5) * 30, rng() * 15, -20 + rng() * 32, 0.6 + rng() * 0.9], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    return {base, geo: g};
  }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const bx = base[i * 4], by = base[i * 4 + 1], bz = base[i * 4 + 2], sp = base[i * 4 + 3];
    const fall = ((by - frame * 0.045 * sp) % 15 + 15) % 15;
    pos.setXYZ(
      i,
      bx - frame * 0.012 * sp + Math.sin(frame * 0.06 + i * 1.7) * 0.35,
      fall,
      bz,
    );
  }
  pos.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.15} map={dotTexture()} color="#ffffff" transparent opacity={opacity}
        depthWrite={false} sizeAttenuation />
    </points>
  );
};

/* ------------------------------------------------------------------ */
/* Post + camera                                                       */
/* ------------------------------------------------------------------ */
const GradeShader = {
  uniforms: {tDiffuse: {value: null}, uVignette: {value: 0.3}},
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uVignette; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      float d = distance(vUv, vec2(0.5, 0.46));
      c.rgb *= smoothstep(0.98, 0.32, d * (1.0 + uVignette));
      c.rgb = (c.rgb - 0.5) * 1.07 + 0.5;
      gl_FragColor = c; }`,
};
export const Post: React.FC<{strength?: number; threshold?: number; vignette?: number}> = ({strength = 0.45, threshold = 0.8, vignette = 0.3}) => {
  const {gl, scene, camera, size} = useThree();
  const composer = useMemo(() => {
    const c = new EffectComposer(gl);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width, size.height), strength, 0.55, threshold));
    const grade = new ShaderPass(GradeShader);
    grade.uniforms.uVignette.value = vignette;
    c.addPass(grade);
    c.addPass(new OutputPass());
    c.setSize(size.width, size.height);
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera]);
  useFrame(() => composer.render(), 1);
  return null;
};

/* ------------------------------------------------------------------ */
/* Shot list                                                           */
/* ------------------------------------------------------------------ */
type Shot = {
  camFrom: [number, number, number];
  camTo: [number, number, number];
  look: [number, number, number];
  speaker: 'keeper' | 'kid';
  line: string;
  keeper: {pos: [number, number, number]; h: number; pose: KeeperPose; eyes: Eyes; browsUp: boolean; rotY: number};
  kid: {pos: [number, number, number]; h: number; pose: KidPose; eyes: Eyes; browsUp: boolean; rotY: number};
  lantern: [number, number, number];
};
const SHOTS: Shot[] = [
  { // 1 — wide establishing: pier, lighthouse, moon; kid asks
    camFrom: [6.9, 5.1, 13.8], camTo: [6.2, 4.65, 12.7], look: [-0.9, 2.5, -5],
    speaker: 'kid', line: 'You really keep the light on all night?',
    keeper: {pos: [-1.55, 0, -0.7], h: 3.3, pose: 'listen', eyes: 'open', browsUp: false, rotY: 0.14},
    kid: {pos: [1.35, 0, 0.15], h: 2.35, pose: 'ask', eyes: 'wide', browsUp: true, rotY: -0.14},
    lantern: [2.45, 0.02, 0.85],
  },
  { // 2 — medium two-shot: keeper answers, pointing at the lighthouse
    camFrom: [0.2, 3.0, 10.6], camTo: [0.05, 2.85, 9.9], look: [0, 2.05, 0],
    speaker: 'keeper', line: 'Every night. The ships are counting on it.',
    keeper: {pos: [-1.2, 0, 0], h: 3.55, pose: 'point', eyes: 'open', browsUp: false, rotY: 0.1},
    kid: {pos: [1.28, 0, 0.3], h: 2.5, pose: 'listen', eyes: 'open', browsUp: false, rotY: -0.16},
    lantern: [2.35, 0.02, 1.0],
  },
  { // 3 — close-up reaction: kid, keeper's edge in frame left
    camFrom: [0.9, 2.15, 5.1], camTo: [0.78, 2.05, 4.75], look: [0.55, 2.0, 0],
    speaker: 'kid', line: 'Even in a snowstorm?!',
    keeper: {pos: [-1.14, 0, -1.1], h: 3.65, pose: 'listen', eyes: 'happy', browsUp: false, rotY: 0.2},
    kid: {pos: [0.55, 0, 0], h: 2.95, pose: 'wow', eyes: 'wide', browsUp: true, rotY: -0.06},
    lantern: [1.95, 0.02, 0.75],
  },
  { // 4 — over-the-shoulder insert: keeper's back foreground, kid lifts the lantern
    camFrom: [0.5, 2.55, 8.7], camTo: [0.38, 2.42, 8.15], look: [0.45, 1.65, -0.5],
    speaker: 'keeper', line: 'Especially in a snowstorm.',
    keeper: {pos: [-1.24, 0, 3.25], h: 4.45, pose: 'back', eyes: 'open', browsUp: false, rotY: 0.22},
    kid: {pos: [1.1, 0, -0.45], h: 2.65, pose: 'lantern', eyes: 'happy', browsUp: false, rotY: -0.1},
    lantern: [1.1, 0.66, 0.22],
  },
];

const CameraRig: React.FC<{shot: Shot; p: number}> = ({shot, p}) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(
    lerp(shot.camFrom[0], shot.camTo[0], p),
    lerp(shot.camFrom[1], shot.camTo[1], p),
    lerp(shot.camFrom[2], shot.camTo[2], p),
  );
  camera.lookAt(shot.look[0], shot.look[1], shot.look[2]);
  return null;
};

/* ------------------------------------------------------------------ */
/* Interior: keeper's cottage — warm practicals vs blue window         */
/* ------------------------------------------------------------------ */
const InteriorWorld: React.FC<{frame: number}> = ({frame}) => {
  const fire = 0.9 + 0.1 * Math.sin(frame * 0.8) * Math.sin(frame * 0.31 + 1);
  const books = useMemo(() => {
    const rng = mulberry32(SEED + 55);
    const cols = ['#b83a44', '#1d7d99', '#f3c848', '#2e7d5b', '#7a4a8c', '#e06820'];
    return Array.from({length: 22}, (_, i) => ({
      shelf: Math.floor(i / 11), slot: i % 11,
      h: 0.42 + rng() * 0.22, col: cols[Math.floor(rng() * cols.length)], key: i,
    }));
  }, []);
  const windowSnow = useMemo(() => {
    const rng = mulberry32(SEED + 57);
    return Array.from({length: 40}, (_, i) => ({
      x: 1.3 + rng() * 1.65, y: 2.6 + rng() * 2.6, r: 0.02 + rng() * 0.035, key: i,
    }));
  }, []);
  return (
    <group>
      {/* floor + rug */}
      <mesh position={[0, -0.11, 1.5]} receiveShadow>
        <boxGeometry args={[13, 0.22, 10]} />
        <meshStandardMaterial color="#5f463e" roughness={0.95} />
      </mesh>
      {[-2.4, -1.2, 0, 1.2, 2.4, 3.6].map((z) => (
        <mesh key={z} position={[0, 0.005, z]}>
          <boxGeometry args={[13, 0.02, 0.07]} />
          <meshStandardMaterial color="#46322c" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 0.02, 0.9]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.55, 1]}>
        <circleGeometry args={[2.9, 40]} />
        <meshStandardMaterial color="#7a3040" roughness={1} />
      </mesh>
      <mesh position={[0, 0.035, 0.9]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.55, 1]}>
        <circleGeometry args={[2.45, 40]} />
        <meshStandardMaterial color="#96604a" roughness={1} />
      </mesh>
      {/* back wall + wainscot + beams */}
      <mesh position={[0, 3.4, -3.3]}>
        <boxGeometry args={[13, 7.2, 0.3]} />
        <meshStandardMaterial color="#5e4250" roughness={1} />
      </mesh>
      <mesh position={[0, 0.75, -3.12]}>
        <boxGeometry args={[13, 1.5, 0.1]} />
        <meshStandardMaterial color="#4e3640" roughness={1} />
      </mesh>
      <mesh position={[0, 6.35, -3.05]}>
        <boxGeometry args={[13, 0.42, 0.2]} />
        <meshStandardMaterial color="#453040" roughness={1} />
      </mesh>
      {/* window right: blue night, moon, snow, curtains */}
      <group position={[2.12, 3.95, -3.1]}>
        <mesh position={[0, 0, -0.06]}>
          <planeGeometry args={[1.95, 2.9]} />
          <meshBasicMaterial color="#1d2c5e" />
        </mesh>
        <mesh position={[0.45, 0.85, -0.03]}>
          <circleGeometry args={[0.34, 28]} />
          <meshBasicMaterial color="#fff3cf" />
        </mesh>
        <Halo position={[0.45, 0.85, 0.05]} scale={1.7} color="#bcd2ff" opacity={0.4} />
        <mesh position={[0, -1.44, -0.02]} scale={[0.92, 0.13, 1]}>
          <sphereGeometry args={[1, 18, 12]} />
          <meshBasicMaterial color="#a9c2e4" />
        </mesh>
        {/* lighthouse silhouette through window */}
        <mesh position={[-0.62, -0.75, -0.02]}>
          <cylinderGeometry args={[0.13, 0.2, 1.15, 10]} />
          <meshBasicMaterial color="#101736" />
        </mesh>
        <mesh position={[-0.62, -0.1, -0.02]}>
          <sphereGeometry args={[0.09, 12, 10]} />
          <meshBasicMaterial color="#ffd98a" />
        </mesh>
        <Halo position={[-0.62, -0.1, 0.04]} scale={0.85} color="#ffb84d" opacity={0.6} />
        <mesh position={[0, 0, 0.02]}>
          <boxGeometry args={[2.15, 0.16, 0.14]} />
          <meshStandardMaterial color="#3a2a33" roughness={0.9} />
        </mesh>
        <mesh position={[0, -1.52, 0.02]}>
          <boxGeometry args={[2.3, 0.16, 0.3]} />
          <meshStandardMaterial color="#3a2a33" roughness={0.9} />
        </mesh>
        {[-1.02, 1.02].map((x) => (
          <mesh key={x} position={[x, 0, 0.02]}>
            <boxGeometry args={[0.16, 3.1, 0.14]} />
            <meshStandardMaterial color="#3a2a33" roughness={0.9} />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.02]}>
          <boxGeometry args={[0.09, 2.9, 0.1]} />
          <meshStandardMaterial color="#3a2a33" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.1, 0.02]}>
          <boxGeometry args={[1.95, 0.09, 0.1]} />
          <meshStandardMaterial color="#3a2a33" roughness={0.9} />
        </mesh>
        {[-1.28, 1.28].map((x) => (
          <group key={x} position={[x, 0.1, 0.16]}>
            {[-0.14, 0, 0.14].map((dx) => (
              <mesh key={dx} position={[dx, 0, 0]}>
                <cylinderGeometry args={[0.1, 0.13, 3.0, 10]} />
                <meshStandardMaterial color="#7a2a38" roughness={1} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0, 1.68, 0.16]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.045, 2.9, 8]} />
          <meshStandardMaterial color="#8a684a" roughness={0.8} />
        </mesh>
        <pointLight position={[-0.4, 0.4, 1.1]} intensity={9} distance={9} decay={1.9} color="#7fb2ff" />
      </group>
      {windowSnow.map((d) => (
        <mesh key={d.key} position={[d.x, d.y, -3.12]}>
          <circleGeometry args={[d.r, 10]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
        </mesh>
      ))}
      {/* fireplace left: warm practical */}
      <group position={[-2.42, 0, -2.95]}>
        <mesh position={[0, 1.5, 0]}>
          <boxGeometry args={[2.1, 3.0, 0.75]} />
          <meshStandardMaterial color="#7a4a42" roughness={1} />
        </mesh>
        {[-0.7, 0, 0.7].map((x) =>
          [0.55, 1.35, 2.15].map((y) => (
            <mesh key={`${x}-${y}`} position={[x, y, 0.39]}>
              <boxGeometry args={[0.58, 0.62, 0.04]} />
              <meshStandardMaterial color="#8a584c" roughness={1} />
            </mesh>
          )),
        )}
        <mesh position={[0, 0.78, 0.34]}>
          <boxGeometry args={[1.15, 1.35, 0.3]} />
          <meshStandardMaterial color="#1c1420" roughness={1} />
        </mesh>
        <mesh position={[0, 1.58, 0.42]}>
          <boxGeometry args={[2.35, 0.18, 0.95]} />
          <meshStandardMaterial color="#5f463e" roughness={0.9} />
        </mesh>
        {/* logs + fire */}
        {[-0.22, 0.18].map((x, i) => (
          <mesh key={x} position={[x, 0.32, 0.48]} rotation={[Math.PI / 2.4, 0, i ? 0.5 : -0.4]}>
            <cylinderGeometry args={[0.11, 0.11, 0.85, 9]} />
            <meshStandardMaterial color="#3a2418" roughness={1} />
          </mesh>
        ))}
        {[[-0.28, 0.62, 0.34, '#ff7a2a'], [0, 0.78, 0.46, '#ffa63c'], [0.28, 0.6, 0.32, '#ff8a3c']].map(
          ([x, y, r, col], i) => (
            <mesh key={i} position={[x as number, (y as number) * fire, 0.5]}
              scale={[1, fire * (1 + 0.14 * Math.sin(frame * 0.9 + i * 2.2)), 0.55]}>
              <coneGeometry args={[r as number, 0.95, 12]} />
              <meshBasicMaterial color={col as string} transparent opacity={0.92} />
            </mesh>
          ),
        )}
        <mesh position={[0, 0.52, 0.52]} scale={[1, fire, 0.5]}>
          <coneGeometry args={[0.2, 0.6, 12]} />
          <meshBasicMaterial color="#ffe2a8" />
        </mesh>
        <Halo position={[0, 0.85, 0.85]} scale={3.0 * fire} color="#ff8a3c" opacity={0.55} />
        <pointLight position={[0.3, 1.1, 1.2]} intensity={26 * fire} distance={12} decay={1.9} color="#ff9a4a" />
        {/* mantel: clock + tiny lighthouse model + garland */}
        <mesh position={[-0.72, 1.95, 0.42]}>
          <cylinderGeometry args={[0.27, 0.27, 0.1, 24]} />
          <meshStandardMaterial color="#f3e3c2" roughness={0.8} />
        </mesh>
        <mesh position={[-0.72, 1.95, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.27, 0.045, 8, 28]} />
          <meshStandardMaterial color="#3a2a33" roughness={0.8} />
        </mesh>
        <group position={[0.68, 1.67, 0.42]}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.13, 0.18, 0.6, 12]} />
            <meshStandardMaterial color="#e8e2d2" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.155, 0.17, 0.2, 12]} />
            <meshStandardMaterial color="#b83a44" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.68, 0]}>
            <sphereGeometry args={[0.09, 12, 10]} />
            <meshBasicMaterial color="#ffd98a" />
          </mesh>
        </group>
        {[-0.9, -0.45, 0, 0.45, 0.9].map((x) => (
          <mesh key={x} position={[x, 1.44 - Math.abs(x) * 0.12, 0.92]}>
            <sphereGeometry args={[0.11, 10, 8]} />
            <meshStandardMaterial color="#1f6a5e" roughness={1} />
          </mesh>
        ))}
      </group>
      {/* bookshelf centre-left on wall */}
      <group position={[-0.55, 3.1, -3.05]}>
        <mesh position={[0, 0, -0.08]}>
          <boxGeometry args={[1.7, 2.0, 0.14]} />
          <meshStandardMaterial color="#453040" roughness={1} />
        </mesh>
        {[0.62, -0.12, -0.86].map((y) => (
          <mesh key={y} position={[0, y, 0.1]}>
            <boxGeometry args={[1.7, 0.09, 0.42]} />
            <meshStandardMaterial color="#5f463e" roughness={0.95} />
          </mesh>
        ))}
        {books.map((b) => (
          <mesh key={b.key}
            position={[-0.72 + b.slot * 0.145, (b.shelf === 0 ? 0.665 : -0.075) + b.h / 2, 0.1]}>
            <boxGeometry args={[0.115, b.h, 0.3]} />
            <meshStandardMaterial color={b.col} roughness={0.9} />
          </mesh>
        ))}
      </group>
      {/* framed picture */}
      <group position={[0.85, 4.55, -3.08]}>
        <mesh>
          <boxGeometry args={[1.25, 0.95, 0.08]} />
          <meshStandardMaterial color="#8a684a" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[1.08, 0.78]} />
          <meshBasicMaterial color="#2c4176" />
        </mesh>
        <mesh position={[-0.25, -0.05, 0.07]}>
          <cylinderGeometry args={[0.09, 0.14, 0.55, 10]} />
          <meshStandardMaterial color="#d8cfba" roughness={0.9} />
        </mesh>
        <mesh position={[-0.25, 0.3, 0.07]}>
          <sphereGeometry args={[0.07, 10, 8]} />
          <meshBasicMaterial color="#ffd98a" />
        </mesh>
        <mesh position={[0.32, 0.22, 0.07]}>
          <circleGeometry args={[0.11, 16]} />
          <meshBasicMaterial color="#fff3cf" />
        </mesh>
      </group>
      {/* hanging lamp, warm practical overhead */}
      <group position={[0.1, 0, -0.6]}>
        <mesh position={[0, 6.1, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 2.2, 6]} />
          <meshStandardMaterial color="#2c4176" roughness={0.8} />
        </mesh>
        <mesh position={[0, 5.02, 0]}>
          <coneGeometry args={[0.62, 0.55, 20, 1, true]} />
          <meshStandardMaterial color="#1d7d99" roughness={0.6} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 4.82, 0]}>
          <sphereGeometry args={[0.21, 18, 14]} />
          <meshBasicMaterial color="#ffd98a" />
        </mesh>
        <Halo position={[0, 4.82, 0.25]} scale={2.6} color="#ffab4a" opacity={0.5} />
        <pointLight position={[0, 4.7, 0.5]} intensity={20} distance={13} decay={1.9} color="#ffb84d" />
      </group>
      {/* table with map + mugs, foreground centre */}
      <group position={[0.05, 0, 1.85]}>
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[2.5, 0.13, 1.15]} />
          <meshStandardMaterial color="#6a4a38" roughness={0.92} />
        </mesh>
        {[[-1.1, -0.42], [1.1, -0.42], [-1.1, 0.42], [1.1, 0.42]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.44, z]}>
            <boxGeometry args={[0.13, 0.9, 0.13]} />
            <meshStandardMaterial color="#4e3628" roughness={1} />
          </mesh>
        ))}
        <mesh position={[-0.35, 1.0, 0]} rotation={[-Math.PI / 2, 0, 0.18]}>
          <planeGeometry args={[1.35, 0.85]} />
          <meshStandardMaterial color="#e8dcc0" roughness={1} />
        </mesh>
        <mesh position={[-0.35, 1.012, 0]} rotation={[-Math.PI / 2, 0, 0.18]}>
          <ringGeometry args={[0.2, 0.24, 28]} />
          <meshBasicMaterial color="#b83a44" />
        </mesh>
        {[[-0.95, '#37c8dc']].map(([x, col], i) => (
          <group key={i} position={[x as number, 1.0, 0.18 - i * 0.34]}>
            <mesh position={[0, 0.11, 0]}>
              <cylinderGeometry args={[0.13, 0.11, 0.22, 16]} />
              <meshStandardMaterial color={col as string} roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.225, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.11, 16]} />
              <meshBasicMaterial color="#5a3620" />
            </mesh>
          </group>
        ))}
        <Halo position={[-0.95, 1.42 + 0.08 * Math.sin(frame * 0.12), 0.18]}
          scale={0.4} color="#ffffff" opacity={0.22} />
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Main composition (night = 4-shot story; others = condition tests)   */
/* ------------------------------------------------------------------ */
const VARIANT_SHOTS: Record<Exclude<Condition, 'night'>, Shot> = {
  day: {
    camFrom: [4.9, 4.0, 11.8], camTo: [4.4, 3.8, 11.1], look: [-0.7, 2.4, -3.5],
    speaker: 'kid', line: 'And you polish the lens every morning?',
    keeper: {pos: [-1.5, 0, -0.5], h: 3.45, pose: 'explain', eyes: 'happy', browsUp: false, rotY: 0.14},
    kid: {pos: [1.35, 0, 0.15], h: 2.5, pose: 'ask', eyes: 'wide', browsUp: true, rotY: -0.14},
    lantern: [2.45, 0.02, 0.9],
  },
  dusk: {
    camFrom: [4.9, 3.8, 11.8], camTo: [4.4, 3.6, 11.1], look: [-0.7, 2.35, -3.5],
    speaker: 'keeper', line: 'At dusk, we light it together.',
    keeper: {pos: [-1.5, 0, -0.5], h: 3.45, pose: 'point', eyes: 'open', browsUp: false, rotY: 0.12},
    kid: {pos: [1.35, 0, 0.15], h: 2.5, pose: 'wow', eyes: 'wide', browsUp: true, rotY: -0.12},
    lantern: [2.45, 0.02, 0.9],
  },
  interior: {
    camFrom: [0.3, 3.1, 11.6], camTo: [0.15, 3.0, 11.0], look: [0, 2.35, -0.8],
    speaker: 'kid', line: 'Hot cocoa first. Then the light.',
    keeper: {pos: [-1.35, 0, -0.35], h: 3.45, pose: 'explain', eyes: 'happy', browsUp: false, rotY: 0.16},
    kid: {pos: [1.35, 0, -0.1], h: 2.55, pose: 'lantern', eyes: 'happy', browsUp: false, rotY: -0.16},
    lantern: [1.35, 0.82, 0.55],
  },
};

type RimCfg = {
  keeper: {rim: string; dir: [number, number]; glow: number};
  kid: {rim: string; dir: [number, number]; glow: number};
  saturation: number; edgeTint: string; edgeAmt: number; shadow: number;
};
const RIMS: Record<Condition, RimCfg> = {
  night: { // signature per-character neon rim + glow
    keeper: {rim: '#2fd4ec', dir: [-1, 0.4], glow: 0.2},
    kid: {rim: '#ff8a2a', dir: [1, 0.4], glow: 0.2},
    saturation: 1.02, edgeTint: '#15142b', edgeAmt: 0, shadow: 0.78,
  },
  day: { // no neon: shared warm sun rim, bounce saturation, warm outline
    keeper: {rim: '#fff0c4', dir: [1, 0.55], glow: 0.06},
    kid: {rim: '#fff0c4', dir: [1, 0.55], glow: 0.06},
    saturation: 1.16, edgeTint: '#6a3a1e', edgeAmt: 0.55, shadow: 0.42,
  },
  dusk: { // sunset rim from the right, identity hues warmed
    keeper: {rim: '#ff7a4d', dir: [1, 0.3], glow: 0.24},
    kid: {rim: '#ffb84d', dir: [1, 0.3], glow: 0.24},
    saturation: 1.1, edgeTint: '#4a2438', edgeAmt: 0.3, shadow: 0.55,
  },
  interior: { // keeper rimmed by fireplace (left), kid by blue window (right)
    keeper: {rim: '#ffab4a', dir: [-1, 0.35], glow: 0.22},
    kid: {rim: '#7fb2ff', dir: [1, 0.35], glow: 0.18},
    saturation: 1.05, edgeTint: '#2a1a20', edgeAmt: 0.25, shadow: 0.5,
  },
};

export const CerpungStoryTest: React.FC<{condition?: Condition}> = ({condition = 'night'}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const isNight = condition === 'night';
  const shotIdx = isNight ? Math.min(3, Math.floor(frame / 60)) : 0;
  const local = isNight ? frame - shotIdx * 60 : frame;
  const p = clamp01(local / 59);
  const shot = isNight ? SHOTS[shotIdx] : VARIANT_SHOTS[condition];
  const pal = condition === 'interior' ? null : PALETTES[condition];
  const rimCfg = RIMS[condition];

  // lip-sync: speaker's mouth oscillates (quantised so textures cache), listener closed
  const mouthRaw = 0.22 + 0.58 * Math.abs(Math.sin(frame * 0.6));
  const mouth = Math.round(mouthRaw * 5) / 5;
  const keeperMouth = shot.speaker === 'keeper' && shot.keeper.pose !== 'back' ? mouth : 0;
  const kidMouth = shot.speaker === 'kid' ? mouth : 0;

  const bobK = Math.sin(frame * 0.11) * 0.035;
  const bobKid = Math.sin(frame * 0.13 + 2) * 0.04;
  const tiltK = Math.sin(frame * 0.07) * 0.012;
  const tiltKid = Math.sin(frame * 0.09 + 1) * 0.016;

  return (
    <AbsoluteFill style={{backgroundColor: pal ? pal.bg : '#3a2830'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{antialias: true, powerPreference: 'high-performance'}}
        camera={{fov: 46, near: 0.1, far: 160, position: [6, 5, 13]}}
        onCreated={({gl, scene}) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = pal ? pal.exposure : 1.05;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          scene.background = new THREE.Color(pal ? pal.bg : '#3a2830');
          scene.fog = pal ? new THREE.Fog(pal.fog, 32, 82) : new THREE.Fog('#3a2830', 30, 60);
        }}>
        <CameraRig shot={shot} p={p} />
        {pal ? (
          <>
            <hemisphereLight args={[pal.hemiSky, pal.hemiGround, pal.hemi]} />
            <directionalLight position={pal.sunPos} intensity={pal.sun} color={pal.sunColor} castShadow
              shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14}
              shadow-camera-top={16} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
            <directionalLight position={[-10, 8, -12]} intensity={pal.fill} color="#5f7fd6" />
            <Sky condition={condition as Exclude<Condition, 'interior'>} />
            <Lighthouse frame={frame} lit={condition !== 'day'} snow={pal.snow} />
            <SeaAndShore frame={frame} condition={condition as Exclude<Condition, 'interior'>} />
            <Pier snow={pal.snow} />
            <LampPost frame={frame} on={condition !== 'day'} snow={pal.snow} />
            <Lantern position={shot.lantern} frame={frame} lit={condition !== 'day'} />
          </>
        ) : (
          <>
            <hemisphereLight args={['#ffd9b0', '#33202a', 0.5]} />
            <directionalLight position={[4, 7, 8]} intensity={0.7} color="#ffe2c0" castShadow
              shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8}
              shadow-camera-top={10} shadow-camera-bottom={-6} shadow-bias={-0.0004} />
            <InteriorWorld frame={frame} />
            {/* mug in Mia's hands instead of the lantern indoors */}
            <group position={shot.lantern}>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[0.17, 0.14, 0.26, 18]} />
                <meshStandardMaterial color="#e06820" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.255, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.145, 18]} />
                <meshBasicMaterial color="#5a3620" />
              </mesh>
              <mesh position={[0.19, 0.12, 0]} rotation={[0, 0, -Math.PI / 2]}>
                <torusGeometry args={[0.1, 0.032, 8, 20, Math.PI]} />
                <meshStandardMaterial color="#e06820" roughness={0.55} />
              </mesh>
              <Halo position={[0, 0.48, 0.1]} scale={0.55} color="#ffffff" opacity={0.3} />
            </group>
          </>
        )}
        <Card
          spec={{who: 'keeper', pose: shot.keeper.pose, mouth: keeperMouth, eyes: shot.keeper.eyes, browsUp: shot.keeper.browsUp}}
          position={[shot.keeper.pos[0], shot.keeper.pos[1] + bobK, shot.keeper.pos[2]]}
          height={shot.keeper.h}
          rim={rimCfg.keeper.rim}
          rimDir={rimCfg.keeper.dir}
          glowOpacity={rimCfg.keeper.glow}
          saturation={rimCfg.saturation}
          edgeTint={rimCfg.edgeTint}
          edgeAmt={rimCfg.edgeAmt}
          shadowOpacity={rimCfg.shadow}
          rotY={shot.keeper.rotY}
          tilt={tiltK}
        />
        <Card
          spec={{who: 'kid', pose: shot.kid.pose, mouth: kidMouth, eyes: shot.kid.eyes, browsUp: shot.kid.browsUp}}
          position={[shot.kid.pos[0], shot.kid.pos[1] + bobKid, shot.kid.pos[2]]}
          height={shot.kid.h}
          rim={rimCfg.kid.rim}
          rimDir={rimCfg.kid.dir}
          glowOpacity={rimCfg.kid.glow}
          saturation={rimCfg.saturation}
          edgeTint={rimCfg.edgeTint}
          edgeAmt={rimCfg.edgeAmt}
          shadowOpacity={rimCfg.shadow}
          rotY={shot.kid.rotY}
          tilt={tiltKid}
        />
        {condition !== 'interior' && (
          <Snowfall frame={frame} opacity={condition === 'day' ? 0.55 : 0.92} />
        )}
        <Post strength={pal ? pal.bloom : 0.42} threshold={pal ? pal.bloomThresh : 0.85}
          vignette={condition === 'day' ? 0.1 : condition === 'dusk' ? 0.26 : 0.3} />
      </ThreeCanvas>

      {/* title, night shot 1 only */}
      {isNight && shotIdx === 0 && (
        <div style={{
          position: 'absolute', top: 150, left: 0, right: 0, textAlign: 'center',
          fontFamily: 'Noto Sans, sans-serif', fontWeight: 900, fontSize: 92,
          letterSpacing: 4, color: '#f3c848',
          textShadow: '0 5px 0 #15142b, 5px 0 0 #15142b, -5px 0 0 #15142b, 0 -5px 0 #15142b, 0 14px 34px rgba(0,0,0,0.55)',
          opacity: clamp01(local / 14),
          transform: `translateY(${(1 - clamp01(local / 14)) * -26}px)`,
        }}>
          THE LAST LIGHT
        </div>
      )}

      {/* dialogue capsule, safe above platform UI */}
      <div style={{
        position: 'absolute', left: 72, right: 72, bottom: 205,
        display: 'flex', justifyContent: 'center',
      }}>
        <div style={{
          backgroundColor: condition === 'day' ? 'rgba(255,252,244,0.92)' : 'rgba(9,12,32,0.80)',
          border: `3px solid ${shot.speaker === 'keeper' ? '#2fd4ec' : '#ff8a2a'}`,
          borderRadius: 999, padding: '26px 52px', textAlign: 'center',
          boxShadow: '0 16px 44px rgba(0,0,0,0.5)',
          opacity: clamp01(local / 8),
          transform: `translateY(${(1 - clamp01(local / 8)) * 22}px)`,
        }}>
          <span style={{
            fontFamily: 'Noto Sans, sans-serif', fontWeight: 900, fontSize: 34,
            letterSpacing: 3, color: shot.speaker === 'keeper' ? '#1599b5' : '#e06820',
            marginRight: 22,
          }}>
            {shot.speaker === 'keeper' ? 'KEEPER' : 'MIA'}
          </span>
          <span style={{
            fontFamily: 'Noto Sans, sans-serif', fontWeight: 800, fontSize: 52,
            color: condition === 'day' ? '#232c4e' : '#ffffff',
          }}>
            {shot.line}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
