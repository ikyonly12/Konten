// characterCard — kartu karakter film cerpung (2D card di dunia 3D).
//
// Basis: styles/cerpung/bedah-kereta-4-karakter.md (archetype siluet,
// outline tebal, wajah besar, syal secondary, siku selalu menekuk) dan
// bedah-kereta-2-lighting.md (tiga lapis tepi: halo luar -> outline gelap
// -> rim terang DI DALAM outline, full-perimeter, warna identitas; pool
// cahaya sewarna rim di pijakan). Modul berdiri sendiri: tidak import
// dari CerpungTrain, hanya THREE.
//
// Konvensi pose (radian, sama dengan FK CerpungTrain):
//   armL/armR   sudut bahu dari vertikal ke bawah; 0 = lengan menggantung,
//               +1.57 = horizontal keluar, ~3.0 = ke atas kepala.
//               Positif selalu menjauhi badan (kiri/kanan simetris).
//   elbowL/R    tekukan siku ditambahkan ke sudut bahu (foreAng = arm +
//               elbow). Negatif = menekuk anatomis ke dalam/ke atas
//               (konvensi train, residu -0.55). |elbow| < 0.26 dipaksa
//               ke 0.26: siku TIDAK PERNAH lurus mati.
//   lean        roll badan mengelilingi pivot kaki, clamp +-0.35.
//   lookX       arah pandang -1..1 (pupil + alis + hidung bergeser).
//   mouth       bukaan mulut 0..1 (0 = senyum garis, 1 = terbuka lebar).
//   blink       mata tertutup lengkung ^ ^.
// back=true menggambar punggung (tanpa wajah) untuk turnaround/OTS:
// lengan kiri/kanan tertukar sisi layar seperti orang berbalik sungguhan.
//
// spec.scale = saran pengali tinggi dunia untuk koordinator saat memasang
// mesh; tekstur sendiri sudah mengenkode okupansi relatif (kid lebih
// pendek di kanvas, kepala lebih besar), jadi jangan dikalikan dua kali
// secara membabi buta — kalibrasi di still.
//
// Deterministik: fungsi murni dari (spec, pose, back). Tanpa Math.random,
// tanpa jam dinding. Texture di-cache per (nama+warna+pose terkuantisasi
// +back); cache dibatasi dan texture lama di-dispose.

import * as THREE from 'three';

export type FilmCharSpec = {
  name: string;
  skin: string;
  hair: string;
  top: string;
  topShade: string;
  pants: string;
  rim: string;
  scarf?: string;
  hat?: 'conductor' | 'mask' | 'none';
  scale?: number;
};

export type FilmCharPose = {
  armL: number;
  armR: number;
  elbowL: number;
  elbowR: number;
  lean: number;
  lookX: number;
  mouth: number;
  blink: boolean;
};

// Cast bawaan. Rim = identitas cahaya karakter (rim/halo/pool satu warna):
// conductor oranye hangat, hijacker merah, girl cyan, kid kuning.
export const FILM_CAST: Record<string, FilmCharSpec> = {
  conductor: {
    name: 'conductor', skin: '#f0b98c', hair: '#e8eaf2',
    top: '#2b4a8f', topShade: '#1a2f5e', pants: '#1c2a4e',
    rim: '#ffb45e', hat: 'conductor', scale: 1,
  },
  hijacker: {
    name: 'hijacker', skin: '#e8a878', hair: '#191921',
    top: '#5e2430', topShade: '#3c1420', pants: '#26222e',
    rim: '#ff4d5e', hat: 'mask', scale: 1.03,
  },
  girl: {
    name: 'girl', skin: '#f6c39a', hair: '#5e3013',
    top: '#1d8a7d', topShade: '#14665c', pants: '#33549e',
    rim: '#59e6f7', scarf: '#e63b4e', hat: 'none', scale: 0.94,
  },
  kid: {
    name: 'kid', skin: '#f8c69c', hair: '#2a1c14',
    top: '#3f7fd6', topShade: '#2c5da3', pants: '#e8eef7',
    rim: '#ffe27a', hat: 'none', scale: 0.75,
  },
};

/* ================= warna ================= */

type RGB = {r: number; g: number; b: number};

function parseColor(hex: string): RGB {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
  const n = parseInt(h, 16);
  if (Number.isNaN(n) || h.length !== 6) return {r: 255, g: 255, b: 255};
  return {r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255};
}
const css = (c: RGB, a = 1): string =>
  `rgba(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)},${a})`;
const mix = (a: RGB, b: RGB, t: number): RGB => ({
  r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t,
});
const shade = (c: RGB, f: number): RGB => ({
  r: Math.min(255, c.r * f), g: Math.min(255, c.g * f), b: Math.min(255, c.b * f),
});
const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/* ================= proporsi per archetype ================= */
// Satuan kanvas 512x768, kaki menempel di FEET_Y. Bukan satu template:
// conductor = kotak otoritas (kepala+topi ~20%, torso lebar, kaki pendek),
// hijacker = stick kurus (torso sempit, kaki panjang stance lebar),
// girl = segitiga (kepala besar, coat melebar ke bawah, syal panjang),
// kid = kecil kepala ~30% total. Nama tak dikenal -> archetype sedang.

const W = 512;
const H = 768;
const FEET_Y = 726;
const CX = W / 2;

type Proportions = {
  totalH: number;      // tinggi total di kanvas (okupansi relatif)
  headR: number;       // jari-jari kepala
  shoulderHalf: number;
  hipHalf: number;
  legLen: number;      // pinggul -> kaki
  legW: number;        // ketebalan kaki
  stance: number;      // jarak kaki dari sumbu tengah
  upperArm: number;
  foreArm: number;
  armW: number;
  belly: number;       // tonjolan perut/trapesium torso 0..1
};

const PROPORTIONS: Record<string, Proportions> = {
  conductor: {totalH: 676, headR: 66, shoulderHalf: 94, hipHalf: 86,
    legLen: 178, legW: 46, stance: 46, upperArm: 92, foreArm: 82, armW: 44, belly: 0.55},
  hijacker: {totalH: 696, headR: 57, shoulderHalf: 60, hipHalf: 52,
    legLen: 246, legW: 34, stance: 62, upperArm: 104, foreArm: 94, armW: 32, belly: 0.05},
  girl: {totalH: 640, headR: 77, shoulderHalf: 63, hipHalf: 94,
    legLen: 172, legW: 36, stance: 42, upperArm: 84, foreArm: 76, armW: 34, belly: 0.3},
  kid: {totalH: 548, headR: 83, shoulderHalf: 57, hipHalf: 62,
    legLen: 138, legW: 36, stance: 40, upperArm: 68, foreArm: 60, armW: 32, belly: 0.25},
};
const DEFAULT_PROP: Proportions = {totalH: 656, headR: 68, shoulderHalf: 74,
  hipHalf: 70, legLen: 176, legW: 40, stance: 48, upperArm: 92, foreArm: 82,
  armW: 38, belly: 0.2};

const propOf = (spec: FilmCharSpec): Proportions =>
  PROPORTIONS[spec.name] ?? DEFAULT_PROP;

/* ================= primitif gambar ================= */

type Ctx = CanvasRenderingContext2D;
type Pt = {x: number; y: number};

function gradY(c: Ctx, y0: number, y1: number, a: string, b: string): CanvasGradient {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}

/** Isi path aktif dengan gradasi + outline tebal warna keluarga rim. */
function fillStroke(c: Ctx, outline: string, fill: string | CanvasGradient, lw = 9): void {
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = lw;
  c.strokeStyle = outline;
  c.lineJoin = 'round';
  c.stroke();
}

function ellipse(c: Ctx, outline: string, x: number, y: number, rx: number, ry: number,
  fill: string | CanvasGradient, lw = 9): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  fillStroke(c, outline, fill, lw);
}

function roundRectPath(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** Tabung kontinu ber-outline (lengan/kaki/syal): sendi tidak digambar. */
function capsule(c: Ctx, outline: string, x1: number, y1: number, x2: number, y2: number,
  color: string, width: number): void {
  c.lineCap = 'round';
  for (const [w, col] of [[width + 15, outline], [width, color]] as const) {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
  // highlight sempit sisi atas tabung -> volume, bukan bidang flat
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const px = (-dy / len) * width * 0.22, py = (dx / len) * width * 0.22 - width * 0.1;
  c.beginPath();
  c.moveTo(x1 + px, y1 + py);
  c.lineTo(x2 + px, y2 + py);
  c.lineWidth = Math.max(3, width * 0.24);
  c.strokeStyle = 'rgba(255,255,255,0.16)';
  c.stroke();
}

/* ================= bagian karakter ================= */

type Rig = {
  spec: FilmCharSpec;
  p: Proportions;
  outline: string;
  head: Pt;          // pusat kepala
  neckY: number;
  shoulderY: number;
  hipY: number;
  back: boolean;
  pose: FilmCharPose;
};

function armPoints(rig: Rig, side: 'L' | 'R'): {sh: Pt; el: Pt; wr: Pt; handAng: number} {
  const {p, pose, back} = rig;
  // Punggung: lengan kiri karakter tampil di sisi kanan layar.
  const screenSide = back ? (side === 'L' ? 'R' : 'L') : side;
  const sgn = screenSide === 'L' ? -1 : 1;
  const arm = side === 'L' ? pose.armL : pose.armR;
  let elbow = side === 'L' ? pose.elbowL : pose.elbowR;
  // Siku tidak pernah lurus mati: residu tekukan minimum 0.26 rad.
  if (Math.abs(elbow) < 0.26) elbow = elbow < 0 ? -0.26 : (elbow > 0 ? 0.26 : -0.26);
  const sh: Pt = {x: CX + sgn * p.shoulderHalf * 0.92, y: rig.shoulderY};
  const dir = (ang: number, len: number): Pt => ({
    x: sgn * Math.sin(ang) * len, y: Math.cos(ang) * len,
  });
  const d1 = dir(arm, p.upperArm);
  const el: Pt = {x: sh.x + d1.x, y: sh.y + d1.y};
  const foreAng = arm + elbow;
  const d2 = dir(foreAng, p.foreArm);
  const wr: Pt = {x: el.x + d2.x, y: el.y + d2.y};
  return {sh, el, wr, handAng: foreAng};
}

function drawHand(c: Ctx, rig: Rig, wr: Pt, handAng: number, side: 'L' | 'R'): void {
  const screenSide = rig.back ? (side === 'L' ? 'R' : 'L') : side;
  const sgn = screenSide === 'L' ? -1 : 1;
  const ux = sgn * Math.sin(handAng), uy = Math.cos(handAng);
  const px = -uy, py = ux;
  const palm: Pt = {x: wr.x + ux * 14, y: wr.y + uy * 14};
  const skin = rig.spec.skin;
  const r = rig.p.armW * 0.52;
  // jari mitten: 3 kapsul pendek menyebar + ibu jari (siluet bersih)
  for (let i = -1; i <= 1; i++) {
    const bx = palm.x + px * i * r * 0.62 + ux * r * 0.5;
    const by = palm.y + py * i * r * 0.62 + uy * r * 0.5;
    capsule(c, rig.outline, bx, by,
      bx + ux * r * 1.15 + px * i * r * 0.34,
      by + uy * r * 1.15 + py * i * r * 0.34, skin, r * 0.52);
  }
  capsule(c, rig.outline,
    palm.x - px * sgn * r * 0.7, palm.y - py * sgn * r * 0.7,
    palm.x - px * sgn * r * 1.25 + ux * r * 0.55,
    palm.y - py * sgn * r * 1.25 + uy * r * 0.55, skin, r * 0.55);
  ellipse(c, rig.outline, palm.x, palm.y, r, r * 0.92,
    gradY(c, palm.y - r, palm.y + r, css(shade(parseColor(skin), 1.08)), skin), 7);
}

function drawArm(c: Ctx, rig: Rig, side: 'L' | 'R'): void {
  const {sh, el, wr, handAng} = armPoints(rig, side);
  const sleeve = css(mix(parseColor(rig.spec.top), parseColor(rig.spec.topShade), 0.45));
  capsule(c, rig.outline, sh.x, sh.y, el.x, el.y, sleeve, rig.p.armW);
  capsule(c, rig.outline, el.x, el.y, wr.x, wr.y, sleeve, rig.p.armW * 0.86);
  // lipatan siku = garis AO, bukan lingkaran sendi terekspos
  c.beginPath();
  c.arc(el.x, el.y, rig.p.armW * 0.34, 0, Math.PI * 2);
  c.fillStyle = 'rgba(0,0,0,0.18)';
  c.fill();
  // manset
  const sgn = (rig.back ? side === 'R' : side === 'L') ? -1 : 1;
  const ux = sgn * Math.sin(handAng), uy = Math.cos(handAng);
  capsule(c, rig.outline, wr.x - ux * 16, wr.y - uy * 16, wr.x + ux * 4, wr.y + uy * 4,
    rig.spec.name === 'conductor' ? '#f0e0c2' : css(shade(parseColor(rig.spec.topShade), 1.25)),
    rig.p.armW * 0.9);
  drawHand(c, rig, wr, handAng, side);
}

function drawLegs(c: Ctx, rig: Rig): void {
  const {p, spec} = rig;
  const shoe = spec.name === 'kid' ? '#e63b4e' : '#241a20';
  for (const sgn of [-1, 1] as const) {
    const hip: Pt = {x: CX + sgn * p.hipHalf * 0.52, y: rig.hipY};
    const foot: Pt = {x: CX + sgn * p.stance, y: FEET_Y};
    const knee: Pt = {x: lerp(hip.x, foot.x, 0.5) + sgn * 5, y: lerp(hip.y, foot.y, 0.52)};
    const pantsCol = css(mix(parseColor(spec.pants), parseColor(spec.topShade), 0.18));
    capsule(c, rig.outline, hip.x, hip.y, knee.x, knee.y, pantsCol, p.legW);
    capsule(c, rig.outline, knee.x, knee.y, foot.x, foot.y - 16, spec.pants, p.legW * 0.88);
    // sepatu oval, ujung keluar
    roundRectPath(c, foot.x - p.legW * 0.72 + sgn * 6, foot.y - 30, p.legW * 1.62, 34, 15);
    fillStroke(c, rig.outline, gradY(c, foot.y - 30, foot.y + 4,
      css(shade(parseColor(shoe), 1.35)), shoe), 8);
    roundRectPath(c, foot.x - p.legW * 0.72 + sgn * 6, foot.y - 6, p.legW * 1.62, 10, 5);
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.fill();
  }
}

/** Syal: ekor panjang melengkung (secondary), fungsi murni pose. */
function drawScarfTail(c: Ctx, rig: Rig): void {
  const {spec, p, pose} = rig;
  if (!spec.scarf) return;
  const isGirl = spec.name === 'girl';
  const len = isGirl ? p.totalH * 0.52 : p.totalH * 0.3;
  // kibar melawan lean + terangkat saat lengan kiri naik; gelombang berjalan
  const sway = -pose.lean * 260 - Math.max(0, pose.armL) * 14;
  const lift = clamp(Math.abs(pose.lean) * 90, 0, 34);
  const x0 = CX - p.shoulderHalf * 0.42;
  const y0 = rig.neckY + 16;
  const x1 = x0 - len * 0.55 + sway * 0.5;
  const y1 = y0 + len * 0.34 - lift;
  const x2 = x0 - len * 0.34 + sway;
  const y2 = y0 + len * 0.86 - lift * 1.6;
  const w0 = isGirl ? 36 : 26;
  const pts: Pt[] = [];
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const mt = 1 - t;
    pts.push({
      x: mt * mt * x0 + 2 * mt * t * x1 + t * t * x2 + Math.sin(t * 5.2 + pose.lean * 4) * 7 * t,
      y: mt * mt * y0 + 2 * mt * t * y1 + t * t * y2,
    });
  }
  // rantai kapsul menipis dua pass: outline utuh dulu, isi di atasnya,
  // supaya tidak terlihat bersegmen; dua garis terang dekat ujung
  for (let i = 0; i < N; i++) {
    const wdt = lerp(w0, w0 * 0.66, i / N);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(pts[i].x, pts[i].y);
    c.lineTo(pts[i + 1].x, pts[i + 1].y);
    c.lineWidth = wdt + 15;
    c.strokeStyle = rig.outline;
    c.stroke();
  }
  for (let i = 0; i < N; i++) {
    const wdt = lerp(w0, w0 * 0.66, i / N);
    c.beginPath();
    c.moveTo(pts[i].x, pts[i].y);
    c.lineTo(pts[i + 1].x, pts[i + 1].y);
    c.lineWidth = wdt;
    c.strokeStyle = i === N - 2
      ? css(shade(parseColor(spec.scarf), 1.4)) : spec.scarf;
    c.stroke();
  }
  // rumbai ujung
  const end = pts[N];
  const prev = pts[N - 1];
  const dx = end.x - prev.x, dy = end.y - prev.y;
  const dl = Math.hypot(dx, dy) || 1;
  for (let i = -1; i <= 1; i++) {
    capsule(c, rig.outline, end.x + (-dy / dl) * i * 8, end.y + (dx / dl) * i * 8,
      end.x + (dx / dl) * 20 + (-dy / dl) * i * 11,
      end.y + (dy / dl) * 20 + (dx / dl) * i * 11, spec.scarf, 7);
  }
}

function torsoPath(c: Ctx, rig: Rig, topY: number, botY: number): void {
  const {p} = rig;
  const sh = p.shoulderHalf, hip = p.hipHalf;
  const belly = p.belly * 16;
  c.beginPath();
  c.moveTo(CX - sh, topY + 18);
  c.quadraticCurveTo(CX, topY - 16, CX + sh, topY + 18);
  c.quadraticCurveTo(CX + sh + belly, lerp(topY, botY, 0.55), CX + hip, botY - 14);
  c.quadraticCurveTo(CX, botY + 16, CX - hip, botY - 14);
  c.quadraticCurveTo(CX - sh - belly, lerp(topY, botY, 0.55), CX - sh, topY + 18);
  c.closePath();
}

function drawTorso(c: Ctx, rig: Rig): void {
  const {p, spec, back} = rig;
  const topY = rig.shoulderY - 26;
  const botY = rig.hipY + 34;
  const sh = p.shoulderHalf, hip = p.hipHalf;
  const belly = p.belly * 16;
  torsoPath(c, rig, topY, botY);
  fillStroke(c, rig.outline, gradY(c, topY, botY, spec.top, spec.topShade), 10);
  // shading sisi kanan + AO bawah: tidak ada bidang flat besar
  c.save();
  torsoPath(c, rig, topY, botY);
  c.clip();
  const side = c.createLinearGradient(CX - sh, 0, CX + sh + belly, 0);
  side.addColorStop(0, 'rgba(255,255,255,0.14)');
  side.addColorStop(0.45, 'rgba(255,255,255,0)');
  side.addColorStop(1, 'rgba(6,4,24,0.34)');
  c.fillStyle = side;
  c.fillRect(CX - sh - belly - 4, topY - 20, (sh + belly) * 2 + 8, botY - topY + 44);
  c.fillStyle = 'rgba(6,4,24,0.22)';
  c.beginPath();
  c.ellipse(CX, botY + 6, hip, 34, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();

  const midY = lerp(topY, botY, 0.5);
  if (back) {
    // jahitan tengah punggung + belahan coat bawah
    c.beginPath();
    c.moveTo(CX, topY + 26);
    c.lineTo(CX, botY - 52);
    c.lineWidth = 5;
    c.strokeStyle = 'rgba(0,0,0,0.35)';
    c.lineCap = 'round';
    c.stroke();
    c.beginPath();
    c.moveTo(CX, botY - 52);
    c.lineTo(CX - 12, botY + 4);
    c.moveTo(CX, botY - 52);
    c.lineTo(CX + 12, botY + 4);
    c.lineWidth = 6;
    c.strokeStyle = rig.outline;
    c.stroke();
    if (spec.name === 'conductor') {
      roundRectPath(c, CX - hip * 0.92, botY - 58, hip * 1.84, 30, 9);
      fillStroke(c, rig.outline, '#141c33', 7);
    }
    return;
  }

  if (spec.name === 'conductor') {
    // seragam: kancing emas, lencana, ikat pinggang
    for (let i = 0; i < 4; i++) {
      ellipse(c, rig.outline, CX, topY + 66 + i * 52, 10, 10, '#ffd968', 5);
    }
    roundRectPath(c, CX + sh * 0.42, topY + 62, 52, 36, 8);
    fillStroke(c, rig.outline, '#ffd968', 6);
    c.fillStyle = '#1c3266';
    c.font = '900 24px "Noto Sans", sans-serif';
    c.textAlign = 'center';
    c.fillText('C', CX + sh * 0.42 + 26, topY + 88);
    roundRectPath(c, CX - hip * 0.94, botY - 58, hip * 1.88, 32, 9);
    fillStroke(c, rig.outline, '#141c33', 7);
    roundRectPath(c, CX - 24, botY - 53, 48, 22, 6);
    fillStroke(c, rig.outline, '#ffd968', 5);
  } else if (spec.name === 'hijacker') {
    // coat: kerah V gelap, ritsleting, tali diagonal, ikat pinggang
    c.beginPath();
    c.moveTo(CX - sh * 0.62, topY + 8);
    c.lineTo(CX, midY - 6);
    c.lineTo(CX + sh * 0.62, topY + 8);
    c.lineTo(CX + sh * 0.9, topY + 8);
    c.lineTo(CX, botY - 40);
    c.lineTo(CX - sh * 0.9, topY + 8);
    c.closePath();
    fillStroke(c, rig.outline, css(shade(parseColor(spec.topShade), 0.72)), 7);
    capsule(c, rig.outline, CX - sh * 0.72, topY + 90, CX + sh * 0.72, botY - 96,
      '#2a2438', 20);
    roundRectPath(c, CX - hip * 0.94, botY - 54, hip * 1.88, 28, 8);
    fillStroke(c, rig.outline, '#191921', 7);
    roundRectPath(c, CX - 20, botY - 50, 40, 20, 5);
    fillStroke(c, rig.outline, '#c9ccd4', 5);
  } else if (spec.name === 'girl') {
    // coat segitiga: kancing tengah, saku, hem bergaris
    for (let i = 0; i < 3; i++) {
      ellipse(c, rig.outline, CX, midY + 6 + i * 48, 9, 9, '#fff3d6', 5);
    }
    for (const sgn of [-1, 1] as const) {
      roundRectPath(c, CX + sgn * hip * 0.52 - 26, botY - 92, 52, 40, 9);
      fillStroke(c, rig.outline, css(shade(parseColor(spec.topShade), 1.18)), 6);
    }
    c.beginPath();
    c.moveTo(CX - hip * 0.9, botY - 30);
    c.quadraticCurveTo(CX, botY - 12, CX + hip * 0.9, botY - 30);
    c.lineWidth = 8;
    c.strokeStyle = 'rgba(255,243,214,0.8)';
    c.stroke();
  } else if (spec.name === 'kid') {
    // garis piyama + kantong dada
    c.save();
    torsoPath(c, rig, topY, botY);
    c.clip();
    for (let i = 0; i < 4; i++) {
      c.fillStyle = 'rgba(255,255,255,0.72)';
      c.fillRect(CX - sh - belly - 4, topY + 74 + i * 52, (sh + belly) * 2 + 8, 20);
    }
    c.restore();
    roundRectPath(c, CX + sh * 0.18, topY + 96, 44, 38, 8);
    fillStroke(c, rig.outline, '#ffe27a', 6);
    ellipse(c, rig.outline, CX, topY + 62, 9, 9, '#ffffff', 5);
  } else {
    capsule(c, rig.outline, CX, topY + 40, CX, botY - 30,
      css(shade(parseColor(spec.topShade), 0.8)), 10);
  }
}

function drawFace(c: Ctx, rig: Rig): void {
  const {p, spec, pose} = rig;
  const {x: hx, y: hy} = rig.head;
  const r = p.headR;
  const masked = spec.hat === 'mask';
  const look = clamp(pose.lookX, -1, 1);
  const eyeDX = r * 0.38;
  const eyeY = hy - r * 0.04;
  const eyeRX = r * 0.17, eyeRY = r * 0.22;

  if (!masked && (spec.name === 'girl' || spec.name === 'kid')) {
    for (const sgn of [-1, 1] as const) {
      c.beginPath();
      c.ellipse(hx + sgn * r * 0.58, hy + r * 0.34, r * 0.2, r * 0.12, 0, 0, Math.PI * 2);
      c.fillStyle = 'rgba(244,120,120,0.42)';
      c.fill();
    }
  }
  for (const sgn of [-1, 1] as const) {
    const ex = hx + sgn * eyeDX + look * r * 0.06;
    if (pose.blink) {
      c.beginPath();
      c.arc(ex, eyeY - eyeRY * 0.25, eyeRX * 1.05, Math.PI * 0.12, Math.PI * 0.88);
      c.lineWidth = Math.max(5, r * 0.09);
      c.strokeStyle = masked ? '#ffffff' : rig.outline;
      c.lineCap = 'round';
      c.stroke();
    } else {
      ellipse(c, rig.outline, ex, eyeY, eyeRX, eyeRY, '#f4f8fc', 5);
      const px = ex + look * eyeRX * 0.52;
      const py = eyeY + eyeRY * 0.08;
      ellipse(c, rig.outline, px, py, eyeRX * 0.52, eyeRY * 0.55, '#20203c', 1);
      ellipse(c, rig.outline, px + eyeRX * 0.2, py - eyeRY * 0.24,
        eyeRX * 0.2, eyeRY * 0.2, '#ffffff', 1);
    }
    // alis: conductor putih tebal, hijacker miring marah, lain melengkung
    const browY = eyeY - eyeRY - r * 0.17;
    c.beginPath();
    if (masked) {
      c.moveTo(ex - sgn * eyeRX * 1.25, browY + r * 0.1);
      c.lineTo(ex + sgn * eyeRX * 1.25, browY - r * 0.09);
    } else {
      c.moveTo(ex - eyeRX * 1.2, browY + r * 0.04);
      c.quadraticCurveTo(ex + look * r * 0.04, browY - r * 0.1, ex + eyeRX * 1.2, browY + r * 0.04);
    }
    c.lineWidth = spec.name === 'conductor' ? r * 0.17 : Math.max(5, r * 0.1);
    c.strokeStyle = masked ? '#0d0d14' : spec.hair;
    c.lineCap = 'round';
    c.stroke();
  }
  if (spec.name === 'conductor') {
    for (const sgn of [-1, 1] as const) {
      c.beginPath();
      c.arc(hx + sgn * eyeDX, eyeY, eyeRX * 1.65, 0, Math.PI * 2);
      c.lineWidth = 5;
      c.strokeStyle = '#c9a24a';
      c.stroke();
    }
    c.beginPath();
    c.moveTo(hx - eyeDX + eyeRX * 1.65, eyeY);
    c.lineTo(hx + eyeDX - eyeRX * 1.65, eyeY);
    c.stroke();
  }
  if (!masked) {
    // hidung: satu lengkung kecil
    c.beginPath();
    c.arc(hx + look * r * 0.1, hy + r * 0.3, r * 0.11, Math.PI * 0.15, Math.PI * 0.95);
    c.lineWidth = Math.max(4, r * 0.06);
    c.strokeStyle = css(shade(parseColor(spec.skin), 0.72));
    c.lineCap = 'round';
    c.stroke();
  }
  // mulut: 0 senyum garis -> 1 terbuka lebar (trapesium + gigi + lidah)
  const mouth = clamp(pose.mouth, 0, 1);
  const mx = hx + look * r * 0.08;
  const my = hy + r * (masked ? 0.52 : 0.58);
  if (mouth < 0.07) {
    c.beginPath();
    c.arc(mx, my - r * 0.16, r * 0.3, Math.PI * 0.18, Math.PI * 0.82);
    c.lineWidth = Math.max(5, r * 0.09);
    c.strokeStyle = masked ? '#e8e2d4' : '#5b2430';
    c.lineCap = 'round';
    c.stroke();
  } else {
    const mw = r * (masked ? 0.2 + mouth * 0.2 : 0.3 + mouth * 0.3);
    const mh = r * (masked ? 0.07 + mouth * 0.26 : 0.1 + mouth * 0.42);
    c.beginPath();
    c.ellipse(mx, my, mw, mh, 0, 0, Math.PI * 2);
    fillStroke(c, rig.outline, '#5b2430', 6);
    c.save();
    c.beginPath();
    c.ellipse(mx, my, mw, mh, 0, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#ffffff';
    c.fillRect(mx - mw, my - mh, mw * 2, mh * 0.52);
    c.beginPath();
    c.ellipse(mx, my + mh * 0.72, mw * 0.58, mh * 0.42, 0, 0, Math.PI * 2);
    c.fillStyle = '#e77d8c';
    c.fill();
    c.restore();
  }
}

function drawHead(c: Ctx, rig: Rig): void {
  const {p, spec, back} = rig;
  const {x: hx, y: hy} = rig.head;
  const r = p.headR;
  const hairGrad = gradY(c, hy - r, hy + r,
    css(shade(parseColor(spec.hair), 1.3)), css(shade(parseColor(spec.hair), 0.72)));

  // rambut panjang girl: panel sisi di belakang bahu (depan & belakang)
  if (spec.name === 'girl') {
    for (const sgn of [-1, 1] as const) {
      capsule(c, rig.outline, hx + sgn * r * 0.88, hy - r * 0.25,
        hx + sgn * r * 1.02, hy + r * 1.95, css(mix(parseColor(spec.hair),
          parseColor('#8a4c24'), 0.35)), r * 0.62);
    }
  }
  // telinga
  if (spec.hat !== 'mask') {
    for (const sgn of [-1, 1] as const) {
      ellipse(c, rig.outline, hx + sgn * (r - 3), hy + r * 0.14, r * 0.2, r * 0.24,
        spec.skin, 7);
    }
  }
  // kepala: gradasi sferis (terang kiri-atas, bayangan kanan-bawah)
  const fg = c.createRadialGradient(hx - r * 0.34, hy - r * 0.42, r * 0.2, hx, hy, r * 1.18);
  fg.addColorStop(0, css(shade(parseColor(spec.skin), 1.1)));
  fg.addColorStop(0.68, spec.skin);
  fg.addColorStop(1, css(shade(parseColor(spec.skin), 0.8)));
  ellipse(c, rig.outline, hx, hy, r, r * 0.96, back ? hairGrad : fg, 10);
  // AO bawah dagu
  if (!back) {
    c.beginPath();
    c.ellipse(hx, hy + r * 0.88, r * 0.52, r * 0.16, 0, 0, Math.PI);
    c.fillStyle = 'rgba(90,40,30,0.2)';
    c.fill();
  }

  if (spec.hat === 'mask') {
    // balaclava: hood gelap menutup kepala, pita mata kulit, celah mulut
    c.save();
    c.beginPath();
    c.ellipse(hx, hy, r - 3, r * 0.96 - 3, 0, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = gradY(c, hy - r, hy + r, '#33333f', '#17171f');
    c.fillRect(hx - r, hy - r, r * 2, r * 2);
    // garis rajut balaclava kontras rendah
    c.strokeStyle = 'rgba(255,255,255,0.07)';
    c.lineWidth = 4;
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.moveTo(hx + i * r * 0.3, hy - r);
      c.lineTo(hx + i * r * 0.3, hy + r);
      c.stroke();
    }
    if (!back) {
      c.fillStyle = fg;
      roundRectPath(c, hx - r * 0.74, hy - r * 0.3, r * 1.48, r * 0.52, r * 0.26);
      c.fill();
      c.fillStyle = css(shade(parseColor(spec.skin), 0.88));
      roundRectPath(c, hx - r * 0.44, hy + r * 0.36, r * 0.88, r * 0.44, r * 0.2);
      c.fill();
    }
    c.restore();
    c.beginPath();
    c.ellipse(hx, hy, r - 3, r * 0.96 - 3, 0, 0, Math.PI * 2);
    c.lineWidth = 8;
    c.strokeStyle = rig.outline;
    c.stroke();
    if (back) {
      // simpul hood belakang
      capsule(c, rig.outline, hx - 8, hy + r * 0.8, hx - r * 0.5, hy + r * 1.35, '#23232e', 20);
      capsule(c, rig.outline, hx + 8, hy + r * 0.8, hx + r * 0.42, hy + r * 1.3, '#23232e', 20);
    }
  } else if (spec.hat === 'conductor') {
    if (!back) {
      // janggut putih (mulut tetap terlihat di atasnya) + kumis
      c.beginPath();
      c.ellipse(hx, hy + r * 0.6, r * 0.88, r * 0.6, 0, 0, Math.PI);
      fillStroke(c, rig.outline, gradY(c, hy + r * 0.4, hy + r * 1.45, '#f4f6fb', '#c3c8d4'), 8);
      c.beginPath();
      c.ellipse(hx, hy + r * 0.44, r * 0.4, r * 0.14, 0, 0, Math.PI * 2);
      fillStroke(c, rig.outline, '#eef1f8', 6);
    } else {
      // rambut putih belakang + sisi
      c.beginPath();
      c.ellipse(hx, hy + r * 0.55, r * 0.86, r * 0.62, 0, 0, Math.PI);
      fillStroke(c, rig.outline, gradY(c, hy, hy + r * 1.2, '#eef1f8', '#c3c8d4'), 8);
    }
    // topi kondektur: mahkota + visor + lencana emas
    roundRectPath(c, hx - r * 1.0, hy - r * 1.34, r * 2.0, r * 0.68, r * 0.26);
    fillStroke(c, rig.outline, gradY(c, hy - r * 1.28, hy - r * 0.66, '#2b4a8f', '#16294f'), 9);
    roundRectPath(c, hx - r * 1.12, hy - r * 0.8, r * 2.24, r * 0.27, r * 0.12);
    fillStroke(c, rig.outline, '#101c38', 8);
    if (!back) ellipse(c, rig.outline, hx, hy - r * 0.98, r * 0.17, r * 0.17, '#ffd968', 5);
    // salju tipis di atas topi (dunia malam bersalju)
    c.beginPath();
    c.ellipse(hx - r * 0.2, hy - r * 1.27, r * 0.55, r * 0.13, 0, Math.PI, Math.PI * 2);
    c.fillStyle = 'rgba(240,246,255,0.9)';
    c.fill();
  } else if (spec.name === 'girl') {
    // poni + bando; belakang: rambut penuh menutup kepala
    c.beginPath();
    c.ellipse(hx, hy - r * 0.3, r - 2, r * 0.78, 0, Math.PI * 1.02, Math.PI * 1.98);
    c.quadraticCurveTo(hx + r * 0.3, hy - r * 0.52, hx - r * 0.1, hy - r * 0.58);
    c.quadraticCurveTo(hx - r * 0.62, hy - r * 0.5, hx - r + 4, hy - r * 0.3);
    c.closePath();
    fillStroke(c, rig.outline, hairGrad, 8);
    if (!back) {
      roundRectPath(c, hx - r * 0.84, hy - r * 0.78, r * 1.68, r * 0.2, r * 0.1);
      fillStroke(c, rig.outline, spec.scarf ?? '#e63b4e', 6);
      ellipse(c, rig.outline, hx + r * 0.72, hy - r * 0.86, r * 0.16, r * 0.16, '#ffd968', 5);
    }
  } else if (spec.name === 'kid') {
    c.beginPath();
    c.ellipse(hx, hy - r * 0.32, r - 2, r * 0.76, 0, Math.PI * 1.03, Math.PI * 1.97);
    c.quadraticCurveTo(hx + r * 0.42, hy - r * 0.5, hx - r * 0.05, hy - r * 0.56);
    c.quadraticCurveTo(hx - r * 0.66, hy - r * 0.46, hx - r + 4, hy - r * 0.28);
    c.closePath();
    fillStroke(c, rig.outline, hairGrad, 8);
    // jambul cowlick = tanda baca siluet
    capsule(c, rig.outline, hx + r * 0.18, hy - r * 0.94, hx + r * 0.52, hy - r * 1.22,
      spec.hair, r * 0.3);
    ellipse(c, rig.outline, hx + r * 0.56, hy - r * 1.24, r * 0.17, r * 0.17, spec.hair, 6);
  } else if (!back) {
    c.beginPath();
    c.ellipse(hx, hy - r * 0.34, r - 2, r * 0.72, 0, Math.PI * 1.04, Math.PI * 1.96);
    c.quadraticCurveTo(hx, hy - r * 0.62, hx - r + 4, hy - r * 0.32);
    c.closePath();
    fillStroke(c, rig.outline, hairGrad, 8);
  }
  if (!back) drawFace(c, rig);
}

function drawCharacter(c: Ctx, spec: FilmCharSpec, pose: FilmCharPose, back: boolean): void {
  const p = propOf(spec);
  const outline = css(mix(parseColor('#141126'), shade(parseColor(spec.rim), 0.32), 0.42));
  const topY = FEET_Y - p.totalH;
  const head: Pt = {x: CX, y: topY + p.headR * 1.12};
  const rig: Rig = {
    spec, p, outline, head, back, pose,
    neckY: head.y + p.headR * 0.92,
    shoulderY: head.y + p.headR * 1.28,
    hipY: FEET_Y - p.legLen,
  };
  c.save();
  // margin aman: lengan horizontal penuh tidak boleh terpotong tepi kanvas
  c.translate(CX, FEET_Y);
  c.scale(0.9, 0.9);
  // roll badan mengelilingi pivot kaki
  c.rotate(clamp(pose.lean, -0.35, 0.35));
  c.translate(-CX, -FEET_Y);
  // urutan gambar: syal belakang < lengan jauh < kaki < torso < kepala
  // < lengan dekat < syal depan (lilitan leher)
  drawScarfTail(c, rig);
  drawArm(c, rig, 'R');
  drawLegs(c, rig);
  drawTorso(c, rig);
  // cap bahu menutup pivot lengan
  for (const sgn of [-1, 1] as const) {
    ellipse(c, outline, CX + sgn * p.shoulderHalf * 0.92, rig.shoulderY + 4,
      p.armW * 0.72, p.armW * 0.72,
      gradY(c, rig.shoulderY - p.armW * 0.7, rig.shoulderY + p.armW * 0.8,
        spec.top, spec.topShade), 8);
  }
  drawHead(c, rig);
  drawArm(c, rig, 'L');
  if (spec.scarf) {
    // lilitan leher + ujung depan saja (ekor sudah digambar di belakang)
    roundRectPath(c, CX - p.shoulderHalf * 0.78, rig.neckY - 4, p.shoulderHalf * 1.56, 40, 19);
    fillStroke(c, outline, gradY(c, rig.neckY - 4, rig.neckY + 36,
      css(shade(parseColor(spec.scarf), 1.22)), css(shade(parseColor(spec.scarf), 0.78))), 8);
    if (!back) {
      const len = spec.name === 'girl' ? p.totalH * 0.11 : p.totalH * 0.08;
      capsule(c, outline, CX + p.shoulderHalf * 0.34, rig.neckY + 28,
        CX - p.shoulderHalf * 0.08, rig.neckY + 28 + len, spec.scarf,
        spec.name === 'girl' ? 32 : 25);
    }
  }
  c.restore();
}

/* ================= rim full-perimeter di dalam outline ================= */
// Band rim = erosi(siluet, 10px) - erosi(siluet, 19px): pita terang
// mengikuti seluruh perimeter tepat di dalam outline gelap (~9px),
// seperti terukur di referensi (halo -> outline -> rim -> fill).
// Erosi didekati irisan 12 salinan siluet bergeser (destination-in).

function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')!];
}

function silhouetteOf(src: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const [canvas, c] = makeCanvas(W, H);
  c.drawImage(src, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = color;
  c.fillRect(0, 0, W, H);
  return canvas;
}

function erode(src: HTMLCanvasElement, radius: number): HTMLCanvasElement {
  const [canvas, c] = makeCanvas(W, H);
  const dirs = 12;
  for (let i = 0; i < dirs; i++) {
    const a = (i / dirs) * Math.PI * 2;
    const dx = Math.cos(a) * radius;
    const dy = Math.sin(a) * radius;
    if (i > 0) c.globalCompositeOperation = 'destination-in';
    c.drawImage(src, dx, dy);
  }
  return canvas;
}

function rimBand(charCanvas: HTMLCanvasElement, rim: string): HTMLCanvasElement {
  const rimLight = css(mix(parseColor(rim), {r: 255, g: 255, b: 255}, 0.12));
  const sil = silhouetteOf(charCanvas, rimLight);
  const outer = erode(sil, 9);    // batas dalam outline
  const inner = erode(sil, 15);   // batas dalam pita rim (~6px)
  const [canvas, c] = makeCanvas(W, H);
  c.drawImage(outer, 0, 0);
  c.globalCompositeOperation = 'destination-out';
  c.drawImage(inner, 0, 0);
  return canvas;
}

/* ================= cache + texture publik ================= */

const texCache = new Map<string, THREE.CanvasTexture>();
const MAX_CACHE = 384;

function cached(key: string, make: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const hit = texCache.get(key);
  if (hit) return hit;
  const tex = make();
  texCache.set(key, tex);
  if (texCache.size > MAX_CACHE) {
    const oldest = texCache.keys().next().value;
    if (oldest !== undefined && oldest !== key) {
      texCache.get(oldest)?.dispose();
      texCache.delete(oldest);
    }
  }
  return tex;
}

function toTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Tekstur kartu karakter 512x768 transparan: outline hitam tebal, fill
 * bergradasi, rim terang spec.rim full-perimeter di dalam outline.
 * Kaki menempel di y=726/768 (dasar kartu), kepala di atas; pasang mesh
 * dengan pivot di kaki. Pose terkuantisasi 0.025 rad untuk cache.
 */
export function makeCharacterTexture(spec: FilmCharSpec, pose: FilmCharPose,
  back = false): THREE.CanvasTexture {
  const q = (v: number): number => Math.round(v * 40) / 40;
  const qp: FilmCharPose = {
    armL: q(pose.armL), armR: q(pose.armR),
    elbowL: q(pose.elbowL), elbowR: q(pose.elbowR),
    lean: q(pose.lean), lookX: q(clamp(pose.lookX, -1, 1)),
    mouth: q(clamp(pose.mouth, 0, 1)), blink: pose.blink,
  };
  const key = ['char', spec.name, spec.skin, spec.hair, spec.top, spec.topShade,
    spec.pants, spec.rim, spec.scarf ?? '', spec.hat ?? '',
    qp.armL, qp.armR, qp.elbowL, qp.elbowR, qp.lean, qp.lookX, qp.mouth,
    qp.blink ? 1 : 0, back ? 1 : 0].join('|');
  return cached(key, () => {
    const [charCanvas, cc] = makeCanvas(W, H);
    drawCharacter(cc, spec, qp, back);
    const [canvas, c] = makeCanvas(W, H);
    c.drawImage(charCanvas, 0, 0);
    c.save();
    c.globalAlpha = 0.8;
    c.filter = 'blur(1.2px)'; // tepi rim lembut, menyatu ke fill
    c.drawImage(rimBand(charCanvas, spec.rim), 0, 0);
    c.restore();
    return toTexture(canvas);
  });
}

/**
 * Pool cahaya pijakan 256x256: gradien radial lembut warna karakter.
 * Pasang sebagai quad datar di permukaan (skala z ~0.5), additive/normal
 * alpha, radius ~1.2-1.8x lebar karakter; contact shadow gelap kecil
 * tetap digambar terpisah oleh koordinator di atasnya.
 */
export function makePoolTexture(color: string): THREE.CanvasTexture {
  return cached(`pool|${color}`, () => {
    const [canvas, c] = makeCanvas(256, 256);
    const base = parseColor(color);
    const g = c.createRadialGradient(128, 128, 4, 128, 128, 128);
    g.addColorStop(0, css(mix(base, {r: 255, g: 255, b: 255}, 0.35), 0.85));
    g.addColorStop(0.32, css(base, 0.55));
    g.addColorStop(0.68, css(base, 0.22));
    g.addColorStop(1, css(base, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    return toTexture(canvas);
  });
}

/**
 * Halo belakang kartu 256x256: gradien radial sangat lembut sewarna rim.
 * Pasang sebagai sprite/quad additive di belakang kartu, opacity
 * ~0.3-0.45 malam (turunkan jauh di siang), radius ~1.3x kartu.
 */
export function makeHaloTexture(color: string): THREE.CanvasTexture {
  return cached(`halo|${color}`, () => {
    const [canvas, c] = makeCanvas(256, 256);
    const base = parseColor(color);
    const g = c.createRadialGradient(128, 128, 2, 128, 128, 128);
    g.addColorStop(0, css(mix(base, {r: 255, g: 255, b: 255}, 0.3), 0.5));
    g.addColorStop(0.4, css(base, 0.3));
    g.addColorStop(0.75, css(base, 0.1));
    g.addColorStop(1, css(base, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    return toTexture(canvas);
  });
}
