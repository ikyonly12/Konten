// CerpungFilmScene — proof SATU adegan film (bukan katalog sudut).
// Diagnosis 2026-12-21: proof 24 dtk = tur drone diorama; karakter kecil,
// wajah tak terbaca, biru kosong 37-72%. Di sini: satu adegan 9 dtk di atap
// gerbong, Elias vs Vex berhadapan, kamera setinggi mata, medium-close,
// wajah terbaca di ponsel, dunia (kereta melengkung, jendela hangat, bulan,
// salju tipis) terbaca di belakang mereka. Basis ruang CerpungFilm3D dipakai
// ulang utuh; yang diganti penyutradaraannya. Deterministik fungsi frame.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Post} from './CerpungStoryTest';
import {
  CardChar, Car, Loco, Viaduct, Rails, Lamps, Landscape, SkyLife,
  SnowStreaks, Steam, CURVE, curvePoint, curveYaw, roofChar,
} from './CerpungFilm3D';
import {makeHaloTexture, makePoolTexture} from './film3d/characterCard';

export const SCENE_FPS = 30;
export const SCENE_FRAMES = 300; // 10 detik

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: THREE.Vector3, b: THREE.Vector3, t: number) =>
  new THREE.Vector3(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));

// Blocking: Elias (kondektur) dan Vex (pembajak) berhadapan di atap gerbong
// makan (u=0.5). Jarak ~2,3 m. Kaki menapak lengkung atap (roofChar).
const U_ELIAS = 0.4969;
const U_VEX = 0.5031;
const LAT_ELIAS = 0.32;
const LAT_VEX = -0.28;
const H_ELIAS = 2.3;
const H_VEX = 2.38;

// Dialog (dari naskah pembajakan): siapa bicara pada frame berapa.
// 18-84 Vex, 96-156 Elias, 162-216 Rosa radio (reaksi), 222-264 Elias.
const speakingAt = (frame: number, who: 'vex' | 'elias') => {
  const spans: Record<string, [number, number][]> = {
    vex: [[12, 97]],
    elias: [[104, 160], [242, 288]],
  };
  return spans[who].some(([a, b]) => frame >= a && frame <= b) ? 1 : 0;
};

const Lantern: React.FC<{pos: THREE.Vector3; frame: number}> = ({pos, frame}) => {
  const flicker = 0.92 + 0.08 * Math.sin(frame * 0.7) * Math.sin(frame * 0.23);
  return (
    <group position={pos} scale={[0.62, 0.62, 0.62]}>
      <mesh position={[0, 0.34, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.3, 8]} />
        <meshStandardMaterial color="#2a2118" roughness={0.6} metalness={0.7} />
      </mesh>
      <mesh castShadow>
        <cylinderGeometry args={[0.17, 0.21, 0.42, 10]} />
        <meshStandardMaterial color="#8a6a34" roughness={0.35} metalness={0.85} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.125, 0.15, 0.3, 10]} />
        <meshStandardMaterial color="#fff0c8" emissive="#ffb45e" emissiveIntensity={2.4 * flicker} />
      </mesh>
      <sprite scale={[1.5, 1.5, 1]}>
        <spriteMaterial map={makeHaloTexture('#ffab4a')} transparent opacity={0.4}
          blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      {/* key hangat termotivasi lentera: menerangi wajah dari samping-bawah */}
      <pointLight intensity={13 * flicker} distance={11} decay={1.8} color="#ffab4a" />
      <mesh position={[0, -0.92, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.4, 2.2]} />
        <meshBasicMaterial map={makePoolTexture('#ff9a3c')} transparent opacity={0.34}
          blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

const Scene: React.FC<{frame: number}> = ({frame}) => {
  const camera = useThree((s) => s.camera);
  const eliasPos = roofChar(U_ELIAS, LAT_ELIAS);
  const vexPos = roofChar(U_VEX, LAT_VEX);
  const mid = eliasPos.clone().add(vexPos).multiplyScalar(0.5);
  const yawMid = curveYaw(0.5);
  // arah lateral (sisi kamera) dan arah sepanjang kereta
  const side = new THREE.Vector3(Math.cos(yawMid), 0, -Math.sin(yawMid));
  const along = new THREE.Vector3(Math.sin(yawMid), 0, Math.cos(yawMid));

  // --- Shot grammar satu adegan: coverage dialog film ---
  // Portrait 9:16: two-shot sejajar = karakter kecil/kepotong. Film memakai
  // OTS bergantian: bahu/kepala foreground besar, lawan medium-close wajah
  // terbaca, kereta melengkung + bulan di belakang subjek.
  // A (0-100): OTS Elias -> Vex bicara. B (101-170): reverse OTS Vex -> Elias
  // bicara. C (171-299): diagonal sisi berlawanan, radio Rosa + kalimat penutup.
  let camPos: THREE.Vector3;
  let look: THREE.Vector3;
  let eliasBack = false;
  let vexBack = false;
  if (frame < 101) {
    const t = ease(clamp01(frame / 100));
    eliasBack = true;
    camPos = eliasPos.clone().addScaledVector(along, lerp(-2.15, -1.85, t))
      .addScaledVector(side, lerp(1.05, 0.9, t)).add(new THREE.Vector3(0, 1.74, 0));
    look = vexPos.clone().addScaledVector(side, -0.12).add(new THREE.Vector3(0, 1.42, 0));
  } else if (frame < 171) {
    const t = ease(clamp01((frame - 101) / 69));
    vexBack = true;
    camPos = vexPos.clone().addScaledVector(along, lerp(1.7, 1.45, t))
      .addScaledVector(side, lerp(2.7, 2.45, t)).add(new THREE.Vector3(0, 1.74, 0));
    look = eliasPos.clone().addScaledVector(side, -0.35).add(new THREE.Vector3(0, 1.42, 0));
  } else {
    const t = ease(clamp01((frame - 171) / 128));
    // diagonal dari sisi berlawanan: kereta memanjang di belakang karakter,
    // bulan masuk frame sebagai rim dingin (180° sisanya dijelajahi)
    camPos = mid.clone().addScaledVector(side, lerp(-5.4, -4.9, t))
      .addScaledVector(along, lerp(-3.6, -3.1, t)).add(new THREE.Vector3(0, 2.05, 0));
    look = mid.clone().addScaledVector(along, 0.4).add(new THREE.Vector3(0, 1.28, 0));
  }
  camera.position.copy(camPos);
  camera.lookAt(look);

  const camYaw = (p: THREE.Vector3) => Math.atan2(camPos.x - p.x, camPos.z - p.z);
  const lanternPos = eliasPos.clone().addScaledVector(side, -0.38)
    .addScaledVector(along, 0.3).add(new THREE.Vector3(0, 0.78, 0));
  const locoU = 0.685;
  const steamOrigin = curvePoint(locoU, 0, 4.3).add(
    CURVE.getTangentAt(locoU).multiplyScalar(-4.6));

  return (
    <>
      <fogExp2 attach="fog" args={['#22335f', 0.0028]} />
      <hemisphereLight args={['#93b2e8', '#2a3358', 1.12]} />
      <directionalLight position={[-240, 50, 178]} intensity={2.3} color="#cfe0ff" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-70} shadow-camera-right={70}
        shadow-camera-top={70} shadow-camera-bottom={-70} shadow-camera-far={320}
        shadow-bias={-0.0016} shadow-normalBias={0.6} />
      <ambientLight intensity={0.24} color="#4a5f9e" />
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
      {/* dua karakter berhadapan: cheat 3/4 ke kamera, pupil saling menatap */}
      <CardChar who="conductor" position={eliasPos} height={H_ELIAS}
        camPos={camPos} frame={frame} poseSeed={1} back={eliasBack}
        faceYaw={camYaw(eliasPos) + 0.42} lookX={0.85}
        speaking={speakingAt(frame, 'elias')} />
      <CardChar who="hijacker" position={vexPos} height={H_VEX}
        camPos={camPos} frame={frame} poseSeed={5}
        faceYaw={camYaw(vexPos) - 0.42} lookX={-0.85} back={vexBack}
        speaking={speakingAt(frame, 'vex')} />
      <Lantern pos={lanternPos} frame={frame} />
      <Steam frame={frame} origin={steamOrigin} />
      {/* salju tipis close-up: densitas rendah, flake dekat kamera mati */}
      <SnowStreaks frame={frame} camPos={camPos} look={look} density={0.16} near={0} />
      <Post strength={0.5} threshold={0.85} vignette={0.18} />
    </>
  );
};

export const CerpungFilmScene: React.FC = () => {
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
