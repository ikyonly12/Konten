#!/usr/bin/env node
// CerpungMotionTest gate — asserts, from the SAME data module the scene
// renders from (src/scenes/cerpungMotionData.ts):
//   1. Per-frame character-vs-camera yaw: residual yaw within budget
//      (CU <=10deg, medium <=15deg, wide <=20deg, hard cap 25deg) AND
//      camera azimuth staging caps (the camera never even goes wide).
//   2. Particle readability: projected on-screen size/opacity/count of
//      every atmosphere layer, sampled across the clip (phone-readable
//      thresholds, not just "particles exist in code").
//   3. Motion liveness of the rendered MP4: frame-diff mean/median,
//      near-static share, last-second motion (no frozen ending).
// Usage: node scripts/cerpung-motion-gate.mjs [master.mp4] [outDir]
// Writes pose-data.json + gate-report.json into outDir
// (default styles/cerpung/stills-motion-test). Exit 1 on any failure.
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  AZIMUTH_CAP, MOTION_FRAMES, PARTICLE_LAYERS, WIDTH, HEIGHT, FOV,
  YAW_BUDGET, YAW_HARD_CAP, particleAlpha, particlePos, poseAt, projectedPx,
} from '../src/scenes/cerpungMotionData.ts';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mp4 = process.argv[2] ? resolve(process.argv[2]) : null;
const outDir = process.argv[3]
  ? resolve(process.argv[3])
  : join(repo, 'styles/cerpung/stills-motion-test');
mkdirSync(outDir, {recursive: true});

const failures = [];
const check = (name, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`);
  if (!ok) failures.push(name);
};
const r2 = (v) => Math.round(v * 100) / 100;

/* ---- 1. yaw per frame ------------------------------------------------ */
const poseData = [];
const yawAgg = {};
for (let f = 0; f < MOTION_FRAMES; f++) {
  const s = poseAt(f);
  const row = {
    frame: f, shot: s.shot, shotType: s.shotType, camMove: s.camMove,
    camPos: s.camPos.map(r2), camLook: s.camLook.map(r2),
    speaker: s.speaker, line: s.line,
  };
  for (const c of [s.keeper, s.kid]) {
    row[c.who] = {
      visible: c.visible, pos: c.pos.map(r2), height: c.height,
      turnDrawn: r2(c.turn), pose: c.pose,
      azimuthDeg: r2(c.azimuthDeg), rotYDeg: r2((c.rotY * 180) / Math.PI),
      residualYawDeg: r2(c.residualYawDeg),
    };
    if (!c.visible) continue;
    const k = `${s.shotType}/${c.who}`;
    yawAgg[k] ??= {maxAz: 0, maxAzFrame: 0, maxRes: 0, maxResFrame: 0, frames: 0};
    const a = yawAgg[k];
    a.frames++;
    if (Math.abs(c.azimuthDeg) > a.maxAz) { a.maxAz = Math.abs(c.azimuthDeg); a.maxAzFrame = f; }
    if (c.residualYawDeg > a.maxRes) { a.maxRes = c.residualYawDeg; a.maxResFrame = f; }
    if (c.residualYawDeg > YAW_BUDGET[s.shotType] || c.residualYawDeg > YAW_HARD_CAP) {
      failures.push(`yaw ${k} f${f} residual ${r2(c.residualYawDeg)}deg`);
    }
    if (Math.abs(c.azimuthDeg) > AZIMUTH_CAP[s.shotType]) {
      failures.push(`azimuth ${k} f${f} ${r2(Math.abs(c.azimuthDeg))}deg`);
    }
  }
  poseData.push(row);
}
writeFileSync(join(outDir, 'pose-data.json'), JSON.stringify(poseData, null, 1));
for (const [k, a] of Object.entries(yawAgg)) {
  const type = k.split('/')[0];
  check(`yaw ${k}`,
    a.maxRes <= YAW_BUDGET[type] && a.maxAz <= AZIMUTH_CAP[type],
    `max residual ${r2(a.maxRes)}deg @f${a.maxResFrame} (budget ${YAW_BUDGET[type]}), ` +
    `max camera azimuth ${r2(a.maxAz)}deg @f${a.maxAzFrame} (cap ${AZIMUTH_CAP[type]}), ${a.frames} frames`);
}

/* ---- 2. particle readability (projected, sampled every 10 frames) --- */
// Pinhole projection with the actual camera of each sampled frame.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const tanV = Math.tan((FOV * Math.PI) / 360);
const tanH = tanV * (WIDTH / HEIGHT);
const median = (arr) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

const particleReport = {};
for (const layer of PARTICLE_LAYERS) {
  const counts = [], readable = [], sizes = [], alphas = [];
  for (let f = 0; f < MOTION_FRAMES; f += 10) {
    const s = poseAt(f);
    const fwd = norm(sub(s.camLook, s.camPos));
    const right = norm(cross(fwd, [0, 1, 0]));
    const up = cross(right, fwd);
    let inFrame = 0, read = 0;
    for (const p of layer.particles) {
      const pos = particlePos(layer, p, f);
      const d = sub(pos, s.camPos);
      const z = dot(d, fwd);
      if (z < 0.5) continue;
      const x = dot(d, right) / (z * tanH);
      const y = dot(d, up) / (z * tanV);
      if (Math.abs(x) > 1 || Math.abs(y) > 1) continue;
      inFrame++;
      const px = projectedPx(p.size, z);
      const alpha = particleAlpha(layer, p, f);
      sizes.push(px);
      alphas.push(alpha);
      // phone-readable: >=6px at 1080 wide (~2.2px on a 390px phone) and
      // alpha >= 0.3 against the dark night background; foreground bokeh
      // counts at >=18px (soft discs read by size, not alpha)
      const isReadable = layer.name === 'snow-fg-bokeh'
        ? px >= 18 && alpha >= 0.1
        : px >= 6 && alpha >= 0.3;
      if (isReadable) read++;
    }
    counts.push(inFrame);
    readable.push(read);
  }
  particleReport[layer.name] = {
    particles: layer.particles.length,
    inFrameMedian: median(counts),
    readableMedian: median(readable),
    sizePxMedian: r2(median(sizes)),
    sizePxP90: r2([...sizes].sort((a, b) => a - b)[Math.floor(sizes.length * 0.9)] ?? 0),
    alphaMedian: r2(median(alphas)),
  };
  const rep = particleReport[layer.name];
  console.log(
    `      ${layer.name}: ${rep.inFrameMedian} in frame, ${rep.readableMedian} phone-readable, ` +
    `median size ${rep.sizePxMedian}px (p90 ${rep.sizePxP90}px), median alpha ${rep.alphaMedian}`);
}
const snowReadable = ['snow-bg', 'snow-mid', 'snow-fg-bokeh']
  .reduce((sum, n) => sum + particleReport[n].readableMedian, 0);
check('particles snow-readable', snowReadable >= 200,
  `${snowReadable} readable flakes/frame across 3 depth planes (need >=200)`);
check('particles fg-bokeh', particleReport['snow-fg-bokeh'].readableMedian >= 6,
  `${particleReport['snow-fg-bokeh'].readableMedian} foreground bokeh flakes/frame (need >=6)`);
check('particles light-dust', particleReport['light-dust'].readableMedian >= 25,
  `${particleReport['light-dust'].readableMedian} golden dust motes/frame (need >=25)`);
check('particles deck-sparkle', particleReport['deck-sparkle'].readableMedian >= 15,
  `${particleReport['deck-sparkle'].readableMedian} deck sparkles/frame (need >=15)`);

/* ---- 3. MP4 frame-diff liveness -------------------------------------- */
let motion = null;
if (mp4) {
  const probe = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,r_frame_rate,nb_frames',
    '-show_entries', 'format=duration,size', '-of', 'json', mp4,
  ], {encoding: 'utf8'}));
  const stream = probe.streams[0];
  console.log(`      mp4: ${stream.width}x${stream.height} ${stream.r_frame_rate} ` +
    `${probe.format.duration}s ${(probe.format.size / 1048576).toFixed(1)}MB`);
  check('mp4 specs', stream.width === 1080 && stream.height === 1920,
    `${stream.width}x${stream.height}`);

  // decode small grayscale frames, mean abs diff between consecutive frames
  const W2 = 270, H2 = 480, frameBytes = W2 * H2;
  const raw = spawnSync('ffmpeg', [
    '-v', 'error', '-i', mp4, '-vf', `scale=${W2}:${H2},format=gray`,
    '-f', 'rawvideo', '-',
  ], {maxBuffer: 1024 * 1024 * 256}).stdout;
  const nFrames = Math.floor(raw.length / frameBytes);
  const diffs = [];
  for (let i = 1; i < nFrames; i++) {
    let sum = 0;
    const a = (i - 1) * frameBytes, b = i * frameBytes;
    for (let j = 0; j < frameBytes; j += 4) sum += Math.abs(raw[b + j] - raw[a + j]);
    diffs.push(sum / (frameBytes / 4));
  }
  const cutFrames = new Set([105, 210, 300, 390]); // diffs index i-1 -> frame i
  const nonCut = diffs.filter((_, i) => !cutFrames.has(i + 1));
  const mean = nonCut.reduce((s, v) => s + v, 0) / nonCut.length;
  const nearStatic = nonCut.filter((v) => v < 0.8).length / nonCut.length;
  const lastSec = diffs.slice(-30);
  const lastMean = lastSec.reduce((s, v) => s + v, 0) / lastSec.length;
  motion = {
    frames: nFrames, meanDiff: r2(mean), medianDiff: r2(median(nonCut)),
    nearStaticShare: r2(nearStatic), lastSecondMeanDiff: r2(lastMean),
    cutDiffs: [...cutFrames].map((f) => r2(diffs[f - 1] ?? 0)),
  };
  check('motion mean frame-diff', mean >= 2.5, `mean ${r2(mean)} (need >=2.5), median ${r2(median(nonCut))}`);
  check('motion near-static', nearStatic <= 0.03,
    `${(nearStatic * 100).toFixed(1)}% near-static frames (need <=3%)`);
  check('motion last second', lastMean >= 2, `last-second mean diff ${r2(lastMean)} (need >=2, no frozen ending)`);
} else {
  console.log('      (no mp4 given — motion checks skipped)');
}

const report = {
  clip: 'CerpungMotionTest', frames: MOTION_FRAMES, fps: 30,
  yaw: Object.fromEntries(Object.entries(yawAgg).map(([k, a]) => [k, {
    maxResidualYawDeg: r2(a.maxRes), maxResidualFrame: a.maxResFrame,
    maxCameraAzimuthDeg: r2(a.maxAz), maxAzimuthFrame: a.maxAzFrame,
    frames: a.frames,
  }])),
  particles: particleReport,
  snowReadablePerFrame: snowReadable,
  motion,
  failures,
  pass: failures.length === 0,
};
writeFileSync(join(outDir, 'gate-report.json'), JSON.stringify(report, null, 1));
console.log(failures.length ? `\nGATE FAIL: ${failures.length} failure(s)` : '\nGATE PASS');
process.exit(failures.length ? 1 : 0);
