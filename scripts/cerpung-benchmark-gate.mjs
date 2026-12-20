#!/usr/bin/env node
// Cerpung benchmark gate — derived from cerpung-v4-gate, retargeted to the
// 30 s / 3-set / 1-word-caption benchmark data (cerpungBenchmarkData.ts).
// Usage: node scripts/cerpung-benchmark-gate.mjs [master.mp4]
import {execFileSync, spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {
  BEATS, BENCH_FRAMES, CAPTION_SCHEDULE, CARD_H, CARD_W, CUT_FRAMES,
  EXPRESSIONS, FOCUS_EVENTS, LINES, PARTICLE_LAYERS, SIGNAGE,
  fkPoints, poseAt,
} from '../src/scenes/cerpungBenchmarkData.ts';

const failures = [];
const check = (name, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`);
  if (!ok) failures.push(name);
};
const r2 = (v) => Math.round(v * 100) / 100;

let cuts = [], maxCamDelta = 0, maxYaw = 0, shadowErr = 0, prop2dAll = true;
let clipPts = 0, minDist = 1e9, maxDist = 0;
const framings = new Set(), exprUsed = new Set();
const elbows = {}, wrists = {};
let anchorBad = 0;
for (let f = 0; f < BENCH_FRAMES; f++) {
  const s = poseAt(f);
  if (s.cut) cuts.push(f);
  framings.add(s.framing);
  const dist = Math.hypot(s.camPos[0] - s.camLook[0], s.camPos[1] - s.camLook[1], s.camPos[2] - s.camLook[2]);
  minDist = Math.min(minDist, dist); maxDist = Math.max(maxDist, dist);
  if (f > 0 && !s.cut) {
    const p = poseAt(f - 1);
    maxCamDelta = Math.max(maxCamDelta,
      Math.hypot(s.camPos[0] - p.camPos[0], s.camPos[1] - p.camPos[1], s.camPos[2] - p.camPos[2]));
  }
  const dot = s.shadow.lightDir[0] * s.shadow.shadowDir[0] + s.shadow.lightDir[2] * s.shadow.shadowDir[2];
  shadowErr = Math.max(shadowErr, Math.abs(dot + 1));
  if (!s.prop2d) prop2dAll = false;
  if (s.caption) {
    const [ax, ay] = s.caption.anchor;
    if (ax < 15 || ax > 85 || ay < 50 || ay > 82) anchorBad++;
  }
  for (const who of ['theo', 'pip', 'alvarez']) {
    const c = s.chars[who]; if (!c) continue;
    exprUsed.add(c.expr);
    maxYaw = Math.max(maxYaw, c.residualYawDeg);
    for (const side of ['L', 'R']) {
      const a = side === 'L' ? c.armL : c.armR;
      (elbows[who + side] ??= []).push(a.elbow);
      (wrists[who + side] ??= []).push(a.wrist);
      const p = fkPoints(side, a);
      for (const pt of [p.e, p.w, p.tip]) {
        if (pt.x < 28 || pt.x > CARD_W - 28 || pt.y < 24 || pt.y > CARD_H - 18) clipPts++;
      }
    }
  }
}
check('duration 900f/30s', BENCH_FRAMES === 900, `frames=${BENCH_FRAMES}`);
check('cuts only between sets (match-on-action)',
  JSON.stringify(cuts) === JSON.stringify(CUT_FRAMES), `cuts=${cuts.join(',')}`);
check('camera continuity in-set', maxCamDelta <= 0.5, `max delta/frame=${r2(maxCamDelta)}`);
check('framing swing wide/medium/CU/insert',
  ['wide', 'medium', 'cu', 'insert'].every((x) => framings.has(x)) && maxDist / minDist >= 2.2,
  `framings=${[...framings].join('/')} dist ${r2(minDist)}..${r2(maxDist)} ratio=${r2(maxDist / minDist)}`);
const gaps = BEATS.slice(1).map((b, i) => b.f - BEATS[i].f);
check('visual beat ~1.8s, no dead gap', BEATS.length >= 20 && Math.max(...gaps) <= 78,
  `beats=${BEATS.length} avg=${r2(30 / BEATS.length)}s maxgap=${r2(Math.max(...gaps) / 30)}s (pachinko 36 shot/64s=1.8s)`);
check('yaw budget', maxYaw <= 20, `max residual yaw=${r2(maxYaw)}deg`);
check('shadow opposite dominant light', shadowErr < 0.01, `|dot+1|max=${shadowErr.toFixed(4)}`);
check('prop 2D', prop2dAll, `prop2d all frames=${prop2dAll}`);
check('expressions >=12 used', EXPRESSIONS.length >= 12 && exprUsed.size >= 12,
  `library=${EXPRESSIONS.length} used=${exprUsed.size}: ${[...exprUsed].join(',')}`);
const sd = (v) => { const m = v.reduce((a, b) => a + b, 0) / v.length;
  return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); };
const elbowSd = Object.fromEntries(Object.entries(elbows).map(([k, v]) => [k, r2(sd(v))]));
check('elbow never dead (variance)', Object.values(elbowSd).every((v) => v >= 0.12),
  `elbow sd=${JSON.stringify(elbowSd)} (v4 wave elbow was constant -0.55)`);
const wristSd = Object.fromEntries(Object.entries(wrists).map(([k, v]) => [k, r2(sd(v))]));
check('wrist lag variance', Object.values(wristSd).every((v) => v >= 0.08),
  `wrist sd=${JSON.stringify(wristSd)}`);
check('hands never clip card edge', clipPts === 0, `clipped points=${clipPts}/${BENCH_FRAMES * 6} arms`);
let focusBad = [];
for (const ev of FOCUS_EVENTS) {
  const s = poseAt(ev.action);
  if (s.focus.target !== ev.target || s.focus.amount < 0.95) focusBad.push(ev.action);
}
check('DOF rack arrives with action', focusBad.length === 0,
  `events=${FOCUS_EVENTS.length} bad=${focusBad.join(',') || 'none'}`);
check('signage in-world >=12', SIGNAGE.length >= 12, `signs=${SIGNAGE.length}`);
// caption: script words verbatim, readable, synced, speaker-joined
const scriptWords = LINES.map((l) => l.text).join(' ').split(/\s+/);
const capWords = CAPTION_SCHEDULE.map((c) => c.word);
check('caption = script verbatim (80 words)',
  capWords.length === 80 && JSON.stringify(capWords) === JSON.stringify(scriptWords),
  `caption=${capWords.length} script=${scriptWords.length}`);
const minDisp = Math.min(...CAPTION_SCHEDULE.map((c) => c.hide - c.show));
const maxOff = Math.max(...CAPTION_SCHEDULE.map((c) => Math.abs(c.show - c.spoken)));
check('caption readable + synced', minDisp >= 0.125 && maxOff <= 0.15,
  `min display=${r2(minDisp)}s max sync offset=${r2(maxOff)}s (pachinko std +/-0.2s)`);
check('caption anchor follows subject', anchorBad === 0, `out-of-zone anchors=${anchorBad}`);
for (const set of [1, 2, 3]) {
  const layers = PARTICLE_LAYERS.filter((l) => l.set === set);
  const total = layers.reduce((a, l) => a + l.particles.length, 0);
  check(`particles set${set} alive floor`, total >= 1400 && layers.length >= 4,
    `layers=${layers.map((l) => `${l.name}:${l.particles.length}`).join(' ')} total=${total}`);
}
const burst = PARTICLE_LAYERS.find((l) => l.name === 'payoff-burst');
check('payoff burst massive', burst && burst.particles.length >= 500,
  `burst=${burst?.particles.length}`);

const mp4 = process.argv[2] ? resolve(process.argv[2]) : null;
if (mp4) {
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error',
    '-show_entries', 'format=bit_rate,duration', '-show_entries',
    'stream=width,height,codec_type', '-of', 'json', mp4]).toString());
  const mbps = Number(probe.format.bit_rate) / 1e6;
  const dur = Number(probe.format.duration);
  const v = probe.streams.find((s) => s.codec_type === 'video');
  check('master bitrate', v.width < 1080 || mbps >= 16, `${v.width}x${v.height} ${r2(mbps)} Mbps (floor 16)`);
  check('duration 30s', dur >= 29.7 && dur <= 30.3, `duration=${r2(dur)}s`);
  const loud = spawnSync('ffmpeg', ['-i', mp4, '-vn', '-af',
    'loudnorm=print_format=json', '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
  const m = loud.match(/"input_i"\s*:\s*"(-?[\d.]+)"/);
  const tp = loud.match(/"input_tp"\s*:\s*"(-?[\d.]+)"/);
  check('loudness -14 LUFS', m && Math.abs(Number(m[1]) + 14) <= 1.5 && tp && Number(tp[1]) <= -1.2,
    `I=${m?.[1]} LUFS TP=${tp?.[1]} dBTP (pachinko -14.41/-0.63)`);
  const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', mp4, '-vf',
    'scale=270:480,format=gray', '-f', 'rawvideo', '-'],
    {maxBuffer: 1024 * 1024 * 512}).stdout;
  const fs = 270 * 480, n = Math.floor(raw.length / fs);
  const diffs = [];
  for (let i = 1; i < n; i++) {
    let sum = 0;
    for (let j = 0; j < fs; j += 7) sum += Math.abs(raw[i * fs + j] - raw[(i - 1) * fs + j]);
    diffs.push(sum / Math.ceil(fs / 7));
  }
  const mean = diffs.reduce((a, b) => a + b, 0) / diffs.length;
  const nearStatic = diffs.filter((d) => d < 0.5).length / diffs.length * 100;
  const last5 = diffs.slice(-150).reduce((a, b) => a + b, 0) / Math.min(150, diffs.length);
  check('frame-diff hidup', mean >= 5.0, `mean=${r2(mean)} floor=5.0 (pachinko 12.83@720p, v4 floor 5.0)`);
  check('near-static', nearStatic < 1, `${r2(nearStatic)}% floor<1% (pachinko 0.00%)`);
  check('ending bergerak (loop)', last5 >= 4.0, `last5s diff=${r2(last5)} floor=4.0`);
}
console.log(failures.length ? `\nGATE FAIL: ${failures.join(', ')}` : '\nGATE PASS semua');
process.exit(failures.length ? 1 : 0);
