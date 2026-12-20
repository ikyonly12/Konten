#!/usr/bin/env node
// Cerpung v4 gate — anti-regression + long-take rules, asserted from the
// SAME data the scene renders from (cerpungV4Data + cerpungMotionData):
//  1. cut === false every frame; camera continuity bounded (no teleport).
//  2. Residual yaw <= budget (CU10/medium15/wide20, hard cap 25).
//  3. Rack focus arrives >=0.95 within +/-3f of action frame, monotonic.
//  4. shadowDir == -lightDir every frame; prop2d true every frame.
//  5. IMMERSIVE/HIDUP floor (anti-regression, = approved motion-test basis):
//     particle layers snow-bg>=650 snow-mid>=600 snow-fg-bokeh>=120
//     light-dust>=170 deck-sparkle>=240, projected readable counts sampled.
//  6. Optional MP4: frame-diff mean >=5.0, near-static <1%, last-5s >=4.0,
//     master bitrate >=16 Mbps (1080x1920) — visual regression = FAIL.
// Usage: node scripts/cerpung-v4-gate.mjs [master.mp4]
import {execFileSync, spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {poseV4At, V4_FRAMES} from '../src/scenes/cerpungV4Data.ts';
import {
  PARTICLE_LAYERS, particleAlpha, particlePos, projectedPx,
} from '../src/scenes/cerpungMotionData.ts';

const failures = [];
const check = (name, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`);
  if (!ok) failures.push(name);
};
const r2 = (v) => Math.round(v * 100) / 100;

let cuts = 0, maxCamDelta = 0, maxYaw = 0, shadowErr = 0, prop2dAll = true;
let focusArrival = -1, focusMono = true, prevFocus = 0, prevCam = null;
for (let f = 0; f < V4_FRAMES; f++) {
  const s = poseV4At(f);
  if (s.cut) cuts++;
  if (prevCam) {
    const d = Math.hypot(...s.camPos.map((v, i) => v - prevCam[i]));
    maxCamDelta = Math.max(maxCamDelta, d);
  }
  prevCam = s.camPos;
  maxYaw = Math.max(maxYaw, s.keeper.residualYawDeg, s.kid.residualYawDeg);
  const dot = s.shadow.lightDir[0] * s.shadow.shadowDir[0]
    + s.shadow.lightDir[2] * s.shadow.shadowDir[2];
  shadowErr = Math.max(shadowErr, Math.abs(dot + 1));
  if (!s.prop2d) prop2dAll = false;
  if (s.focus.amount < prevFocus - 1e-9) focusMono = false;
  prevFocus = s.focus.amount;
  if (focusArrival < 0 && s.focus.amount >= 0.95) focusArrival = f;
}
const actionFrame = poseV4At(0).focus.actionFrame;
check('long-take cut=0', cuts === 0, `cuts=${cuts}/${V4_FRAMES}`);
check('camera continuity', maxCamDelta <= 0.45, `max delta/frame=${r2(maxCamDelta)}`);
check('yaw budget', maxYaw <= 20, `max residual yaw=${r2(maxYaw)}deg (wide budget 20, cap 25)`);
check('focus arrival', Math.abs(focusArrival - actionFrame) <= 3 && focusMono,
  `arrives f${focusArrival} vs action f${actionFrame}, monotonic=${focusMono}`);
check('shadow direction', shadowErr < 0.01, `|dot(light,shadow)+1|max=${shadowErr.toFixed(4)}`);
check('prop 2D', prop2dAll, `prop2d all frames=${prop2dAll}`);

const FLOOR = {'snow-bg': 650, 'snow-mid': 600, 'snow-fg-bokeh': 120,
  'light-dust': 170, 'deck-sparkle': 240};
for (const [name, floor] of Object.entries(FLOOR)) {
  const layer = PARTICLE_LAYERS.find((l) => l.name === name);
  check(`particles ${name}`, !!layer && layer.particles.length >= floor,
    `count=${layer?.particles.length ?? 0} floor=${floor}`);
}
// projected readability sample (phone): median readable flakes/frame
const readable = [];
for (let f = 0; f < V4_FRAMES; f += 15) {
  const s = poseV4At(f);
  let n = 0;
  for (const layer of PARTICLE_LAYERS.filter((l) => l.kind === 'snow')) {
    for (const p of layer.particles) {
      const [x, y, z] = particlePos(layer, p, f);
      const dist = Math.hypot(x - s.camPos[0], y - s.camPos[1], z - s.camPos[2]);
      const fwd = [s.camLook[0] - s.camPos[0], s.camLook[1] - s.camPos[1],
        s.camLook[2] - s.camPos[2]];
      const inFront = (x - s.camPos[0]) * fwd[0] + (y - s.camPos[1]) * fwd[1]
        + (z - s.camPos[2]) * fwd[2] > 0;
      if (inFront && projectedPx(p.size, dist) / 2.77 >= 1.6
        && particleAlpha(layer, p, f) >= 0.5) n++;
    }
  }
  readable.push(n);
}
readable.sort((a, b) => a - b);
const med = readable[Math.floor(readable.length / 2)];
check('particle readability (phone)', med >= 150, `median readable snow/frame=${med} floor=150`);

const mp4 = process.argv[2] ? resolve(process.argv[2]) : null;
if (mp4) {
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error',
    '-show_entries', 'format=bit_rate,duration', '-show_entries',
    'stream=width,height', '-of', 'json', mp4]).toString());
  const mbps = Number(probe.format.bit_rate) / 1e6;
  const w = probe.streams[0].width;
  check('master bitrate', w < 1080 || mbps >= 16,
    `${w}x${probe.streams[0].height} ${r2(mbps)} Mbps (floor 16 @1080x1920)`);
  const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', mp4, '-vf',
    'scale=270:480,format=gray', '-f', 'rawvideo', '-'],
    {maxBuffer: 1024 * 1024 * 512}).stdout;
  const fs = 270 * 480, n = Math.floor(raw.length / fs);
  const diffs = [];
  for (let i = 1; i < n; i++) {
    let sum = 0;
    for (let j = 0; j < fs; j += 7) {
      sum += Math.abs(raw[i * fs + j] - raw[(i - 1) * fs + j]);
    }
    diffs.push(sum / Math.ceil(fs / 7));
  }
  const mean = diffs.reduce((a, b) => a + b, 0) / diffs.length;
  const nearStatic = diffs.filter((d) => d < 0.5).length / diffs.length * 100;
  const last5 = diffs.slice(-150).reduce((a, b) => a + b, 0)
    / Math.min(150, diffs.length);
  check('frame-diff hidup', mean >= 5.0, `mean=${r2(mean)} floor=5.0 (v2=6.32, v3=2.94)`);
  check('near-static', nearStatic < 1, `${r2(nearStatic)}% floor<1% (v3=2.0%)`);
  check('ending bergerak', last5 >= 4.0, `last5s diff=${r2(last5)} floor=4.0`);
}
console.log(failures.length ? `\nGATE FAIL: ${failures.join(', ')}` : '\nGATE PASS semua');
process.exit(failures.length ? 1 : 0);
