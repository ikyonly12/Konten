#!/usr/bin/env node
// Cerpung LIBRARY gate — visual-bbox checks from the SAME data module
// the scene renders (audit: gate must measure the picture, not only
// data): CU head width, insert width, caption vs head overlap, queue
// occlusion area, reveal timing, eyeline sign, elbow life, visemes.
// Usage: node scripts/cerpung-parking-gate.mjs
import {
  CAPTION_ANCHOR, HEIGHT, INSERT_TEXT_BBOXES, MACHINE, QUEUE_SPOTS, REVEALS, SHOTS, LIB_FPS,
  LIB_FRAMES, WORDS, displayAt, poseAt, project, queueCountAt,
} from '../src/scenes/cerpungLibraryData.ts';

const failures = [];
const check = (name, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`);
  if (!ok) failures.push(name);
};
const headBox = (s, who) => {
  const c = s.chars[who]; if (!c) return null;
  const hw = c.height * (288 / 960) / 2, hy = c.height * 0.86;
  const a = project([c.pos[0] - hw, hy + hw, c.pos[2]], s.camPos, s.camLook);
  const b = project([c.pos[0] + hw, hy - hw, c.pos[2]], s.camPos, s.camLook);
  return {x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x),
          y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y), depth: a.depth};
};
const overlap = (a, b) => a && b && a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

// shot density / framing variety
const avgShot = 48 / SHOTS.length;
check('shot density >=26 shots/48s', SHOTS.length >= 26, `${SHOTS.length} shots avg ${avgShot.toFixed(2)}s (pachinko 36/64.3=1.8s)`);
const kinds = {};
for (const s of SHOTS) kinds[s.kind] = (kinds[s.kind] ?? 0) + 1;
check('shot kinds CU+OTS+insert+wide', kinds.cu >= 8 && kinds.ots >= 2 && kinds.insert >= 5 && kinds.wide >= 3,
  JSON.stringify(kinds));

// caption + hook
check('caption anchor 84% height', CAPTION_ANCHOR.y === 1620 && CAPTION_ANCHOR.x === 540,
  `(${CAPTION_ANCHOR.x},${CAPTION_ANCHOR.y})=${(CAPTION_ANCHOR.y / 19.2).toFixed(1)}%`);
const penny = WORDS.find((w) => w.word === 'Two');
check('hook paradox word <1.5s, no greeting', penny && penny.start < 1.5 && WORDS[0].word === 'Two',
  `first=${WORDS[0].word}@${WORDS[0].start}s Two@${penny?.start}s words=${WORDS.length}`);

// reveals never leak
check('display reveal gating', displayAt(0) === '$241,460' && displayAt(10.79) === '$0.10'
  && displayAt(10.8) === '$500' && displayAt(24.39) === '$500' && displayAt(24.4) === '$200,000'
  && displayAt(37.0) === 'DEED' && displayAt(43.19) === 'DEED' && displayAt(43.2) === '$0.00',
  REVEALS.map((r) => `${r.id}@${r.from}`).join(' '));

// per-frame sweep
let cuMin = 1, cuCount = 0, insertMin = 1, capHeadOverlap = 0, queueMaxArea = 0;
let eyelineBad = 0, eyelineN = 0, listenerMouth = 0;
const elbows = {maya: [], ben: [], ceo: []}, visemes = new Set(), speakFrames = {maya: 0, ben: 0, ceo: 0};
const capBox = {x0: 540 - 330, x1: 540 + 330, y0: 1620 - 85, y1: 1620 + 85};
for (let f = 0; f < LIB_FRAMES; f++) {
  const s = poseAt(f), t = f / LIB_FPS;
  for (const who of ['maya', 'ben', 'ceo']) {
    const c = s.chars[who]; if (!c) continue;
    elbows[who].push(c.armL.elbow, c.armR.elbow);
    if (c.speaking) { speakFrames[who]++; visemes.add(c.viseme); }
    else if (c.mouth > 0.1) listenerMouth++;
    const hb = headBox(s, who);
    if (s.caption && overlap(hb, capBox)) capHeadOverlap++;
    if (s.shot.kind === 'cu' && !c.back && hb.depth > 0) {
      const wFrac = (hb.x1 - hb.x0) / 1080;
      if (wFrac > 0.25) { cuMin = Math.min(cuMin, wFrac); cuCount++; }
    }
    // eyeline: pupil sign must match gaze direction (declared spec)
    const spec = s.shot.chars[who];
    if (spec && !c.back) {
      const dx = (spec.gaze2 && t >= (spec.gazeAt ?? 1e9) ? spec.gaze2[0] : spec.gaze[0]) - c.pos[0];
      const inSaccade = spec.gazeAt !== undefined && t > spec.gazeAt - 0.2 && t < spec.gazeAt + 0.05;
      if (Math.abs(dx) > 0.45 && !inSaccade) {
        eyelineN++;
        if (Math.sign(c.pupil.x) !== Math.sign(dx)) eyelineBad++;
      }
    }
  }
  if (s.shot.insert === 'display' || s.shot.insert === 'due') {
    const a = project([MACHINE.display[0] - 0.51, MACHINE.display[1], MACHINE.display[2]], s.camPos, s.camLook);
    const b = project([MACHINE.display[0] + 0.51, MACHINE.display[1], MACHINE.display[2]], s.camPos, s.camLook);
    insertMin = Math.min(insertMin, Math.abs(b.x - a.x) / 1080);
  }
  // queue occlusion: projected area per extra, all behind principals
  const q = (s.shot.kind === 'wide' || s.shot.kind === 'medium') ? queueCountAt(t) : 0;
  for (let i = 0; i < q; i++) {
    const p = QUEUE_SPOTS[i];
    const a = project([p[0] - 0.5, 2.48, p[2]], s.camPos, s.camLook);
    const b = project([p[0] + 0.5, 0, p[2]], s.camPos, s.camLook);
    if (a.depth > 0.5) { // clip bbox to screen: off-frame extras occlude nothing
      const x0 = Math.max(0, Math.min(a.x, b.x)), x1 = Math.min(1080, Math.max(a.x, b.x));
      const y0 = Math.max(0, Math.min(a.y, b.y)), y1 = Math.min(1920, Math.max(a.y, b.y));
      if (x1 > x0 && y1 > y0)
        queueMaxArea = Math.max(queueMaxArea, (x1 - x0) * (y1 - y0) / (1080 * 1920));
    }
  }
}
check('CU head width >=45% frame', cuMin >= 0.45, `min ${(cuMin * 100).toFixed(1)}% over ${cuCount} CU frames (pachinko ~45%)`);
check('payoff/hook insert display >=35% width', insertMin >= 0.35, `min ${(insertMin * 100).toFixed(1)}%`);
check('caption never overlaps head bbox', capHeadOverlap === 0, `${capHeadOverlap} frames`);
check('queue extra occlusion <=8% frame each', queueMaxArea <= 0.08, `max ${(queueMaxArea * 100).toFixed(1)}% (FG bug was 70%)`);
check('eyeline pupil sign = gaze direction', eyelineBad === 0, `${eyelineBad}/${eyelineN} bad`);
check('listener mouth neutral', listenerMouth === 0, `${listenerMouth} frames`);
check('viseme variety >=3 shapes', visemes.size >= 3, [...visemes].join(','));
check('all speakers speak (envelope filled)', Object.values(speakFrames).every((v) => v > 120) /* mayor lines shorter: 145f=4.8s */,
  JSON.stringify(speakFrames));
for (const who of ['maya', 'ben', 'ceo']) {
  const v = elbows[who], mean = v.reduce((a, b) => a + b, 0) / v.length;
  const std = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length);
  check(`elbow life ${who} std>=0.20`, std >= 0.20, `std ${std.toFixed(2)} rad, range ${Math.min(...v).toFixed(2)}..${Math.max(...v).toFixed(2)}`);
}
// audit vending fix: caption bbox never overlaps insert TEXT bbox
const capB = {x0: 540 - 330, x1: 540 + 330, y0: 1620 - 85, y1: 1620 + 85};
const badInserts = Object.entries(INSERT_TEXT_BBOXES)
  .filter(([, b]) => overlap(b, capB)).map(([k]) => k);
check('caption never overlaps insert text bbox', badInserts.length === 0,
  `inserts=${Object.keys(INSERT_TEXT_BBOXES).join(',')} bad=${badInserts.join(',') || 'none'}`);
console.log(failures.length ? `\nGATE FAIL: ${failures.join(', ')}` : '\nGATE PASS (data+bbox)');
process.exit(failures.length ? 1 : 0);
