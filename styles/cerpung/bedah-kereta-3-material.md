# Bedah Kereta Salju Malam — Jalur 3/5: Material / Tekstur / Refleksi / Partikel / Atmosfer

> Belajar saja, bukan produksi. Referensi: `b04968f2…84e1.mp4` (720×1280, 30 fps, 31,19 dtk).
> Pembanding: `~/workspace/your_files/cerpung-train-stills/contact-sheet.jpg` (10 panel still kita).
> Metode: ekstrak 16 frame tiap 2 dtk + burst 15 frame @30 fps di t≈7 dtk, lihat langsung
> (contact sheet + crop viaduk/atap/coupling), ukur luma/warna/edge-density/komponen streak
> (Pillow+NumPy+SciPy). Angka di bawah dari file transcode 720p — detail halus sudah terkompresi,
> jadi hitungan partikel adalah batas bawah, bukan jumlah emitter aslinya.

## 0. Kesimpulan satu kalimat

Referensi menang bukan karena partikelnya banyak, tapi karena **setiap permukaan punya tekstur
searah gerak + dua temperatur cahaya yang memantul di permukaan itu** (salju atap bergaris angin
biru-merah muda, batu viaduk per-blok, logam ber-rivet dengan highlight geser, steam volumetrik
sebesar ⅓ frame), sedangkan still kita masih bidang warna datar + titik salju oval di langit saja.
Gap terbesar berurutan: (1) steam/asap lokomotif tidak ada sama sekali, (2) salju kita titik diam,
referensi streak angin horizontal, (3) tekstur permukaan nol, (4) refleksi basah/jendela nol,
(5) atmosfer kita langit datar + bulan cakram, referensi awan bernoise + haze berlapis + glow lokal.

## 1. Bukti terukur

### 1.1 Grade & atmosfer global (frame referensi terpilih)

| frame | luma mean | p5 / p50 / p95 | piksel >200 | piksel <30 | edge>25 (gx) | mean RGB |
|---|---|---|---|---|---|---|
| f01 t≈0 wide viaduk | 67,9 | 12/56/151 | 2,35% | 12,8% | 3,40% | 67/66/94 |
| f03 t≈4 atap+steam | 65,5 | 12/56/142 | 0,59% | 20,2% | 1,85% | 61/63/103 |
| f05 t≈8 anjing di atap | 80,0 | 10/71/182 | 2,28% | 24,4% | 2,89% | 84/77/93 |
| f07 t≈12 kondektur | 49,4 | 6/37/143 | 0,16% | 41,3% | 2,58% | 40/49/84 |
| f08 t≈14 pencuri di atap | 61,5 | 10/45/160 | 0,11% | 29,8% | 2,96% | 61/58/94 |
| f12 t≈22 coupling CU | 52,7 | 8/45/152 | 1,33% | 32,1% | 1,39% (gy 3,23%) | 56/50/74 |
| f16 t≈30 wide akhir | 73,9 | 18/59/169 | 2,46% | 10,3% | 3,49% | 74/71/97 |
| **still kita (contact sheet)** | **75,6** | **5/33/210** | **7,39%** | **47,8%** | **4,46% (gy 5,89%)** | **75/74/91** |

Bacaan:
- Referensi **gelap tapi tidak hitam**: median luma 36–71, hanya 0,1–2,5% piksel di atas 200.
  Highlight disimpan untuk lampu/jendela/neon saja. Kita kebalikannya: 7,39% piksel >200
  (bulan cakram putih, jendela kuning rata, salju tanah lavender terang) dan 47,8% piksel <30 —
  kontras "poster", bukan malam berkabut. p95 kita 210 vs referensi 142–182.
- Biru selalu menang di mean RGB referensi (B−R = +13 s.d. +44); kita hanya +16 dan itu pun
  karena langit, sementara tanah salju kita justru lavender terang yang mengangkat luma.
- Vignette: rasio luma sudut/tengah referensi 0,47–0,80 (selalu <1, terkuat di shot atap/steam).
  Contact sheet kita 1,32 — tidak sebanding per panel (ada panel terang di sudut), tapi per panel
  pun tidak terlihat vignette; sudut frame kita sama terang dengan tengah.
- Edge density referensi 1,4–3,5% dengan tekstur halus; kita 4,5–5,9% karena outline/signage
  keras di atas bidang kosong — ramai di garis, kosong di permukaan.

### 1.2 Partikel salju: streak angin, bukan titik jatuh

- Visual (crop f01/f05/f08/f13): salju terbaca sebagai **garis tipis memanjang hampir horizontal,
  miring turun ±5–15° searah lawan gerak kereta**, panjang terbaca ±15–65 px @720 lebar
  (≈22–98 px @1080), tebal 1–4 px, abu-putih redup (bukan putih 255), sebagian tembus di depan
  karakter/atap. Di shot wide terbaca ±20–45 streak/frame; di CU karakter ±8–20, lebih panjang
  dan lebih kabur (lapis dekat kamera).
- Detektor komponen ketat (kontras lokal >18, w≥3h, w≥12) hanya menangkap 1–22/frame
  (f01: 22, median w 18,5 px, maks 63 px; f13: 7, median 28 px) — sisanya tenggelam di kompresi.
  Artinya streak asli jauh lebih banyak dan lebih redup dari yang terdeteksi: ini lapis atmosfer,
  bukan bintang.
- Tidak ada flake besar bokeh bundar. Kedalaman dibuat dari **panjang + ketajaman streak**:
  jauh = pendek/tipis/redup, dekat = panjang/tebal/blur. Arah konsisten satu sumbu angin di semua
  shot (termasuk interior tunnel f10 streak tetap miring sama) → satu field angin global.
- Burst t≈7 dtk: mean abs diff antarframe 9,1–17,9, piksel berubah >20 sebesar 12–23%/frame —
  frame tidak pernah diam; kombinasi kamera bergerak + streak + steam. (Angka ini gabungan,
  bukan kecepatan salju murni; jangan dipakai sebagai target frame-diff sendirian.)

Still kita: salju = oval putih ±6–14 px (di panel 360 px) hanya di langit, ukuran seragam,
tanpa arah, tanpa lapis depan karakter, berhenti di garis atap — terbaca "bintang/bintik",
bukan badai. Di tanah tidak ada partikel sama sekali.

### 1.3 Steam/asap lokomotif — elemen atmosfer terbesar

- Plume dari cerobong membentang **±35–45% lebar frame dan ±15–20% tinggi frame** di wide
  (f01/f13/f16), menutup rel di belakang lokomotif, ekornya larut ke kanan-belakang searah angin.
- Tekstur: gumpalan noise lunak berlapis (bukan sprite bundar berulang), inti lebih terang
  kebiruan (sampel ±#474f80 s.d. lebih terang di tepi atas), dekat cerobong kena cahaya oranye
  api/lampu, tepi bawah lebih gelap — steam **menerima dua temperatur cahaya** sama seperti salju.
- Di CU (f03/f07) steam tetap hadir sebagai latar bergerak di belakang karakter, jadi dunia
  terasa berjalan walau kamera diam. Kepadatan cukup untuk mengaburkan viaduk jauh (haze lokal).
- Kita: **nol**. Tidak ada steam, asap, napas, atau kabut tanah di 10 panel. Kereta kita terasa
  parkir — ini penyebab utama "tidak hidup" di jalur material.

### 1.4 Material per permukaan

**Salju atap gerbong (permukaan hero, f05/f08/f14).** Bukan putih rata: dasar biru-ungu
(sampel #7e86c8 di area tengah, #a077a5 di area kena rim merah muda), garis-garis sikat memanjang
searah sumbu kereta (bekas angin/kecepatan), bercak gelap lembap, dan **bayangan kontak lembut
berwarna ungu-cokelat** di bawah kaki karakter (bukan hitam). Ada sheen memanjang di punggung
atap. Salju di parapet viaduk dan atap lokomotif: lapisan tipis mengikuti bentuk, tepi bawah
tidak rata. Kita: atap = bidang biru/putih rata, tanah = gradien lavender kosong ±30% frame
bawah, bayangan kontak nyaris tidak ada.

**Logam gerbong & coupling (f12 CU).** Panel baja biru-abu (#6d697c sampel pelat) dengan
rivet baris rapi tiap ±40 px @720, tiap rivet punya highlight titik + bayangan bawah; goresan
dan bercak karat oranye tipis; pelat coupling punya gradien logam vertikal + tepi bevel terang;
hose rem bersegmen; roda merah dengan hub kuning dan rim baja terang; rel = garis highlight
putih-biru tipis di atas badan rel gelap, bantalan (sleeper) terbaca sebagai blok bergantian.
Di wide, badan gerbong merah-cokelat gelap dengan **trim garis emas** mengikuti panel dan
jendela, jadi bentuk terbaca walau gelap. Kita: badan gerbong biru flat satu warna, tanpa
rivet/panel/trim, roda/bogie blok hitam, rel garis abu tipis tanpa highlight logam.

**Kaca jendela.** Referensi: jendela menyala oranye-kuning **bergradien** (terang di tengah-bawah,
gelap di tepi), ada mullion/frame gelap, sebagian ada siluet tirai/penumpang, dan cahaya jendela
**tumpah** ke salju/badan gerbong di bawahnya. Jendela gelap (f12 atas) biru sangat gelap dengan
refleksi miring samar. Kita: persegi kuning rata seragam semua jendela, lingkaran cokelat di
tengah (terbaca noda), tanpa gradien/frame/tumpahan — dan karena rata di >200 luma, jendela kita
justru jadi area paling terang yang mencuri mata dari karakter.

**Batu viaduk (f01/f08).** Blok batu individual terbaca (baris bata ±18–28 px tinggi @720),
mortar gelap, variasi nilai per blok, lengkung arch dengan **interior oranye hangat bergradien**
(pantulan lampu kota/air) yang kontras dengan eksterior biru dingin — dua temperatur dalam satu
struktur. Parapet atas ada cap salju + rel + lampu. Kita tidak punya viaduk; set kita
tanda/papan + pohon kerucut flat, jadi tidak ada permukaan arsitektur bertekstur sama sekali.

**Air & kota jauh (f01/f16).** Air = bidang biru gelap dengan **streak refleksi horizontal**
putih/oranye/merah di bawah kota dan neon; kota = siluet gedung + titik jendela bokeh kecil
(±2–4 px), ferris wheel dari titik lampu, neon "V" merah dengan glow yang **mewarnai langit dan
air di sekitarnya**. Gunung jauh ter-haze biru, kontras rendah. Kita: latar pohon segitiga +
langit datar; bulan cakram putih polos dengan halo, tanpa tekstur kawah (referensi: bulan kecil
bertekstur, luma tidak mentok putih).

**Lampu.** Referensi: bola lampu kecil (Ø ±14–22 px @720) + halo radial lembut Ø ±3–4× bola,
tiang logam bergradien, cahaya menggenang di salju sekitar pangkal. Kita: lampu = bola di tiang
hitam, halo ada di bulan saja; genangan cahaya di tanah tidak ada (tanah tetap lavender rata).

### 1.5 Kepadatan detail set

Wide referensi dalam satu frame memuat ≥6 lapis kedalaman yang semuanya bertekstur: streak salju
depan → atap+karakter → lokomotif+steam → viaduk berarch → air berefleksi → kota/neon → gunung
haze → langit berawan. Tidak ada bidang kosong >±10% frame. Kita: langit berbintik, pohon kerucut,
gerbong flat, tanah kosong — 3–4 lapis, dan ±30% bawah frame di panel wide adalah salju kosong
persis pola kegagalan "empty bottom third" yang sudah pernah diaudit di gaya sebelumnya.

## 2. Gap ringkas (referensi → kita)

| Aspek | Referensi | Kita | Severity |
|---|---|---|---|
| Steam lokomotif | plume 35–45% lebar, bernoise, 2 temperatur | tidak ada | **fatal** |
| Salju jatuh | streak angin horizontal 15–65 px, 3 lapis kedalaman | oval putih seragam di langit saja | **fatal** |
| Tekstur salju atap/tanah | sikat searah gerak, biru-ungu-merah muda, bayangan kontak berwarna | bidang/gradien rata, tanah kosong | **fatal** |
| Logam gerbong | rivet, panel, trim emas, karat/gores, bevel | satu warna flat | major |
| Jendela | gradien oranye, frame, siluet, tumpahan cahaya | kuning rata + lingkaran cokelat | major |
| Batu/arsitektur | blok per-bata, arch oranye vs eksterior biru | tidak ada permukaan set bertekstur | major |
| Refleksi basah | streak air, sheen atap, highlight rel, genangan lampu | tidak ada (kecuali glow papan) | major |
| Langit/bulan | awan noise berlapis, bulan bertekstur kecil | datar + cakram putih besar | major |
| Grade | median 36–71, >200 hanya 0,1–2,5%, B≫R | median 33 tapi >200 7,39%, tanah terlalu terang | major |
| Fog/haze | gunung/kota terdesaturasi biru, steam = haze lokal | tidak ada fog; pohon sama kontrasnya | major |
| Sparkle salju | nyaris tidak ada glint titik; kilau = sheen memanjang | sparkle kecil hanya dekat switch | minor — jangan ditambah berlebihan |

Catatan jujur: referensi **tidak** memakai sparkle/glitter salju yang mencolok dan tidak memakai
bokeh flake besar. Menambah glitter akan menjauh dari referensi, bukan mendekat.

## 3. Resep konkret (Three.js deterministik, render(frame) murni)

Semua partikel = fungsi murni dari `frame` + seed tetap per partikel (hash index), tanpa
`Math.random()`/wall-clock di render path. Pola shader di bawah mengikuti praktik umum Three.js:
satu `THREE.Points`/instanced quad per sistem, posisi dihitung di vertex shader dari uniform
`uFrame` (bukan update CPU per frame), wrap dengan `mod()`.

### 3.1 Salju streak angin (ganti total titik oval kita)

- Geometri: instanced quad billboard yang **diregangkan sepanjang vektor angin layar**
  (bukan Points bundar). 3 lapis dalam satu draw call, atribut per instance: seed, lapis.
  - Jauh (60%): panjang 18–36 px @1080, tebal 1,5–2,5 px, alpha 0,18–0,35, warna #aebadd.
  - Tengah (30%): panjang 36–70 px, tebal 2,5–4 px, alpha 0,35–0,55, #cdd8f2.
  - Dekat (10%): panjang 70–110 px, tebal 4–7 px, alpha 0,25–0,45, blur tepi (falloff UV), #e6ecfa.
  - Jumlah terbaca target: 60–120 streak/frame @1080 (referensi ±20–45 terbaca @720 setelah
    kompresi; emitter asli pasti lebih). Mulai 900 instance di volume kamera, cull yang di luar frustum.
- Gerak: kecepatan dominan horizontal lawan arah kereta + turun kecil: vektor layar
  `(-1, 0.12..0.25)` ternormalisasi; posisi = `mod(seedPos + vel * frame/fps, volume)`.
  Sway sinus kecil per seed (amplitudo < 0,15× panjang) supaya tidak kaku. Arah streak =
  arah kecepatan (motion-blur palsu), bukan arah jatuh gravitasi.
- Fragment: alpha = falloff kepala-ekor (terang di kepala, larut di ekor) × falloff tepi;
  normal blending, `depthWrite:false`, `depthTest:true` supaya streak tertutup karakter di
  depannya tapi tetap lewat di depan latar. Lapis dekat boleh `depthTest:false` sebagian
  (≤10%) untuk rasa "lewat depan lensa", tapi jangan sampai menutup wajah (gate anti-occlusion).
- Gate ukur: di still wide, hitung komponen memanjang (w≥3h) di sepertiga atas ≥25 @1080;
  nol oval putih >200 luma di langit.

### 3.2 Steam lokomotif (elemen baru, prioritas 1)

- 40–70 sprite puff instanced (satu draw call), tekstur prosedural canvas 256²: beberapa
  gumpalan radial-gradient noise bertumpuk, tepi sangat lunak (jangan satu lingkaran).
- Siklus hidup deterministik: `age = mod(frame/fps + seed*life, life)`, life 2,5–4 dtk;
  posisi = cerobong + naik (0,6–1,0 unit/dtk, melambat) + hanyut angin belakang
  (bertambah kuadratik), skala tumbuh 0,5→2,8 unit, alpha `sin(pi*age/life)*0.32` maks,
  rotasi lambat per seed. Normal blending (bukan additive — additive membuat steam menyala).
- Warna dua temperatur: tint per puff berdasarkan jarak dari cerobong/api:
  dekat `#8a7a72` hangat → tengah `#6d7ca8` → jauh `#4c587e`; sisi atas lebih terang via
  gradien UV. Target visual: plume menutup 30–45% lebar frame di wide, karakter tidak tertutup.
- Tambahan murah: 12–20 puff kecil di roda/silinder (steam bocor samping) + napas karakter
  3–5 puff mungil saat CU dialog. Sortir belakang-ke-depan per frame dari posisi deterministik
  (alpha blending butuh urutan; hitung dari frame, tetap murni).

### 3.3 Tekstur permukaan prosedural (canvas texture, dibake sekali)

Buat tekstur 512² per material dengan PRNG ber-seed, pakai sebagai `map`+`roughnessMap`
(dan `bumpMap` tipis). Ini menutup gap tekstur tanpa aset eksternal:

- **Salju atap/tanah:** dasar #8fa0cc→#c9d4ee, 800–1500 garis sikat horizontal miring ±8°
  (alpha 0,05–0,18, putih & biru gelap bergantian), bercak lembap ungu #5d5a8a alpha rendah,
  noise halus. Ulangi sepanjang sumbu kereta (repeat 4×1) supaya sikat searah gerak.
  Material: `MeshStandardMaterial roughness 0.55, metalness 0` + sheen dari lampu: tambah
  `envMapIntensity 0.35`. Glint: **jangan** glitter titik; cukup sheen memanjang dari
  directional/point light. Kalau mau sparkle, batasi <0,1% piksel, hanya di punggung atap.
- **Badan gerbong:** panel vertikal + trim emas sebagai garis di tekstur (atau geometri strip
  tipis emissive rendah), rivet = titik terang+gelap di tekstur baris atas/bawah, goresan
  horizontal tipis, karat oranye alpha 0,08 di sekitar rivet bawah. `roughness 0.42, metalness 0.55`.
- **Batu viaduk/dinding:** blok bata offset per baris, variasi nilai ±12% per blok, mortar gelap,
  noda air vertikal. Interior arch: material terpisah warna oranye gelap + emissive #3a1c08
  rendah / point light hangat di dalam arch, gradien via vertex color.
- **Rel & logam coupling:** `metalness 0.9, roughness 0.28` untuk kepala rel (highlight garis),
  badan rel lebih kasar 0,6; pelat coupling `metalness 0.75, roughness 0.38` + tekstur gores.
- **Kaca jendela menyala:** tekstur gradien radial oranye (#ffd9a0 tengah → #b85c1e tepi),
  siluet tirai/penumpang gelap di sebagian jendela, frame gelap geometri. Emissive map sama
  dengan map, `emissiveIntensity 1,6–2,2` (satu-satunya yang boleh lewat ambang bloom, lihat 3.5).
  Jendela gelap: `metalness 0.9, roughness 0.12, color #10182e` + envMap → refleksi miring samar.
- **Pohon/latar:** ganti kerucut flat dengan siluet pinus bertekstur noise + cap salju di sisi
  atas cabang (tekstur dua warna), dan turunkan kontrasnya oleh fog (3.4).

### 3.4 Atmosfer: fog, langit, refleksi basah

- `scene.fog = new THREE.FogExp2(0x1b2748, 0.016)` sesuaikan skala scene: target gunung/kota
  kehilangan ±50% kontras, viaduk jauh ±25%, karakter 0%. Warna fog = warna langit horizon,
  bukan hitam. Material karakter kartu: `fog:false` atau fog sangat lemah supaya rim tetap hidup.
- Langit: tekstur gradien vertikal (#060b24 atas → #24335e horizon) + awan noise prosedural
  2 lapis alpha rendah yang bergeser sangat lambat sebagai fungsi frame; bulan kecil
  (Ø ±3,5% lebar frame) bertekstur kawah, luma maks ±210, halo sprite alpha 0,18.
- Air/basah: bidang air `roughness 0.15, metalness 0.1` + tekstur streak horizontal
  (garis putus-putus putih/oranye/merah di bawah sumber cahaya) yang bergeser fase per frame;
  genangan lampu di salju = decal lingkaran gradien oranye alpha 0,25 di pangkal tiang +
  point light kecil. Salju tanah jangan lavender terang: target luma tanah 90–140, bukan >200.
- Bokeh kota jauh: Points kecil 2–4 px @1080, warna hangat/biru, alpha 0,5–0,9, tanpa bloom
  berlebihan — titik lampu, bukan bola glow.

### 3.5 Bloom & grade (menjaga highlight tetap langka)

- `UnrealBloomPass` threshold **1,0** (HDR), strength 0,35–0,55, radius 0,4: hanya emissive
  jendela/lampu/neon (intensity ≥1,6) yang bloom; salju/karakter di bawah ambang tidak ikut
  menyala. Threshold rendah (0,2) akan membuat salju kita yang terang ikut glow — itu bug
  yang harus dihindari. RenderPass → Bloom → OutputPass, tone mapping ACES, exposure ±1,0.
- Vignette shader akhir: sudut ×0,62–0,75, lembut (smoothstep dari r=0,55 ke 1,15), jangan
  menggelapkan caption di tengah bawah.
- Target grade terukur per still wide: luma mean 55–80, median 35–70, piksel >200 ≤3%,
  piksel <30 ≤35%, B−R mean +15 s.d. +40. Still kita sekarang melanggar >200 (7,39%) dan
  <30 (47,8%) sekaligus.

### 3.6 Gate sebelum render penuh (tambah ke gate cerpung yang ada)

1. Steam hadir dan terbaca di wide (plume ≥25% lebar frame) dan tidak menutup wajah karakter.
2. Streak salju: komponen memanjang di sepertiga atas ≥25 @1080; nol oval salju di langit;
   arah streak konsisten dengan arah gerak kereta di semua shot.
3. Tidak ada bidang permukaan kosong >12% frame (termasuk tanah bawah); setiap permukaan
   besar (atap, tanah, badan gerbong, dinding) punya tekstur terbaca di crop 200%.
4. Jendela bergradien + frame; tidak ada persegi warna rata >200 luma seluas >1% frame.
5. Grade: >200 ≤3%, vignette sudut/tengah 0,55–0,85, fog membuat latar kehilangan kontras
   terukur dibanding foreground.
6. Determinisme: render frame yang sama dua kali (urutan acak) menghasilkan piksel identik —
   partikel/steam/awan hanya fungsi `frame`+seed.

## 4. Sumber teknik (internet)

- Snow Points shader berlapis, ukuran/kecepatan dari satu seed, fade kedalaman, wrap `mod()`:
  https://webinnoventix.com/freecode/three-js/three-particles-snow
- Points/ShaderMaterial, size attenuation, depthWrite, blending untuk partikel:
  https://www.cosmiclearn.com/threejs/particle-systems.php
- Smoke/steam sprite: tepi lunak, tumbuh+fade, normal blending, tekstur puff prosedural:
  https://www.shanebrumback.com/articles/threejs-smoke-effect.html
- Bloom selektif via threshold HDR 1,0 + emissive >1 (jendela menyala tanpa membuat salju glow):
  https://www.3d-asset.com/guides/threejs-selective-bloom-glowing-windows/
- Snow sheen + sparkle sel kecil dan refleksi kaca Fresnel (referensi arah, bukan untuk ditiru
  mentah-mentah — sparkle referensi video justru minim):
  https://npm.io/package/three-ultra-snow
