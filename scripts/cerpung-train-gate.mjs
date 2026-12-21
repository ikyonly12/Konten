#!/usr/bin/env node
// Cerpung TRAIN gate — data-level checks on the SAME module the scene
// renders: validateTrain() (31 shots, delta>=2, median 2.0, zones>=7,
// 113 words, envelope 1950f, speaker in frame, anti-occlusion), plus
// loop composition s01==s31, countdown signage labels, elbow life,
// listener mouth, caption anchor static center.
// Usage: node scripts/cerpung-train-gate.mjs
import {
  BG_ACTIVITIES, CAPTION_ANCHOR, LAYERS, SHOTS, TRAIN_FPS, TRAIN_FRAMES,
  VO_ENVELOPE, WORDS, poseAt, validateTrain,
} from '../src/scenes/cerpungTrainData.ts';

const failures = [];
const check = (name, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`);
  if (!ok) failures.push(name);
};
const violations = validateTrain();
check('validateTrain() clean', violations.length === 0, violations.join('; ') || '31 shots/65s');
check('caption anchor static center (540,1620)',
  CAPTION_ANCHOR.x === 540 && CAPTION_ANCHOR.y === 1620,
  `(${CAPTION_ANCHOR.x},${CAPTION_ANCHOR.y})`);
check('hook word <0.5s', WORDS[0].start < 0.5, `${WORDS[0].word}@${WORDS[0].start}s words=${WORDS.length}`);
const zones = new Set(SHOTS.map((s) => s.zone));
check('zones >=7', zones.size >= 7, [...zones].join(','));
check('layers >=4 + bg activities >=8', LAYERS.length >= 4 && BG_ACTIVITIES.length >= 8,
  `${LAYERS.length} layers, ${BG_ACTIVITIES.length} activities`);
const s01 = SHOTS[0], s31 = SHOTS[SHOTS.length - 1];
check('loop s31 composition == s01 (cam+vex pos)',
  JSON.stringify(s01.cam) === JSON.stringify(s31.cam)
  && JSON.stringify(s01.chars.vex.pos) === JSON.stringify(s31.chars.vex.pos),
  `${s01.id}->${s31.id}`);
const labels = SHOTS.map((s) => s.label).join(' | ');
for (const sign of ['MILE 6', 'MILE 8', 'MILE 9', 'MILL CREEK', 'NEAR-CAUGHT', 'LOOP'])
  check(`beat present: ${sign}`, labels.includes(sign), '');
check('long takes = 3 (s05,s07,s21)',
  SHOTS.filter((s) => s.longTake).map((s) => s.id).join(',') === 's05,s07,s21',
  SHOTS.filter((s) => s.longTake).map((s) => s.id).join(','));
for (const who of ['elias', 'vex', 'rosa', 'wren', 'milo']) {
  const n = VO_ENVELOPE[who].filter((v) => v > 0.06).length;
  check(`envelope ${who} speaks`, n > 40, `${n} frames`);
}
// per-frame sweep: elbow life + listener mouth + caption word rate
const elbows = {}; let listenerMouth = 0; const visemes = new Set();
for (let f = 0; f < TRAIN_FRAMES; f++) {
  const s = poseAt(f);
  for (const [who, c] of Object.entries(s.chars)) {
    (elbows[who] ??= []).push(c.armL.elbow, c.armR.elbow);
    if (c.speaking) visemes.add(c.viseme);
    else if (c.mouth > 0.1) listenerMouth++;
  }
}
check('listener mouth neutral', listenerMouth === 0, `${listenerMouth} frames`);
check('viseme variety >=3', visemes.size >= 3, [...visemes].join(','));
for (const who of ['elias', 'vex', 'rosa', 'wren', 'milo']) {
  const v = elbows[who] ?? [];
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  const std = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length);
  check(`elbow life ${who} std>=0.15`, std >= 0.15,
    `std ${std.toFixed(2)} rad over ${v.length} samples`);
}
console.log(failures.length ? `\nGATE FAIL: ${failures.join(', ')}` : '\nGATE PASS (train data)');
process.exit(failures.length ? 1 : 0);
