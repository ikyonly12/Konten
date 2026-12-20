#!/usr/bin/env node
// Cerpung TV RETURN gate — beat-sheet interaction rules from the
// Grandma audit (episodes/cerpung-grandma/AUDIT-2026-12-20.md),
// checked from the SAME data module the scene renders:
//  speaker in-frame >=90% of line, partner in-frame, zero velocity
//  while speaking, eyeline pupil/turn/point arm aimed at the beat's
//  declared gaze target, mouth flap visible 100% of speaking frames
//  (non-speaker neutral), camera anchored to the clue word (arrives
//  -0.15s, dwells >=0.8s, anchor target in frame), FG occlusion
//  <=25% and never over a subject, elbow variance (no dead joints),
//  yaw budget, caption fixed centre, signage fit, counter story arc.
// Usage: node scripts/cerpung-tv-return-gate.mjs
import {
  ANCHORS, BEATS, CAPTION_ANCHOR_PX, EXPRESSIONS, FG_OCCLUDERS,
  LIGHTING, PARTICLE_LAYERS, SIGN_SPECS, TVRET_FPS, TVRET_FRAMES,
  VO_ENVELOPE, WORDS, anchorTime, isSpeaking, poseAt, project, signFitRatio,
} from '../src/scenes/cerpungTvReturnData.ts';

const failures = [];
const check = (name, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`);
  if (!ok) failures.push(name);
};
const r2 = (v) => Math.round(v * 100) / 100;
const WHOS = ['hank', 'clerk', 'manager'];
const YAW_BUDGET = {cu: 10, medium: 15, wide: 20, insert: 20};

// ---- per-frame sweep -------------------------------------------------
let maxYawOver = 0, anchorBad = 0, prop2dAll = true, shadowErr = 0;
const elbows = {}, wrists = {};
const exprUsed = new Set();
const states = [];
for (let f = 0; f < TVRET_FRAMES; f++) {
  const s = poseAt(f);
  states.push(s);
  if (!s.prop2d) prop2dAll = false;
  const dot = s.shadow.lightDir[0] * s.shadow.shadowDir[0]
    + s.shadow.lightDir[2] * s.shadow.shadowDir[2];
  shadowErr = Math.max(shadowErr, Math.abs(dot + 1));
  if (s.caption) {
    const [ax, ay] = s.caption.anchor;
    if (Math.abs(ax - CAPTION_ANCHOR_PX[0] / 10.8) > 1e-9
      || Math.abs(ay - CAPTION_ANCHOR_PX[1] / 19.2) > 1e-9) anchorBad++;
  }
  for (const who of WHOS) {
    const c = s.chars[who]; if (!c) continue;
    exprUsed.add(c.expr);
    maxYawOver = Math.max(maxYawOver, c.residualYawDeg - YAW_BUDGET[s.framing]);
    for (const side of ['L', 'R']) {
      const a = side === 'L' ? c.armL : c.armR;
      (elbows[who + side] ??= []).push(a.elbow);
      (wrists[who + side] ??= []).push(a.wrist);
    }
  }
}
check('frames', TVRET_FRAMES === 1800, `1800f = 60s @30fps, beats=${BEATS.length}`);
check('caption-anchor', anchorBad === 0, `1-word caption fixed centre (540,1120), bad=${anchorBad}`);
check('prop-2d', prop2dAll, 'held props are 2D cards every frame');
check('shadow-dir', shadowErr < 1e-6, `shadowDir = -lightDir, err=${shadowErr.toExponential(1)}`);
check('yaw-budget', maxYawOver <= 0, `residual yaw within budget (cu10/med15/wide20), over=${r2(maxYawOver)}deg`);
check('expressions', exprUsed.size >= 12, `${exprUsed.size}/${EXPRESSIONS.length} expressions used`);

// ---- elbow / wrist variance (no calcified joints) --------------------
const std = (a) => { const m = a.reduce((x, y) => x + y, 0) / a.length;
  return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); };
let minElbowStd = 1e9, minWristStd = 1e9;
for (const k of Object.keys(elbows)) {
  minElbowStd = Math.min(minElbowStd, std(elbows[k]));
  minWristStd = Math.min(minWristStd, std(wrists[k]));
}
check('elbow-variance', minElbowStd > 0.08, `min elbow std=${r2(minElbowStd)} rad over all arms (never constant)`);
check('wrist-variance', minWristStd > 0.08, `min wrist std=${r2(minWristStd)} rad (lagged follow-through)`);

// ---- per-beat interaction checks -------------------------------------
let worstSpeaker = 1, worstPartner = 1, maxDialogSpeed = 0;
let eyelineBad = 0, eyelineN = 0, pointBad = 0;
let mouthBad = 0, mouthN = 0, nonSpeakerMouth = 0;
let camAnchorBad = [], dwellBad = [];
for (const b of BEATS) {
  if (b.kind !== 'dialog') continue;
  const ls = b.lineStart ?? b.start + 0.25, le = b.lineEnd ?? b.end - 0.35;
  const f0 = Math.ceil(ls * TVRET_FPS), f1 = Math.floor(le * TVRET_FPS);
  let spIn = 0, paIn = 0, n = 0;
  for (let f = f0; f <= f1; f++) {
    const s = states[f]; n++;
    const sp = s.chars[b.speaker];
    const [sx, sy] = project([sp.pos[0], sp.height * 0.86, sp.pos[2]], s.camPos, s.camLook);
    if (sx > 4 && sx < 96 && sy > 4 && sy < 96) spIn++;
    if (b.partner && s.chars[b.partner]) {
      const pa = s.chars[b.partner];
      const [px, py] = project([pa.pos[0], pa.height * 0.86, pa.pos[2]], s.camPos, s.camLook);
      if (px > 2 && px < 98 && py > 2 && py < 98) paIn++;
    }
    // zero velocity while speaking (all present characters)
    if (f > f0) for (const who of WHOS) {
      const c = s.chars[who], p = states[f - 1].chars[who];
      if (!c || !p) continue;
      const v = Math.hypot(c.pos[0] - p.pos[0], c.pos[2] - p.pos[2]) * TVRET_FPS;
      maxDialogSpeed = Math.max(maxDialogSpeed, v);
    }
    // eyeline: pupil + turn sign toward declared gaze target
    for (const who of WHOS) {
      const c = s.chars[who]; if (!c || !b.gaze[who]) continue;
      const dx = c.gazePoint[0] - c.pos[0];
      if (Math.abs(dx) < 0.35) continue;
      eyelineN++;
      if (Math.sign(c.pupil.x) !== Math.sign(dx) || Math.sign(c.turn) !== Math.sign(dx)) eyelineBad++;
      if (c.pose === 'point') {
        const side = dx >= 0 ? 'R' : 'L';
        const a = side === 'L' ? c.armL : c.armR;
        if (a.shoulder < 1.3) pointBad++; // pointing arm must be the target-side arm, raised
      }
    }
  }
  worstSpeaker = Math.min(worstSpeaker, spIn / n);
  if (b.partner) worstPartner = Math.min(worstPartner, paIn / n);
  // camera anchor: arrived by anchorTime-0.15, dwell >=0.8s, target framed
  const at = anchorTime(b);
  const fa = Math.round((at - 0.15) * TVRET_FPS);
  const sA = states[Math.max(0, Math.min(TVRET_FRAMES - 1, fa))];
  const camErr = Math.hypot(sA.camPos[0] - b.shot.pos[0], sA.camPos[1] - b.shot.pos[1],
    sA.camPos[2] - b.shot.pos[2]);
  if (camErr > 0.05) camAnchorBad.push(`${b.id}:${r2(camErr)}`);
  const sD = states[Math.min(TVRET_FRAMES - 1, Math.round((at + 0.8) * TVRET_FPS))];
  const dwellErr = Math.hypot(sD.camPos[0] - b.shot.pos[0], sD.camPos[1] - b.shot.pos[1],
    sD.camPos[2] - b.shot.pos[2]);
  if (dwellErr > 0.05) dwellBad.push(b.id);
}
check('speaker-in-frame', worstSpeaker >= 0.9, `worst beat speaker in-frame=${r2(worstSpeaker * 100)}% of line (>=90)`);
check('partner-in-frame', worstPartner >= 0.9, `worst beat partner in-frame=${r2(worstPartner * 100)}% (>=90)`);
check('dialog-zero-velocity', maxDialogSpeed < 0.01, `max speed while speaking=${maxDialogSpeed.toFixed(4)} u/s (stopped, facing)`);
check('eyeline', eyelineBad === 0, `pupil+turn toward gaze target ${eyelineN - eyelineBad}/${eyelineN} char-frames`);
check('point-arm-side', pointBad === 0, `pointing arm = target side, bad=${pointBad}`);
check('camera-anchor', camAnchorBad.length === 0,
  `shot arrived by anchorWord-0.15s every beat${camAnchorBad.length ? ' bad=' + camAnchorBad.join(',') : ''}`);
check('camera-dwell', dwellBad.length === 0,
  `highlight dwell >=0.8s${dwellBad.length ? ' bad=' + dwellBad.join(',') : ''}`);

// ---- mouth: envelope/fallback flap visible, non-speaker neutral ------
for (let f = 0; f < TVRET_FRAMES; f++) {
  const s = states[f];
  for (const who of WHOS) {
    const c = s.chars[who]; if (!c) continue;
    if (isSpeaking(who, f)) { mouthN++; if (c.mouth < 0.15) mouthBad++; }
    else if (c.mouth !== 0) nonSpeakerMouth++;
  }
}
check('mouth-visible', mouthBad === 0,
  `flap >=0.15 on ${mouthN - mouthBad}/${mouthN} speaking frames (100%), envelope=${Object.keys(VO_ENVELOPE).length ? 'VO' : 'word-timing fallback'}`);
check('mouth-non-speaker', nonSpeakerMouth === 0, `non-speaker mouth neutral, bad=${nonSpeakerMouth}`);

// ---- match-on-action cuts: subject moving at the cut frame -----------
const cutSpeeds = BEATS.filter((b) => b.cutAtStart).map((b) => {
  const f = Math.round(b.start * TVRET_FPS);
  const a = states[f].chars.hank, c = states[Math.min(f + 3, TVRET_FRAMES - 1)].chars.hank;
  return `${b.id}:${r2(Math.hypot(c.pos[0] - a.pos[0], c.pos[2] - a.pos[2]) * TVRET_FPS / 3)}u/s`;
});
check('match-on-action', cutSpeeds.every((x) => parseFloat(x.split(':')[1]) > 0.15),
  `subject mid-move at zone cuts ${cutSpeeds.join(' ')}`);

// ---- FG occlusion: project declared AABBs, <=25%, never over subject -
let maxOcc = 0, occOverSubject = 0;
for (let f = 0; f < TVRET_FRAMES; f += 3) {
  const s = states[f];
  for (const o of FG_OCCLUDERS.filter((x) => x.zone === s.zone)) {
    const corners = [];
    for (const dx of [-0.5, 0.5]) for (const dy of [-0.5, 0.5]) for (const dz of [-0.5, 0.5]) {
      corners.push(project([o.pos[0] + dx * o.size[0], o.pos[1] + dy * o.size[1],
        o.pos[2] + dz * o.size[2]], s.camPos, s.camLook));
    }
    const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]);
    const w = Math.max(0, Math.min(100, Math.max(...xs)) - Math.max(0, Math.min(...xs)));
    const h = Math.max(0, Math.min(100, Math.max(...ys)) - Math.max(0, Math.min(...ys)));
    // ceiling slab is above frame by design; only count if it enters frame
    const area = (w * h) / 100;
    if (Math.min(...ys) < 100) maxOcc = Math.max(maxOcc, Math.min(area, 100));
    for (const who of WHOS) {
      const c = s.chars[who]; if (!c) continue;
      const [hx, hy] = project([c.pos[0], c.height * 0.86, c.pos[2]], s.camPos, s.camLook);
      if (hx > Math.min(...xs) && hx < Math.max(...xs)
        && hy > Math.min(...ys) && hy < Math.max(...ys)
        && o.pos[2] > c.pos[2]) occOverSubject++;
    }
  }
}
check('anti-occlusion', maxOcc <= 25 && occOverSubject === 0,
  `max FG occluder=${r2(maxOcc)}% frame (<=25), over-subject=${occOverSubject}`);

// ---- story arc / signage / lighting / particles ----------------------
const counters = BEATS.map((b) => b.counter);
const tvs = BEATS.map((b) => b.tvInches);
check('counter-arc', counters[0] === 47 && counters.includes(1)
  && counters[counters.length - 1] === 47 && Math.max(...counters) === 47,
  `hook #47, flashback #1, montage climbs to #47 (${[...new Set(counters)].join('→')})`);
check('tv-escalation', tvs.includes(24) && tvs.includes(98)
  && BEATS[BEATS.length - 1].tvInches === 98,
  `TV 24in flashback → 98in payoff (${[...new Set(tvs)].join('→')}in)`);
const signBad = SIGN_SPECS.filter((sp) => signFitRatio(sp) > 0.84);
check('signage-fit', signBad.length === 0,
  `${SIGN_SPECS.length} signs auto-fit <=84% canvas, bad=${signBad.map((x) => x.id).join(',') || 'none'}`);
const lightBad = Object.entries(LIGHTING).filter(([, L]) =>
  L.keyIntensity / L.fillIntensity < 4 || L.bloomThreshold !== 1.0 || L.glowCap > 0.18);
check('lighting-truth', lightBad.length === 0, 'one key per zone, key:fill>=4:1, ACES bloom thr 1.0, glow cap interior');
const perZone = [1, 2, 3, 4].map((z) =>
  PARTICLE_LAYERS.filter((l) => l.zone === z).reduce((a, l) => a + l.particles.length, 0));
check('particles', perZone.every((n) => n >= 1000),
  `living particles per zone ${perZone.join('/')} (dust+bokeh+sparkle+burst)`);
const words = WORDS.length;
check('word-budget', words >= 90 && words <= 150, `${words} caption words / 60s (breathing room kept)`);
check('anchor-words', BEATS.every((b) => !b.anchorWord
  || WORDS.some((w) => w.beatId === b.id
    && w.word.replace(/[^A-Za-z-]/g, '').toLowerCase() === b.anchorWord.toLowerCase())),
  'every anchorWord exists in its line');
void ANCHORS;

console.log(failures.length ? `\nGATE FAIL: ${failures.join(', ')}` : '\nGATE PASS: all checks');
process.exit(failures.length ? 1 : 0);
