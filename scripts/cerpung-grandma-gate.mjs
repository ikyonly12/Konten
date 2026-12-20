#!/usr/bin/env node
// Cerpung Grandma gate — FINAL audio integration: 60 s / 4 rooms /
// 17 lines / 137 caption words (timeline.json + caption-words.json,
// password LEO1962!), choreography warped to dialogue cuts
// 10.7/20.3/34.9 s, green payoff at 49.3 s. Derived from benchmark gate.
// Usage: node scripts/cerpung-grandma-gate.mjs [master.mp4]
import {execFileSync, spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {
  BEATS, BURST_START, CAPTION_WORDS, GRANDMA_FRAMES, CAPTION_ANCHOR_PX,
  CAPTION_SCHEDULE, CARD_H, CARD_W, CUT_FRAMES, EXPRESSIONS, FACADE,
  FG_OCCLUDERS, FOCUS_ARRIVE_BEFORE, FOCUS_DEPTH_EPS, FOCUS_EVENTS,
  LIGHTING, LINES, PARTICLE_LAYERS, PAYOFF_FRAME, SIGNAGE, SIGN_SPECS,
  fkPoints, glyphEm, poseAt, project, signFitRatio, unwarpFrame, warpFrame,
} from '../src/scenes/cerpungGrandmaData.ts';
const timeline = JSON.parse(readFileSync(
  new URL('../episodes/cerpung-grandma/timeline.json', import.meta.url), 'utf8'));
const captionFile = JSON.parse(readFileSync(
  new URL('../episodes/cerpung-grandma/caption-words.json', import.meta.url), 'utf8'));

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
for (let f = 0; f < GRANDMA_FRAMES; f++) {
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
    if (Math.abs(ax - CAPTION_ANCHOR_PX[0] / 10.8) > 1e-9 ||
        Math.abs(ay - CAPTION_ANCHOR_PX[1] / 19.2) > 1e-9) anchorBad++;
  }
  for (const who of ['leo', 'mochi', 'rose']) {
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
check('duration 1800f/60s', GRANDMA_FRAMES === 1800, `frames=${GRANDMA_FRAMES}`);
check('cuts only between sets (match-on-action) at 10.7/20.3/34.9s',
  JSON.stringify(cuts) === JSON.stringify([321, 609, 1047]) &&
  JSON.stringify(CUT_FRAMES) === JSON.stringify([321, 609, 1047]),
  `cuts=${cuts.join(',')} = ${cuts.map((c) => r2(c / 30) + 's').join('/')}`);
// warp anchors + set matches dialogue at every clue moment
const warpOk = warpFrame(0) === 0 && warpFrame(321) === 450 &&
  warpFrame(609) === 900 && warpFrame(1047) === 1350 && warpFrame(1799) > 1798 &&
  Math.abs(unwarpFrame(warpFrame(777)) - 777) < 0.01;
const setAtSec = (sec) => poseAt(Math.round(sec * 30)).set;
const dialogueSets = [[5, 1], [10.6, 1], [13, 2], [16, 2], [19, 2], [22, 3],
  [26, 3], [30, 3], [33, 3], [37, 4], [40, 4], [44, 4], [48, 4], [51, 4], [57, 4]];
check('warp anchors + set matches dialogue (fridge/photo/cat/router)',
  warpOk && dialogueSets.every(([sec, set]) => setAtSec(sec) === set),
  `warp 321->${warpFrame(321)} 609->${warpFrame(609)} 1047->${warpFrame(1047)}; ` +
  dialogueSets.map(([sec, set]) => `${sec}s:set${setAtSec(sec)}=${set}`).join(' '));
check('green payoff at 49.3s (burst/router/online)',
  PAYOFF_FRAME === 1479 && BURST_START === PAYOFF_FRAME &&
  poseAt(PAYOFF_FRAME).fx.burstAge === 0 && poseAt(PAYOFF_FRAME - 1).fx.burstAge === -1,
  `PAYOFF_FRAME=${PAYOFF_FRAME} (${PAYOFF_FRAME / 30}s) burst=${BURST_START}`);
check('camera continuity in-set', maxCamDelta <= 0.5, `max delta/frame=${r2(maxCamDelta)}`);
check('framing swing wide/medium/CU/insert',
  ['wide', 'medium', 'cu', 'insert'].every((x) => framings.has(x)) && maxDist / minDist >= 2.2,
  `framings=${[...framings].join('/')} dist ${r2(minDist)}..${r2(maxDist)} ratio=${r2(maxDist / minDist)}`);
const gaps = BEATS.slice(1).map((b, i) => b.f - BEATS[i].f);
check('visual beat ~1.8s, no dead gap', BEATS.length >= 20 && Math.max(...gaps) <= 78,
  `beats=${BEATS.length} avg=${r2(60 / BEATS.length)}s maxgap=${r2(Math.max(...gaps) / 30)}s (pachinko 36 shot/64s=1.8s)`);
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
check('hands never clip card edge', clipPts === 0, `clipped points=${clipPts}/${GRANDMA_FRAMES * 6} arms`);
// focus: pull only on significant depth diff; arrival error in [-4,0]
let focusBad = [], arrivalErrs = [], equalDepthBlur = 0, pullFrames = 0;
for (let f = 0; f < GRANDMA_FRAMES; f++) {
  const s = poseAt(f);
  if (s.focus.amount > 0) pullFrames++;
  if (s.focus.spread < FOCUS_DEPTH_EPS)
    for (const c of Object.values(s.chars)) if (c) equalDepthBlur = Math.max(equalDepthBlur, c.blur);
}
for (const ev of FOCUS_EVENTS) {
  // FOCUS_EVENTS are authored frames; convert pull window to real time
  const realAction = Math.round(unwarpFrame(ev.action));
  const arrive = Math.floor(unwarpFrame(ev.action - FOCUS_ARRIVE_BEFORE)); // last real frame inside authored pull
  const s = poseAt(Math.ceil(unwarpFrame(ev.action - FOCUS_ARRIVE_BEFORE))); // first frame at/after arrival: target sharp
  const blur = s.chars[ev.target]?.blur ?? 0;
  arrivalErrs.push(arrive - realAction);
  if (blur > 0.02) focusBad.push(`${ev.action}:blur${r2(blur)}`);
  // dioptri monotonic during pull window (no hunting) — only when the
  // pull actually changes target; same-target tracking follows the subject
  const prevEv = FOCUS_EVENTS[FOCUS_EVENTS.indexOf(ev) - 1];
  let prevD = null, dir = 0;
  if (prevEv && prevEv.target !== ev.target)
  for (let f = Math.ceil(unwarpFrame(ev.action - 16)); f <= arrive; f++) { // ceil: first real frame inside authored pull
    const d = poseAt(Math.max(0, f)).focus.dioptri;
    if (prevD !== null && Math.abs(d - prevD) > 1e-6) {
      const nd = Math.sign(d - prevD);
      if (dir !== 0 && nd !== dir) focusBad.push(`${ev.action}:hunting`);
      dir = nd;
    }
    prevD = d;
  }
}
check('focus pull arrives before action, never late (real frames)', focusBad.length === 0 &&
  arrivalErrs.every((e) => e >= -4 && e <= 0),
  `events=${FOCUS_EVENTS.length} arrivalErr=${[...new Set(arrivalErrs)].join(',')} bad=${focusBad.join(',') || 'none'}`);
check('equal depth = both sharp, no pull', equalDepthBlur === 0,
  `max blur when spread<${FOCUS_DEPTH_EPS} dioptri = ${equalDepthBlur}; pull frames=${pullFrames}/1800`);
check('signage in-world >=12', SIGNAGE.length >= 12, `signs=${SIGNAGE.length}`);
const signText = SIGN_SPECS.map((x) => `${x.text} ${x.sub ?? ''}`).join(' | ');
check('signage story texts LEO1962!/favorite grandson/1962/tag !/Caps lock',
  ['LEO1962!', 'favorite grandson', '1962', 'TAG: !', 'Caps lock, Grandma!']
    .every((t) => signText.includes(t)),
  signText);
// caption: script words verbatim, readable, synced, speaker-joined
const scriptWords = LINES.map((l) => l.text).join(' ').split(/\s+/);
const capWords = CAPTION_SCHEDULE.map((c) => c.word);
const capExact = CAPTION_WORDS.length === 137 && captionFile.length === 137 &&
  CAPTION_WORDS.every(([w, a, b], i) => w === captionFile[i].word &&
    a === captionFile[i].start && b === captionFile[i].end);
check('caption = caption-words.json verbatim (137 kata)',
  capExact && JSON.stringify(capWords) === JSON.stringify(captionFile.map((c) => c.word)),
  `caption=${capWords.length} file=${captionFile.length} exact=${capExact}`);
// caption speaker joins the right line at tricky boundaries
const speakerOf = (word, occ = 0) => {
  const hits = CAPTION_SCHEDULE.filter((c) => c.word === word);
  const c = hits[occ]; if (!c) return 'missing';
  return poseAt(Math.round(c.show * 30) + 1).caption?.speaker;
};
const speakerCases = [['down.', 'leo'], ['Mochi', 'rose'], ['Caps', 'rose'],
  ['Capital', 'leo'], ['Green', 'leo'], ['unforgettable.', 'rose'], ['punctuation!', 'leo']];
check('caption speaker per line (grandma=rose)',
  speakerCases.every(([w, sp]) => speakerOf(w) === sp),
  speakerCases.map(([w, sp]) => `${w}:${speakerOf(w)}=${sp}`).join(' '));
const minDwellF = Math.min(...CAPTION_SCHEDULE.map((c) => Math.round((c.hide - c.show) * 30)));
const maxOffF = Math.max(...CAPTION_SCHEDULE.map((c) => Math.abs(c.show - c.spoken) * 30));
check('caption dwell >=4f, round timing', minDwellF >= 4 && maxOffF <= 3.5,
  `min dwell=${minDwellF}f max sync offset=${r2(maxOffF)}f`);
check('caption FIXED centre (540,1120) variance 0', anchorBad === 0 &&
  CAPTION_ANCHOR_PX[0] === 540 && CAPTION_ANCHOR_PX[1] === 1120,
  `anchor=${CAPTION_ANCHOR_PX.join(',')} off-anchor frames=${anchorBad}`);
const capMaxW = Math.max(...CAPTION_SCHEDULE.map((c) =>
  Math.min(96, 600 / [...c.word].reduce((a, ch) => a + glyphEm(ch), 0)) *
  [...c.word].reduce((a, ch) => a + glyphEm(ch), 0)));
check('caption font 96px auto-fit <=600px', capMaxW <= 600.5, `max word width=${r2(capMaxW)}px`);
for (const set of [1, 2, 3, 4]) {
  const layers = PARTICLE_LAYERS.filter((l) => l.set === set);
  const total = layers.reduce((a, l) => a + l.particles.length, 0);
  check(`particles set${set} alive floor`, total >= 1400 && layers.length >= 4,
    `layers=${layers.map((l) => `${l.name}:${l.particles.length}`).join(' ')} total=${total}`);
}
const burst = PARTICLE_LAYERS.find((l) => l.name === 'payoff-burst');
check('payoff burst massive', burst && burst.particles.length >= 500,
  `burst=${burst?.particles.length}`);

// ---- lighting truth (4 rooms) ----
for (const set of [1, 2, 3, 4]) {
  const L = LIGHTING[set];
  const ratio = L.keyIntensity / (L.fillIntensity + L.hemiIntensity);
  check(`lighting set${set} key:fill>=4, exposure, bloom thr, glow cap`,
    ratio >= 4 && L.bloomThreshold === 1.0 &&
    L.exposure === [1.0, 1.02, 1.04, 1.03][set - 1] &&
    L.glowCap <= 0.18 && L.lampDecay === 2 &&
    L.contactCore === 0.45 && L.contactPenumbra === 0.35,
    `key ${L.keyColor}@${L.keyPos.join(',')} ratio=${r2(ratio)}:1 exp=${L.exposure} glowCap=${L.glowCap} src=${L.source}`);
}
// ---- v2: signage fit/contrast/luminance/count ----
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
let signBad = [];
for (const spec of SIGN_SPECS) {
  const fit = signFitRatio(spec);
  const contrast = (Math.max(lum(spec.fg), lum(spec.bg)) + 0.05) /
    (Math.min(lum(spec.fg), lum(spec.bg)) + 0.05);
  if (fit > 0.845) signBad.push(`${spec.id}:fit${r2(fit)}`);
  if (contrast < 4.5) signBad.push(`${spec.id}:contrast${r2(contrast)}`);
  if (spec.emissive === 0 && lum(spec.bg) > 0.72) signBad.push(`${spec.id}:lum${r2(lum(spec.bg))}`);
  if (spec.emissive > 0 && (spec.emissive < 1.15 || spec.emissive > 1.35))
    signBad.push(`${spec.id}:emissive${spec.emissive}`);
}
const signsPerSet = [1, 2, 3, 4].map((set) => SIGN_SPECS.filter((x) => x.set === set).length);
check('signage auto-fit<=84%, contrast>=4.5, lum<=0.72, <=5/set',
  signBad.length === 0 && Math.max(...signsPerSet) <= 5,
  `signs/set=${signsPerSet.join('/')} bad=${signBad.join(',') || 'none'}`);
check('facade grammar bay/floor/pitch/overhang',
  FACADE.bay === 2.0 && FACADE.floorH === 2.6 &&
  FACADE.roofPitchDeg >= 28 && FACADE.roofPitchDeg <= 35 && FACADE.roofOverhang === 0.35,
  JSON.stringify(FACADE));
// ---- v2: anti-occlusion (project declared FG AABBs every frame) ----
// Proper camera-space clipping: corners behind/near the camera plane are
// clipped against z=0.3 before projection (naive projection flips them
// and hides exactly the v1 f570 bug). Self-test below proves the old
// pillar position fails this gate.
const camBasis = (s) => {
  const fwd = [s.camLook[0] - s.camPos[0], s.camLook[1] - s.camPos[1], s.camLook[2] - s.camPos[2]];
  const fl = Math.hypot(...fwd); const f = fwd.map((v) => v / fl);
  const r0 = [-f[2], 0, f[0]]; const rl = Math.hypot(r0[0], r0[2]) || 1;
  const r = [r0[0] / rl, 0, r0[2] / rl];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return {f, r, u};
};
const toCam = (p, s, B) => {
  const d = [p[0] - s.camPos[0], p[1] - s.camPos[1], p[2] - s.camPos[2]];
  return [d[0] * B.r[0] + d[1] * B.r[1] + d[2] * B.r[2],
          d[0] * B.u[0] + d[1] * B.u[1] + d[2] * B.u[2],
          d[0] * B.f[0] + d[1] * B.f[1] + d[2] * B.f[2]];
};
const TAN_V = Math.tan((46 * Math.PI) / 360), TAN_H = TAN_V * (1080 / 1920);
function occluderCoverPct(o, s) {
  const B = camBasis(s);
  const corners = [];
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) for (const dz of [-1, 1])
    corners.push(toCam([o.pos[0] + dx * o.size[0] / 2, o.pos[1] + dy * o.size[1] / 2,
      o.pos[2] + dz * o.size[2] / 2], s, B));
  // box edges for near-plane clipping
  const edges = [[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
  const pts = [];
  for (const c of corners) if (c[2] > 0.3) pts.push(c);
  for (const [i, j] of edges) {
    const a = corners[i], b = corners[j];
    if ((a[2] - 0.3) * (b[2] - 0.3) < 0) {
      const t = (0.3 - a[2]) / (b[2] - a[2]);
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.3]);
    }
  }
  if (!pts.length) return 0;
  const xs = pts.map((c) => 50 + (c[0] / c[2] / TAN_H) * 50);
  const ys = pts.map((c) => 50 - (c[1] / c[2] / TAN_V) * 50);
  const x0 = Math.max(0, Math.min(...xs)), x1 = Math.min(100, Math.max(...xs));
  const y0 = Math.max(0, Math.min(...ys)), y1 = Math.min(100, Math.max(...ys));
  return {pct: Math.max(0, x1 - x0) * Math.max(0, y1 - y0) / 100, x0, x1, y0, y1,
    minZ: Math.min(...corners.map((c) => c[2]))};
}
let occBad = [], maxOccPct = 0, minCamDist = 1e9, subjCovered = 0, maxOccAt = '';
for (let f = 0; f < GRANDMA_FRAMES; f++) {
  const s = poseAt(f);
  for (const o of FG_OCCLUDERS.filter((x) => x.set === s.set)) {
    const dCam = Math.hypot(o.pos[0] - s.camPos[0], o.pos[1] - s.camPos[1], o.pos[2] - s.camPos[2]);
    minCamDist = Math.min(minCamDist, dCam);
    const cov = occluderCoverPct(o, s);
    if (cov.pct > maxOccPct) { maxOccPct = cov.pct; maxOccAt = `f${f}:${o.name}`; }
    if (cov.pct > 25) occBad.push(`${f}:${o.name}:${r2(cov.pct)}%`);
    for (const c of Object.values(s.chars)) {
      if (!c || c.alpha < 0.5) continue;
      const [hx, hy] = project([c.pos[0], c.pos[1] + c.height * 0.6, c.pos[2]], s.camPos, s.camLook);
      if (hx > cov.x0 && hx < cov.x1 && hy > cov.y0 && hy < cov.y1 && cov.pct > 1) subjCovered++;
    }
  }
}
// self-test: v1 pillar (x5.8,z4.7) at f570 must be caught as huge cover
// v1 cause was the tunnel ceiling cylinder crossing the dolly path;
// synthetic near-plane box proves the clipping catches that class of bug
const s570 = poseAt(570);
const oldPillar = occluderCoverPct(
  {pos: [s570.camPos[0], s570.camPos[1] - 0.6, s570.camPos[2] - 0.8],
   size: [7, 3.4, 1.6]}, s570);
check('anti-occlusion FG <=25% frame, subject uncovered, cam path clear',
  occBad.length === 0 && subjCovered === 0 && minCamDist > 2.5 && oldPillar.pct > 25,
  `max FG cover=${r2(maxOccPct)}% @${maxOccAt} (v1 ceiling-class self-test f570=${r2(oldPillar.pct)}%) subject-covered=${subjCovered} min cam-occluder=${r2(minCamDist)}u bad=${occBad.slice(0, 3).join(',') || 'none'}`);
// ---- v2: match-on-action transitions (motion at cut, no static hold) ----
let transBad = [], transInfo = [];
for (const cut of CUT_FRAMES) {
  const a = poseAt(cut - 1), b = poseAt(cut - 11);
  const camSpeed = Math.hypot(a.camPos[0] - b.camPos[0], a.camPos[1] - b.camPos[1],
    a.camPos[2] - b.camPos[2]) / 10;
  let charSpeed = 0;
  for (const who of ['leo', 'mochi']) {
    const ca = a.chars[who], cb = b.chars[who];
    if (ca && cb) charSpeed = Math.max(charSpeed,
      Math.hypot(ca.pos[0] - cb.pos[0], ca.pos[2] - cb.pos[2]) / 10);
  }
  transInfo.push(`f${cut}:cam${r2(camSpeed)}/char${r2(charSpeed)} u/f`);
  if (camSpeed < 0.02 && charSpeed < 0.02) transBad.push(cut);
}
check('transitions match-on-action (moving at cut)', transBad.length === 0,
  transInfo.join(' '));
// ---- final dialogue timing vs timeline.json ----
const linesExact = LINES.length === 17 && timeline.timeline.length === 17 &&
  LINES.every((l, i) => { const t = timeline.timeline[i];
    return l.id === t.id && l.start === t.start && l.end === t.end &&
      l.text === t.text &&
      l.speaker === (t.speaker === 'LEO' ? 'leo' : 'rose'); });
const lineSetsOk = LINES.every((l) =>
  poseAt(Math.round(l.start * 30)).set === l.set);
check('LINES = timeline.json verbatim (17 baris, speaker, set per room)',
  linesExact && lineSetsOk && scriptWords.length === 137,
  `lines=${LINES.length} span=${LINES[0].start}-${LINES.at(-1).end}s words=${scriptWords.length} ` +
  `sets=${LINES.map((l) => l.set).join('')} exact=${linesExact} setOk=${lineSetsOk}`);
check('password chain in dialogue LEO -> 1962 -> ! -> Caps -> LEO1962!',
  LINES[5].text.includes('L-E-O') && LINES[7].text.includes('sixty-two') &&
  LINES[9].text.includes('exclamation') && LINES[12].text.includes('Caps lock') &&
  LINES[13].text.startsWith('Capital L-E-O') &&
  signText.includes('LEO1962!'),
  `L06=${LINES[5].text} | L13=${LINES[12].text} | L14=${LINES[13].text}`);
const mp4 = process.argv[2] ? resolve(process.argv[2]) : null;
if (mp4) {
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error',
    '-show_entries', 'format=bit_rate,duration', '-show_entries',
    'stream=width,height,codec_type', '-of', 'json', mp4]).toString());
  const mbps = Number(probe.format.bit_rate) / 1e6;
  const dur = Number(probe.format.duration);
  const v = probe.streams.find((s) => s.codec_type === 'video');
  check('master bitrate', v.width < 1080 || mbps >= 16, `${v.width}x${v.height} ${r2(mbps)} Mbps (floor 16)`);
  check('duration 60s', dur >= 59.7 && dur <= 60.3, `duration=${r2(dur)}s`);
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
