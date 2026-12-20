#!/usr/bin/env node
// Cerpung v3 LONG-TAKE gate — asserts, from the SAME data module the scene
// renders from (src/scenes/cerpungV3Data.ts), the hard rules v3 in
// styles/cerpung/STYLE.md:
//   1. cut === false on EVERY frame (long take is the default; a cut is
//      only for a significant set change, which this take is not).
//   2. Camera continuity: per-frame camPos/camLook deltas and view-direction
//      swing are bounded (camera MOVES wide->CU, it never teleports), and
//      the camera actually travels over the take (not a static wide).
//   3. Yaw budget per visible character (CU <=10deg, medium <=15deg,
//      wide <=20deg, hard cap 25deg), shot scale taken from shotType when
//      declared, else inferred from camera distance / character height.
//   4. Rack focus arrives WITH the action: the first frame focus.amount
//      reaches >=0.95 must satisfy |frame - focus.actionFrame| <= 3,
//      with no hunting (monotonic amount, held after arrival).
//   5. Shadow: shadowDir == -lightDir normalised, every frame, and the
//      dominant-light direction never flips between frames.
//   6. prop2d === true on every frame (a held prop is a 2D card with the
//      same outline as the characters; 3D is only for unheld set).
//
// Expected data contract (coordinator-owned, src/scenes/cerpungV3Data.ts):
//   export const V3_FRAMES, V3_FPS
//   export function poseV3At(frame) -> {
//     camPos, camLook, keeper, kid,
//     focus: {target, amount, actionFrame},
//     shadow: {lightDir, shadowDir},
//     prop2d: boolean, cut: boolean,
//   }
// keeper/kid are read defensively: residualYawDeg (or azimuthDeg + rotY /
// rotYDeg, or pos/position to derive azimuth) and visible/height/shotType
// when present. Missing or malformed fields are collected as gate failures
// with frame numbers — this script never dies on a TypeError, so a broken
// data module reports WHAT is broken instead of a stack trace.
//
// Usage: node scripts/cerpung-v3-gate.mjs [dataModulePath] [--json out.json]
// Exit 1 on any failure.
import {writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const jsonIdx = args.indexOf('--json');
const jsonOut = jsonIdx >= 0 ? args[jsonIdx + 1] : null;
const positional = args.filter((a, i) => a !== '--json' && !(jsonIdx >= 0 && i === jsonIdx + 1));
const dataPath = positional[0]
  ? resolve(positional[0])
  : join(repo, 'src/scenes/cerpungV3Data.ts');

/* ---- failure collection (aggregated, capped examples) ---------------- */
const failures = new Map(); // key -> {count, examples[]}
const record = (key, msg) => {
  if (!failures.has(key)) failures.set(key, {count: 0, examples: []});
  const f = failures.get(key);
  f.count++;
  if (f.examples.length < 5) f.examples.push(msg);
};
// Pure reporting: failures are recorded at the point of detection, so a
// summary line never double-counts the underlying failure.
const check = (name, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`);
};
const r2 = (v) => Math.round(v * 100) / 100;
const r3 = (v) => Math.round(v * 1000) / 1000;

/* ---- defensive vector helpers ---------------------------------------- */
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isVec = (v) =>
  Array.isArray(v) && (v.length === 2 || v.length === 3) && v.every(isNum);
const len = (v) => Math.hypot(...v);
const norm = (v) => { const l = len(v); return l > 0 ? v.map((x) => x / l) : null; };
const sub = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const angleDeg = (a, b) => {
  const na = norm(a), nb = norm(b);
  if (!na || !nb || na.length !== nb.length) return null;
  return (Math.acos(Math.min(1, Math.max(-1, dot(na, nb)))) * 180) / Math.PI;
};
const wrap180 = (d) => ((d + 180) % 360 + 360) % 360 - 180;

/* ---- load data module ------------------------------------------------- */
let mod = null;
try {
  mod = await import(pathToFileURL(dataPath).href);
} catch (e) {
  console.log(`FAIL  data-module  cannot import ${dataPath}: ${e?.code ?? ''} ${e?.message ?? e}`);
  console.log('\nGATE FAIL: data module missing/unimportable ' +
    '(expected src/scenes/cerpungV3Data.ts exporting V3_FRAMES, V3_FPS, poseV3At)');
  process.exit(1);
}

const V3_FRAMES = mod.V3_FRAMES ?? mod.FRAMES ?? mod.V3_TOTAL_FRAMES;
const V3_FPS = mod.V3_FPS ?? mod.FPS ?? 30;
const poseV3At = mod.poseV3At ?? mod.poseAt;
if (!Number.isInteger(V3_FRAMES) || V3_FRAMES <= 0) {
  record('contract', `V3_FRAMES must be a positive integer, got ${JSON.stringify(V3_FRAMES)}`);
}
if (!isNum(V3_FPS) || V3_FPS <= 0) {
  record('contract', `V3_FPS must be a positive number, got ${JSON.stringify(V3_FPS)}`);
}
if (typeof poseV3At !== 'function') {
  record('contract', 'poseV3At(frame) export is missing or not a function');
}
if (failures.size) {
  for (const [k, f] of failures) console.log(`FAIL  ${k}  ${f.examples.join('; ')}`);
  console.log('\nGATE FAIL: data contract broken');
  process.exit(1);
}
const fps = V3_FPS;
const frames = V3_FRAMES;
// Per-frame bounds are authored at 30fps; scale if the take runs otherwise.
// A long-take push/truck moves ~0.02-0.10 units/frame; 0.45 leaves generous
// headroom for a fast reframing while still catching any cut/teleport.
const MAX_CAM_POS_DELTA = 0.45 * (30 / fps);
const MAX_CAM_LOOK_DELTA = 0.35 * (30 / fps);
const MAX_VIEW_SWING_DEG = 3.0 * (30 / fps);
const YAW_BUDGET = {cu: 10, medium: 15, wide: 20};
const YAW_HARD_CAP = 25;
const FOCUS_ARRIVE_AMOUNT = 0.95;
const FOCUS_TIMING_TOL = 3; // frames, |arrival - actionFrame|
const SHADOW_ANGLE_TOL_DEG = 3;
const SHADOW_NORM_TOL = 0.05;

/* ---- shot-scale / yaw extraction (defensive) -------------------------- */
const shotScaleOf = (frameState, c, camPos) => {
  const raw = String(c?.shotType ?? frameState?.shotType ?? frameState?.shotScale ?? '')
    .toLowerCase();
  if (raw.includes('cu') || raw.includes('close')) return 'cu';
  if (raw.includes('med') || raw.includes('ms')) return 'medium';
  if (raw.includes('wide') || raw.includes('ws')) return 'wide';
  const pos = c?.pos ?? c?.position;
  if (isVec(pos) && isVec(camPos) && pos.length === 3 && camPos.length === 3) {
    const dist = len(sub(camPos, pos));
    const h = isNum(c?.height) && c.height > 0 ? c.height : null;
    if (h) { const ratio = dist / h; return ratio < 2.2 ? 'cu' : ratio < 3.6 ? 'medium' : 'wide'; }
    return dist < 7.5 ? 'cu' : dist < 12 ? 'medium' : 'wide';
  }
  return 'medium'; // unknown scale: middle budget, never the loosest
};

const residualYawOf = (c, camPos) => {
  if (isNum(c?.residualYawDeg)) return Math.abs(c.residualYawDeg);
  if (isNum(c?.residualYaw)) return Math.abs(c.residualYaw);
  if (isNum(c?.yawDeg)) return Math.abs(c.yawDeg);
  if (isNum(c?.yaw)) return Math.abs(c.yaw) <= Math.PI ? Math.abs(c.yaw) * 180 / Math.PI : Math.abs(c.yaw);
  let azimuth = isNum(c?.azimuthDeg) ? c.azimuthDeg : null;
  const pos = c?.pos ?? c?.position;
  if (azimuth === null && isVec(pos) && isVec(camPos) && pos.length === 3 && camPos.length === 3) {
    azimuth = (Math.atan2(camPos[0] - pos[0], camPos[2] - pos[2]) * 180) / Math.PI;
  }
  const rotYDeg = isNum(c?.rotYDeg) ? c.rotYDeg
    : isNum(c?.cardYawDeg) ? c.cardYawDeg
    : isNum(c?.rotY) ? (c.rotY * 180) / Math.PI
    : isNum(c?.rotationY) ? (c.rotationY * 180) / Math.PI
    : null;
  if (azimuth !== null && rotYDeg !== null) return Math.abs(wrap180(azimuth - rotYDeg));
  return null; // cannot determine: caller records a contract failure
};

/* ---- main per-frame sweep --------------------------------------------- */
const stats = {
  cutFrames: [], prop2dBad: 0,
  maxCamPosDelta: 0, maxCamPosDeltaFrame: 0,
  maxCamLookDelta: 0, maxCamLookDeltaFrame: 0,
  maxViewSwingDeg: 0, camPathLength: 0,
  camDistStart: null, camDistEnd: null,
  yaw: {}, // who -> {max, frame, worstMargin, scale}
  focusArrivals: [], // {frame, target, actionFrame, error}
  maxShadowAngleErrDeg: 0, maxShadowNormErr: 0,
};
let prev = null; // {camPos, camLook, viewDir, shadowDir}
let focusSeg = null; // {key, target, actionFrame, start, peak, arrived, arrivalFrame}

const finalizeFocusSegment = (endFrame) => {
  if (!focusSeg) return;
  const {target, actionFrame, start, arrived} = focusSeg;
  // An action declared inside this segment must have been arrived at.
  if (isNum(actionFrame) && actionFrame >= start && actionFrame <= endFrame && !arrived) {
    record('focus-arrival',
      `target=${String(target)} actionFrame=${actionFrame}: amount never reached ` +
      `${FOCUS_ARRIVE_AMOUNT} in segment f${start}-f${endFrame}`);
  }
  focusSeg = null;
};

for (let f = 0; f < frames; f++) {
  let s;
  try {
    s = poseV3At(f);
  } catch (e) {
    record('pose-throws', `f${f}: poseV3At threw: ${e?.message ?? e}`);
    prev = null;
    continue;
  }
  if (!s || typeof s !== 'object') {
    record('pose-shape', `f${f}: poseV3At returned ${JSON.stringify(s)}`);
    prev = null;
    continue;
  }

  /* 1. long take: no cut, ever */
  if (s.cut !== false && s.cut !== 0) {
    stats.cutFrames.push(f);
    record('cut', `f${f}: cut=${JSON.stringify(s.cut)} (long take requires cut=false on every frame)`);
  }

  /* 6. held prop is a 2D card */
  if (s.prop2d !== true) {
    stats.prop2dBad++;
    record('prop2d', `f${f}: prop2d=${JSON.stringify(s.prop2d)} (held prop must be 2D card, prop2d=true)`);
  }

  /* 2. camera continuity */
  const camOk = isVec(s.camPos) && s.camPos.length === 3;
  const lookOk = isVec(s.camLook) && s.camLook.length === 3;
  if (!camOk) record('camPos', `f${f}: camPos=${JSON.stringify(s.camPos)} (need finite [x,y,z])`);
  if (!lookOk) record('camLook', `f${f}: camLook=${JSON.stringify(s.camLook)} (need finite [x,y,z])`);
  let viewDir = null;
  if (camOk && lookOk) {
    const d = sub(s.camLook, s.camPos);
    if (len(d) < 0.1) record('camera', `f${f}: camLook within 0.1 of camPos (degenerate view)`);
    else viewDir = norm(d);
    if (stats.camDistStart === null) stats.camDistStart = len(d);
    stats.camDistEnd = len(d);
    if (prev?.camPos) {
      const dp = len(sub(s.camPos, prev.camPos));
      const dl = len(sub(s.camLook, prev.camLook));
      stats.camPathLength += dp;
      if (dp > stats.maxCamPosDelta) { stats.maxCamPosDelta = dp; stats.maxCamPosDeltaFrame = f; }
      if (dl > stats.maxCamLookDelta) { stats.maxCamLookDelta = dl; stats.maxCamLookDeltaFrame = f; }
      if (dp > MAX_CAM_POS_DELTA) {
        record('camera-continuity',
          `f${f}: camPos delta ${r3(dp)} > ${r3(MAX_CAM_POS_DELTA)} (teleport/cut, not a camera move)`);
      }
      if (dl > MAX_CAM_LOOK_DELTA) {
        record('camera-continuity',
          `f${f}: camLook delta ${r3(dl)} > ${r3(MAX_CAM_LOOK_DELTA)} (look target teleported)`);
      }
      if (viewDir && prev.viewDir) {
        const swing = angleDeg(viewDir, prev.viewDir);
        if (swing !== null) {
          if (swing > stats.maxViewSwingDeg) stats.maxViewSwingDeg = swing;
          if (swing > MAX_VIEW_SWING_DEG) {
            record('camera-continuity',
              `f${f}: view direction swung ${r2(swing)}deg in one frame (max ${r2(MAX_VIEW_SWING_DEG)}deg)`);
          }
        }
      }
    }
  }

  /* 3. yaw budget per character */
  for (const who of ['keeper', 'kid']) {
    const c = s[who];
    if (!c || typeof c !== 'object') {
      record('character', `f${f}: ${who} missing/not an object (${JSON.stringify(c)})`);
      continue;
    }
    if (c.visible === false) continue;
    const residual = residualYawOf(c, s.camPos);
    if (residual === null) {
      record('yaw-data',
        `f${f}: ${who} residual yaw indeterminable (need residualYawDeg, or azimuthDeg/pos + rotY/rotYDeg)`);
      continue;
    }
    const scale = shotScaleOf(s, c, s.camPos);
    const budget = Math.min(YAW_BUDGET[scale], YAW_HARD_CAP);
    const agg = stats.yaw[who] ??= {max: 0, frame: -1, worstMargin: Infinity, scale};
    if (residual > agg.max) { agg.max = residual; agg.frame = f; agg.scale = scale; }
    agg.worstMargin = Math.min(agg.worstMargin, budget - residual);
    if (residual > budget) {
      record('yaw',
        `f${f}: ${who} residual yaw ${r2(residual)}deg > ${scale} budget ${budget}deg (hard cap ${YAW_HARD_CAP}deg)`);
    }
  }

  /* 4. rack focus arrives with the action, no hunting */
  const foc = s.focus;
  if (!foc || typeof foc !== 'object') {
    record('focus-data', `f${f}: focus missing/not an object (${JSON.stringify(foc)})`);
    finalizeFocusSegment(f - 1);
  } else {
    const {target, amount, actionFrame} = foc;
    if (!isNum(amount) || amount < -0.001 || amount > 1.001) {
      record('focus-data', `f${f}: focus.amount=${JSON.stringify(amount)} (need 0..1)`);
    } else {
      const key = `${String(target)}|${String(actionFrame)}`;
      if (!focusSeg || focusSeg.key !== key) {
        finalizeFocusSegment(f - 1);
        focusSeg = {key, target, actionFrame, start: f, peak: amount, arrived: false, prevAmount: null};
      }
      const seg = focusSeg;
      // hunting: amount must move monotonically toward the target
      if (amount < seg.peak - 0.05 && !seg.arrived && !seg.huntingReported) {
        seg.huntingReported = true;
        record('focus-hunting',
          `f${f}: target=${String(target)} amount fell ${r2(seg.peak)} -> ${r2(amount)} before arrival (hunting)`);
      }
      if (seg.arrived && amount < 0.90 && !seg.dropReported) {
        seg.dropReported = true;
        record('focus-hunting',
          `f${f}: target=${String(target)} amount dropped to ${r2(amount)} after arrival (focus not held)`);
      }
      seg.peak = Math.max(seg.peak, amount);
      const crossing = amount >= FOCUS_ARRIVE_AMOUNT &&
        (seg.prevAmount === null || seg.prevAmount < FOCUS_ARRIVE_AMOUNT);
      if (crossing) {
        if (seg.arrived) {
          record('focus-hunting',
            `f${f}: target=${String(target)} re-arrived after dipping below ${FOCUS_ARRIVE_AMOUNT} (hunting)`);
        }
        seg.arrived = true;
        const error = isNum(actionFrame) ? f - actionFrame : null;
        stats.focusArrivals.push({frame: f, target: String(target), actionFrame, error});
        if (!isNum(actionFrame)) {
          record('focus-timing',
            `f${f}: focus arrived (amount ${r2(amount)}) but actionFrame=${JSON.stringify(actionFrame)} is not a frame number`);
        } else if (Math.abs(error) > FOCUS_TIMING_TOL) {
          record('focus-timing',
            `f${f}: target=${String(target)} arrived ${error > 0 ? 'late' : 'early'} by ${Math.abs(error)} frames ` +
            `(actionFrame=${actionFrame}, tolerance ±${FOCUS_TIMING_TOL})`);
        }
      }
      seg.prevAmount = amount;
    }
  }

  /* 5. shadow: shadowDir == -lightDir normalised, direction stable */
  const sh = s.shadow;
  let shadowDir = null;
  if (!sh || typeof sh !== 'object') {
    record('shadow-data', `f${f}: shadow missing/not an object (${JSON.stringify(sh)})`);
  } else if (!isVec(sh.lightDir) || !isVec(sh.shadowDir)) {
    record('shadow-data',
      `f${f}: lightDir=${JSON.stringify(sh.lightDir)} shadowDir=${JSON.stringify(sh.shadowDir)} (need finite vectors)`);
  } else if (sh.lightDir.length !== sh.shadowDir.length) {
    record('shadow-data',
      `f${f}: lightDir is ${sh.lightDir.length}D but shadowDir is ${sh.shadowDir.length}D`);
  } else if (len(sh.lightDir) < 1e-6 || len(sh.shadowDir) < 1e-6) {
    record('shadow-data', `f${f}: lightDir/shadowDir is a zero vector (no dominant source declared)`);
  } else {
    shadowDir = sh.shadowDir;
    const err = angleDeg(sh.shadowDir, sh.lightDir.map((v) => -v));
    const normErr = Math.abs(len(sh.shadowDir) - 1);
    if (err !== null) stats.maxShadowAngleErrDeg = Math.max(stats.maxShadowAngleErrDeg, err);
    stats.maxShadowNormErr = Math.max(stats.maxShadowNormErr, normErr);
    if (err === null || err > SHADOW_ANGLE_TOL_DEG) {
      record('shadow-dir',
        `f${f}: shadowDir is ${err === null ? '?' : r2(err)}deg off -lightDir (max ${SHADOW_ANGLE_TOL_DEG}deg)`);
    }
    if (normErr > SHADOW_NORM_TOL) {
      record('shadow-dir',
        `f${f}: |shadowDir|=${r3(len(sh.shadowDir))}, must be normalised (1±${SHADOW_NORM_TOL})`);
    }
    if (prev?.shadowDir && prev.shadowDir.length === shadowDir.length) {
      const flip = angleDeg(shadowDir, prev.shadowDir);
      if (flip !== null && flip > 10) {
        record('shadow-dir',
          `f${f}: shadow direction jumped ${r2(flip)}deg in one frame (dominant source teleported)`);
      }
    }
  }

  prev = {
    camPos: camOk ? s.camPos : null,
    camLook: lookOk ? s.camLook : null,
    viewDir,
    shadowDir,
  };
}
finalizeFocusSegment(frames - 1);

/* ---- verdict ---------------------------------------------------------- */
console.log(`cerpung v3 long-take gate: ${frames} frames @ ${fps}fps, data=${dataPath}`);
check('cut=0 long take', stats.cutFrames.length === 0,
  stats.cutFrames.length
    ? `${stats.cutFrames.length} cut frame(s), first f${stats.cutFrames[0]}`
    : `no cut in ${frames} frames`);
check('camera continuity',
  !failures.has('camera-continuity') && !failures.has('camPos') && !failures.has('camLook'),
  `max camPos delta ${r3(stats.maxCamPosDelta)} @f${stats.maxCamPosDeltaFrame} (max ${r3(MAX_CAM_POS_DELTA)}), ` +
  `max camLook delta ${r3(stats.maxCamLookDelta)} @f${stats.maxCamLookDeltaFrame} (max ${r3(MAX_CAM_LOOK_DELTA)}), ` +
  `max view swing ${r2(stats.maxViewSwingDeg)}deg/frame (max ${r2(MAX_VIEW_SWING_DEG)})`);
if (stats.camPathLength < 1) {
  record('camera-travels', `camera path length ${r2(stats.camPathLength)} units over ${frames} frames (static camera, not a long-take move)`);
}
check('camera travels (wide->CU move, not static)', stats.camPathLength >= 1,
  `path length ${r2(stats.camPathLength)} units, cam-look distance ` +
  `${stats.camDistStart === null ? '?' : r2(stats.camDistStart)} -> ${stats.camDistEnd === null ? '?' : r2(stats.camDistEnd)}`);
for (const who of ['keeper', 'kid']) {
  const a = stats.yaw[who];
  if (!a) {
    record('yaw-data', `${who}: no visible frames with determinable residual yaw`);
    check(`yaw ${who}`, false, 'no visible frames with determinable residual yaw');
  } else {
    check(`yaw ${who}`, a.worstMargin >= 0 && !failures.has('yaw-data'),
      `max residual ${r2(a.max)}deg @f${a.frame} (${a.scale}), worst budget margin ${r2(a.worstMargin)}deg`);
  }
}
check('focus arrives with action (±3f, no hunting)',
  !failures.has('focus-timing') && !failures.has('focus-hunting') &&
  !failures.has('focus-arrival') && !failures.has('focus-data'),
  stats.focusArrivals.length
    ? stats.focusArrivals.map((a) =>
        `${a.target} arrived f${a.frame} (action f${a.actionFrame}, error ${a.error >= 0 ? '+' : ''}${a.error})`).join('; ')
    : 'no focus arrival recorded');
check('shadowDir = -lightDir normalised',
  !failures.has('shadow-dir') && !failures.has('shadow-data'),
  `max angle error ${r2(stats.maxShadowAngleErrDeg)}deg (max ${SHADOW_ANGLE_TOL_DEG}), ` +
  `max |shadowDir|-1 error ${r3(stats.maxShadowNormErr)} (max ${SHADOW_NORM_TOL})`);
check('prop2d held prop is 2D card', stats.prop2dBad === 0,
  stats.prop2dBad ? `${stats.prop2dBad} frame(s) with prop2d !== true` : `prop2d=true on all ${frames} frames`);

const failureList = [...failures.entries()].map(([key, f]) => ({key, count: f.count, examples: f.examples}));
if (failureList.length) {
  console.log('\nfailures:');
  for (const f of failureList) {
    console.log(`  [${f.key}] x${f.count}`);
    for (const ex of f.examples) console.log(`    ${ex}`);
    if (f.count > f.examples.length) console.log(`    …and ${f.count - f.examples.length} more`);
  }
}
const report = {
  gate: 'cerpung-v3-long-take', frames, fps, dataPath,
  cutFrames: stats.cutFrames, prop2dBadFrames: stats.prop2dBad,
  maxCamPosDelta: r3(stats.maxCamPosDelta), maxCamPosDeltaFrame: stats.maxCamPosDeltaFrame,
  maxCamLookDelta: r3(stats.maxCamLookDelta), maxCamLookDeltaFrame: stats.maxCamLookDeltaFrame,
  maxViewSwingDeg: r2(stats.maxViewSwingDeg), camPathLength: r2(stats.camPathLength),
  camDistStart: stats.camDistStart === null ? null : r2(stats.camDistStart),
  camDistEnd: stats.camDistEnd === null ? null : r2(stats.camDistEnd),
  yaw: Object.fromEntries(Object.entries(stats.yaw).map(([k, a]) => [k, {
    maxResidualYawDeg: r2(a.max), frame: a.frame, scale: a.scale, worstMarginDeg: r2(a.worstMargin),
  }])),
  focusArrivals: stats.focusArrivals,
  maxShadowAngleErrDeg: r2(stats.maxShadowAngleErrDeg),
  maxShadowNormErr: r3(stats.maxShadowNormErr),
  failures: failureList,
  pass: failureList.length === 0,
};
if (jsonOut) writeFileSync(resolve(jsonOut), JSON.stringify(report, null, 1));
console.log(failureList.length ? `\nGATE FAIL: ${failureList.reduce((s, f) => s + f.count, 0)} failure(s)` : '\nGATE PASS');
process.exit(failureList.length ? 1 : 0);
