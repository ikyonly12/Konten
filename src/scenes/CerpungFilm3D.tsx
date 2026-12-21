// CerpungFilm3D — proof-of-world: film, bukan explainer.
// Satu dunia kontinu melengkung S (kurva sumbu), gerbong bervolume,
// viaduk arkade, interior perspektif, kamera sinematik ruang penuh
// (depan/samping/belakang/atas/OTS/reverse). Tanpa label/infografis.
// Deterministik: semua fungsi murni dari frame.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Post} from './CerpungStoryTest';
import {FILM_CAST, makeCharacterTexture, makeHaloTexture, makePoolTexture} from './film3d/characterCard';

export const FILM_FPS = 30;
export const FILM_FRAMES = 720; // video proof film 24 dtk: 12 shot x 60 frame (2 dtk/shot)

/* ---------------- deterministic rng ---------------- */
const mulberry = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: THREE.Vector3, b: THREE.Vector3, t: number) =>
  new THREE.Vector3(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));

/* ---------------- world curve (sumbu S) ---------------- */
export const CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(26, 0, 78),
  new THREE.Vector3(14, 0, 38),
  new THREE.Vector3(-2, 0, 4),
  new THREE.Vector3(-16, 0, -34),
  new THREE.Vector3(-14, 0, -76),
  new THREE.Vector3(2, 0, -118),
  new THREE.Vector3(22, 0, -158),
]);
export const curvePoint = (u: number, lateral = 0, height = 0) => {
  const p = CURVE.getPointAt(clamp01(u));
  const tan = CURVE.getTangentAt(clamp01(u));
  const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
  return p.clone().add(side.multiplyScalar(lateral)).add(new THREE.Vector3(0, height, 0));
};
export const curveYaw = (u: number) => {
  const tan = CURVE.getTangentAt(clamp01(u));
  return Math.atan2(tan.x, tan.z);
};

/* ---------------- procedural textures ---------------- */
const texCache = new Map<string, THREE.CanvasTexture>();
function canvasTex(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, rng: () => number) => void, repeat?: [number, number]) {
  const hit = texCache.get(key); if (hit) return hit;
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d')!, mulberry(key.length * 7919 + w));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  if (repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(...repeat); }
  texCache.set(key, tex); return tex;
}
const snowTex = () => canvasTex('snow-ground', 512, 512, (c, rng) => {
  c.fillStyle = '#8ea3c8'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const v = 150 + rng() * 90;
    c.fillStyle = `rgba(${v * 0.82},${v * 0.9},${v},${0.25 + rng() * 0.5})`;
    c.fillRect(rng() * 512, rng() * 512, 1 + rng() * 3, 1 + rng() * 2);
  }
  for (let i = 0; i < 90; i++) { // drifts shading
    const g = c.createRadialGradient(rng() * 512, rng() * 512, 2, rng() * 512, rng() * 512, 30 + rng() * 70);
    g.addColorStop(0, 'rgba(70,90,140,0.08)'); g.addColorStop(1, 'rgba(70,90,140,0)');
    c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  }
}, [16, 16]);
const stoneTex = () => canvasTex('viaduct-stone', 512, 512, (c, rng) => {
  c.fillStyle = '#4a4a63'; c.fillRect(0, 0, 512, 512);
  const bh = 42;
  for (let y = 0; y < 512; y += bh) {
    const off = (y / bh) % 2 ? 60 : 0;
    for (let x = -60; x < 512; x += 120) {
      const v = 0.82 + rng() * 0.36;
      c.fillStyle = `rgb(${74 * v},${74 * v},${99 * v})`;
      c.fillRect(x + off + 3, y + 3, 114, bh - 6);
      c.fillStyle = 'rgba(210,225,255,0.10)';
      c.fillRect(x + off + 3, y + 3, 114, 5);
    }
  }
  for (let i = 0; i < 1500; i++) {
    c.fillStyle = `rgba(220,232,255,${rng() * 0.35})`;
    c.fillRect(rng() * 512, rng() * 512, 2, 1);
  }
}, [3, 1.4]);
const carSideTex = (base: string, trim: string) => canvasTex(`car-${base}`, 1024, 256, (c, rng) => {
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, base); g.addColorStop(0.55, base); g.addColorStop(1, '#10142a');
  c.fillStyle = g; c.fillRect(0, 0, 1024, 256);
  c.fillStyle = trim; c.fillRect(0, 196, 1024, 10); c.fillRect(0, 26, 1024, 6);
  for (let i = 0; i < 46; i++) { // rivet lines + grime streaks along motion
    c.fillStyle = `rgba(8,10,24,${0.12 + rng() * 0.2})`;
    const x = rng() * 1024; c.fillRect(x, 30, 2, 170 + rng() * 50);
  }
  for (let i = 0; i < 700; i++) {
    c.fillStyle = `rgba(215,230,255,${rng() * 0.28})`;
    c.fillRect(rng() * 1024, rng() * 256, 2 + rng() * 5, 1);
  }
});
const roofTex = () => canvasTex('roof-snow', 512, 256, (c, rng) => {
  c.fillStyle = '#7f97bd'; c.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 64) { c.fillStyle = 'rgba(90,110,160,0.35)'; c.fillRect(x, 0, 3, 256); }
  for (let i = 0; i < 1800; i++) {
    const v = 170 + rng() * 80;
    c.fillStyle = `rgba(${v * 0.85},${v * 0.92},${v},${0.3 + rng() * 0.5})`;
    c.fillRect(rng() * 512, rng() * 256, 2, 1);
  }
  for (let i = 0; i < 26; i++) { // footprints / scuffs along walkway
    c.fillStyle = 'rgba(80,100,150,0.30)';
    c.beginPath(); c.ellipse(rng() * 512, 110 + rng() * 36, 7, 3, 0, 0, Math.PI * 2); c.fill();
  }
}, [4, 1]);
const woodTex = () => canvasTex('wood', 512, 256, (c, rng) => {
  c.fillStyle = '#5a4030'; c.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 36) {
    c.fillStyle = `rgba(30,18,10,0.55)`; c.fillRect(0, y, 512, 3);
    for (let i = 0; i < 30; i++) {
      c.strokeStyle = `rgba(${90 + rng() * 60},${60 + rng() * 36},34,0.5)`;
      c.beginPath(); const yy = y + 4 + rng() * 30;
      c.moveTo(0, yy); c.bezierCurveTo(170, yy + rng() * 4 - 2, 340, yy + rng() * 4 - 2, 512, yy); c.stroke();
    }
  }
}, [2, 1]);

/* ---------------- character card in world ---------------- */
export const CardChar: React.FC<{
  who: string; position: THREE.Vector3; height: number; camPos: THREE.Vector3;
  frame: number; back?: boolean; poseSeed?: number; faceYaw?: number; speaking?: number; lookX?: number;
}> = ({who, position, height, camPos, frame, back, poseSeed = 0, faceYaw, speaking, lookX}) => {
  const spec = FILM_CAST[who];
  const sway = Math.sin((frame + poseSeed * 40) * 0.045) * 0.08;
  const tex = makeCharacterTexture(spec, {
    armL: 0.55 + sway, armR: -0.4 - sway,
    elbowL: 0.85 + Math.sin(frame * 0.06 + poseSeed) * 0.18,
    elbowR: 0.7 + Math.cos(frame * 0.05 + poseSeed) * 0.15,
    lean: sway * 0.6, lookX: lookX ?? Math.sin(frame * 0.02 + poseSeed) * 0.7,
    mouth: speaking !== undefined ? 0.08 + speaking * (0.28 + 0.24 * Math.abs(Math.sin(frame * 0.55))) : 0.25 + 0.2 * Math.sin(frame * 0.11 + poseSeed),
    blink: (frame + poseSeed * 17) % 97 < 4,
  }, back);
  // cylindrical billboard, limited ±35° from facing direction
  const toCam = Math.atan2(camPos.x - position.x, camPos.z - position.z);
  let yaw = toCam;
  if (faceYaw !== undefined) {
    let d = toCam - faceYaw;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    yaw = faceYaw + Math.max(-0.61, Math.min(0.61, d));
  }
  const w = height * (512 / 768) * 1.5 * (spec.scale ?? 1);
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <sprite position={[0, height * 0.52, -0.06]} scale={[w * 1.45, height * 1.12, 1]}>
        <spriteMaterial map={makeHaloTexture(spec.rim)} transparent opacity={0.26}
          blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      <mesh position={[0, height / 2 - height * (42 / 768), 0]}>
        <planeGeometry args={[w, height]} />
        <meshBasicMaterial map={tex} transparent alphaTest={0.08} side={THREE.DoubleSide} />
      </mesh>
      {/* salju menumpuk di kepala & bahu */}
      {[[0, 0.90, 0.16]].map(([ox, oy, ow], i) => (
        <mesh key={i} position={[ox * w, oy * height - height * (42 / 768), 0.03]} scale={[1, 0.24, 0.45]}>
          <sphereGeometry args={[ow * w * 0.20, 12, 8]} />
          <meshBasicMaterial color="#b9cbe8" transparent opacity={0.8} />
        </mesh>
      ))}
      {/* pool cahaya berwarna + contact shadow menempel permukaan */}
      <mesh position={[0, 0.03, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w * 1.7, w * 0.85]} />
        <meshBasicMaterial map={makePoolTexture(spec.rim)} transparent opacity={0.55}
          blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.015, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w * 0.95, w * 0.42]} />
        <meshBasicMaterial map={makePoolTexture('#05081c')} transparent opacity={0.62} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* ---------------- train car (volume) ---------------- */
const CAR_L = 17, CAR_W = 2.95, CAR_H = 3.1, ROOF_Y = 3.85;
export const Car: React.FC<{u: number; color: string; trim: string; lit?: number; frame: number}> = ({u, color, trim, lit = 1, frame}) => {
  const pos = curvePoint(u, 0, 0);
  const yaw = curveYaw(u);
  const side = useMemo(() => carSideTex(color, trim), [color, trim]);
  const windows = useMemo(() => {
    const rng = mulberry(Math.round(u * 10000));
    return Array.from({length: 9}, (_, i) => ({z: -7 + i * 1.75, warm: rng(), blind: rng() > 0.78}));
  }, [u]);
  const body = useMemo(() => {
    const s = new THREE.Shape();
    const w = CAR_W / 2;
    s.moveTo(-w, 0.55); s.lineTo(w, 0.55); s.lineTo(w, 2.9);
    s.quadraticCurveTo(w, 3.55, 0, 3.72);
    s.quadraticCurveTo(-w, 3.55, -w, 2.9); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: CAR_L, bevelEnabled: false, curveSegments: 10});
    g.translate(0, 0, -CAR_L / 2);
    return g;
  }, []);
  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      <mesh geometry={body} castShadow receiveShadow>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.22} roughness={0.55} metalness={0.25} />
      </mesh>
      {/* side skins with texture, both sides (ruang penuh) */}
      {[1, -1].map((sd) => (
        <mesh key={sd} position={[sd * (CAR_W / 2 + 0.015), 1.78, 0]} rotation={[0, sd > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <planeGeometry args={[CAR_L - 0.4, 2.35]} />
          <meshStandardMaterial map={side} roughness={0.5} metalness={0.2} />
        </mesh>
      ))}
      {/* snow roof cap tebal + gundukan salju di punggung atap */}
      <mesh position={[0, 3.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.66, 1.66, CAR_L - 0.3, 18, 1, false, Math.PI, Math.PI]} />
        <meshStandardMaterial map={roofTex()} roughness={0.92} />
      </mesh>
      {/* windows: emissive menempel dinding, dua sisi */}
      {windows.map((win, i) => [1, -1].map((sd) => (
        <group key={`${i}-${sd}`} position={[sd * (CAR_W / 2 + 0.045), 2.25, win.z]} rotation={[0, sd > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <mesh>
            <planeGeometry args={[1.05, 1.0]} />
            <meshStandardMaterial color="#1a1408" emissive={win.blind ? '#3a2c14' : '#ffb45e'}
              emissiveIntensity={(win.blind ? 0.3 : 0.95 + win.warm * 0.55) * lit} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, -0.02]}>
            <planeGeometry args={[1.18, 1.13]} />
            <meshStandardMaterial color="#141a30" roughness={0.6} metalness={0.4} />
          </mesh>
        </group>
      )))}
      {/* end doors + bellows */}
      {[1, -1].map((sd) => (
        <group key={sd} position={[0, 0, sd * (CAR_L / 2 + 0.18)]}>
          <mesh castShadow>
            <boxGeometry args={[2.1, 3.0, 0.36]} />
            <meshStandardMaterial color="#11162c" roughness={0.9} />
          </mesh>
          <mesh position={[0, 2.35, sd * 0.2]}>
            <planeGeometry args={[0.62, 0.8]} />
            <meshStandardMaterial color="#1a1408" emissive="#ff9d3c" emissiveIntensity={0.9 * lit} />
          </mesh>
        </group>
      ))}
      {/* bogies + wheels */}
      {[-5.8, 5.8].map((z) => (
        <group key={z} position={[0, 0.42, z]}>
          <mesh castShadow><boxGeometry args={[2.3, 0.55, 3.1]} /><meshStandardMaterial color="#141828" roughness={0.8} metalness={0.5} /></mesh>
          {[-1.05, 1.05].map((x) => [-1.05, 1.05].map((dz) => (
            <mesh key={`${x}${dz}`} position={[x, -0.18, dz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.42, 0.42, 0.16, 18]} />
              <meshStandardMaterial color="#0c0f1e" roughness={0.45} metalness={0.75} />
            </mesh>
          )))}
        </group>
      ))}
      {/* roof details: vents, walkway planks */}
      {[-6, -2, 2, 6].map((z) => (
        <mesh key={z} position={[0.75, 3.78, z]} castShadow>
          <cylinderGeometry args={[0.3, 0.36, 0.34, 12]} />
          <meshStandardMaterial color="#2a3352" roughness={0.6} metalness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 3.8, 0]} receiveShadow>
        <boxGeometry args={[0.95, 0.07, CAR_L - 1]} />
        <meshStandardMaterial map={woodTex()} roughness={0.9} />
      </mesh>
      {/* warm spill under car */}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.4, CAR_L]} />
        <meshBasicMaterial map={makePoolTexture('#ff9a3c')} transparent opacity={0.16 * lit}
          blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {void frame}
    </group>
  );
};

export const Loco: React.FC<{u: number; frame: number}> = ({u, frame}) => {
  const pos = curvePoint(u, 0, 0);
  const yaw = curveYaw(u);
  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      <mesh position={[0, 1.85, -1.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[1.28, 1.28, 8.6, 24]} />
        <meshStandardMaterial color="#1d2748" roughness={0.42} metalness={0.65} />
      </mesh>
      <mesh position={[0, 2.62, -1.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.32, 1.32, 8.4, 24, 1, false, Math.PI, Math.PI]} />
        <meshStandardMaterial map={roofTex()} roughness={0.92} />
      </mesh>
      <mesh position={[0, 2.15, 4.6]} castShadow>
        <boxGeometry args={[2.95, 3.3, 3.4]} />
        <meshStandardMaterial color="#232f57" roughness={0.55} metalness={0.35} />
      </mesh>
      <mesh position={[0, 3.95, 4.6]}>
        <boxGeometry args={[3.3, 0.28, 3.9]} />
        <meshStandardMaterial map={roofTex()} roughness={0.92} />
      </mesh>
      {[1, -1].map((sd) => (
        <mesh key={sd} position={[sd * 1.5, 2.85, 4.6]} rotation={[0, sd > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <planeGeometry args={[1.5, 1.05]} />
          <meshStandardMaterial color="#1a1408" emissive="#ffb45e" emissiveIntensity={1.7} />
        </mesh>
      ))}
      <mesh position={[0, 3.55, -4.6]} castShadow>
        <cylinderGeometry args={[0.34, 0.5, 1.25, 16]} />
        <meshStandardMaterial color="#10142a" roughness={0.6} metalness={0.6} />
      </mesh>
      <mesh position={[0, 3.2, -2.6]}>
        <sphereGeometry args={[0.62, 18, 14]} />
        <meshStandardMaterial color="#8a6a34" roughness={0.3} metalness={0.85} />
      </mesh>
      {/* cowcatcher */}
      <mesh position={[0, 0.75, -6.6]} rotation={[0.72, 0, 0]} castShadow>
        <coneGeometry args={[1.65, 2.6, 4]} />
        <meshStandardMaterial color="#5e2432" roughness={0.6} metalness={0.4} flatShading />
      </mesh>
      {/* headlamp */}
      <mesh position={[0, 2.5, -5.95]}>
        <sphereGeometry args={[0.34, 18, 14]} />
        <meshStandardMaterial color="#fff2cc" emissive="#ffd98a" emissiveIntensity={4.2} />
      </mesh>
      <spotLight position={[0, 2.5, -6]} target-position={[0, 0.4, -34]}
        angle={0.34} penumbra={0.65} intensity={900} distance={70} decay={1.7} color="#ffd9a0" />
      {[-3.6, -0.6, 2.6].map((z) => [1, -1].map((sd) => (
        <mesh key={`${z}${sd}`} position={[sd * 1.28, 0.72, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.72, 0.72, 0.18, 22]} />
          <meshStandardMaterial color="#0c0f1e" roughness={0.4} metalness={0.8} />
        </mesh>
      )))}
      {void frame}
    </group>
  );
};

/* ---------------- viaduct, rails, lamps ---------------- */
export const Viaduct: React.FC = () => {
  const segs = useMemo(() => Array.from({length: 34}, (_, i) => 0.015 + (i / 33) * 0.97), []);
  const stone = useMemo(() => stoneTex(), []);
  return (
    <group>
      {segs.map((u, i) => {
        const p = curvePoint(u, 0, -0.55);
        return (
          <group key={i} position={p} rotation={[0, curveYaw(u), 0]}>
            <mesh receiveShadow castShadow>
              <boxGeometry args={[5.6, 1.1, 7.6]} />
              <meshStandardMaterial map={stone} roughness={0.95} />
            </mesh>
            <mesh position={[0, 0.62, 0]} receiveShadow>
              <boxGeometry args={[4.4, 0.16, 7.6]} />
              <meshStandardMaterial map={snowTex()} roughness={0.95} />
            </mesh>
            {[1, -1].map((sd) => (
              <mesh key={sd} position={[sd * 2.62, 0.95, 0]} castShadow>
                <boxGeometry args={[0.34, 0.85, 7.6]} />
                <meshStandardMaterial map={stone} roughness={0.95} />
              </mesh>
            ))}
          </group>
        );
      })}
      {segs.filter((_, i) => i % 2 === 0).map((u, i) => {
        const p = curvePoint(u, 0, 0);
        return (
          <group key={`p${i}`} position={[p.x, 0, p.z]} rotation={[0, curveYaw(u), 0]}>
            {[1, -1].map((sd) => (
              <mesh key={sd} position={[sd * 2.1, -7.6, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.15, 13.4, 2.2]} />
                <meshStandardMaterial map={stone} roughness={0.97} />
              </mesh>
            ))}
            <mesh position={[0, -3.4, 0]} castShadow>
              <torusGeometry args={[2.1, 0.55, 10, 20, Math.PI]} />
              <meshStandardMaterial map={stone} roughness={0.97} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
export const Rails: React.FC = () => {
  const {railL, railR, sleepers} = useMemo(() => {
    const mk = (lat: number) => {
      const pts = Array.from({length: 60}, (_, i) => curvePoint(i / 59, lat, 0.14));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 140, 0.055, 6);
    };
    const sl: {p: THREE.Vector3; yaw: number}[] = [];
    for (let i = 0; i < 210; i++) {
      const u = i / 209;
      sl.push({p: curvePoint(u, 0, 0.02), yaw: curveYaw(u)});
    }
    return {railL: mk(-0.75), railR: mk(0.75), sleepers: sl};
  }, []);
  return (
    <group>
      {[railL, railR].map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#9fb4d8" roughness={0.25} metalness={0.95} />
        </mesh>
      ))}
      {sleepers.map((s, i) => (
        <mesh key={i} position={s.p} rotation={[0, s.yaw, 0]} receiveShadow>
          <boxGeometry args={[2.5, 0.13, 0.42]} />
          <meshStandardMaterial map={woodTex()} roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
};
export const Lamps: React.FC<{frame: number}> = ({frame}) => {
  const us = useMemo(() => Array.from({length: 13}, (_, i) => 0.04 + i * 0.078), []);
  return (
    <group>
      {us.map((u, i) => {
        const sd = i % 2 ? 1 : -1;
        const p = curvePoint(u, sd * 4.7, 0);
        const flicker = 0.93 + 0.07 * Math.sin(frame * 0.6 + i * 2.1);
        return (
          <group key={i} position={p} rotation={[0, curveYaw(u), 0]}>
            <mesh position={[0, 2.5, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.11, 5, 8]} />
              <meshStandardMaterial color="#161d38" roughness={0.6} metalness={0.6} />
            </mesh>
            <mesh position={[-sd * 0.55, 5.05, 0]} rotation={[0, 0, sd * 1.15]}>
              <cylinderGeometry args={[0.045, 0.045, 1.25, 8]} />
              <meshStandardMaterial color="#161d38" roughness={0.6} metalness={0.6} />
            </mesh>
            <mesh position={[-sd * 1.05, 4.78, 0]}>
              <sphereGeometry args={[0.24, 16, 12]} />
              <meshStandardMaterial color="#ffe9bb" emissive="#ffb45e" emissiveIntensity={3.4 * flicker} />
            </mesh>
            <sprite position={[-sd * 1.05, 4.78, 0]} scale={[3.4, 3.4, 1]}>
              <spriteMaterial map={makeHaloTexture('#ffab4a')} transparent opacity={0.5}
                blending={THREE.AdditiveBlending} depthWrite={false} />
            </sprite>
            {i % 3 === 0 && (
              <pointLight position={[-sd * 1.05, 4.7, 0]} intensity={55 * flicker}
                distance={21} decay={1.9} color="#ffab4a" />
            )}
            <mesh position={[-sd * 1.7, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[3.1, 3.1]} />
              <meshBasicMaterial map={makePoolTexture('#ff9a3c')} transparent opacity={0.10}
                blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/* ---------------- landscape: ground, river, pines, town, mountains ---------------- */
export const Landscape: React.FC<{frame: number}> = ({frame}) => {
  const pines = useMemo(() => {
    const rng = mulberry(4242);
    const arr: {p: THREE.Vector3; s: number; r: number}[] = [];
    for (let i = 0; i < 240; i++) {
      const u = rng();
      const lat = (6 + Math.pow(rng(), 1.6) * 95) * (rng() > 0.5 ? 1 : -1);
      const p = curvePoint(u, lat, -14.2);
      arr.push({p, s: 0.75 + rng() * 1.5, r: rng() * Math.PI * 2});
    }
    return arr;
  }, []);
  const town = useMemo(() => {
    const rng = mulberry(777);
    return Array.from({length: 46}, () => ({
      x: -185 + rng() * 70, z: -275 + rng() * 50, w: 5 + rng() * 8, h: 6 + rng() * 17,
      lit: 0.4 + rng() * 0.6,
    }));
  }, []);
  return (
    <group>
      <mesh position={[0, -14.4, -55]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[720, 620]} />
        <meshStandardMaterial map={snowTex()} roughness={0.94} />
      </mesh>
      {/* frozen river streak under viaduct */}
      <mesh position={[-6, -14.15, -58]} rotation={[-Math.PI / 2, 0, 0.5]}>
        <planeGeometry args={[26, 330]} />
        <meshStandardMaterial color="#274a7d" roughness={0.14} metalness={0.55} />
      </mesh>
      <mesh position={[-6, -14.05, -58]} rotation={[-Math.PI / 2, 0, 0.5]}>
        <planeGeometry args={[7, 330]} />
        <meshBasicMaterial map={makePoolTexture('#ffb45e')} transparent opacity={0.13}
          blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {pines.map((t, i) => (
        <group key={i} position={t.p} rotation={[0, t.r, 0]} scale={[t.s, t.s, t.s]}>
          <mesh position={[0, 1.1, 0]}><cylinderGeometry args={[0.16, 0.24, 2.2, 7]} />
            <meshStandardMaterial color="#2c2018" roughness={1} /></mesh>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[0, 2.6 + k * 1.55, 0]} castShadow={k === 0}>
              <coneGeometry args={[1.9 - k * 0.48, 3.1, 9]} />
              <meshStandardMaterial color={k === 2 ? '#3a5a7a' : '#24455f'} roughness={0.95} flatShading />
            </mesh>
          ))}
          <mesh position={[0, 6.1, 0]}><coneGeometry args={[0.3, 0.9, 9]} />
            <meshStandardMaterial color="#7e97c2" roughness={0.95} flatShading /></mesh>
        </group>
      ))}
      {/* landmark town + ferris wheel, jauh berkabut */}
      <group position={[0, -14.4, 0]}>
        {town.map((b, i) => (
          <group key={i} position={[b.x, b.h / 2, b.z]}>
            <mesh><boxGeometry args={[b.w, b.h, b.w]} />
              <meshStandardMaterial color="#232c50" roughness={0.9} /></mesh>
            <mesh position={[0, b.h / 2 + 0.5, 0]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[b.w * 0.72, 1.6, 4]} />
              <meshStandardMaterial color="#aebfe0" roughness={0.95} flatShading />
            </mesh>
            <mesh position={[0, 0, b.w / 2 + 0.06]}>
              <planeGeometry args={[b.w * 0.72, b.h * 0.8]} />
              <meshStandardMaterial color="#141830" emissive="#ffb45e" emissiveIntensity={0.55 * b.lit} />
            </mesh>
          </group>
        ))}
        <group position={[-122, 13, -262]} rotation={[0, 0, frame * 0.0016]}>
          <mesh><torusGeometry args={[13, 0.32, 8, 40]} />
            <meshStandardMaterial color="#3a4a7d" emissive="#7ae6f7" emissiveIntensity={0.5} roughness={0.5} /></mesh>
          {Array.from({length: 10}, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 13, Math.sin(a) * 13, 0]}>
                <sphereGeometry args={[0.85, 10, 8]} />
                <meshStandardMaterial color="#2a1a08" emissive={i % 2 ? '#ff9d3c' : '#7ae6f7'} emissiveIntensity={1.5} />
              </mesh>
            );
          })}
        </group>
        <mesh position={[-122, 1, -262]}><cylinderGeometry args={[0.5, 1.4, 16, 8]} />
          <meshStandardMaterial color="#232c50" roughness={0.9} /></mesh>
      </group>
      {/* mountains */}
      {[[-260, -430, 170, 82], [-60, -470, 210, 96], [170, -440, 180, 76], [320, -300, 150, 66], [-360, -220, 140, 60]].map(([x, z, r, h], i) => (
        <mesh key={i} position={[x, -14.4 + h * 0.31, z]}>
          <coneGeometry args={[r, h * 0.62, 9]} />
          <meshStandardMaterial color="#3d4f7d" roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------- langit hidup: bulan termotivasi, awan, burung, Santa ----
   Bulan di arah cahaya utama (directional dari posisi yang sama).
   Awan berlapis mengelilingi dunia dan bergerak; burung + Santa rusa
   siluet melintasi bulan/awan. Semua deterministik fungsi frame. */
const MOON_POS = new THREE.Vector3(-240, 50, 178);
const santaTex = () => canvasTex('santa-silhouette', 1024, 256, (c) => {
  c.clearRect(0, 0, 1024, 256);
  c.fillStyle = '#000208'; c.strokeStyle = '#000208'; c.lineCap = 'round';
  const deer = (x: number, y: number, s: number, ph: number) => {
    c.beginPath(); c.ellipse(x, y, 52 * s, 20 * s, -0.08, 0, Math.PI * 2); c.fill(); // badan
    c.lineWidth = 13 * s;
    c.beginPath(); c.moveTo(x + 42 * s, y - 8 * s); c.lineTo(x + 74 * s, y - 44 * s); c.stroke(); // leher
    c.beginPath(); c.ellipse(x + 86 * s, y - 50 * s, 20 * s, 11 * s, 0.5, 0, Math.PI * 2); c.fill(); // kepala
    c.lineWidth = 5 * s; // tanduk
    for (const d of [-1, 1]) {
      c.beginPath(); c.moveTo(x + 78 * s, y - 58 * s);
      c.quadraticCurveTo(x + (66 + d * 8) * s, y - 92 * s, x + (52 + d * 16) * s, y - 104 * s); c.stroke();
      c.beginPath(); c.moveTo(x + 70 * s, y - 80 * s); c.lineTo(x + (86 + d * 6) * s, y - 96 * s); c.stroke();
    }
    c.lineWidth = 9 * s; // kaki berlari
    const legs: [number, number, number, number][] = [
      [34, 14, 62, 44], [26, 16, 4, 48], [-34, 14, -64, 40], [-26, 16, -2, 50]];
    legs.forEach(([ax, ay, bx, by], i) => {
      const sw = Math.sin(ph + i * 1.7) * 10 * s;
      c.beginPath(); c.moveTo(x + ax * s, y + ay * s);
      c.quadraticCurveTo(x + (ax + bx) / 2 * s, y + (ay + by) / 2 * s + 8 * s, x + bx * s + sw, y + by * s); c.stroke();
    });
    c.beginPath(); c.moveTo(x - 50 * s, y - 10 * s); c.lineTo(x - 68 * s, y - 24 * s); c.lineWidth = 8 * s; c.stroke(); // ekor
  };
  deer(760, 118, 0.92, 0); deer(585, 132, 0.82, 2.1); deer(425, 120, 0.74, 4.2);
  c.lineWidth = 3.5; // tali kekang
  c.beginPath(); c.moveTo(300, 128); c.quadraticCurveTo(520, 92, 838, 84); c.stroke();
  c.beginPath(); c.moveTo(300, 140); c.quadraticCurveTo(500, 122, 672, 104); c.stroke();
  // kereta luncur + Santa + karung
  c.lineWidth = 10;
  c.beginPath(); c.moveTo(120, 188); c.quadraticCurveTo(230, 202, 318, 178);
  c.quadraticCurveTo(338, 172, 332, 150); c.stroke(); // runner melengkung
  c.beginPath(); c.moveTo(150, 150); c.lineTo(150, 186); c.moveTo(268, 152); c.lineTo(268, 188); c.stroke();
  c.beginPath(); c.ellipse(215, 142, 78, 30, 0, 0, Math.PI * 2); c.fill(); // badan sleigh
  c.beginPath(); c.ellipse(150, 104, 42, 46, 0, 0, Math.PI * 2); c.fill(); // karung hadiah
  c.beginPath(); c.ellipse(238, 96, 34, 44, -0.15, 0, Math.PI * 2); c.fill(); // badan Santa
  c.beginPath(); c.arc(252, 48, 21, 0, Math.PI * 2); c.fill(); // kepala
  c.beginPath(); c.moveTo(232, 38); c.quadraticCurveTo(252, 2, 292, 26);
  c.quadraticCurveTo(262, 30, 272, 44); c.closePath(); c.fill(); // topi
  c.lineWidth = 13;
  c.beginPath(); c.moveTo(252, 92); c.quadraticCurveTo(292, 104, 306, 130); c.stroke(); // lengan pegang tali
});
const birdsTex = () => canvasTex('birds-silhouette', 512, 256, (c, rng) => {
  c.clearRect(0, 0, 512, 256);
  c.strokeStyle = '#0a122e'; c.lineCap = 'round';
  for (let i = 0; i < 15; i++) {
    const x = 40 + (i % 5) * 96 + rng() * 34, y = 36 + Math.floor(i / 5) * 72 + rng() * 30;
    const s = 13 + rng() * 12, flap = rng() * 8;
    c.lineWidth = 5.5;
    c.beginPath(); c.moveTo(x - s, y - flap);
    c.quadraticCurveTo(x - s * 0.35, y + 5, x, y);
    c.quadraticCurveTo(x + s * 0.35, y + 5, x + s, y - flap); c.stroke();
  }
});
export const SkyLife: React.FC<{frame: number}> = ({frame}) => {
  const clouds = useMemo(() => {
    const rng = mulberry(4242);
    return Array.from({length: 52}, (_, i) => ({
      ang: (i / 52) * Math.PI * 2 + rng() * 0.22,
      r: 195 + rng() * 105, y: 34 + rng() * 46,
      w: 62 + rng() * 88, h: 13 + rng() * 17,
      op: 0.10 + rng() * 0.13, sp: 0.00016 + rng() * 0.0003,
      tint: rng() > 0.45 ? '#33477a' : '#26365e',
    }));
  }, []);
  // Santa melintasi bulan: periodik 720 frame, tepat di depan bulan pada
  // shot 09 low-hero (frame 510), bergerak kiri->kanan searah rusa memimpin
  const santaT = (((frame + 570) % 720) / 720);
  const santaX = MOON_POS.x + (santaT - 0.5) * 330;
  const santaY = MOON_POS.y + 30 + Math.sin(santaT * Math.PI * 2) * 7;
  const birdT = ((frame * 0.55 + 140) % 520) / 520;
  const bird2T = ((frame * 0.4 + 330) % 520) / 520;
  return (
    <group>
      {/* bulan: sumber cahaya utama, halo + kawah */}
      <sprite position={MOON_POS.clone().add(new THREE.Vector3(0, 0, -4))} scale={[150, 150, 1]}>
        <spriteMaterial map={makeHaloTexture('#bcd2ff')} transparent opacity={0.55}
          blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </sprite>
      <mesh position={MOON_POS}>
        <sphereGeometry args={[17, 32, 24]} />
        <meshBasicMaterial color="#f2f6ff" fog={false} />
      </mesh>
      {[[-5, 4, 3.4], [6, -3, 4.4], [1, 8, 2.4], [-8, -6, 2.8], [9, 7, 2.0]].map(([ox, oy, r], i) => (
        <mesh key={i} position={[MOON_POS.x + ox, MOON_POS.y + oy, MOON_POS.z + 16.2]}>
          <circleGeometry args={[r, 20]} />
          <meshBasicMaterial color="#c9d6f2" transparent opacity={0.75} fog={false} />
        </mesh>
      ))}
      {/* awan berlapis bergerak mengelilingi dunia */}
      {clouds.map((cl, i) => {
        const a = cl.ang + frame * cl.sp;
        return (
          <sprite key={i} position={[Math.sin(a) * cl.r, cl.y, Math.cos(a) * cl.r - 40]}
            scale={[cl.w, cl.h, 1]}>
            <spriteMaterial map={makeHaloTexture(cl.tint)} transparent opacity={cl.op}
              depthWrite={false} fog={false} />
          </sprite>
        );
      })}
      {/* burung siluet dua kawanan */}
      <sprite position={[-150 - birdT * 170, 58 + Math.sin(frame * 0.03) * 4, 235]} scale={[74, 37, 1]}>
        <spriteMaterial map={birdsTex()} transparent opacity={0.92} depthWrite={false} fog={false} />
      </sprite>
      <sprite position={[190 - bird2T * 380, 52 + Math.cos(frame * 0.025) * 5, -245]} scale={[56, 28, 1]}>
        <spriteMaterial map={birdsTex()} transparent opacity={0.8} depthWrite={false} fog={false} />
      </sprite>
      {/* Santa + rusa siluet melintasi bulan/awan */}
      <sprite position={[santaX, santaY, MOON_POS.z + 26]} scale={[152, 38, 1]} renderOrder={5}>
        <spriteMaterial map={santaTex()} transparent opacity={0.96} depthWrite={false} fog={false} />
      </sprite>
    </group>
  );
};

/* ---------------- atmosphere: snow streaks + steam ----------------
   Salju deras 3 lapis kedalaman, billboard streak menghadap kamera dan
   dimiringkan searah angin/kecepatan kereta, ukuran diskalakan terhadap
   jarak supaya terbaca di layar ponsel dari sudut kamera mana pun.
   Deterministik: posisi murni fungsi frame + seed. */
type SnowLayer = {n: number; dMin: number; dMax: number; len: [number, number];
  thick: number; opacity: number; speed: number; seed: number};
const SNOW_LAYERS: SnowLayer[] = [
  // dekat kamera: flake besar blur melintas (bokeh salju)
  {n: 105, dMin: 3.5, dMax: 13, len: [0.032, 0.065], thick: 0.30, opacity: 0.22, speed: 0.020, seed: 11},
  // tengah: streak utama pembawa kesan hujan salju
  {n: 640, dMin: 13, dMax: 42, len: [0.012, 0.027], thick: 0.15, opacity: 0.72, speed: 0.013, seed: 23},
  // jauh: padat kecil mengisi langit & latar
  {n: 620, dMin: 42, dMax: 105, len: [0.007, 0.015], thick: 0.17, opacity: 0.52, speed: 0.008, seed: 37},
];
/* Aturan salju per jarak shot (user 2026-12-21): tebal hanya shot jauh/wide,
   menipis mengikuti shot sampai close-up; flake dekat kamera dimatikan di
   close-up agar wajah bersih. [densitasAwal, densitasAkhir, dekatAwal, dekatAkhir]
   diinterpolasi sepanjang shot mengikuti gerakan kamera mendekat. */
const SNOW_BY_SHOT: [number, number, number, number][] = [
  [1.00, 1.00, 1.00, 1.00], // 01 wide diagonal — deras
  [0.55, 0.42, 0.45, 0.30], // 02 roof dolly — medium menipis
  [0.42, 0.36, 0.28, 0.20], // 03 side tracking — medium-close
  [0.68, 0.60, 0.55, 0.45], // 04 reverse — medium-wide
  [1.00, 0.92, 0.70, 0.60], // 05 crane aerial — wide deras
  [0.20, 0.16, 0.00, 0.00], // 06 OTS roof — close-up tipis, dekat mati
  [0.00, 0.00, 0.00, 0.00], // 07 interior — lewat jendela
  [0.00, 0.00, 0.00, 0.00], // 08 interior OTS — lewat jendela
  [0.85, 0.80, 0.70, 0.60], // 09 low hero loco — wide-medium
  [0.90, 0.85, 0.80, 0.70], // 10 behind — wide
  [0.38, 0.28, 0.18, 0.08], // 11 dialogue truck — medium-close menipis
  [1.00, 1.00, 1.00, 1.00], // 12 wide opposite — deras
];
const SnowLayerMesh: React.FC<{frame: number; camPos: THREE.Vector3;
  right: THREE.Vector3; up: THREE.Vector3; fwd: THREE.Vector3;
  camQuat: THREE.Quaternion; layer: SnowLayer; factor: number}> =
({frame, camPos, right, up, fwd, camQuat, layer, factor}) => {
  const seeds = useMemo(() => {
    const rng = mulberry(layer.seed);
    return Array.from({length: layer.n}, () => ({
      x: rng() * 2 - 1, y: rng() * 2 - 1, d: rng(), s: 0.65 + rng() * 0.7,
      len: layer.len[0] + rng() * (layer.len[1] - layer.len[0]),
      tilt: -0.42 + rng() * 0.22,
    }));
  }, [layer]);
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({
    map: makeHaloTexture('#ffffff'), color: '#f2f7ff', transparent: true,
    opacity: layer.opacity * (0.45 + 0.55 * Math.min(1, factor)),
    depthWrite: false, side: THREE.DoubleSide,
  }), [layer, factor]);
  const ref = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    m.count = Math.round(layer.n * Math.min(1, Math.max(0, factor)));
    const dummy = new THREE.Object3D();
    const qTilt = new THREE.Quaternion();
    const zAxis = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < layer.n; i++) {
      const sd = seeds[i];
      const dist = layer.dMin + sd.d * (layer.dMax - layer.dMin);
      // frustum pada jarak dist (fov vertikal 46°, aspek 9:16)
      const halfH = Math.tan(THREE.MathUtils.degToRad(23)) * dist;
      const halfW = halfH * (1080 / 1920);
      // angin + kecepatan kereta: meluncur menyamping & jatuh, wrap penuh
      const drift = frame * layer.speed * sd.s;
      let fx = sd.x - drift * 2.6;
      fx = ((fx + 1.25) % 2.5 + 2.5) % 2.5 - 1.25;
      let fy = sd.y - drift * 1.15;
      fy = ((fy + 1.2) % 2.4 + 2.4) % 2.4 - 1.2;
      dummy.position.copy(camPos)
        .addScaledVector(fwd, dist)
        .addScaledVector(right, fx * halfW)
        .addScaledVector(up, fy * halfH);
      qTilt.setFromAxisAngle(zAxis, sd.tilt);
      dummy.quaternion.copy(camQuat).multiply(qTilt);
      const len = sd.len * dist;
      dummy.scale.set(len, Math.max(len * layer.thick, dist * 0.0016), 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [frame, camPos, right, up, fwd, camQuat, layer, seeds, factor]);
  return <instancedMesh ref={ref} args={[geo, mat, layer.n]} frustumCulled={false} renderOrder={20} />;
};
export const SnowStreaks: React.FC<{frame: number; camPos: THREE.Vector3; look: THREE.Vector3;
  density: number; near: number}> =
({frame, camPos, look, density, near}) => {
  const fwd = look.clone().sub(camPos).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const camQuat = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().lookAt(new THREE.Vector3(), fwd.clone().negate(), up));
  return (
    <group>
      {SNOW_LAYERS.map((layer, i) => (
        <SnowLayerMesh key={layer.seed} frame={frame} camPos={camPos}
          right={right} up={up} fwd={fwd} camQuat={camQuat} layer={layer}
          factor={i === 0 ? near : density} />
      ))}
    </group>
  );
};
export const Steam: React.FC<{frame: number; origin: THREE.Vector3}> = ({frame, origin}) => {
  const puffs = useMemo(() => Array.from({length: 40}, (_, i) => i), []);
  return (
    <group>
      {puffs.map((i) => {
        const life = ((frame * 0.016 + i / 40) % 1);
        const p = origin.clone().add(new THREE.Vector3(
          Math.sin(i * 2.7 + life * 5) * (0.5 + life * 3.2) + life * 11,
          life * 10.5,
          life * 26 + Math.cos(i * 1.9) * life * 2.4,
        ));
        const s = 1.9 + life * 11.5;
        const warm = life < 0.3;
        return (
          <sprite key={i} position={p} scale={[s, s * 0.8, 1]}>
            <spriteMaterial map={makeHaloTexture(warm ? '#ffd9b0' : '#c3d2ee')} transparent
              opacity={0.52 * (1 - life) * Math.min(1, life * 5)} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/* ---------------- interior perspektif (ruang, bukan dinding lukisan) ---------------- */
const INT = new THREE.Vector3(300, 0, 0);
const Interior: React.FC<{frame: number; camPos: THREE.Vector3}> = ({frame, camPos}) => {
  const seats = useMemo(() => Array.from({length: 7}, (_, i) => i), []);
  return (
    <group position={INT}>
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <boxGeometry args={[3.4, 0.12, 24]} />
        <meshStandardMaterial map={woodTex()} roughness={0.85} />
      </mesh>
      <mesh position={[0, 3.15, 0]}>
        <boxGeometry args={[3.4, 0.14, 24]} />
        <meshStandardMaterial color="#3a3350" roughness={0.9} />
      </mesh>
      {[1, -1].map((sd) => (
        <group key={sd}>
          <mesh position={[sd * 1.72, 0.62, 0]} receiveShadow>
            <boxGeometry args={[0.14, 1.24, 24]} />
            <meshStandardMaterial color="#4a2f3a" roughness={0.8} />
          </mesh>
          <mesh position={[sd * 1.72, 2.78, 0]}>
            <boxGeometry args={[0.14, 0.78, 24]} />
            <meshStandardMaterial color="#4a2f3a" roughness={0.8} />
          </mesh>
          {seats.map((i) => (
            <group key={i} position={[sd * 1.72, 1.82, -9.6 + i * 3.2]}>
              <mesh>
                <planeGeometry args={[0.06, 1.16]} />
                <meshStandardMaterial color="#5a4030" roughness={0.7} />
              </mesh>
              {/* jendela: dunia malam berlalu di luar (parallax lewat jendela) */}
              <mesh position={[sd * 0.35, 0, 0]} rotation={[0, sd > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
                <planeGeometry args={[2.3, 1.16]} />
                <meshBasicMaterial color="#16224a" />
              </mesh>
              {Array.from({length: 7}, (_, k) => {
                const speed = 0.55 + (k % 3) * 0.3;
                const zz = (((k * 3.7 + frame * speed) % 2.3) - 1.15);
                return (
                  <mesh key={k} position={[sd * 0.33, -0.4 + (k % 4) * 0.26, zz]}
                    rotation={[0, sd > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
                    <planeGeometry args={[0.34, 0.035]} />
                    <meshBasicMaterial color={k % 3 ? '#cfe0ff' : '#ffb45e'} transparent opacity={0.85} />
                  </mesh>
                );
              })}
            </group>
          ))}
        </group>
      ))}
      {/* end wall + door with warm window */}
      <mesh position={[0, 1.55, -12]}>
        <boxGeometry args={[3.4, 3.2, 0.16]} />
        <meshStandardMaterial color="#43304a" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.9, -11.9]}>
        <planeGeometry args={[0.72, 1.0]} />
        <meshStandardMaterial color="#1a1408" emissive="#ffb45e" emissiveIntensity={1.6} />
      </mesh>
      {/* seat rows bervolume */}
      {seats.map((i) => [1, -1].map((sd) => (
        <group key={`${i}${sd}`} position={[sd * 1.02, 0, -8.6 + i * 3.0]}>
          <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.15, 0.2, 1.05]} />
            <meshStandardMaterial color="#6e2f42" roughness={0.95} />
          </mesh>
          <mesh position={[0, 1.06, 0.52]} rotation={[-0.13, 0, 0]} castShadow>
            <boxGeometry args={[1.15, 1.15, 0.2]} />
            <meshStandardMaterial color="#7d364c" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <boxGeometry args={[0.95, 0.48, 0.8]} />
            <meshStandardMaterial color="#2c2030" roughness={0.9} />
          </mesh>
          <mesh position={[sd * -0.55, 0.78, 0]}>
            <boxGeometry args={[0.12, 0.1, 0.95]} />
            <meshStandardMaterial map={woodTex()} roughness={0.8} />
          </mesh>
        </group>
      )))}
      {/* hanging lamps */}
      {[-8, -3.2, 1.6, 6.4].map((z, i) => (
        <group key={z} position={[0, 3.08, z]}>
          <mesh position={[0, -0.22, 0]}><cylinderGeometry args={[0.025, 0.025, 0.44, 6]} />
            <meshStandardMaterial color="#141828" roughness={0.7} /></mesh>
          <mesh position={[0, -0.52, 0]}>
            <sphereGeometry args={[0.17, 16, 12]} />
            <meshStandardMaterial color="#ffe9bb" emissive="#ffb45e" emissiveIntensity={1.7} />
          </mesh>
          <sprite position={[0, -0.52, 0]} scale={[2.1, 2.1, 1]}>
            <spriteMaterial map={makeHaloTexture('#ffab4a')} transparent opacity={0.5}
              blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
          {i % 2 === 0 && <pointLight position={[0, -0.6, 0]} intensity={8} distance={11} decay={1.9} color="#ffab4a" />}
        </group>
      ))}
      {/* luggage rack + bags */}
      {[1, -1].map((sd) => (
        <group key={sd}>
          <mesh position={[sd * 1.35, 2.52, 0]}>
            <boxGeometry args={[0.6, 0.07, 21]} />
            <meshStandardMaterial color="#2c2438" roughness={0.8} metalness={0.4} />
          </mesh>
          {[-7, -2.4, 2.8, 7.4].map((z, i) => (
            <mesh key={z} position={[sd * 1.35, 2.82, z]} rotation={[0, i * 0.24, 0]} castShadow>
              <boxGeometry args={[0.5, 0.52, 1.05]} />
              <meshStandardMaterial color={['#7a4a2c', '#33506e', '#6e2f42', '#3d5a4c'][i]} roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}
      {/* blocking dalam ruang: kondektur berdiri lorong, gadis duduk, pembajak ujung */}
      <CardChar who="conductor" position={new THREE.Vector3(INT.x + 0.12, 0, -2.6).sub(INT)} height={1.82}
        camPos={camPos.clone().sub(INT)} frame={frame} poseSeed={1} faceYaw={Math.PI} />
      <CardChar who="girl" position={new THREE.Vector3(1.02, 0.42, 0.4)} height={1.5}
        camPos={camPos.clone().sub(INT)} frame={frame} poseSeed={3} faceYaw={Math.PI * 0.92} />
      <CardChar who="hijacker" position={new THREE.Vector3(-0.25, 0, -9.4)} height={1.86}
        camPos={camPos.clone().sub(INT)} frame={frame} poseSeed={5} faceYaw={0} />
      <CardChar who="kid" position={new THREE.Vector3(-1.02, 0.42, -5.4)} height={1.18}
        camPos={camPos.clone().sub(INT)} frame={frame} poseSeed={7} faceYaw={0.25} />
    </group>
  );
};

/* ---------------- shot grammar: kamera ruang penuh ---------------- */
type Shot = {name: string; from: THREE.Vector3; to: THREE.Vector3; lookFrom: THREE.Vector3; lookTo: THREE.Vector3};
export const roofSurfaceY = (lat: number) =>
  3.05 + Math.sqrt(Math.max(0, 1.66 * 1.66 - lat * lat)) + 0.02;
export const roofChar = (u: number, lat = 0) => curvePoint(u, lat, roofSurfaceY(lat));
function shots(): Shot[] {
  const c = (u: number, lat: number, h: number) => curvePoint(u, lat, h);
  return [
    {name: '01-wide-diagonal', from: c(0.60, 25, 15), to: c(0.55, 22, 13.5), lookFrom: c(0.45, 0, 2.4), lookTo: c(0.44, 0, 2.4)},
    {name: '02-roof-dolly-axis', from: c(0.30, 1.6, 6.4), to: c(0.40, 1.2, 5.6), lookFrom: c(0.5, 0, 4.4), lookTo: c(0.56, 0, 4.4)},
    {name: '03-side-tracking', from: c(0.485, 7.2, 6.0), to: c(0.525, 6.6, 5.8), lookFrom: roofChar(0.515).add(new THREE.Vector3(0,1,0)), lookTo: roofChar(0.54).add(new THREE.Vector3(0,1,0))},
    {name: '04-reverse-other-side', from: c(0.58, -16, 8.5), to: c(0.5, -14, 7.6), lookFrom: roofChar(0.5), lookTo: roofChar(0.47)},
    {name: '05-crane-aerial', from: c(0.36, 22, 30), to: c(0.48, 17, 24), lookFrom: c(0.47, 0, 1), lookTo: c(0.5, 0, 1)},
    {name: '06-ots-roof', from: roofChar(0.475, 0.9).add(new THREE.Vector3(0, 1.75, 0)), to: roofChar(0.487, 0.8).add(new THREE.Vector3(0, 1.7, 0)), lookFrom: roofChar(0.545).add(new THREE.Vector3(0, 1.25, 0)), lookTo: roofChar(0.55).add(new THREE.Vector3(0, 1.25, 0))},
    {name: '07-interior-aisle-dolly', from: INT.clone().add(new THREE.Vector3(0.25, 1.95, 9.6)), to: INT.clone().add(new THREE.Vector3(-0.15, 1.8, 4.2)), lookFrom: INT.clone().add(new THREE.Vector3(0, 1.45, -6)), lookTo: INT.clone().add(new THREE.Vector3(-0.1, 1.4, -8))},
    {name: '08-interior-ots', from: INT.clone().add(new THREE.Vector3(0.62, 2.25, 4.6)), to: INT.clone().add(new THREE.Vector3(0.5, 2.15, 3.4)), lookFrom: INT.clone().add(new THREE.Vector3(0.1, 1.5, -2.6)), lookTo: INT.clone().add(new THREE.Vector3(0.1, 1.5, -2.6))},
    {name: '09-low-hero-loco', from: c(0.79, 16, -1.5), to: c(0.765, 14, -1.0), lookFrom: c(0.685, 0, 2.9), lookTo: c(0.685, 0, 3.1)},
    {name: '10-behind-looking-back', from: c(0.16, -9, 9), to: c(0.2, -7.5, 8), lookFrom: c(0.42, 0, 3), lookTo: c(0.46, 0, 3)},
    {name: '11-dialogue-longtake-truck', from: c(0.462, 7.4, 6.3), to: c(0.5, 6.6, 6.1), lookFrom: roofChar(0.506).add(new THREE.Vector3(0, 1.2, 0)), lookTo: roofChar(0.518).add(new THREE.Vector3(0, 1.2, 0))},
    {name: '12-wide-opposite-callback', from: c(0.30, -27, 16), to: c(0.36, -24, 15), lookFrom: c(0.5, 0, 2.2), lookTo: c(0.52, 0, 2.2)},
    {name: '13-parallax', from: c(0.60, 25, 15), to: c(0.60, 25.6, 15), lookFrom: c(0.45, 0, 2.4), lookTo: c(0.45, 0, 2.4)},
  ];
}
export const FILM_SHOTS = shots().map((s) => s.name);

const Scene: React.FC<{frame: number}> = ({frame}) => {
  const camera = useThree((s) => s.camera);
  const shotIdx = Math.min(11, Math.floor(frame / 60));
  const local = (frame % 60) / 59;
  const shot = shots()[shotIdx];
  const t = ease(local);
  const snowRule = SNOW_BY_SHOT[shotIdx];
  const snowDensity = lerp(snowRule[0], snowRule[1], t);
  const snowNear = lerp(snowRule[2], snowRule[3], t);
  const camPos = lerp3(shot.from, shot.to, t);
  const look = lerp3(shot.lookFrom, shot.lookTo, t);
  camera.position.copy(camPos);
  camera.lookAt(look);
  const locoU = 0.685;
  const steamOrigin = curvePoint(locoU, 0, 4.3).add(
    CURVE.getTangentAt(locoU).multiplyScalar(-4.6));
  const roofChars: {who: string; u: number; lat: number; h: number; seed: number; back?: boolean}[] = [
    {who: 'conductor', u: 0.487, lat: 0.35, h: 2.3, seed: 1, back: shotIdx === 5},
    {who: 'girl', u: 0.525, lat: -0.3, h: 2.05, seed: 3},
    {who: 'hijacker', u: 0.552, lat: 0.25, h: 2.35, seed: 5},
    {who: 'kid', u: 0.432, lat: -0.4, h: 1.55, seed: 7},
    {who: 'hijacker', u: 0.392, lat: 0.3, h: 2.35, seed: 9},
  ];
  return (
    <>
      <fogExp2 attach="fog" args={['#22335f', 0.0028]} />
      <hemisphereLight args={['#93b2e8', '#2a3358', 1.5]} />
      {/* cahaya utama termotivasi bulan: arah persis dari bulan di langit */}
      <directionalLight position={[-240, 50, 178]} intensity={2.3} color="#cfe0ff" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-70} shadow-camera-right={70}
        shadow-camera-top={70} shadow-camera-bottom={-70} shadow-camera-far={320} shadow-bias={-0.0016} shadow-normalBias={0.6} />
      <ambientLight intensity={0.42} color="#4a5f9e" />
      <mesh position={[0, 40, -90]}>
        <sphereGeometry args={[620, 24, 16]} />
        <shaderMaterial side={THREE.BackSide} depthWrite={false} fog={false}
          vertexShader="varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }"
          fragmentShader="varying vec3 vP; void main(){ float h=clamp(normalize(vP).y*1.6+0.25,0.0,1.0); vec3 c=mix(vec3(0.10,0.15,0.32),vec3(0.03,0.05,0.16),h); c+=vec3(0.10,0.05,0.01)*pow(1.0-h,3.0); gl_FragColor=vec4(c,1.0); }" />
      </mesh>
      <Landscape frame={frame} />
      <SkyLife frame={frame} />
      <Viaduct />
      <Rails />
      <Lamps frame={frame} />
      <Loco u={locoU} frame={frame} />
      <Car u={0.585} color="#2b4a8f" trim="#ffb45e" frame={frame} />
      <Car u={0.5} color="#5e2432" trim="#ffd98a" frame={frame} />
      <Car u={0.415} color="#24504a" trim="#7ae6f7" frame={frame} />
      <Car u={0.33} color="#3d3468" trim="#ff9d3c" frame={frame} />
      <Car u={0.245} color="#2b4a8f" trim="#ffb45e" lit={0.55} frame={frame} />
      {roofChars.map((rc, i) => (
        <CardChar key={i} who={rc.who} position={roofChar(rc.u, rc.lat)} height={rc.h}
          camPos={camPos} frame={frame} poseSeed={rc.seed} back={rc.back}
          faceYaw={curveYaw(rc.u) + (i % 2 ? 0.5 : -0.4)} />
      ))}
      <Steam frame={frame} origin={steamOrigin} />
      {/* salju hanya eksterior; interior salju terlihat lewat jendela */}
      {snowDensity > 0 && (
        <SnowStreaks frame={frame} camPos={camPos} look={look}
          density={snowDensity} near={snowNear} />
      )}
      <Interior frame={frame} camPos={camPos} />
      <Post strength={0.55} threshold={0.82} vignette={0.16} />
    </>
  );
};

export const CerpungFilm3D: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#101a3d'}}>
      <ThreeCanvas width={width} height={height} shadows
        camera={{fov: 46, near: 0.1, far: 900, position: [30, 20, 60]}}
        onCreated={({gl, scene}) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.28;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          scene.background = new THREE.Color('#1d2c5c');
        }}>
        <Scene frame={frame} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
