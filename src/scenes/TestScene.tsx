import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {clamp01, easeInOut, fbm, lerp, mulberry32} from '../lib/rng';

export const SEED = 20261220;
const terrainH = (x: number, z: number) => {
  const valley = Math.pow(Math.abs(x) / 26, 1.7) * 9; // walls rise left/right, portrait-friendly
  const hills = (fbm(x * 0.045 + 10, z * 0.045 + 10, SEED) - 0.5) * 7;
  const detail = (fbm(x * 0.22, z * 0.22, SEED + 7, 3) - 0.5) * 0.9;
  const clearing = Math.exp(-(x * x + (z + 2) * (z + 2)) / 55); // flat stage at focal point
  return (valley + hills + detail) * (1 - clearing * 0.92) - clearing * 0.4;
};

const Terrain: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(90, 110, 150, 180);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color('#2e5d3a'), cMid = new THREE.Color('#7a9a4e');
    const cRock = new THREE.Color('#6b6259'), cSnow = new THREE.Color('#e8eef2');
    const cSand = new THREE.Color('#b49b6d'), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = terrainH(x, z);
      pos.setY(i, h);
      const n = fbm(x * 0.35, z * 0.35, SEED + 31, 3);
      tmp.copy(cLow).lerp(cMid, clamp01(h / 5 + n * 0.35));
      if (h > 4.2) tmp.lerp(cRock, clamp01((h - 4.2) / 3));
      if (h > 8.5) tmp.lerp(cSnow, clamp01((h - 8.5) / 3.5));
      if (Math.abs(x) < 3.2 && z > -30) tmp.lerp(cSand, 0.55 * (1 - Math.abs(x) / 3.2)); // path/riverbed
      colors.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.95} metalness={0} flatShading />
    </mesh>
  );
};

const Instanced = ({count, placer, children}: {
  count: number;
  placer: (rng: () => number, i: number) => {p: [number, number, number]; s: number; r: number} | null;
  children: React.ReactNode;
}) => {
  const ref = React.useRef<THREE.InstancedMesh>(null!);
  const items = useMemo(() => {
    const rng = mulberry32(SEED + count);
    const out: {p: [number, number, number]; s: number; r: number}[] = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 30) {
      const it = placer(rng, out.length);
      if (it) out.push(it);
    }
    return out;
  }, [count, placer]);
  React.useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    items.forEach((it, i) => {
      e.set(0, it.r, 0); q.setFromEuler(e);
      m.compose(new THREE.Vector3(...it.p), q, new THREE.Vector3(it.s, it.s, it.s));
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [items]);
  return <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow>{children}</instancedMesh>;
};

const treePlacer = (rng: () => number) => {
  const x = (rng() - 0.5) * 76, z = -48 + rng() * 78;
  if (Math.abs(x) < 6.5 && z > -26) return null; // keep sightline clear
  const h = terrainH(x, z);
  if (h > 7.5) return null;
  const s = 0.8 + rng() * 1.5;
  return {p: [x, h + 1.65 * s, z] as [number, number, number], s, r: rng() * Math.PI * 2};
};
const rockPlacer = (rng: () => number) => {
  const x = (rng() - 0.5) * 60, z = -42 + rng() * 66;
  if (Math.abs(x) < 4 && z > -20) return null;
  return {p: [x, terrainH(x, z) + 0.1, z] as [number, number, number], s: 0.35 + rng() * 1.3, r: rng() * Math.PI * 2};
};

const Crystal: React.FC<{t: number}> = ({t}) => {
  const pulse = 1.55 + Math.sin(t * Math.PI * 2 * 0.7) * 0.45;
  return (
    <group position={[0, 0, -2]}>
      <mesh position={[0, 2.3 + Math.sin(t * Math.PI * 2) * 0.22, 0]} rotation={[0.15, t * Math.PI * 0.9, 0.1]} castShadow>
        <octahedronGeometry args={[1.45, 0]} />
        <meshStandardMaterial color="#123a4a" emissive="#22d3ee" emissiveIntensity={pulse}
          roughness={0.15} metalness={0.1} flatShading />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 + t * Math.PI * 0.5;
        return (
          <mesh key={i} position={[Math.cos(a) * 2.6, 1.1 + Math.sin(t * Math.PI * 2 + i * 1.7) * 0.35, Math.sin(a) * 2.6]}
            rotation={[t * 2 + i, t * 3 + i * 2, 0]}>
            <octahedronGeometry args={[0.34, 0]} />
            <meshStandardMaterial color="#2a1a3a" emissive="#c084fc" emissiveIntensity={1.5} flatShading />
          </mesh>
        );
      })}
      <pointLight position={[0, 2.6, 0]} intensity={34} distance={26} decay={1.8} color="#38e0ff" />
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.2, 2.45, 64]} />
        <meshBasicMaterial color="#67e8f9" transparent opacity={0.75} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

const Particles: React.FC<{t: number}> = ({t}) => {
  const {base, geo} = useMemo(() => {
    const N = 900, rng = mulberry32(SEED + 99);
    const base = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      base.set([(rng() - 0.5) * 44, rng() * 13 + 0.4, -40 + rng() * 52, rng() * Math.PI * 2], i * 4);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    return {base, geo};
  }, []);
  // Pure function of t: recompute positions from seed data each frame.
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z, ph] = [base[i * 4], base[i * 4 + 1], base[i * 4 + 2], base[i * 4 + 3]];
    pos.setXYZ(i,
      x + Math.sin(t * Math.PI * 2 * 0.6 + ph) * 0.9,
      y + Math.sin(t * Math.PI * 2 * 0.9 + ph * 2) * 0.55,
      z + Math.cos(t * Math.PI * 2 * 0.5 + ph) * 0.9);
  }
  pos.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.14} color="#ffe9a8" transparent opacity={0.9}
        blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation />
    </points>
  );
};

// Post: bloom (threshold>0.85 so only emissives glow) + vignette/grade shader + OutputPass (ACES+sRGB).
const GradeShader = {
  uniforms: {tDiffuse: {value: null}, uVignette: {value: 0.24}, uWarm: {value: 0.06}},
  vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uVignette; uniform float uWarm; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      float d = distance(vUv, vec2(0.5, 0.46));
      c.rgb *= smoothstep(0.95, 0.35, d * (1.0 + uVignette));
      c.rgb = mix(c.rgb, c.rgb * vec3(1.0 + uWarm, 1.0, 1.0 - uWarm), 0.6);
      c.rgb = (c.rgb - 0.5) * 1.06 + 0.5;
      gl_FragColor = c; }`,
};
const Post: React.FC = () => {
  const {gl, scene, camera, size} = useThree();
  const composer = useMemo(() => {
    const c = new EffectComposer(gl);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width, size.height), 0.55, 0.5, 0.85));
    c.addPass(new ShaderPass(GradeShader));
    c.addPass(new OutputPass());
    c.setSize(size.width, size.height);
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera]);
  // Render hook only — no clock/delta read; state already set purely from frame.
  useFrame(() => composer.render(), 1);
  return null;
};

const CameraRig: React.FC<{t: number}> = ({t}) => {
  const camera = useThree((s) => s.camera);
  const e = easeInOut(clamp01(t));
  const ang = lerp(-0.34, 0.30, e);
  const dist = lerp(27, 19.5, e);
  camera.position.set(Math.sin(ang) * dist, lerp(9.5, 6.2, e), -2 + Math.cos(ang) * dist);
  camera.lookAt(0, 2.6, -3.5);
  return null;
};

export const TestScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, durationInFrames} = useVideoConfig();
  const t = frame / Math.max(1, durationInFrames - 1); // 0..1 pure
  return (
    <AbsoluteFill style={{backgroundColor: '#0b1e2e'}}>
      <Audio src={staticFile('ambient.wav')} />
      <ThreeCanvas width={width} height={height} shadows
        gl={{antialias: true, powerPreference: 'high-performance'}}
        camera={{fov: 52, near: 0.1, far: 220, position: [0, 9, 25]}}
        onCreated={({gl, scene}) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          scene.background = new THREE.Color('#87b5d6');
          scene.fog = new THREE.Fog('#a8c8dd', 42, 115);
        }}>
        <CameraRig t={t} />
        {/* Lighting rig: warm key sun + cool sky fill + hemisphere bounce + crystal point */}
        <hemisphereLight args={['#bcd9ff', '#3d5a34', 0.85]} />
        <directionalLight position={[-18, 26, 12]} intensity={3.2} color="#ffd9a0" castShadow
          shadow-mapSize={[2048, 2048]} shadow-camera-left={-34} shadow-camera-right={34}
          shadow-camera-top={40} shadow-camera-bottom={-40} shadow-bias={-0.0004} />
        <directionalLight position={[20, 12, -18]} intensity={0.7} color="#7fb2ff" />
        <Terrain />
        <Instanced count={420} placer={treePlacer}>
          <coneGeometry args={[1.15, 3.6, 7]} />
          <meshStandardMaterial color="#24513a" roughness={0.9} flatShading />
        </Instanced>
        <Instanced count={140} placer={rockPlacer}>
          <dodecahedronGeometry args={[0.8, 0]} />
          <meshStandardMaterial color="#7d766c" roughness={1} flatShading />
        </Instanced>
        <Crystal t={t} />
        <Particles t={t} />
        <Post />
      </ThreeCanvas>
      {/* Lower-third caption zone (safe area), frame-driven fade */}
      <div style={{
        position: 'absolute', left: 64, right: 64, bottom: 190, textAlign: 'center',
        fontFamily: 'Noto Sans, sans-serif', fontWeight: 800, fontSize: 54, color: '#ffffff',
        textShadow: '0 3px 18px rgba(0,0,0,0.65)', opacity: clamp01((t - 0.12) / 0.18),
        transform: `translateY(${(1 - clamp01((t - 0.12) / 0.18)) * 26}px)`,
      }}>Lembah Kristal</div>
    </AbsoluteFill>
  );
};
