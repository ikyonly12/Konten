// "The Invisible River Under Your Street" v2 — Under America Ep.1
// v2 fixes (audit 2026-12-20): surface ~60% frame, thin pastel strata, one cyan
// accent, DOM safe-margin labels + living infographic, no stiff humans, moving
// end + periodic loop crossfade, Kokoro voice, EPA-qualified script.
// Deterministic Three.js diorama: every visual state is a pure function of frame.
// No Math.random / Date.now / performance.now / clock deltas anywhere in render path.
// Perf (measured, SwiftShader no GPU): JPEG frames, Lambert materials, 2-light rig,
// no post composer / shadow map (fake sprite glow + contact shadows), instancing,
// low-segment geometry, canvas textures <=1024, concurrency 1 (~1.8s/frame marginal).
import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {clamp01, lerp, mulberry32} from '../lib/rng';

export const FPS = 30;
export const DURATION_S = 44.5;
const SEED = 20261220;
const ss = (a: number, b: number, t: number) => { const u = clamp01((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const fadeIO = (t: number, a: number, b: number, c: number, d: number) => ss(a, b, t) * (1 - ss(c, d, t));
const fract = (v: number) => v - Math.floor(v);
const memoEq = <P extends object>(C: React.FC<P>): React.FC<P> => React.memo(C, (a, b) => {
  const ka = Object.keys(a) as (keyof P)[], kb = Object.keys(b) as (keyof P)[];
  if (ka.length !== kb.length) return false;
  return ka.every((k) => {
    if (k === 'children' || k === 't') return true; // t only drives smoke/sway in unmemoized House/Tree
    const va = a[k], vb = b[k];
    if (Array.isArray(va) && Array.isArray(vb)) return va.length === vb.length && va.every((v, i) => v === vb[i]);
    return va === vb;
  });
}) as React.FC<P>;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------- procedural canvas textures (seeded, generated once) ----------
type Draw = (g: CanvasRenderingContext2D, w: number, h: number, rng: () => number) => void;
const makeTex = (w: number, h: number, seed: number, draw: Draw, rx = 1, ry = 1) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!; draw(g, w, h, mulberry32(seed));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry); t.anisotropy = 4;
  return t;
};
const speckle = (g: CanvasRenderingContext2D, w: number, h: number, rng: () => number,
  n: number, colors: string[], rMin: number, rMax: number, aMax = 0.5) => {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = 0.12 + rng() * aMax;
    g.fillStyle = colors[Math.floor(rng() * colors.length)];
    const r = rMin + rng() * (rMax - rMin);
    g.beginPath(); g.ellipse(rng() * w, rng() * h, r, r * (0.5 + rng() * 0.7), rng() * 3, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
};
const useTextures = () => useMemo(() => ({
  soil: makeTex(1024, 512, SEED + 1, (g, w, h, rng) => {
    const bands: [number, string][] = [[0, '#b98f63'], [0.10, '#cda878'], [0.30, '#dec09a'], [0.52, '#e9d3ae'], [0.72, '#d8ba90'], [0.88, '#c4a37c'], [1, '#a98a68']];
    for (let i = 0; i < bands.length - 1; i++) {
      g.fillStyle = bands[i][1]; g.beginPath(); g.moveTo(0, bands[i][0] * h);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, bands[i][0] * h + Math.sin(x * 0.011 + i * 2.1) * 7 + (rng() - 0.5) * 5);
      g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
    }
    g.fillStyle = '#5d8a52'; g.fillRect(0, 0, w, 12); // topsoil / root mat
    speckle(g, w, h, rng, 3400, ['#9a7a52', '#e8d5b2', '#c9a87c', '#b08e6b', '#f2e4c4'], 1, 4.5, 0.55);
    speckle(g, w, h, rng, 420, ['#b8ae9c', '#cbc2ae', '#9a8f7c'], 2.5, 7, 0.8); // stones
    g.strokeStyle = 'rgba(122,92,58,0.5)'; g.lineWidth = 3; // strata seams (detail, not empty dirt)
    for (let i = 0; i < 26; i++) { const y = rng() * h; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 4); g.stroke(); }
    g.strokeStyle = 'rgba(46,32,20,0.55)'; g.lineWidth = 2; // root hairs
    for (let i = 0; i < 90; i++) {
      let x = rng() * w, y = rng() * h * 0.35; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 5; s++) { x += (rng() - 0.5) * 26; y += 10 + rng() * 18; g.lineTo(x, y); }
      g.stroke();
    }
  }),
  grass: makeTex(512, 512, SEED + 2, (g, w, h, rng) => {
    g.fillStyle = '#7fae6a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,220,0.07)' : 'rgba(0,40,0,0.08)'; g.fillRect((w / 8) * i, 0, w / 8, h); }
    speckle(g, w, h, rng, 3200, ['#63934a', '#93c07c', '#a8cc8e', '#548244'], 1, 3.4, 0.6);
  }, 10, 2),
  asphalt: makeTex(512, 256, SEED + 3, (g, w, h, rng) => {
    g.fillStyle = '#6b7280'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, rng, 2400, ['#565e68', '#7d8590', '#8d95a0', '#4a5058'], 0.8, 2.6, 0.6);
    g.strokeStyle = 'rgba(15,16,18,0.6)'; g.lineWidth = 2;
    for (let i = 0; i < 7; i++) { let x = rng() * w, y = rng() * h; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 4; s++) { x += (rng() - 0.3) * 60; y += (rng() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = '#e8c85a'; g.fillRect(30, h / 2 - 5, 150, 10); // center dash (repeats)
    g.fillStyle = 'rgba(240,240,235,0.85)'; g.fillRect(0, 8, w, 6); g.fillRect(0, h - 14, w, 6);
  }, 9, 1),
  concrete: makeTex(256, 256, SEED + 4, (g, w, h, rng) => {
    g.fillStyle = '#a9a49a'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, rng, 1300, ['#8f8a80', '#bcb7ac', '#7d786e'], 0.8, 3, 0.5);
    g.strokeStyle = 'rgba(70,66,60,0.75)'; g.lineWidth = 4;
    g.strokeRect(2, 2, w - 4, h - 4); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  }, 6, 1),
  siding: makeTex(256, 256, SEED + 5, (g, w, h, rng) => {
    g.fillStyle = '#f2ede2'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) {
      g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, y + 18, w, 4);
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, y, w, 3);
    }
    speckle(g, w, h, rng, 260, ['#d8d0be', '#c9c0aa'], 1, 3, 0.35);
  }, 2, 2),
  shingle: makeTex(256, 256, SEED + 6, (g, w, h, rng) => {
    g.fillStyle = '#c9b096'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 30, row++) {
      for (let x = -32; x < w; x += 42) {
        const ox = x + (row % 2) * 21;
        g.fillStyle = ['#d8c2a8', '#bfa586', '#e2cdb2', '#b1987a'][Math.floor(rng() * 4)];
        g.fillRect(ox + 2, y + 2, 38, 27);
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(ox + 2, y + 24, 38, 5);
      }
    }
    speckle(g, w, h, rng, 500, ['#3c2f2a', '#7d6a5c'], 0.8, 2.4, 0.4);
  }, 3, 2),
  brick: makeTex(256, 256, SEED + 7, (g, w, h, rng) => {
    g.fillStyle = '#cbb9a4'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 26, row++)
      for (let x = -40; x < w; x += 62) {
        g.fillStyle = ['#c98a72', '#d29a80', '#bd7f66', '#daa88c'][Math.floor(rng() * 4)];
        g.fillRect(x + (row % 2) * 31 + 3, y + 3, 56, 20);
      }
  }, 2, 1),
  water: makeTex(512, 256, SEED + 8, (g, w, h, rng) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#35c4ee'); grad.addColorStop(0.5, '#12a8dd'); grad.addColorStop(1, '#0e8fc4');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(210,240,255,0.5)'; g.lineWidth = 3;
    for (let i = 0; i < 46; i++) {
      const y = rng() * h, x = rng() * w, len = 26 + rng() * 70;
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + len / 2, y - 5 - rng() * 5, x + len, y); g.stroke();
    }
    speckle(g, w, h, rng, 240, ['#bfe8ff', '#7fc4e0'], 0.8, 2.2, 0.5);
  }, 3, 1),
  sky: makeTex(512, 512, SEED + 9, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#7fc0e6'); grad.addColorStop(0.42, '#cfe9f4');
    grad.addColorStop(0.72, '#fdeeda'); grad.addColorStop(1, '#ffd9b8');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  }),
  glow: makeTex(128, 128, SEED + 10, (g, w, h) => {
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  }),
  streak: makeTex(32, 128, SEED + 11, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(190,225,255,0)'); grad.addColorStop(0.5, 'rgba(200,232,255,0.95)');
    grad.addColorStop(1, 'rgba(190,225,255,0)');
    g.fillStyle = grad; g.fillRect(13, 0, 6, 128);
  }),
  sheen: makeTex(256, 256, SEED + 12, (g, w, h, rng) => {
    g.clearRect(0, 0, w, h);
    const cols = ['rgba(90,60,140,0.55)', 'rgba(40,120,160,0.5)', 'rgba(180,140,60,0.45)', 'rgba(60,160,120,0.4)', 'rgba(30,30,40,0.6)'];
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = cols[i % cols.length]; g.lineWidth = 5 + rng() * 9;
      g.beginPath(); g.ellipse(128, 128, 18 + i * 4.4 + rng() * 6, 12 + i * 3 + rng() * 5, 0.4, rng() * 2, 3.6 + rng() * 2.4); g.stroke();
    }
  }),
  flag: makeTex(128, 72, SEED + 13, (g, w, h) => {
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f4f1e8' : '#b03a3a'; g.fillRect(0, (h / 13) * i, w, h / 13 + 1); }
    g.fillStyle = '#2c3e6e'; g.fillRect(0, 0, 52, h * 0.54);
    g.fillStyle = '#fff';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { g.beginPath(); g.arc(6 + c * 8.4, 6 + r * 7.4, 1.7, 0, 7); g.fill(); }
  }),
}), []);

const GlowBase: React.FC<{tex: THREE.Texture; pos: [number, number, number]; scale: number;
  color: string; opacity: number}> = ({tex, pos, scale, color, opacity}) => (
  <sprite position={pos} scale={[scale, scale, 1]}>
    <spriteMaterial map={tex} color={color} transparent opacity={opacity}
      blending={THREE.AdditiveBlending} depthWrite={false} />
  </sprite>
);
const Glow = memoEq(GlowBase);

// ---------- geometry helpers ----------
const prismGeo = (w: number, h: number, d: number) => {
  // triangular prism, ridge along x, base at y=0
  const x = w / 2, z = d / 2;
  const A = [-x, 0, -z], B = [x, 0, -z], C = [x, 0, z], D = [-x, 0, z], E = [-x, h, 0], F = [x, h, 0];
  const tris: number[][] = [
    D, C, F, D, F, E,       // front slope
    B, A, E, B, E, F,       // back slope
    A, D, E,                // left gable
    C, B, F,                // right gable
    A, B, C, A, C, D,       // bottom
  ];
  const pos = new Float32Array(tris.flat());
  const uv = new Float32Array(tris.length * 2);
  tris.forEach((p, i) => { uv[i * 2] = (p[0] + x) / w * 3; uv[i * 2 + 1] = (p[1] + p[2]) / d + 0.5; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
};
type P3 = [number, number, number];
const BoxBase: React.FC<{pos: P3; size: P3; color?: string; map?: THREE.Texture; rot?: P3;
  rough?: number; emissive?: string; ei?: number; opacity?: number; cast?: boolean; receive?: boolean;
  flat?: boolean}> = ({pos, size, color = '#ffffff', map, rot = [0, 0, 0], rough = 0.9, emissive, ei = 0,
  opacity = 1, cast = false, receive = false, flat = false}) => (
  <mesh position={pos} rotation={rot} castShadow={cast} receiveShadow={receive}>
    <boxGeometry args={size} />
    <meshLambertMaterial color={color} map={map} flatShading={flat}
      emissive={emissive ?? '#000000'} emissiveIntensity={ei}
      transparent={opacity < 1} opacity={opacity} />
  </mesh>
);
const Box = memoEq(BoxBase);
const CylBase: React.FC<{pos: P3; r: [number, number, number, number?]; color?: string; map?: THREE.Texture;
  rot?: P3; rough?: number; emissive?: string; ei?: number; opacity?: number; cast?: boolean; open?: boolean}> =
  ({pos, r, color = '#ffffff', map, rot = [0, 0, 0], rough = 0.9, emissive, ei = 0, opacity = 1, cast = false, open = false}) => (
  <mesh position={pos} rotation={rot} castShadow={cast}>
    <cylinderGeometry args={[r[0], r[1], r[2], r[3] ?? 12, 1, open]} />
    <meshLambertMaterial color={color} map={map}
      emissive={emissive ?? '#000000'} emissiveIntensity={ei}
      transparent={opacity < 1} opacity={opacity} side={open ? THREE.DoubleSide : THREE.FrontSide} />
  </mesh>
);
const Cyl = memoEq(CylBase);
const SphBase: React.FC<{pos: P3; r: number; color: string; scale?: P3; rough?: number;
  emissive?: string; ei?: number; opacity?: number; cast?: boolean; flat?: boolean}> =
  ({pos, r, color, scale = [1, 1, 1], rough = 0.9, emissive, ei = 0, opacity = 1, cast = false, flat = false}) => (
  <mesh position={pos} scale={scale} castShadow={cast}>
    <sphereGeometry args={[r, flat ? 9 : 14, flat ? 7 : 10]} />
    <meshLambertMaterial color={color} flatShading={flat}
      emissive={emissive ?? '#000000'} emissiveIntensity={ei}
      transparent={opacity < 1} opacity={opacity} />
  </mesh>
);
const Sph = memoEq(SphBase);
const TubeBase: React.FC<{points: P3[]; radius: number; color: string; opacity?: number;
  emissive?: string; ei?: number; seg?: number; rough?: number}> =
  ({points, radius, color, opacity = 1, emissive, ei = 0, seg = 48, rough = 0.6}) => {
  const geo = useMemo(() => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map((p) => V(...p))), seg, radius, 9, false),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(points), radius, seg]);
  return (
    <mesh geometry={geo}>
      <meshLambertMaterial color={color}
        emissive={emissive ?? '#000000'} emissiveIntensity={ei}
        transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
};
const Tube = memoEq(TubeBase);
// Instanced repeats: matrices are static (seeded), computed once.
const InstBase: React.FC<{items: {p: P3; s: P3; r?: P3; c?: string}[]; children: React.ReactNode; cast?: boolean}> =
  ({items, children, cast = false}) => {
  const ref = React.useRef<THREE.InstancedMesh>(null!);
  React.useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    items.forEach((it, i) => {
      e.set(...(it.r ?? [0, 0, 0])); q.setFromEuler(e);
      m.compose(V(...it.p), q, V(...it.s));
      ref.current.setMatrixAt(i, m);
      if (it.c) ref.current.setColorAt(i, new THREE.Color(it.c));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [items]);
  return <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow={cast}>{children}</instancedMesh>;
};
const Inst = memoEq(InstBase);
const seededItems = (seed: number, n: number, fn: (rng: () => number, i: number) => {p: P3; s: P3; r?: P3; c?: string} | null) => {
  const rng = mulberry32(seed); const out: {p: P3; s: P3; r?: P3; c?: string}[] = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 40) { const it = fn(rng, out.length); if (it) out.push(it); }
  return out;
};

// ---------- pipe curves (shared by tubes, particles, hero drop) ----------
const STORM_PTS: P3[] = [[-0.4, -0.12, 2.3], [-0.4, -1.05, 2.35], [-0.1, -1.55, 2.4], [1.6, -1.75, 2.4],
  [4.5, -1.82, 2.4], [7.5, -1.8, 2.4], [10.5, -1.7, 2.35], [13, -1.45, 2.25], [14.6, -1.15, 2.1], [15.35, -0.92, 1.9]];
const SEWER_PTS: P3[] = [[-1.55, -0.3, 2.3], [-1.55, -2.15, 2.32], [-1.2, -2.85, 2.35], [1.5, -3.05, 2.35],
  [4.5, -3.08, 2.35], [7.5, -3.05, 2.35], [9.6, -2.85, 2.3], [10.35, -1.8, 2.1], [10.7, -0.55, 1.6]];
const stormCurve = new THREE.CatmullRomCurve3(STORM_PTS.map((p) => V(...p)));
const sewerCurve = new THREE.CatmullRomCurve3(SEWER_PTS.map((p) => V(...p)));

// rain intensity over story time (0..1); returns to hook level at the end for the loop
const rainAt = (t: number) => 0.45 + 0.55 * ss(10.03, 14.72, t) - 0.3 * ss(22.87, 28.39, t) - 0.55 * ss(34.32, 38.87, t) + 0.3 * ss(42.0, 44.5, t);

// ---------- set pieces ----------
type Tex = ReturnType<typeof useTextures>;
const WindowBase: React.FC<{pos: P3; w?: number; h?: number; lit?: number}> = ({pos, w = 0.62, h = 0.8, lit = 1}) => (
  <group position={pos}>
    <Box pos={[0, 0, 0]} size={[w + 0.14, h + 0.14, 0.07]} color="#f6f1e4" />
    <Box pos={[0, 0, 0.045]} size={[w, h, 0.03]} color="#ffd9a0" emissive="#ffb45e" ei={1.05 * lit} rough={0.35} />
    <Box pos={[0, 0, 0.065]} size={[0.05, h, 0.02]} color="#f6f1e4" />
    <Box pos={[0, 0, 0.065]} size={[w, 0.05, 0.02]} color="#f6f1e4" />
  </group>
);
const Window = memoEq(WindowBase);
const HouseBase: React.FC<{tex: Tex; x: number; wall: string; roof: string; door: string; t: number;
  hero?: boolean; flip?: boolean}> = ({tex, x, wall, roof, door, t, hero = false, flip = false}) => {
  const z = -1.7, w = 3.6, h = 2.55, d = 2.3;
  const smoke = useMemo(() => {
    const N = 34, rng = mulberry32(SEED + 77);
    const base = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) base.set([rng(), rng(), rng()], i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    return {base, geo, N};
  }, []);
  if (hero) {
    const pos = smoke.geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < smoke.N; i++) {
      const u = fract(smoke.base[i * 3] + t * (3 / DURATION_S));
      pos.setXYZ(i, x - 1.25 + u * 1.5 + Math.sin(u * 9 + i) * 0.14, h + 1.85 + u * 1.7, z - 0.3 + (smoke.base[i * 3 + 1] - 0.5) * 0.3);
    }
    pos.needsUpdate = true;
  }
  return (
    <group>
      {/* body: hero house is a dollhouse cutaway on its right half */}
      {hero ? (<>
        <Box pos={[x - 0.95, h / 2, z]} size={[1.7, h, d]} color={wall} map={tex.siding} cast receive />
        <Box pos={[x + 0.95, h / 2, z - d / 2 + 0.09]} size={[1.9, h, 0.18]} color="#f3e3c2" cast />
        <Box pos={[x + 1.86, h / 2, z]} size={[0.14, h, d]} color={wall} map={tex.siding} cast />
        <Box pos={[x + 0.95, 0.07, z]} size={[1.9, 0.14, d]} color="#b8cdd2" map={tex.concrete} />
        <Box pos={[x + 0.95, h - 0.06, z]} size={[1.9, 0.12, d]} color="#e8dcc3" />
        {/* bathroom: toilet + sink, the orange exit */}
        <group position={[x + 0.45, 0.14, z + 0.25]}>
          <Box pos={[0, 0.62, -0.32]} size={[0.52, 0.62, 0.2]} color="#fbfaf6" rough={0.35} />
          <Cyl pos={[0, 0.34, 0.02]} r={[0.27, 0.2, 0.42, 12]} color="#fbfaf6" rough={0.35} />
          <Cyl pos={[0, 0.57, 0.02]} r={[0.3, 0.3, 0.07, 14]} color="#e9f2f4" rough={0.3} />
        </group>
        <group position={[x + 1.35, 0.14, z + 0.1]}>
          <Cyl pos={[0, 0.36, 0]} r={[0.09, 0.13, 0.72, 8]} color="#eef2f2" />
          <Cyl pos={[0, 0.78, 0]} r={[0.34, 0.24, 0.16, 14]} color="#fbfaf6" rough={0.35} />
          <Tube points={[[0, 0.86, -0.26], [0, 1.08, -0.3], [0, 1.1, -0.08]]} radius={0.035} color="#9fb4ba" seg={12} rough={0.3} />
        </group>
        <Sph pos={[x + 0.95, h - 0.42, z + 0.35]} r={0.13} color="#ffe2ae" emissive="#ffc978" ei={2.2} />
        <Box pos={[x + 0.95, 1.75, z - d / 2 + 0.2]} size={[0.85, 0.65, 0.05]} color="#7fa98c" />
        <Box pos={[x + 0.95, 1.75, z - d / 2 + 0.24]} size={[0.68, 0.48, 0.03]} color="#cfe4ea" />
      </>) : (
        <Box pos={[x, h / 2, z]} size={[w, h, d]} color={wall} map={tex.siding} cast receive />
      )}
      <mesh position={[x, h, z]} geometry={useMemo(() => prismGeo(w + 0.55, 1.45, d + 0.6), [])} castShadow>
        <meshLambertMaterial color={roof} map={tex.shingle} flatShading />
      </mesh>
      <Box pos={[x, h + 1.47, z]} size={[w + 0.5, 0.09, 0.16]} color={roof} />
      {/* gutters + downspout (hero drop route) */}
      <Cyl pos={[x, h - 0.04, z + d / 2 + 0.28]} r={[0.07, 0.07, w + 0.4, 8]} color="#d8d3c6" rot={[0, 0, Math.PI / 2]} />
      <Cyl pos={[x + (flip ? -1 : 1) * (w / 2 + 0.12), h / 2, z + d / 2 + 0.28]} r={[0.055, 0.055, h, 8]} color="#d8d3c6" />
      <Box pos={[x - 1.25, h + 1.15, z - 0.3]} size={[0.42, 1.15, 0.42]} color="#d8b49a" map={tex.brick} cast />
      {hero && <points geometry={smoke.geo}>
        <pointsMaterial size={0.34} map={tex.glow} color="#e8e2d4" transparent opacity={0.34} depthWrite={false} sizeAttenuation />
      </points>}
      {/* facade */}
      <Window pos={[x - 1.15, 1.72, z + d / 2 + 0.03]} />
      {!hero && <Window pos={[x + 1.15, 1.72, z + d / 2 + 0.03]} lit={0.75} />}
      {!hero && <Window pos={[x + 1.15, 0.78, z + d / 2 + 0.03]} w={0.55} h={0.65} lit={0.5} />}
      <Box pos={[x - (hero ? 0.35 : 0), 0.85, z + d / 2 + 0.04]} size={[0.72, 1.7, 0.09]} color={door} cast />
      <Sph pos={[x - (hero ? 0.35 : 0) + 0.26, 0.88, z + d / 2 + 0.12]} r={0.045} color="#e9c46a" rough={0.3} />
      <Box pos={[x - (hero ? 0.35 : 0), 0.09, z + d / 2 + 0.32]} size={[1.15, 0.18, 0.62]} color="#a9a49a" map={tex.concrete} />
      {/* porch light: motivated warm practical */}
      <Sph pos={[x - (hero ? 0.35 : 0) + 0.62, 1.95, z + d / 2 + 0.14]} r={0.09} color="#ffe2ae" emissive="#ffc978" ei={2.4} />
      <Glow tex={tex.glow} pos={[x - (hero ? 0.35 : 0) + 0.62, 1.95, z + d / 2 + 0.3]} scale={0.95} color="#ffb45e" opacity={0.4} />
      {/* foundation into the cutaway */}
      <Box pos={[x, -0.42, 2.24]} size={[w - 0.3, 0.84, 0.1]} color="#a89c8c" />
    </group>
  );
};
const House = HouseBase; // smoke animates with t
const TreeBase: React.FC<{x: number; y?: number; z?: number; s?: number; t: number; hue?: string; roots?: boolean}> =
  ({x, y = 0, z = -0.25, s = 1, t, hue = '#5d8a52', roots = false}) => {
  const sway = Math.sin(t * 0.8472 + x * 1.7) * 0.012 * (0.4 + rainAt(t));
  return (
    <group position={[x, y, z]} rotation={[0, 0, sway]}>
      <Cyl pos={[0, 0.85 * s, 0]} r={[0.13 * s, 0.22 * s, 1.7 * s, 8]} color="#5d4230" cast />
      <Sph pos={[0, 2.35 * s, 0]} r={1.15 * s} color={hue} scale={[1, 1.12, 1]} flat cast />
      <Sph pos={[-0.72 * s, 1.85 * s, 0.18]} r={0.78 * s} color={hue} flat cast />
      <Sph pos={[0.7 * s, 1.95 * s, -0.15]} r={0.84 * s} color={hue} flat cast />
      <Sph pos={[0.12 * s, 3.05 * s, 0.1]} r={0.72 * s} color={hue} flat cast />
      {roots && [-0.9, -0.35, 0.3, 0.95].map((dx, i) => (
        <Tube key={i} points={[[dx * 0.25, -0.05, 2.28 - z], [dx * 0.7, -0.62 - i * 0.1, 2.3 - z],
          [dx * 1.25, -1.25 - (i % 2) * 0.35, 2.3 - z]]} radius={0.034} color="#3d2a18" seg={14} opacity={0.85} />
      ))}
    </group>
  );
};
const Tree = TreeBase; // sway animates with t
const CarBase: React.FC<{x: number; z?: number; color: string; t: number; parked?: boolean}> =
  ({x, z = 1.42, color, t, parked = false}) => {
  const wheelRot = parked ? 0 : -x / 0.3;
  return (
    <group position={[x, 0.34, z]}>
      <Box pos={[0, 0.18, 0]} size={[2.15, 0.52, 0.95]} color={color} rough={0.35} cast />
      <Box pos={[-0.12, 0.62, 0]} size={[1.15, 0.46, 0.86]} color={color} rough={0.35} cast />
      <Box pos={[-0.12, 0.64, 0]} size={[1.02, 0.34, 0.9]} color="#bfe0ea" rough={0.15} emissive="#5e7f8c" ei={0.25} />
      <Box pos={[1.09, 0.24, 0.3]} size={[0.06, 0.16, 0.24]} color="#fff3c4" emissive="#ffd98a" ei={2.6} />
      <Box pos={[1.09, 0.24, -0.3]} size={[0.06, 0.16, 0.24]} color="#fff3c4" emissive="#ffd98a" ei={2.6} />
      <Box pos={[-1.09, 0.26, 0]} size={[0.06, 0.15, 0.7]} color="#c23b2e" emissive="#a02818" ei={1.2} />
      {[[-0.72, 0.48], [0.72, 0.48], [-0.72, -0.48], [0.72, -0.48]].map(([wx, wz], i) => (
        <group key={i} position={[wx, -0.12, wz]} rotation={[0, 0, wheelRot]}>
          <Cyl pos={[0, 0, 0]} r={[0.3, 0.3, 0.16, 14]} color="#1c1e22" rot={[Math.PI / 2, 0, 0]} rough={0.7} />
          <Cyl pos={[0, 0, wz > 0 ? 0.09 : -0.09]} r={[0.14, 0.14, 0.03, 10]} color="#c8ccd2" rot={[Math.PI / 2, 0, 0]} rough={0.3} />
        </group>
      ))}
      {!parked && <Box pos={[1.75, 0.2, 0]} size={[1.3, 0.3, 0.85]} color="#ffe9b0" opacity={0.13} emissive="#ffd98a" ei={0.7} />}
      <mesh position={[0, -0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.25, 20]} />
        <meshBasicMaterial color="#10181c" transparent opacity={0.32} depthWrite={false} />
      </mesh>
      <group position={[0, 0, 0]} rotation={[0, 0, Math.sin(t * 7 + x) * 0.004]} />
    </group>
  );
};
const Car = memoEq(CarBase);

// flow particles along a pipe curve — positions are a pure function of t
const Flow: React.FC<{curve: THREE.CatmullRomCurve3; n: number; t: number; speed: number;
  color: string; size: number; tex: THREE.Texture; opacity?: number; spread?: number}> =
  ({curve, n, t, speed, color, size, tex, opacity = 0.9, spread = 0.2}) => {
  const {base, geo} = useMemo(() => {
    const rng = mulberry32(SEED + n * 13);
    const base = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) base.set([rng(), rng() * Math.PI * 2, 0.25 + rng() * 0.75], i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return {base, geo};
  }, [n]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const tmp = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const u = fract(base[i * 3] + t * speed);
    curve.getPointAt(u, tmp);
    const a = base[i * 3 + 1] + t * 1.4, r = spread * base[i * 3 + 2];
    pos.setXYZ(i, tmp.x + Math.cos(a) * r * 0.5, tmp.y + Math.sin(a) * r, tmp.z + 0.16);
  }
  pos.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial size={size} map={tex} color={color} transparent opacity={opacity}
        blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation />
    </points>
  );
};
const Rain: React.FC<{t: number; tex: THREE.Texture}> = ({t, tex}) => {
  const N = 650;
  const {base, geo} = useMemo(() => {
    const rng = mulberry32(SEED + 55);
    const base = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) base.set([-12 + rng() * 36, rng() * 11, -3.4 + rng() * 6.4, 0.75 + rng() * 0.5], i * 4);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    return {base, geo};
  }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < N; i++) {
    const y = fract((base[i * 4 + 1] - t * 6.427 * base[i * 4 + 3]) / 11) * 11 - 0.4;
    pos.setXYZ(i, base[i * 4] + y * 0.06, y, base[i * 4 + 2]);
  }
  pos.needsUpdate = true;
  const inten = clamp01(rainAt(t));
  if (inten < 0.03) return null;
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.62} map={tex} color="#cfe8ff" transparent opacity={0.16 + inten * 0.5}
        depthWrite={false} sizeAttenuation />
    </points>
  );
};

// ---------- hero raindrop + fellow travellers ----------
const DROP_KEYS: [number, P3][] = [
  [0, [-3.0, 3.42, -0.9]], [3.75, [-3.0, 3.42, -0.9]], [4.85, [-0.3, 2.68, -0.35]],
  [6.07, [-0.3, 0.32, -0.35]], [10.43, [-0.38, 0.2, 0.95]], [14.32, [-0.4, 0.14, 2.0]],
  [15.62, [-0.4, -1.0, 2.62]],
];
const heroU = (t: number) => t < 15.62 ? -1 : lerp(0.035, 0.985, ss(15.62, 30.46, t));
const dropPos = (t: number): P3 => {
  if (t >= 42.9) return DROP_KEYS[0][1];
  if (t > 30.46) return [15.75, -0.72, 1.75];
  if (t >= 15.62) { const p = stormCurve.getPointAt(heroU(t)); return [p.x, p.y + 0.05, p.z + 0.24]; }
  for (let i = 0; i < DROP_KEYS.length - 1; i++) {
    const [t0, p0] = DROP_KEYS[i], [t1, p1] = DROP_KEYS[i + 1];
    if (t <= t1) { const u = ss(t0, t1, t); return [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)]; }
  }
  return DROP_KEYS[DROP_KEYS.length - 1][1];
};
const HeroDrop: React.FC<{t: number; tex: Tex}> = ({t, tex}) => {
  const pos = dropPos(t);
  const grow = t >= 42.9 ? ss(42.9, 44.5, t) : 1;
  const merge = 1 - ss(30.46 + 0.6, 30.46 + 3, t) * (t < 42.9 ? 1 : 0);
  const s = Math.max(0.001, grow * merge) * (1 + Math.sin(t * 5.2242) * 0.05);
  return (
    <group>
      {[0.14, 0.28].map((lag, i) => {
        const p = dropPos(Math.max(0, t - lag));
        return <Sph key={i} pos={p} r={0.13 - i * 0.035} color="#7fd4f2" emissive="#2ea8dd" ei={1.6} opacity={0.4 - i * 0.15} rough={0.15} />;
      })}
      <group position={pos} scale={[s, s * 1.32, s]}>
        <Sph pos={[0, 0, 0]} r={0.21} color="#aee6fb" emissive="#25a9e0" ei={1.9} rough={0.12} />
        <mesh position={[0, 0.3, 0]}>
          <coneGeometry args={[0.13, 0.34, 12]} />
          <meshLambertMaterial color="#aee6fb" emissive="#25a9e0" emissiveIntensity={1.9} />
        </mesh>
        <Sph pos={[-0.07, 0.09, 0.16]} r={0.055} color="#ffffff" emissive="#ffffff" ei={2.4} />
      </group>
      <Glow tex={tex.glow} pos={pos} scale={1.15 * s + 0.15} color="#4fc3ee" opacity={0.42 * s} />
      {/* splash ripples where the drop becomes the creek */}
      {[0, 1, 2].map((i) => {
        const u = fract((t - 30.46) / 2.6 + i / 3);
        const on = t > 30.46 && t < 30.46 + 9 ? (1 - u) * 0.75 : 0;
        return on > 0.01 ? (
          <mesh key={i} position={[15.75, -0.86, 1.75]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.62, 1]}>
            <ringGeometry args={[0.24 + u * 1.15, 0.3 + u * 1.15, 36]} />
            <meshBasicMaterial color="#dff4ff" transparent opacity={on} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>) : null;
      })}
    </group>
  );
};
const Follower: React.FC<{t: number; start: P3; joinT: number; lag: number; floatPos: P3;
  spin?: number; children: React.ReactNode}> = ({t, start, joinT, lag, floatPos, spin = 1, children}) => {
  let pos: P3;
  const u = heroU(t) - lag;
  if (t < joinT) {
    const k = ss(joinT - 3.2, joinT, t);
    pos = [lerp(start[0], -0.4, k), lerp(start[1], 0.16, k) + Math.sin(k * Math.PI) * 0.12, lerp(start[2], 2.0, k)];
  } else if (u >= 0.985) {
    pos = [floatPos[0] + Math.sin(t * 0.7 + lag * 40) * 0.14, floatPos[1] + Math.sin(t * 2.1 + lag * 30) * 0.035, floatPos[2]];
  } else {
    const p = stormCurve.getPointAt(Math.max(0.02, u));
    pos = [p.x, p.y - 0.08 + Math.sin(t * 3 + lag * 50) * 0.09, p.z + 0.3];
  }
  return <group position={pos} rotation={[Math.sin(t * 2.2 * spin + lag * 60) * 0.5, t * 0.9 * spin, Math.cos(t * 1.7 * spin) * 0.4]}>{children}</group>;
};
const LeafBase: React.FC<{color: string}> = ({color}) => (
  <mesh scale={[1, 0.32, 0.62]}>
    <sphereGeometry args={[0.21, 8, 6]} />
    <meshLambertMaterial color={color} flatShading />
  </mesh>
);
const Leaf = memoEq(LeafBase);

// ---------- the world ----------
const World: React.FC<{t: number; tex: Tex}> = ({t, tex}) => {
  const rain = clamp01(rainAt(t));
  tex.water.offset.x = -t * (2 / DURATION_S); // pure function of t
  const soilRocks = useMemo(() => seededItems(SEED + 21, 130, (rng) => {
    const x = -10.6 + rng() * 25.2, y = -4.35 + rng() * 4.05;
    if (Math.abs(y + 1.8) < 0.78 || Math.abs(y + 3.06) < 0.62) return null;
    const s = 0.06 + rng() * 0.15;
    return {p: [x, y, 2.24] as P3, s: [s, s * 0.75, s * 0.45] as P3, r: [0, 0, rng() * 3] as P3,
      c: ['#b8a88e', '#c9b898', '#a08a6e', '#d3c0a0'][Math.floor(rng() * 4)]};
  }), []);
  const tufts = useMemo(() => seededItems(SEED + 22, 240, (rng) => {
    const creek = rng() > 0.82;
    const x = creek ? 15.2 + rng() * 7.4 : -10.8 + rng() * 25.4;
    const z = creek ? 1.9 + rng() * 0.5 : -0.48 + rng() * 0.72;
    const y = creek ? -0.88 : 0.02;
    const s = 0.07 + rng() * 0.11;
    return {p: [x, y + s * 0.8, z] as P3, s: [s, s * 1.9, s] as P3, r: [(rng() - 0.5) * 0.5, rng() * 3, (rng() - 0.5) * 0.5] as P3,
      c: ['#3c662c', '#63934a', '#7fae56', '#4d7c3a'][Math.floor(rng() * 4)]};
  }), []);
  const flowers = useMemo(() => seededItems(SEED + 23, 90, (rng) => {
    const x = -10.5 + rng() * 24.5, s = 0.045 + rng() * 0.04;
    return {p: [x, 0.13 + rng() * 0.1, -0.32 + rng() * 0.3] as P3, s: [s, s, s] as P3,
      c: ['#e9a13b', '#e8e3f2', '#d96a7a', '#f2d16b'][Math.floor(rng() * 4)]};
  }), []);
  const pickets = useMemo(() => seededItems(SEED + 24, 62, (_rng, i) => ({
    p: [-10.8 + i * 0.44, 0.42, -2.95] as P3, s: [0.09, 0.84, 0.05] as P3, c: '#e6ddc9'})), []);
  const reeds = useMemo(() => seededItems(SEED + 25, 70, (rng) => {
    const x = 15.5 + rng() * 7.2, hgt = 0.55 + rng() * 0.6;
    return {p: [x, -0.92 + hgt / 2, 2.18 + rng() * 0.3] as P3, s: [0.035, hgt, 0.035] as P3,
      r: [(rng() - 0.5) * 0.24, 0, (rng() - 0.5) * 0.24] as P3,
      c: ['#4d7c3a', '#63934a', '#7a8c4a'][Math.floor(rng() * 3)]};
  }), []);
  const creekRocks = useMemo(() => seededItems(SEED + 26, 46, (rng) => {
    const s = 0.12 + rng() * 0.28;
    return {p: [15 + rng() * 7.8, -1.02 + rng() * 0.2, 2.28 + rng() * 0.3] as P3,
      s: [s, s * 0.7, s * 0.8] as P3, r: [rng(), rng() * 3, rng()] as P3,
      c: ['#8d8578', '#a39a89', '#6f7a76'][Math.floor(rng() * 3)]};
  }), []);
  const carX = -13 + fract(t / (DURATION_S / 4) + 0.24) * 34; // same place at t=0 and t=end: loop
  const leafPile = 1;
  const sheenS = ss(30.86, 34.32, t) * (1 - ss(42.5, 44.5, t));
  const fishU = fract(t / 3.71);
  const fishOn = t > 30.86;
  return (
    <group>
      {/* sky, sun, hills, clouds */}
      <mesh position={[5, 7.5, -15]}>
        <planeGeometry args={[95, 42]} />
        <meshBasicMaterial map={tex.sky} fog={false} />
      </mesh>
      <Glow tex={tex.glow} pos={[-8.2, 9.0, -13]} scale={11} color="#ffd9a0" opacity={0.75} />
      <Sph pos={[-8.2, 9.0, -13]} r={1.15} color="#fff3d6" emissive="#ffe3b3" ei={1.8} />
      {[[-13, -12, 15, '#a8c4ae'], [2, -13, 19, '#93b89e'], [18, -12, 16, '#a8c4ae'], [30, -13, 18, '#93b89e']].map(([x, z, r, c], i) => (
        <Sph key={i} pos={[x as number, -2.6, z as number]} r={r as number} color={c as string} scale={[1, 0.34, 0.5]} flat />
      ))}
      {[[-9, 8.6, 1.15], [1.5, 9.6, 1.45], [11, 8.4, 1.0], [19, 9.8, 1.3]].map(([cx, cy, s], i) => {
        const x = -16 + fract((cx + 16) / 42 + t / DURATION_S) * 42;
        return (
          <group key={i} position={[x, cy, -11.5]} scale={[s, s, s]}>
            <Sph pos={[0, 0, 0]} r={1.15} color="#fdf6e9" scale={[1.5, 0.52, 0.7]} opacity={0.94} emissive="#fff2dd" ei={0.5} flat />
            <Sph pos={[-1.05, -0.12, 0]} r={0.8} color="#f4e9d4" scale={[1.3, 0.5, 0.7]} opacity={0.94} emissive="#ffedd2" ei={0.5} flat />
            <Sph pos={[1.1, -0.1, 0]} r={0.85} color="#fdf6e9" scale={[1.3, 0.5, 0.7]} opacity={0.94} emissive="#fff2dd" ei={0.5} flat />
          </group>);
      })}
      {/* earth slab: the cutaway */}
      <mesh position={[2, -2.75, -0.4]} receiveShadow>
        <boxGeometry args={[26, 5.5, 5.2]} />
        <meshLambertMaterial attach="material-0" color="#c9a87c" map={tex.soil} />
        <meshLambertMaterial attach="material-1" color="#c9a87c" map={tex.soil} />
        <meshLambertMaterial attach="material-2" color="#ffffff" map={tex.grass} />
        <meshLambertMaterial attach="material-3" color="#8a7358" />
        <meshLambertMaterial attach="material-4" color="#ffffff" map={tex.soil} />
        <meshLambertMaterial attach="material-5" color="#a98a68" />
      </mesh>
      <mesh position={[19, -3.6, -0.4]}>
        <boxGeometry args={[8.4, 5.4, 5.2]} />
        <meshLambertMaterial attach="material-0" color="#c9a87c" map={tex.soil} />
        <meshLambertMaterial attach="material-1" color="#c9a87c" map={tex.soil} />
        <meshLambertMaterial attach="material-2" color="#c9b489" map={tex.concrete} />
        <meshLambertMaterial attach="material-3" color="#8a7358" />
        <meshLambertMaterial attach="material-4" color="#e8dcc8" map={tex.soil} />
        <meshLambertMaterial attach="material-5" color="#a98a68" />
      </mesh>
      <Inst items={soilRocks}><dodecahedronGeometry args={[1, 0]} /><meshLambertMaterial flatShading /></Inst>
      {/* surface: lawn, sidewalk, road, driveways */}
      <Box pos={[2, 0.025, -1.25]} size={[26, 0.05, 3.5]} map={tex.grass} receive />
      <Box pos={[2, 0.045, 0.55]} size={[26, 0.09, 0.42]} map={tex.concrete} receive />
      <Box pos={[2, 0.04, 1.5]} size={[26, 0.08, 1.48]} map={tex.asphalt} receive />
      <Box pos={[2, -0.1, 2.26]} size={[26, 0.24, 0.12]} color="#8f8a80" map={tex.concrete} />
      {[-5.2, -0.38, 3.6, 7.6].map((x, i) => (
        <Box key={i} pos={[x, 0.055, -0.28]} size={[1.65, 0.07, 1.75]} map={tex.concrete} receive />
      ))}
      {/* gutter stream + puddles */}
      <Box pos={[2, 0.095, 2.02]} size={[26, 0.02, 0.3]} color="#3d9fd0" map={tex.water}
        emissive="#1d6a94" ei={0.5} opacity={0.25 + rain * 0.65} rough={0.15} />
      {[[-3.4, 1.35, 1.15], [1.9, 1.7, 0.85], [5.6, 1.3, 1.3], [-0.5, -0.15, 0.7]].map(([x, z, s], i) => (
        <mesh key={i} position={[x, 0.1, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[s * (0.7 + rain * 0.5), s * 0.42, 1]}>
          <circleGeometry args={[0.62, 22]} />
          <meshLambertMaterial color="#7fc4e0" transparent opacity={0.35 + rain * 0.45} />
        </mesh>
      ))}
      <Inst items={pickets}><boxGeometry args={[1, 1, 1]} /><meshLambertMaterial /></Inst>
      <Box pos={[2.7, 0.62, -2.95]} size={[27, 0.09, 0.05]} color="#e6ddc9" />
      <Box pos={[2.7, 0.24, -2.95]} size={[27, 0.09, 0.05]} color="#e6ddc9" />
      {/* houses */}
      <House tex={tex} x={-6.6} wall="#a8c3cf" roof="#8a93a4" door="#a05240" t={t} flip />
      <House tex={tex} x={-2.2} wall="#f2dfba" roof="#c98a6a" door="#3d7a6e" t={t} hero />
      <House tex={tex} x={2.2} wall="#c9d4b8" roof="#b09a8a" door="#b06a42" t={t} flip />
      <House tex={tex} x={6.6} wall="#e3c4b2" roof="#9a8a7a" door="#54688e" t={t} />
      {/* garages */}
      {[[-4.55, '#a8c3cf'], [4.35, '#c9d4b8']].map(([x, c], i) => (
        <group key={i}>
          <Box pos={[x as number, 0.95, -1.55]} size={[1.7, 1.9, 2.0]} color={c as string} map={tex.siding} cast />
          <mesh position={[x as number, 1.9, -1.55]} geometry={prismGeo(1.95, 0.75, 2.3)} castShadow>
            <meshLambertMaterial color="#b09a8a" map={tex.shingle} flatShading />
          </mesh>
          <Box pos={[x as number, 0.82, -0.52]} size={[1.34, 1.55, 0.07]} color="#e9e4d8" map={tex.concrete} />
        </group>
      ))}
      {/* basketball hoop, flag, mailbox, hydrant, bins, sign */}
      <Cyl pos={[4.35, 2.95, -0.45]} r={[0.04, 0.04, 0.9, 6]} color="#3a4048" rot={[0.5, 0, 0]} />
      <Box pos={[4.35, 3.28, -0.18]} size={[0.85, 0.58, 0.05]} color="#f4f1e8" />
      <Box pos={[4.35, 3.28, -0.15]} size={[0.42, 0.3, 0.03]} color="#c25a3a" />
      <mesh position={[4.35, 3.02, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.21, 0.025, 6, 18]} />
        <meshLambertMaterial color="#c25a3a" />
      </mesh>
      <Cyl pos={[-4.15, 1.6, -0.15]} r={[0.035, 0.045, 3.2, 8]} color="#8d949c" />
      <mesh position={[-3.66, 2.92, -0.15]} rotation={[0, Math.sin(t * 2.4003) * 0.16, Math.sin(t * 3.1063) * 0.05]}>
        <planeGeometry args={[0.98, 0.55]} />
        <meshLambertMaterial map={tex.flag} side={THREE.DoubleSide} />
      </mesh>
      <group position={[-3.7, 0, 0.42]}>
        <Box pos={[0, 0.42, 0]} size={[0.09, 0.84, 0.09]} color="#5d4230" />
        <Box pos={[0, 0.98, 0]} size={[0.52, 0.3, 0.34]} color="#2e4a5a" cast />
        <Cyl pos={[0, 1.13, 0]} r={[0.17, 0.17, 0.52, 10]} color="#2e4a5a" rot={[0, 0, Math.PI / 2]} />
        <Box pos={[0.3, 1.12, 0.14]} size={[0.05, 0.3, 0.05]} color="#c23b2e" />
      </group>
      <group position={[3.55, 0, 0.5]}>
        <Cyl pos={[0, 0.3, 0]} r={[0.16, 0.2, 0.6, 10]} color="#c23b2e" cast />
        <Sph pos={[0, 0.66, 0]} r={0.17} color="#c23b2e" scale={[1, 0.75, 1]} />
        <Cyl pos={[0.2, 0.42, 0]} r={[0.07, 0.07, 0.18, 8]} color="#e8c85a" rot={[0, 0, Math.PI / 2]} />
        <Cyl pos={[-0.2, 0.42, 0]} r={[0.07, 0.07, 0.18, 8]} color="#e8c85a" rot={[0, 0, Math.PI / 2]} />
      </group>
      {[[0.62, '#3a5a8c'], [1.18, '#5a6068']].map(([x, c], i) => (
        <group key={i} position={[x as number, 0, -0.62]}>
          <Box pos={[0, 0.42, 0]} size={[0.48, 0.84, 0.5]} color={c as string} cast />
          <Box pos={[0, 0.88, 0]} size={[0.54, 0.09, 0.56]} color={c as string} />
        </group>
      ))}
      <group position={[-6.95, 0, 0.48]}>
        <Cyl pos={[0, 1.05, 0]} r={[0.04, 0.04, 2.1, 8]} color="#6a7278" />
        <Box pos={[0, 2.05, 0.1]} size={[1.15, 0.34, 0.06]} color="#7fae9a" />
      </group>
      {/* streetlamps + utility poles + wires */}
      {[-7.6, 4.4].map((x, i) => (
        <group key={i} position={[x, 0, 0.52]}>
          <Cyl pos={[0, 1.7, 0]} r={[0.05, 0.07, 3.4, 8]} color="#3a4048" cast />
          <Cyl pos={[0.42, 3.42, 0]} r={[0.04, 0.04, 0.9, 6]} color="#3a4048" rot={[0, 0, Math.PI / 2 - 0.18]} />
          <Sph pos={[0.82, 3.34, 0]} r={0.13} color="#ffe2ae" emissive="#ffc978" ei={2.6} />
          <Glow tex={tex.glow} pos={[0.82, 3.34, 0.18]} scale={1.5} color="#ffb45e" opacity={0.45} />
        </group>
      ))}
      {[-9.6, 12.6].map((x, i) => (
        <group key={i} position={[x, 0, -2.75]}>
          <Cyl pos={[0, 2.6, 0]} r={[0.09, 0.12, 5.2, 8]} color="#5d4a38" cast />
          <Box pos={[0, 4.85, 0]} size={[1.5, 0.1, 0.1]} color="#5d4a38" />
        </group>
      ))}
      <Tube points={[[-9.6, 4.9, -2.75], [1.5, 4.15, -2.75], [12.6, 4.9, -2.75]]} radius={0.022} color="#22282e" seg={32} />
      <Tube points={[[-9.6, 4.62, -2.75], [1.5, 3.95, -2.75], [12.6, 4.62, -2.75]]} radius={0.018} color="#22282e" seg={32} />
      {/* trees, bushes, planting */}
      <Tree x={-8.9} s={1.12} t={t} roots />
      <Tree x={5.05} s={0.84} t={t} hue="#5d8a52" roots />
      <Tree x={8.55} z={-0.5} s={0.78} t={t} hue="#5d8a44" />
      <Tree x={20.9} y={-0.85} z={-1.6} s={1.0} t={t} hue="#6a9a58" />
      <Tree x={17.7} y={-0.85} z={-2.1} s={0.88} t={t} hue="#6a9a58" />
      {[-7.9, -5.4, -3.9, 0.9, 1.5, 3.3, 5.9, 7.8].map((x, i) => (
        <Sph key={i} pos={[x, 0.34, -0.42]} r={0.42 + (i % 3) * 0.09} color={i % 2 ? '#3f6e35' : '#4d7c3a'}
          scale={[1.25, 0.78, 1]} flat cast />
      ))}
      <Inst items={tufts}><coneGeometry args={[1, 1, 5]} /><meshLambertMaterial flatShading /></Inst>
      <Inst items={flowers}><sphereGeometry args={[1, 6, 5]} /><meshLambertMaterial /></Inst>
      {/* driveway story props: oil stain, fertilizer bag, leaf pile */}
      <mesh position={[-0.55, 0.1, 0.28]} rotation={[-Math.PI / 2, 0, 0.4]} scale={[1, 0.6, 1]}>
        <circleGeometry args={[0.42, 20]} />
        <meshLambertMaterial color="#14161c" transparent opacity={0.82} />
      </mesh>
      <group position={[0.98, 0, 0.18]} rotation={[0, -0.3, 0]}>
        <Box pos={[0, 0.3, 0]} size={[0.44, 0.6, 0.2]} color="#2e7a4a" cast />
        <Box pos={[0, 0.36, 0.11]} size={[0.34, 0.3, 0.02]} color="#f4f1e8" />
        <Box pos={[0, 0.42, 0.125]} size={[0.26, 0.09, 0.01]} color="#e9a13b" />
      </group>
      <group position={[0.72, 0.06, 1.98]} scale={[leafPile, leafPile, leafPile]}>
        <Sph pos={[0, 0.1, 0]} r={0.42} color="#c96a24" scale={[1.3, 0.42, 0.9]} flat />
        <Sph pos={[-0.3, 0.08, 0.14]} r={0.3} color="#a8521e" scale={[1.2, 0.4, 0.9]} flat />
        <Sph pos={[0.32, 0.09, -0.1]} r={0.32} color="#d98a3a" scale={[1.2, 0.4, 0.9]} flat />
      </group>
      {/* fake contact shadows (no shadow map: measured +15% frame cost) */}
      {[[-6.6, -0.55, 2.1], [-2.2, -0.55, 2.1], [2.2, -0.55, 2.1], [6.6, -0.55, 2.1],
        [-8.9, -0.25, 1.5], [5.05, -0.25, 1.25], [9.55, -0.7, 1.5], [11.55, -0.5, 1.6]].map(([x, z, r], i) => (
        <mesh key={`cs${i}`} position={[x, 0.065, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[r, r * 0.34, 1]}>
          <circleGeometry args={[1, 24]} />
          <meshBasicMaterial color="#14231a" transparent opacity={0.3} depthWrite={false} />
        </mesh>
      ))}
      {/* cars */}
      <Car x={carX} color="#b03a30" t={t} />
      <Car x={3.6} z={-0.28} color="#2e6e8e" t={t} parked />
      {/* curb inlets */}
      {[-6, -0.4, 3.8].map((x, i) => (
        <group key={i} position={[x, -0.34, 2.28]}>
          <Box pos={[0, 0, 0]} size={[1.15, 0.56, 0.1]} color="#14181c" />
          {[-0.42, -0.21, 0, 0.21, 0.42].map((dx, j) => (
            <Box key={j} pos={[dx, 0, 0.06]} size={[0.09, 0.48, 0.05]} color="#6a7278" rough={0.4} />
          ))}
          <Box pos={[0, 0.31, 0.05]} size={[1.2, 0.08, 0.08]} color="#8d949c" rough={0.4} />
        </group>
      ))}
      {/* pipes: dark trench halo, translucent wall, glowing core, joint rings */}
      <Tube points={STORM_PTS.map(([x, y, z]) => [x, y, z - 0.42] as P3)} radius={0.7} color="#8a7358" opacity={0.45} seg={72} rough={1} />
      <Tube points={STORM_PTS} radius={0.5} color="#35c4ee" opacity={0.38} emissive="#0e8fc4" ei={0.8} seg={72} rough={0.25} />
      <Tube points={STORM_PTS} radius={0.29} color="#4fd2f7" emissive="#12a8dd" ei={1.6} seg={72} rough={0.2} />
      <Tube points={SEWER_PTS.map(([x, y, z]) => [x, y, z - 0.36] as P3)} radius={0.56} color="#8a7358" opacity={0.42} seg={72} rough={1} />
      <Tube points={SEWER_PTS} radius={0.37} color="#d3a276" emissive="#a97a4e" ei={0.6} seg={72} rough={0.45} />
      <Tube points={SEWER_PTS} radius={0.18} color="#dda06e" emissive="#c98a5e" ei={0.85} seg={72} rough={0.4} />
      {[0.16, 0.32, 0.48, 0.64, 0.8].map((u, i) => {
        const p = stormCurve.getPointAt(u);
        return (
          <mesh key={`sr${i}`} position={[p.x, p.y, p.z]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.52, 0.06, 7, 20]} />
            <meshLambertMaterial color="#7d8a90" />
          </mesh>);
      })}
      {[0.2, 0.42, 0.64, 0.84].map((u, i) => {
        const p = sewerCurve.getPointAt(u);
        return (
          <mesh key={`or${i}`} position={[p.x, p.y, p.z]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.39, 0.055, 7, 18]} />
            <meshLambertMaterial color="#8a6a4a" />
          </mesh>);
      })}
      {/* laterals from the other houses / inlets */}
      {[-6.6, 2.2, 6.6].map((x, i) => (
        <Tube key={`sl${i}`} points={[[x, -0.5, 2.28], [x, -1.9, 2.3], [x + 0.15, -3.02, 2.33]]}
          radius={0.14} color="#d3a276" emissive="#a97a4e" ei={0.45} seg={20} />
      ))}
      {[-6, 3.8].map((x, i) => (
        <Tube key={`dl${i}`} points={[[x, -0.55, 2.3], [x, -1.35, 2.34], [x + 0.1, -1.8, 2.38]]}
          radius={0.17} color="#35c4ee" emissive="#0e8fc4" ei={0.7} seg={20} />
      ))}
      <Flow curve={stormCurve} n={240} t={t} speed={2 / DURATION_S} color="#bfeaff" size={0.17} tex={tex.glow} opacity={0.85} spread={0.24} />
      <Flow curve={sewerCurve} n={150} t={t} speed={1 / DURATION_S} color="#ffcf96" size={0.15} tex={tex.glow} opacity={0.8} spread={0.17} />
      {/* labels: DOM safe-margin chips (overlay), never 3D sprites */}
      {/* treatment plant */}
      <group position={[9.55, 0, -1.85]}>
        <Box pos={[0, 0.95, 0]} size={[1.9, 1.9, 1.9]} color="#e0cdb2" map={tex.brick} cast />
        <Box pos={[0, 2.0, 0]} size={[2.1, 0.22, 2.1]} color="#5a5148" cast />
        <Window pos={[-0.45, 1.15, 0.98]} w={0.5} h={0.62} lit={0.9} />
        <Window pos={[0.45, 1.15, 0.98]} w={0.5} h={0.62} lit={0.9} />
        <Cyl pos={[0.65, 2.55, -0.4]} r={[0.14, 0.17, 0.95, 10]} color="#8d949c" cast />
      </group>
      <group position={[11.55, 0, -1.35]}>
        <Cyl pos={[0, 0.45, 0]} r={[1.3, 1.38, 0.9, 22]} color="#a9a49a" map={tex.concrete} cast />
        <Cyl pos={[0, 0.92, 0]} r={[1.16, 1.16, 0.06, 22]} color="#2e8a7a" rough={0.15} emissive="#1e5a52" ei={0.35} />
        <group position={[0, 1.06, 0]} rotation={[0, t * (4 * Math.PI / DURATION_S), 0]}>
          <Box pos={[0, 0, 0]} size={[2.45, 0.09, 0.2]} color="#6a7278" rough={0.4} />
          <Box pos={[0, -0.12, 0]} size={[0.16, 0.22, 0.16]} color="#6a7278" />
        </group>
        <Cyl pos={[0, 0.62, 0]} r={[0.2, 0.24, 1.25, 12]} color="#8d949c" />
      </group>
      {/* creek */}
      <mesh position={[16.1, -0.32, 0.4]} receiveShadow>
        <boxGeometry args={[2.4, 0.65, 4.6]} />
        <meshLambertMaterial attach="material-0" color="#8a6136" map={tex.soil} />
        <meshLambertMaterial attach="material-1" color="#8a6136" map={tex.soil} />
        <meshLambertMaterial attach="material-2" map={tex.grass} />
        <meshLambertMaterial attach="material-3" color="#a98a68" />
        <meshLambertMaterial attach="material-4" color="#a87a4a" map={tex.soil} />
        <meshLambertMaterial attach="material-5" color="#a98a68" />
      </mesh>
      <Box pos={[18.9, -1.04, 0.7]} size={[8.6, 0.18, 3.6]} color="#6a8a72" />
      <mesh position={[18.9, -0.92, 1.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8.6, 4.1]} />
        <meshLambertMaterial map={tex.water} color="#bfe4f2"
          emissive="#0e8fc4" emissiveIntensity={0.32} />
      </mesh>
      {/* outfall waterfall */}
      <Box pos={[15.42, -1.0, 1.9]} size={[0.34, 0.5, 0.5]} color="#7fe0fa" map={tex.water}
        emissive="#12a8dd" ei={0.9} opacity={0.8} rough={0.15} />
      <Glow tex={tex.glow} pos={[15.5, -0.95, 2.15]} scale={1.6} color="#4fd2f7" opacity={0.5} />
      <Inst items={reeds}><cylinderGeometry args={[1, 1.4, 1, 5]} /><meshLambertMaterial flatShading /></Inst>
      {[16.3, 18.1, 19.9, 21.6].map((x, i) => (
        <group key={i} position={[x, -0.48, 2.32]}>
          <Cyl pos={[0, 0, 0]} r={[0.045, 0.045, 0.85, 6]} color="#4d7c3a" />
          <Cyl pos={[0, 0.5, 0]} r={[0.075, 0.075, 0.34, 8]} color="#6e4a2a" />
        </group>
      ))}
      <Inst items={creekRocks}><dodecahedronGeometry args={[1, 0]} /><meshLambertMaterial flatShading /></Inst>
      {[[17.3, 0.1], [19.6, 1.25], [21.2, -0.15]].map(([x, z], i) => (
        <mesh key={i} position={[x, -0.88, z]} rotation={[-Math.PI / 2, 0, i * 1.3]} scale={[1, 0.78, 1]}>
          <circleGeometry args={[0.34, 14]} />
          <meshLambertMaterial color="#4d8a4a" />
        </mesh>
      ))}
      {/* oil sheen spreading on the creek */}
      {sheenS > 0.01 && (
        <mesh position={[17.15, -0.86, 1.55]} rotation={[-Math.PI / 2, 0, 0.3]}
          scale={[0.4 + sheenS * 2.1, 0.3 + sheenS * 1.25, 1]}>
          <circleGeometry args={[0.72, 26]} />
          <meshBasicMaterial map={tex.sheen} transparent opacity={sheenS * 0.85} depthWrite={false} />
        </mesh>
      )}
      {/* duck + fish */}
      <group position={[18.6 + Math.sin(t * 0.2824 ) * 0.7, -0.8 + Math.sin(t * 2.2591) * 0.035, 1.3]} rotation={[0, Math.cos(t * 0.2824) * 0.7, 0]}>
        <Sph pos={[0, 0, 0]} r={0.3} color="#f4f1e8" scale={[1.25, 0.82, 0.9]} cast />
        <Sph pos={[0.34, 0.28, 0]} r={0.18} color="#f4f1e8" />
        <mesh position={[0.55, 0.26, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.09, 0.26, 8]} />
          <meshLambertMaterial color="#e9a13b" />
        </mesh>
        <Sph pos={[-0.36, 0.14, 0]} r={0.16} color="#e6ddc9" scale={[1.1, 0.6, 0.7]} />
      </group>
      {fishOn && (
        <group position={[17.9 + fishU * 1.1, -0.92 + Math.sin(fishU * Math.PI) * 0.85, 1.15]}
          rotation={[0, 0, lerp(0.85, -0.85, fishU)]}>
          <Sph pos={[0, 0, 0]} r={0.21} color="#e8933c" scale={[1.5, 0.72, 0.42]} flat />
          <mesh position={[-0.36, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.16, 0.3, 6]} />
            <meshLambertMaterial color="#c96a24" flatShading />
          </mesh>
        </group>
      )}
      {/* no humans (v1 stiff); dog by the drain, tail wag = readable action */}
      <group position={[2.2, 0.08, 1.22]} rotation={[0, 0.45, 0]}>
        <Sph pos={[0, 0.34, 0]} r={0.3} color="#d9b47e" scale={[1.35, 0.85, 0.8]} cast />
        <Sph pos={[-0.42, 0.52, 0]} r={0.21} color="#d9b47e" />
        <Sph pos={[-0.5, 0.66, 0.13]} r={0.1} color="#a87f4e" scale={[0.7, 1.15, 0.45]} />
        <Sph pos={[-0.5, 0.66, -0.13]} r={0.1} color="#a87f4e" scale={[0.7, 1.15, 0.45]} />
        <Cyl pos={[0.44, 0.52, 0]} r={[0.04, 0.055, 0.42, 7]} color="#d9b47e" rot={[0, 0, -0.8 + Math.sin(t * 7.0598) * 0.35]} />
        {[[-0.26, 0.14], [0.26, 0.14], [-0.26, -0.14], [0.26, -0.14]].map(([lx, lz], i) => (
          <Cyl key={i} pos={[lx, 0.13, lz]} r={[0.055, 0.05, 0.3, 7]} color="#c9a06a" />
        ))}
      </group>
      {/* hero drop + what rides along */}
      <HeroDrop t={t} tex={tex} />
      <Follower t={t} start={[0.72, 0.24, 1.98]} joinT={15.42} lag={0.028} floatPos={[16.7, -0.82, 1.85]}>
        <Leaf color="#c96a24" />
      </Follower>
      <Follower t={t} start={[0.3, 0.2, 1.9]} joinT={16.22} lag={0.045} floatPos={[17.4, -0.82, 1.2]} spin={-0.8}>
        <Leaf color="#7a9a3a" />
      </Follower>
      <Follower t={t} start={[-0.55, 0.16, 0.3]} joinT={17.02} lag={0.062} floatPos={[17.15, -0.84, 1.55]} spin={0.5}>
        <Sph pos={[0, 0, 0]} r={0.19} color="#14161c" scale={[1.25, 0.55, 1]} rough={0.12} emissive="#2a2a4a" ei={0.5} />
      </Follower>
      <Follower t={t} start={[0.98, 0.14, 0.42]} joinT={18.23} lag={0.08} floatPos={[18.1, -0.86, 1.7]} spin={1.4}>
        <group>
          {[[0, 0, 0], [0.14, 0.05, 0.06], [-0.12, 0.04, -0.05], [0.05, -0.06, 0.1]].map((p, i) => (
            <Sph key={i} pos={p as P3} r={0.065} color="#f4f1e8" rough={0.6} />
          ))}
        </group>
      </Follower>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const u = fract(t * (2 / DURATION_S) + i / 6);
        const p = stormCurve.getPointAt(0.06 + u * 0.88);
        return (
          <mesh key={`chev${i}`} position={[p.x, p.y, p.z + 0.58]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.17, 0.42, 4]} />
            <meshBasicMaterial color="#eafaff" transparent opacity={0.85} depthWrite={false} />
          </mesh>);
      })}
      <Rain t={t} tex={tex.streak} />
    </group>
  );
};

// ---------- camera + lighting phases (look bible: A indah -> B mencekam -> C fajar -> A) ----------
const CAM_KEYS: {t: number; pos: P3; tgt: P3; fov: number}[] = [
  {t: 0, pos: [-2.2, 2.6, 16.5], tgt: [0.2, 1.15, 0], fov: 44},
  {t: 0.7, pos: [-2.35, 2.65, 14.9], tgt: [-0.1, 1.25, 0], fov: 44},
  {t: 3.75, pos: [-2.6, 2.7, 14.5], tgt: [-0.6, 1.3, 0], fov: 44},
  {t: 6.47, pos: [-3.6, 3.0, 10.8], tgt: [-1.7, 2.0, -0.3], fov: 43},
  {t: 10.03, pos: [-1.4, 1.7, 11.5], tgt: [-0.7, 0.8, 0.4], fov: 44},
  {t: 15.52, pos: [0.4, 0.1, 12.8], tgt: [2.0, -0.85, 0.8], fov: 44},
  {t: 20.17, pos: [4.8, -0.3, 12.2], tgt: [6.6, -1.0, 0.8], fov: 44},
  {t: 25.55, pos: [7.6, 1.6, 14.8], tgt: [9.2, -0.1, 0.5], fov: 44},
  {t: 30.86, pos: [13.2, 2.8, 15.0], tgt: [16.8, -0.6, 0.7], fov: 44},
  {t: 33.62, pos: [13.5, 3.0, 15.3], tgt: [16.8, -0.55, 0.7], fov: 44},
  {t: 38.87, pos: [6.5, 2.8, 17.5], tgt: [6.0, 0.8, 0], fov: 45},
  {t: 39.87, pos: [1.5, 2.7, 16.8], tgt: [1.2, 1.05, 0], fov: 44},
  {t: 44.5, pos: [-2.2, 2.6, 16.5], tgt: [0.2, 1.15, 0], fov: 44},
];
const camPosCurve = new THREE.CatmullRomCurve3(CAM_KEYS.map((k) => V(...k.pos)), false, 'catmullrom', 0.32);
const camTgtCurve = new THREE.CatmullRomCurve3(CAM_KEYS.map((k) => V(...k.tgt)), false, 'catmullrom', 0.32);
const sampleCam = (t: number) => {
  if (t <= 0.001) return {pos: V(...CAM_KEYS[0].pos), tgt: V(...CAM_KEYS[0].tgt), fov: CAM_KEYS[0].fov};
  let i = 0;
  while (i < CAM_KEYS.length - 2 && t > CAM_KEYS[i + 1].t) i++;
  const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
  const u = clamp01((t - a.t) / (b.t - a.t));
  const g = (i + u) / (CAM_KEYS.length - 1);
  return {pos: camPosCurve.getPoint(g), tgt: camTgtCurve.getPoint(g), fov: lerp(a.fov, b.fov, ss(0, 1, u))};
};
type Phase = {t: number; key: string; keyI: number; keyPos: P3; hemiI: number; fog: string; expo: number};
const PHASES: Phase[] = [
  {t: 0, key: '#ffe2b8', keyI: 2.7, keyPos: [-14, 16, 12], hemiI: 0.95, fog: '#f2ddc0', expo: 1.1},
  {t: 10.03, key: '#ffe6c4', keyI: 2.6, keyPos: [-13, 15, 12], hemiI: 0.9, fog: '#ecdcc4', expo: 1.08},
  {t: 22.87, key: '#ffe9cc', keyI: 2.35, keyPos: [-10, 13, 13], hemiI: 0.78, fog: '#dfe4cc', expo: 1.03},
  {t: 30.86, key: '#ffd9a0', keyI: 3.0, keyPos: [-19, 8, 10], hemiI: 0.98, fog: '#f6d9ae', expo: 1.14},
  {t: 38.87, key: '#ffe2b8', keyI: 2.7, keyPos: [-14, 16, 12], hemiI: 0.95, fog: '#f2ddc0', expo: 1.1},
  {t: 44.5, key: '#ffe2b8', keyI: 2.7, keyPos: [-14, 16, 12], hemiI: 0.95, fog: '#f2ddc0', expo: 1.1},
];
const phaseAt = (t: number) => {
  let i = 0;
  while (i < PHASES.length - 2 && t > PHASES[i + 1].t) i++;
  const a = PHASES[i], b = PHASES[i + 1], u = ss(a.t, b.t, t);
  return {
    key: new THREE.Color(a.key).lerp(new THREE.Color(b.key), u),
    keyI: lerp(a.keyI, b.keyI, u),
    keyPos: [lerp(a.keyPos[0], b.keyPos[0], u), lerp(a.keyPos[1], b.keyPos[1], u), lerp(a.keyPos[2], b.keyPos[2], u)] as P3,
    hemiI: lerp(a.hemiI, b.hemiI, u),
    fog: new THREE.Color(a.fog).lerp(new THREE.Color(b.fog), u),
    expo: lerp(a.expo, b.expo, u),
  };
};
const Rig: React.FC<{t: number}> = ({t}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const c = sampleCam(t), ph = phaseAt(t);
  camera.position.copy(c.pos);
  camera.lookAt(c.tgt);
  if (Math.abs(camera.fov - c.fov) > 0.01) { camera.fov = c.fov; camera.updateProjectionMatrix(); }
  gl.toneMappingExposure = ph.expo;
  if (scene.fog) { (scene.fog as THREE.Fog).color.copy(ph.fog); }
  scene.background = ph.fog;
  return null;
};
// NOTE (measured 2026-12-20): EffectComposer+UnrealBloomPass(half-res)+grade cost ~35% of
// frame time on SwiftShader and grain inflated encode size 5x. Glow is faked with additive
// sprites + emissive; vignette is baked into caption/hook plates. See invisible-river/REPORT.md.
const Scene: React.FC<{t: number}> = ({t}) => {
  const tex = useTextures();
  const ph = phaseAt(t);
  return (
    <>
      <Rig t={t} />
      <hemisphereLight args={['#bcd9ff', '#4a5a3a', ph.hemiI]} />
      <directionalLight position={ph.keyPos} intensity={ph.keyI} color={ph.key} castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-22} shadow-camera-right={22}
        shadow-camera-top={16} shadow-camera-bottom={-12} shadow-camera-near={1} shadow-camera-far={70}
        shadow-bias={-0.0006} />
      {/* perf: 2-light rig (hemi + key) only; glow is faked with additive sprites */}
      <World t={t} tex={tex} />
    </>
  );
};

// ---------- captions + living infographic overlay (DOM, safe margins) ----------
// Beats from audio/timing.json (Kokoro am_michael). Labels live here, never as
// 3D sprites: left/top safe zone, subtitle capsule pinned low, no overlap.
const BEATS: {start: number; end: number; text: string}[] = [{"start": 0.25, "end": 3.588, "text": "There's a river under your street, and it's not the sewer."}, {"start": 3.748, "end": 5.312, "text": "Follow one raindrop."}, {"start": 5.472, "end": 7.123, "text": "Your house has two exits."}, {"start": 7.283, "end": 9.87, "text": "Toilet and sink water goes to treatment."}, {"start": 10.03, "end": 14.56, "text": "But rain on your driveway? Different pipe. No filter. No treatment."}, {"start": 14.72, "end": 17.466, "text": "Leaves, oil, and fertilizer ride along."}, {"start": 17.626, "end": 22.706, "text": "In most towns with separate pipes, it runs straight to a creek, river, or lake."}, {"start": 22.866, "end": 28.23, "text": "Some older cities combine both pipes. About forty million people live there."}, {"start": 28.39, "end": 30.697, "text": "So your curb drain isn't a trash can."}, {"start": 30.857, "end": 33.864, "text": "It's the front door \u2014 of the water your kids play in."}, {"start": 34.324, "end": 38.709, "text": "Only rain down the drain, because that drain is already a river."}, {"start": 38.869, "end": 42.056, "text": "Does your street flood when it rains? Tell me your city."}];
type Chunk = {start: number; end: number; text: string};
const CHUNKS: Chunk[] = (() => {
  // clause-first balanced chunking: never end a chunk on your/the/a/of
  const out: Chunk[] = [];
  for (const beat of BEATS) {
    const raw = beat.text.match(/[^,.;?!—]+[,.;?!—]?/g)!.map((c) => c.trim()).filter(Boolean);
    const clauses: string[] = [];
    for (const c of raw) {  // merge 1-2 word list fragments into next clause
      if (clauses.length && clauses[clauses.length - 1].split(' ').length < 3) {
        clauses[clauses.length - 1] += ' ' + c;
      } else clauses.push(c);
    }
    const groups: string[][] = [];
    for (const clause of clauses) {
      const words = clause.split(' ');
      const n = Math.max(1, Math.ceil(words.length / 3));
      let at = 0;
      for (let k = 0; k < n; k++) {
        const size = Math.floor(words.length / n) + (k < words.length % n ? 1 : 0);
        groups.push(words.slice(at, at + size)); at += size;
      }
    }
    // fixups: no chunk ends on a function word; merge tiny/fast chunks
    const FUNC = new Set(['a','an','the','at','on','in','of','to','your','that','with','and','or','is','are','its','it','this','down','up','for','from','by','as']);
    for (let i = 0; i < groups.length; i++) {
      groups[i] = groups[i].filter((w) => w !== '—');
      if (groups[i].length === 0) { groups.splice(i, 1); i--; }
    }
    for (let i = 0; i < groups.length - 1; i++) {
      const last = groups[i][groups[i].length - 1].toLowerCase().replace(/[^a-z']/g, '');
      if (FUNC.has(last) && groups[i].length > 2 && groups[i + 1].length < 5) {
        groups[i + 1].unshift(groups[i].pop()!);
      }
    }
    for (let i = groups.length - 1; i > 0; i--) {
      const last = groups[i][groups[i].length - 1].toLowerCase().replace(/[^a-z']/g, '');
      if ((groups[i].length <= 2 && groups[i - 1].length + groups[i].length <= 4)
          || (FUNC.has(last) && groups[i - 1].length + groups[i].length <= 5)) {
        groups[i - 1] = groups[i - 1].concat(groups[i]); groups.splice(i, 1);
      }
    }
    for (let i = groups.length - 1; i >= 0; i--) {
      if (groups[i].join(' ').length > 25 && groups[i].length >= 4) {
        const half = Math.ceil(groups[i].length / 2);
        groups.splice(i, 1, groups[i].slice(0, half), groups[i].slice(half));
      }
    }
    const weights = groups.map((g) => g.join(' ').length + 7);
    const total = weights.reduce((a, b) => a + b, 0);
    let acc = beat.start;
    groups.forEach((g, i) => {
      const dur = (beat.end - beat.start) * (weights[i] / total);
      out.push({start: acc, end: acc + dur, text: g.join(' ')});
      acc += dur;
    });
  }
  if (out.length) out[out.length - 1].end += 0.6; // CTA caption hold
  return out;
})();
const ACCENT = '#2fd2f7'; // the ONE accent colour of v2
const KEYWORDS = new Set(['river', 'drain', 'creek', 'sewer', 'treatment', 'raindrop',
  'rain', 'pipe', 'pipes', 'filter', 'forty', 'million', 'separate', 'combine']);
const FONT = '"Noto Sans", Arial, sans-serif';
const Caption: React.FC<{t: number}> = ({t}) => {
  if (t < 2.5) return null; // hook text alone first: never doubled
  const chunk = CHUNKS.find((c) => t >= c.start && t < c.end + 0.12);
  if (!chunk) return null;
  const pop = ss(chunk.start, chunk.start + 0.16, t);
  const words = chunk.text.split(' ');
  return (
    <div style={{position: 'absolute', top: 1146, left: 0, right: 0, display: 'flex',
      justifyContent: 'center', pointerEvents: 'none'}}>
      <div style={{
        maxWidth: 720, padding: '14px 36px 17px', borderRadius: 999,
        background: 'rgba(9,34,46,0.82)', border: `2px solid ${ACCENT}55`,
        boxShadow: '0 10px 34px rgba(10,40,55,0.35)', textAlign: 'center',
        fontFamily: FONT, fontWeight: 800, fontSize: 56, lineHeight: 1.16,
        color: '#fffaf0', letterSpacing: 0.2,
        opacity: pop, transform: `translateY(${(1 - pop) * 14}px) scale(${0.97 + pop * 0.03})`,
      }}>
        {words.map((w, i) => {
          const clean = w.toLowerCase().replace(/[^a-z]/g, '');
          return <span key={i} style={{color: KEYWORDS.has(clean) ? ACCENT : '#fffaf0'}}>
            {w}{i < words.length - 1 ? ' ' : ''}</span>;
        })}
      </div>
    </div>
  );
};
const BigText: React.FC<{t: number; a: number; b: number; c: number; d: number;
  lines: [string, string]; accent: string; compact?: boolean}> =
  ({t, a, b, c, d, lines, accent, compact = false}) => {
  const o = fadeIO(t, a, b, c, d);
  if (o <= 0.01) return null;
  return (
    <div style={{position: 'absolute', top: compact ? 360 : 342, left: 0, right: 0, display: 'flex',
      justifyContent: 'center', pointerEvents: 'none'}}>
      <div style={{
        padding: compact ? '16px 36px 19px' : '24px 46px 28px', borderRadius: 32, textAlign: 'center',
        background: 'rgba(9,34,46,0.62)', border: '2px solid rgba(255,250,240,0.35)',
        boxShadow: '0 12px 38px rgba(10,40,55,0.35)',
        fontFamily: FONT, fontWeight: 900, fontSize: compact ? 56 : 104, lineHeight: 1.07,
        color: '#fffaf0', letterSpacing: 0.5, opacity: o,
        transform: `translateY(${(1 - o) * -16}px)`,
        textShadow: '0 4px 22px rgba(10,40,55,0.5)',
      }}>
        {(compact ? lines.join(' ') : lines[0]).split(' ').map((w, i) => (
          <span key={i} style={{color: w.toUpperCase() === accent ? ACCENT : '#fffaf0'}}>{w} </span>
        ))}
        {!compact && <><br />{lines[1]}</>}
      </div>
    </div>
  );
};
// info chip: safe-margin left column, counting numbers, drawn accent bar
const Chip: React.FC<{t: number; a: number; b: number; c: number; d: number; top: number;
  children: React.ReactNode}> = ({t, a, b, c, d, top, children}) => {
  const o = fadeIO(t, a, b, c, d);
  if (o <= 0.01) return null;
  return (
    <div style={{position: 'absolute', left: 80, top, opacity: o,
      transform: `translateX(${(1 - o) * -26}px)`, pointerEvents: 'none',
      padding: '16px 26px 18px 22px', borderRadius: 22, maxWidth: 620,
      background: 'rgba(255,250,240,0.92)', borderLeft: `10px solid ${ACCENT}`,
      boxShadow: '0 10px 30px rgba(10,40,55,0.28)',
      fontFamily: FONT, color: '#17384a'}}>
      {children}
    </div>
  );
};
const BigNum: React.FC<{children: React.ReactNode}> = ({children}) => (
  <span style={{fontSize: 76, fontWeight: 900, color: '#0e8fc4', lineHeight: 1}}>{children}</span>
);
const ChipLabel: React.FC<{children: React.ReactNode}> = ({children}) => (
  <span style={{fontSize: 37, fontWeight: 800, letterSpacing: 1.2}}>{children}</span>
);
const countTo = (t: number, a: number, b: number, target: number) =>
  Math.round(target * ss(a, b, t));
// depth ruler: dot travels surface -> storm pipe -> sewer -> creek -> surface
const DEPTH_KEYS: [number, number][] = [[0, 0], [10.03, 0], [14.72, -4], [17.47, -6], [25.55, -10], [30.86, -3], [34.32, 0], [44.5, 0]];
const depthAt = (t: number) => {
  for (let i = 0; i < DEPTH_KEYS.length - 1; i++) {
    const [t0, d0] = DEPTH_KEYS[i], [t1, d1] = DEPTH_KEYS[i + 1];
    if (t <= t1) return lerp(d0, d1, ss(t0, t1, t));
  }
  return 0;
};
const DepthRuler: React.FC<{t: number}> = ({t}) => {
  const o = fadeIO(t, 10.03, 10.03 + 0.6, 30.86, 30.86 + 0.8);
  if (o <= 0.01) return null;
  const depth = depthAt(t); // 0..-10 ft
  const H = 410;
  return (
    <div style={{position: 'absolute', right: 190, top: 620, width: 96, height: H + 70,
      opacity: o, pointerEvents: 'none', fontFamily: FONT}}>
      <div style={{fontSize: 27, fontWeight: 900, letterSpacing: 2.5, color: '#17384a',
        textAlign: 'center', textShadow: '0 1px 8px rgba(255,250,240,0.9)'}}>DEPTH</div>
      <div style={{position: 'absolute', left: 46, top: 44, width: 5, height: H,
        background: 'rgba(23,56,74,0.45)', borderRadius: 3}} />
      {[0, -3, -6, -10].map((d) => (
        <div key={d} style={{position: 'absolute', left: 0, top: 44 + (-d / 10) * H - 15,
          width: 40, textAlign: 'right', fontSize: 27, fontWeight: 800, color: '#17384a',
          textShadow: '0 1px 8px rgba(255,250,240,0.9)'}}>{d === 0 ? '0' : d}ft</div>
      ))}
      <div style={{position: 'absolute', left: 34, top: 44 + (-depth / 10) * H - 15,
        width: 30, height: 30, borderRadius: 999, background: ACCENT,
        border: '4px solid #fffaf0', boxShadow: '0 4px 14px rgba(10,40,55,0.4)'}} />
    </div>
  );
};
// route line drawn as the drop travels: HOUSE -> DRAIN -> PIPE -> CREEK
const RouteLine: React.FC<{t: number}> = ({t}) => {
  const o = fadeIO(t, 3.75, 3.75 + 0.6, 32.06, 32.06 + 0.8);
  if (o <= 0.01) return null;
  const p = ss(3.75, 32.06 - 1.2, t);
  const stops = ['HOUSE', 'DRAIN', 'PIPE', 'CREEK'];
  return (
    <div style={{position: 'absolute', left: 150, right: 250, top: 1046, opacity: o,
      pointerEvents: 'none', fontFamily: FONT}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 13, height: 7,
        background: 'rgba(255,250,240,0.55)', borderRadius: 4}} />
      <div style={{position: 'absolute', left: 0, top: 13, height: 7, width: `${p * 100}%`,
        background: ACCENT, borderRadius: 4, boxShadow: '0 2px 12px rgba(18,168,221,0.6)'}} />
      {stops.map((s, i) => {
        const at = i / (stops.length - 1);
        const on = p >= at - 0.02;
        return (
          <div key={s} style={{position: 'absolute', left: `${at * 100}%`, top: 0,
            transform: 'translateX(-50%)', textAlign: 'center'}}>
            <div style={{width: 32, height: 32, margin: '0 auto', borderRadius: 999,
              background: on ? ACCENT : 'rgba(255,250,240,0.85)',
              border: '4px solid #17384a', boxSizing: 'border-box'}} />
            <div style={{marginTop: 8, fontSize: 29, fontWeight: 900, letterSpacing: 1.6,
              color: '#17384a', textShadow: '0 1px 8px rgba(255,250,240,0.95)'}}>{s}</div>
          </div>);
      })}
    </div>
  );
};
const Overlay: React.FC<{t: number}> = ({t}) => (
  <>
    <div style={{
      position: 'absolute', top: 300, left: 80, padding: '10px 20px', borderRadius: 999,
      background: 'rgba(9,34,46,0.55)', color: '#fffaf0',
      fontFamily: FONT, fontWeight: 800, fontSize: 31, letterSpacing: 4,
    }}>UNDER AMERICA</div>
    <BigText t={t} a={-0.5} b={0} c={2.0} d={2.5}
      lines={['A RIVER', 'UNDERFOOT']} accent="RIVER" compact />
    <BigText t={t} a={34.32} b={34.32 + 0.45} c={40.07} d={40.07 + 0.8}
      lines={['ONLY RAIN', 'down the drain']} accent="RAIN" />
    <Chip t={t} top={580} a={5.47} b={5.47 + 0.4} c={9.87} d={9.87 + 0.5}>
      <BigNum>{countTo(t, 5.47, 5.47 + 0.9, 2)}</BigNum>{' '}
      <ChipLabel>EXITS<br />ONE HOUSE</ChipLabel>
    </Chip>
    <Chip t={t} top={580} a={12.52} b={12.52 + 0.4} c={14.82} d={14.82 + 0.5}>
      <BigNum>{0}</BigNum>{' '}
      <ChipLabel>FILTERS · {0} TREATMENT<br />ON THE RAIN PIPE</ChipLabel>
    </Chip>
    <Chip t={t} top={580} a={15.52} b={15.52 + 0.5} c={16.93} d={16.93 + 0.6}>
      <ChipLabel><span style={{color: '#0e8fc4'}}>━ STORM → CREEK</span><br />
      <span style={{color: '#9a5f36'}}>━ SEWER → TREATMENT</span></ChipLabel>
    </Chip>
    <Chip t={t} top={580} a={17.63} b={17.63 + 0.5} c={22.27} d={22.27 + 0.6}>
      <ChipLabel>SEPARATE PIPES<br />STORMWATER → WATERWAY</ChipLabel>
      <div style={{fontSize: 28, fontWeight: 700, color: '#5a7a8a', marginTop: 6}}>Source: U.S. EPA</div>
    </Chip>
    <Chip t={t} top={580} a={23.27} b={23.27 + 0.5} c={30.7} d={30.7 + 0.6}>
      <BigNum>{countTo(t, 23.27, 23.27 + 1.6, 40)}M</BigNum>{' '}
      <ChipLabel>PEOPLE · {countTo(t, 23.27, 23.27 + 1.6, 772)}<br />
      COMBINED-SEWER TOWNS</ChipLabel>
      <div style={{fontSize: 28, fontWeight: 700, color: '#5a7a8a', marginTop: 6}}>Source: U.S. EPA</div>
    </Chip>
    <DepthRuler t={t} />
    <RouteLine t={t} />
    <Caption t={t} />
  </>
);
const Layer: React.FC<{t: number; opacity?: number}> = ({t, opacity = 1}) => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{opacity}}>
      <ThreeCanvas width={width} height={height}
        gl={{antialias: false, powerPreference: 'high-performance'}}
        camera={{fov: 44, near: 0.1, far: 140, position: [-2.2, 2.6, 16.5]}}
        onCreated={({gl, scene}) => {
          gl.toneMapping = THREE.NeutralToneMapping; // research §7.4: pastel/aksen hue terjaga
          gl.toneMappingExposure = 1.1;
          gl.shadowMap.enabled = false; // perf: fake contact shadows instead of shadow map
          scene.background = new THREE.Color('#f2ddc0');
          scene.fog = new THREE.Fog('#f2ddc0', 36, 95);
        }}>
        <Scene t={t} />
      </ThreeCanvas>
      <Overlay t={t} />
    </AbsoluteFill>
  );
};
export const InvisibleRiver: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  // periodic loop: final 0.9s crossfades to the scene at t-DURATION (which is
  // frame 0, still moving) — motion never freezes, first/last frames match.
  const loopO = ss(DURATION_S - 0.9, DURATION_S - 0.04, t);
  return (
    <AbsoluteFill style={{backgroundColor: '#cfe9f4'}}>
      <Audio src={staticFile('invisible-river-v2-master.m4a')} />
      <Layer t={t} />
      {loopO > 0.001 && <Layer t={t - DURATION_S} opacity={loopO} />}
    </AbsoluteFill>
  );
};
export {CHUNKS as CAPTION_CHUNKS};
