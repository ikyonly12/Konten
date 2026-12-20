# VISUAL LOCK V3 — Benchmark Cerpung "My Shadow Quit" (v2 → v3)

Audit paralel C, 2026-12-20. **Keputusan user: visual v2 cukup bagus — jangan
regresi.** Dokumen ini mengunci lapisan visual v2 yang wajib dipertahankan,
menentukan titik ubah *minimal* untuk naskah v3, risiko regresinya, dan gate
baru audio/cerita yang perlu. Ini dokumen audit, bukan izin render.

Sumber yang dibaca: `BENCHMARK.md` (termasuk bagian V2), `SCRIPT.md` (naskah
v2, 66 kata), `BENCHMARK-CHECKLIST.md` (88 temuan), `timeline.json`,
`src/scenes/CerpungBenchmark.tsx` (1.572 baris),
`src/scenes/cerpungBenchmarkData.ts` (786 baris, sumber kebenaran tunggal
scene+gate), `scripts/cerpung-benchmark-gate.mjs`,
`.github/workflows/render.yml`, `src/Root.tsx`.

Basis v2 yang dikunci: composition `CerpungBenchmark` 1080×1920, 30 fps,
900 frame, 30,000 dtk; render Actions run 50639928466 (40 shard, commit
`8f7bfe4`), master 24,06 Mbps, −14,00 LUFS-I, TP −1,42; frame-diff mean
11,13, near-static 0%, 5 dtk terakhir 9,81; saturasi 167/255, value 92/255
(gap value vs pachinko 176 **masih ada** — v3 tidak boleh mempergelap lagi);
gate data+MP4 PASS semua. Skor 88 temuan v1: 41 lulus / 40 sebagian / 7 tidak.

---

## 1. Inventaris lapisan visual v2 — WAJIB dipertahankan

Aturan anti-regresi berlaku penuh: basis yang disetujui **dikunci, jangan
tulis ulang scene**. Setiap perubahan v3 harus berupa diff kecil yang bisa
diinventarisasi lapis demi lapis; hilangnya satu lapis = regresi, walau gate
hijau (gate tidak menghitung semua lapis — lihat §4).

### 1.1 Format, determinisme, struktur shot
- 1080×1920, 30 fps, 900 frame, 30,000 dtk. Murni fungsi frame: PRNG terseed
  (`mulberry`) saja, tanpa `Math.random`/jam dinding di jalur render.
- 3 set + loop: (1) penyeberangan sekolah pagi cerah, (2) underpass interior
  hangat, (3) atap senja, lalu loop kembali ke set 1 pagi dengan Pip di depan.
- Long-take di dalam set; cut **hanya** antar set di f218/f651/f836, semua
  match-on-action di tengah gerakan (kecepatan kamera/karakter di cut
  terukur tidak nol; tidak ada hold diam sebelum cut — bug "lag" detik 20 v1).
- Kamera spline Catmull-Rom per set (`CAM`/`CAM_LOOP`), interpolasi menjaga
  kecepatan ujung (`0.35u + 0.65·smoother(u)`); framing wide/medium/CU/insert
  semua terpakai, rasio jarak maks/min ≥2,2 (v1 terukur 4,55×), delta kamera
  ≤0,5 u/frame, residual yaw kartu ≤20° (kartu tidak pernah shot miring
  sampai terlihat flat).
- 23 beat visual/30 dtk (rata-rata 1,3 dtk, celah maks 1,8 dtk); hook CU gasp
  frame 0 terbaca sebagai thumbnail; frame akhir bergerak (loop).

### 1.2 Cahaya — satu sumber kebenaran per set (`LIGHTING` di data)
- `keyPos`/`keyColor` menurunkan arah rim, warna rim (= warna key), dan arah
  bayangan. Rim pita 3–5 px di sisi key; `RIM_AMT` per set 0,42/0,80/0,84.
- Key:fill ≥4:1 (terukur 4,27/4,15/4,14); ACES, exposure 1,00/1,05/1,02;
  bloom threshold 1,0, strength 0,32/0,50/0,46; vignette 0,32 + grade split
  per kondisi (overlay CSS) dipertahankan.
- Glow cap per kondisi: siang 0,05 (tanpa glow neon di daylight), interior/
  senja 0,18. Point lamp decay 2. Contact shadow dua lapis di **semua** set
  termasuk interior: core 0,45 / penumbra 0,35 di ≤0,12 u + cast silhouette
  berlawanan arah key (dot lightDir·shadowDir = −1, gate <0,01).
- Kertas catatan albedo `#d8d2c2`, roughness 0,92, halo di belakang ≤0,12 —
  frame 0 piksel >235 = 0,0% (v1 4,13%, teks terbakar). Sign non-emissive
  luminansi ≤0,72; emissive 1,15–1,35. Setiap cahaya punya sumber jelas +
  intensitas terukur, termasuk refleksi.
- Palet = kode lokasi: pagi biru-kuning cerah / underpass ungu-oranye hangat
  (dua suhu: lampu praktis oranye vs fill biru) / atap oranye-ungu senja.
  Fog per set (near/far 22–70 / 16–46 / 20–66).

### 1.3 Karakter kartu 2D hidup
- Kartu parametrik Theo (rim cyan) / Pip bayangan ungu (rim magenta) / Mrs.
  Alvarez; outline tebal `#17142e`; kepala besar, CU wajah terbaca ponsel.
- Library **21 ekspresi bernama, 20 terpakai** (gasp…shrugSmile); mata×alis×
  mulut×blush per ekspresi, kedip terseed, shading wajah sferis + blush.
- Lengan **3 segmen** bahu→siku→pergelangan dengan lag antar segmen: idle
  breathing, swing lari/jalan, wave berosilasi, thrust menunjuk dengan
  anticipation+overshoot, tangan gemetar memegang catatan. Siku tidak pernah
  mati: simpangan baku siku 0,20–0,56 rad, pergelangan 0,11–0,25 (gate
  ≥0,12 / ≥0,08). Tangan tidak pernah keluar kartu (0 titik terpotong dari
  FK `fkPoints`, margin 28/24/18 px pada kartu 840×960). Elbow kaku v4
  (konstan −0,55) tidak boleh kembali dalam pose baru apa pun.
- Akting tubuh penuh: crouch, lean, kneel-reach, presentasi dua lengan,
  hands-on-hips, arms-crossed, hop Pip + squash/bob, walk/run cycle +
  leg cycle, Pip `flat` menempel dinding → lepas → jatuh rata (lean 1,18).
- Prop 2D di tangan: catatan "I QUIT!" (Theo, grip) + paddle STOP (Alvarez).
- Crowd latar 6 kartu anak di set 1 (varian warna/rambut/kulit), bobbing
  terseed. Burung, mist, light shaft, halo lampu praktis, echo rings
  underpass, stairs glow, sparkle trail Pip di loop — semua lapis "hidup"
  ini bagian dari inventaris, bukan hiasan yang boleh dibuang diam-diam.

### 1.4 World building & signage
- Grammar fasad: bay 2,0 u × lantai 2,6 u, jendela recess+frame+mullion,
  pintu di bay tengah tanpa jendela tertimpa, atap prisma gable 30° overhang
  0,35 (cone-4 sudah dibuang, jangan kembali), skyline tanpa overlap +
  parapet. Tekstur prosedural (ground/brick/stone/wood/graffiti/fabric).
- **13 signage in-world** dari `SIGN_SPECS` (sumber tunggal scene+gate):
  MAPLEWOOD SCHOOL, GO OWLS!, SCHOOL XING, SCHOOL BUS, catatan I QUIT!,
  NO FOLLOWING, PIP WAS HERE, EXIT ↑, LOST SHADOW?, NO SHADOWS BEYOND HERE,
  MAPLEWOOD, FRIDAY →, ROOF ACCESS. Auto-fit `measureText` ≤84% lebar canvas,
  aspek canvas = aspek plane, kontras fg/bg ≥4,5:1, **≤5 sign teks per set**
  (5/5/3). Menambah sign baru = harus mengganti, bukan menumpuk.
- Set dressing padat per set (bus sekolah, pohon, zebra cross; pilar, pipa,
  peti, tong sampah, sepeda siluet, puddle sparkle; water tower, vent, AC).
- FG occluder terdeklarasi sebagai AABB (`FG_OCCLUDERS`, 5 item) di luar
  jalur kamera; plafon tunnel slab di atas area belakang (bukan silinder
  yang menembus jalur dolly — penyebab bug detik 19 v1). Cover FG maks
  terukur 21,66% frame, subjek tertutup 0, jarak kamera–occluder min 5,36 u.

### 1.5 Partikel hidup per set (terseed, terhitung)
- Set 1: 1.470 (dust 550, leaves 500, FG bokeh 120, sparkle 300).
- Set 2: 1.470 (dust 780, drips 220, bokeh 110, sparkle 360).
- Set 3: 2.160 (gold dust 600, leaves 380, bokeh 120, sparkle 300,
  **payoff burst 520 + confetti 240**).
- Lantai gate: ≥1.400/set, ≥4 lapis/set, burst ≥500. Warna/softness/additive
  per lapis di `LAYER_STYLE` ikut dikunci.

### 1.6 Fokus/DOF
- Pull **hanya** bila subjek beda kedalaman signifikan: spread ≤0,012 dioptri
  = semua tajam, blur maks terukur 0 (side-by-side = tidak ada pull).
- Pull interpolasi dioptri smootherstep monoton (tanpa hunting), mulai 16 f
  sebelum aksi, **tiba di action−2** (arrival error −2, tidak pernah positif/
  telat); blur proporsional error dioptri, maks 0,8. 14 `FOCUS_EVENTS`.

### 1.7 Caption & teks
- 1 kata/tampil, **tetap di tengah (540,1120), variansi 0** — tidak mengikuti
  karakter (aturan user; mengoreksi anchor-subjek v1). 96 px auto-fit ≤600 px
  (maks terukur 566 px), pop 1,12→1,0 dalam 5 frame tanpa rotasi, outline
  16 px, warna per pembicara (Theo `#7ae6f7`, Pip `#ff8ae2`, Alvarez
  `#ffb066`) + bar aksen. Timing round (bukan ceil), dwell min 4 frame,
  offset sinkron maks 2,2 frame. Teks caption = kata naskah persis.
- Ikon "?" pop di hook; patch bayangan hilang (pale patch + outline putus-
  putus) + 9 jejak kaki menuju underpass; bayangan Alvarez melambai sendiri
  (re-hook); insert catatan; insert flash jatuh (lihat §2 — ini yang diubah
  isinya, bukan dibuang).

### 1.8 Audio v2 (yang sudah benar, jangan regresi)
- VO Pocket TTS preset saja per frasa (Theo `marius` +2 st tempo 0,94; Pip
  `javert` +1 st tempo 1,00 + echo 95 ms di underpass; Alvarez `alba` 1,00),
  jeda emosi eksplisit tanpa gap-squeeze: 66 kata, span 136,8 wpm, artikulasi
  159,6 wpm, jeda median 0,30 dtk, pra-payoff 0,72 dtk. Dialog bernapas,
  tidak terburu-buru.
- Musik bed prosedural kontinu 112 BPM (Am–F–C–G, lift di payoff), ducking
  sidechain VO; SFX diegetik sintetis per aksi + ambience per set (melampaui
  pachinko yang nyaris nol). Master −13,97 LUFS-I / TP −1,50 (wav),
  hasil mux −14,00 / −1,42. Atribusi Pocket TTS CC BY 4.0 wajib menyertai.

---

## 2. Diagnosis sebab-akibat v2 & titik ubah minimal untuk naskah v3

Kebutuhan v3: **sebab terlihat** — jatuh, ditertawakan, dan ucapan Theo —
dan **Theo melihat Pip sebelum mengejar**. Di v2 keempatnya belum terpenuhi:

1. **Theo mengejar tanpa pernah melihat Pip.** Pip `null` sepanjang set 1
   (`charAt` mengembalikan null sebelum f218); di set 2 alpha Pip 0 di f218,
   0,25 di ~f271, baru 1 di ~f295. Theo sudah berlari sejak ~f209 dan
   berteriak "Pip! Wait! I'm sorry!" (7,60–9,61 dtk) *sebelum* Pip terlihat.
   Motif kejar hanya disiratkan jejak kaki + catatan. Yang memicu lari di
   layar adalah bayangan *Alvarez* yang melambai — sebab yang salah.
2. **Jatuh + ditertawakan hanya diceritakan, insert-nya statis dan berbasis
   teks.** `fx.flashFall` (~f362–397, saat baris 7 "Kids laughed when I
   fell") menampilkan satu tekstur canvas statis: siluet anak jatuh + tulisan
   "HA! HA HA!" + "the fall, every day". Tidak ada anak-anak yang tertawa
   (crowd set 1 tidak pernah bereaksi), Pip tidak ikut jatuh di insert itu,
   dan urutannya terbalik: tuduhan Pip (baris 6) datang sebelum buktinya.
3. **Ucapan "stop following me" tidak pernah terlihat diucapkan.** Ia hanya
   dikutip Pip (baris 6), disiratkan catatan ("stop stepping on me") dan
   signage NO FOLLOWING yang sudah ada sebelum disebut. Penonton tidak
   pernah melihat Theo mengatakannya ke Pip, jadi penyesalan Theo tidak
   punya sebab visual.

### Titik ubah minimal (revisi bedah, bukan tulis ulang)

Prinsip: pakai mekanisme yang sudah ada (`fx` envelope di `poseAt`, tekstur
canvas terindeks frame, decal bayangan datar), jangan tambah set/cut/kamera
baru, jangan sentuh `LIGHTING`/`FACADE`/partikel/signage/caption.

**A. Sighting Pip di set 1 — sebelum lari (fx baru + 1 mesh decal).**
- Tambah envelope `fx.pipSighting` di `poseAt` (pola sama dengan
  `alvarezShadowWave`): Pip sebagai siluet bayangan datar bertepi magenta
  menyelinap di ujung jejak kaki menuju mulut underpass, terlihat di wide
  pull yang sudah ada (~f196–218), lalu hilang saat cut match-on-action.
- Render sebagai **satu mesh decal di `Set1`** meniru pola bayangan Alvarez
  (tekstur canvas terkuantisasi frame), *bukan* karakter penuh: menambah Pip
  ke `KEYS` set 1 akan menyeret fokus, occlusion, dan join warna caption.
- Theo: cukup geser tatapan/turn yang sudah ada (key f204 `determined` →
  f214 `runCall`, turn 0,9) agar eye-lead ke arah sighting mendahului
  `runAmt` naik; tambah 1 entri `BEATS` ("Theo spots Pip → bolts") dan
  **jangan** tambah `FOCUS_EVENTS` target Pip di set 1 (target null).
- Verifikasi sighting benar-benar di dalam frame pada framing wide itu
  (proyeksi `project()`), bukan asumsi — still wajib sebelum render.

**B. Flashback sebab — perluas insert flash yang sudah ada jadi 3 panel
berurutan (jatuh → ditertawakan → ucapan), tanpa shot baru.**
- Pertahankan posisi/skala/renderOrder insert flash set 2 yang sekarang;
  ganti isi tekstur statisnya menjadi panel beranimasi terindeks frame
  (pola kuantisasi yang sama dengan `shadowFigure`), digerakkan envelope
  `fx` baru/pecahan `flashFall`:
  1. *Jatuh*: siluet Theo **dan Pip di kakinya** jatuh bersama (sebab Pip
     ikut sakit terlihat, bukan hanya diklaim baris 8).
  2. *Ditertawakan*: siluet 2–3 anak (reuse varian `crowdTex`) menunjuk +
     tertawa; "HA!" boleh tetap sebagai aksen, bukan satu-satunya bukti.
  3. *Ucapan*: Theo bangkit, menunjuk Pip, mulut terbuka mengucapkan
     "stop following me" — Pip menyusut/mundur. Teks ucapan bila dipakai
     adalah teks in-world di panel, **bukan** caption kedua; caption tetap
     1 kata di tengah dan tidak boleh bertabrakan dengan panel.
- Urutan sebab harus terbaca sebelum payoff: panel ucapan idealnya sejajar
  baris 6 (tuduhan Pip) sebagai bukti visualnya, panel jatuh+tawa sejajar
  baris 7 — atau satu rangkaian 3 panel dalam jendela flash yang ada bila
  timing naskah v3 tidak memberi ruang. Keputusan akhir mengikuti naskah
  v3; yang dikunci: **ketiganya terlihat, berurutan sebab→akibat, dan tidak
  ada panel yang menutupi wajah pembicara** (insert sekarang di
  [0,95, 3,15, 0,6] — cek terhadap CU Pip/Theo pada frame tampilnya).
- Audio pendamping (di `mix.py`, prosedural seperti SFX lain): bunyi jatuh
  (thud), tawa anak singkat diegetik, dan gema ucapan Theo masa lalu dengan
  preset yang sama + reverb — onset sejajar panelnya (gate §5). Jangan
  tambah kata VO baru tanpa menghitung ulang pacing/caption (lihat §3).

**C. Yang TIDAK diubah:** 3 set + loop, cut f218/651/836, spline kamera,
`LIGHTING`, `FACADE`, `SIGN_SPECS`, `PARTICLE_LAYERS`, `FG_OCCLUDERS`,
sistem fokus, caption tengah, library ekspresi/lengan, musik bed. Naskah v3
menyesuaikan diri ke kerangka 900 frame ini; bila naskah v3 mengubah jumlah
kata/timing, yang berubah hanya `LINES`/`CAPTION_WORDS`/`timeline.json` +
gate yang meng-hardcode angka v2 (lihat §3) — bukan visualnya.

---

## 3. Risiko regresi

1. **Warp retime adalah bom waktu.** Koreografi diauthor di timing v1 lalu
   diremap piecewise (`WARP` [0,215,628,836,899]→[0,218,651,836,899]); semua
   `KEYS`/`CAM`/`BEATS`/`FOCUS_EVENTS`/`BURST_START`/`fx` melewati
   `warpFrame`. Menggeser satu anchor menggeser *semuanya* termasuk burst
   payoff dan flash. V3: jangan sentuh `WARP` kecuali memang retime total
   dan seluruh gate + still diulang.
2. **Angka v2 ter-hardcode di gate** dan akan gagal (atau lebih buruk,
   "diperbaiki" dengan melonggarkan): 900 frame, cut persis [218,651,836],
   caption = **66 kata**, exposure persis [1,00,1,05,1,02], `FACADE` persis,
   anchor persis (540,1120), pacing `words===66`, span 130–140 wpm,
   artikulasi 150–165, `gaps[9]` = pra-payoff, tempo Theo 0,94–0,98/pitch
   +2/Pip 1,00. Naskah v3 dengan jumlah kata lain **wajib** mengubah gate
   ini secara sadar ke target v3 — bukan menghapus ceknya.
3. **Mesh baru tidak terlihat gate occlusion.** Gate anti-occlusion hanya
   memproyeksikan AABB yang *dideklarasikan* di `FG_OCCLUDERS`. Decal
   sighting/panel flash baru yang tidak dideklarasikan bisa mengulangi bug
   detik 19 (cover ~70%) dengan gate tetap hijau. Deklarasikan, atau
   buktikan cover-nya dengan proyeksi yang sama.
4. **Menambah sign/karakter menyeret batas lain:** >5 sign teks/set gagal
   gate; Pip penuh di set 1 menyeret fokus (target/blur), join warna
   caption (`speakerAt`), dan cek tangan-keluar-kartu. Itu sebabnya §2A
   memakai decal, bukan karakter.
5. **Pose baru = risiko siku mati & tangan clip.** Setiap keyframe baru
   harus lulus variansi siku/pergelangan dan FK clip yang sama; pose
   "menunjuk sambil mengucapkan" di panel flash adalah siluet, bukan kartu,
   jadi tidak boleh mengorbankan akting kartu Theo yang sekarang.
6. **Value sudah kalah (92 vs 176).** Panel flashback gelap atau sighting
   yang menggelapkan set 1 memperlebar gap visual terbesar. Panel harus
   memakai palet insert yang sekarang (ungu `#3d3878` + bingkai emas) atau
   lebih terang, dan still-nya dicek terhadap luminansi sign ≤0,72.
7. **Caption tengah bisa bertabrakan dengan panel/sighting.** Anchor
   (540,1120) tidak boleh digeser untuk menghindari tabrakan (aturan user);
   yang digeser adalah panelnya. Cek still pada kata terpanjang.
8. **Workflow render tidak menjalankan gate.** `render.yml` hanya: shard
   matrix ≤40, `remotion render --gl=angle --concurrency=2 --muted
   --crf=13` per rentang frame, concat shard, mux audio dari `.b64`.
   Konsekuensi: (a) gate data wajib dijalankan manual *sebelum* dispatch
   dan gate MP4 sesudahnya; (b) audio v3 harus menggantikan path
   `public/cerpung-benchmark-v2.m4a.b64` saat dispatch — salah path =
   visual v3 dengan audio v2, tidak ada yang gagal; (c) mux `-shortest`
   memotong ke yang terpendek — master audio harus tepat 30,000 dtk;
   (d) composition id + rentang frame 0–899 harus eksplisit, default
   workflow masih `InvisibleRiver` 456–1823.
9. **Intelligibility VO belum tuntas di v2:** whisper hanya 64/66 kata
   ("Pip!" dan "Walk" hilang, timing diinterpolasi). Caption = naskah
   persis **tidak** membuktikan VO terdengar. V3 tidak boleh mewarisi ini
   diam-diam (gate §5).
10. **Regresi gaya v3/v4 lama:** menulis ulang scene (v3 lama: 1.234→713
    baris, lapis partikel/cahaya hilang, frame-diff 6,32→2,94) adalah
    pola kegagalan yang sudah terbukti. Diff v3 harus kecil dan
    terinventarisasi; still pembanding v2 vs v3 per set sebelum render
    penuh.

---

## 4. Gate yang sudah ada (`scripts/cerpung-benchmark-gate.mjs`)

Gate data (tanpa argumen) + gate MP4 (argumen file). Semua PASS di v2.
Kelompok ceknya:

- **Struktur/kamera:** durasi 900f/30 dtk; cut hanya [218,651,836];
  kontinuitas kamera ≤0,5 u/frame; framing wide/medium/CU/insert + rasio
  jarak ≥2,2; beat ≥20, celah maks ≤78 f; yaw ≤20°.
- **Karakter:** ekspresi library ≥12 & terpakai ≥12; variansi siku ≥0,12,
  pergelangan ≥0,08; tangan tidak clip kartu; prop 2D semua frame; bayangan
  berlawanan key.
- **Fokus:** pull tiba action−2 (error [−4,0], tidak telat, tanpa hunting);
  kedalaman sama = blur 0.
- **Signage/fasad:** ≥12 sign; auto-fit ≤84%, kontras ≥4,5, luminansi
  ≤0,72, emissive 1,15–1,35, ≤5/set; grammar fasad persis.
- **Caption:** = naskah persis 66 kata; dwell ≥4 f, offset ≤3,5 f; anchor
  tetap (540,1120) variansi 0; font 96 px auto-fit ≤600 px.
- **Partikel:** ≥1.400/set, ≥4 lapis/set, burst ≥500.
- **Lighting:** key:fill ≥4, exposure/bloom-threshold/glow-cap/lamp-decay/
  contact persis per set.
- **Anti-occlusion:** proyeksi AABB terdeklarasi tiap frame dengan clipping
  near-plane (termasuk self-test kelas bug v1 = tertangkap 100%): cover FG
  ≤25%, subjek tidak tertutup, jarak kamera–occluder >2,5 u.
- **Transisi:** match-on-action, bergerak di cut.
- **Audio pacing** (dari `timeline.json`): 66 kata, span/artikulasi/jeda
  median/pra-payoff/tempo-pitch dalam rentang v2.
- **MP4:** bitrate ≥16 Mbps @1080p, durasi 29,7–30,3 dtk, loudness −14±1,5
  LUFS & TP ≤−1,2, frame-diff mean ≥5,0 (gray 270×480 di gate; angka audit
  180×320 tidak sebanding), near-static <1%, 5 dtk terakhir ≥4,0.

**Yang TIDAK dicek gate sekarang** (celah yang relevan untuk v3): sebab-
akibat cerita (sighting/fall/laugh/utterance), intelligibility VO (whisper),
SFX/musik/ducking, saturasi/value frame, mesh yang tidak dideklarasikan,
eye-lead/tatapan, pembicara terlihat di layar, tabrakan caption×insert,
thumbnail/still, dan tidak ada langkah gate di workflow render.

---

## 5. Gate baru yang perlu untuk v3 (audio + cerita)

Ditulis sebagai syarat terukur; implementasinya menyusul di gate v3, bukan
di dokumen ini. Target angka mengikuti v2 kecuali dinyatakan lain.

### Cerita / sebab terlihat
1. **Urutan sebab:** frame sighting Pip (alpha decal ≥0,5, di dalam frame
   via `project()`) < frame `runAmt` Theo pertama >0,5 < cut f218 < Pip
   alpha penuh di set 2. Theo melihat dulu, baru mengejar — terukur, bukan
   diklaim.
2. **Eye-lead:** turn/tatapan Theo mengarah ke posisi sighting ≥3 frame
   sebelum badan berlari (pola E11 pachinko), dicek dari data pose.
3. **Tiga panel sebab tampil & terbaca:** jatuh (Theo+Pip), ditertawakan
   (≥2 anak tertawa/menunjuk), ucapan (Theo menunjuk Pip). Masing-masing
   dwell ≥12 frame (0,4 dtk) pada alpha ≥0,9, urutan panel = urutan sebab,
   dan panel terakhir selesai sebelum baris payoff. Still tiap panel
   dilampirkan; terbaca di resize 270×480 tanpa bantuan caption.
4. **Panel tidak menutupi pembicara/caption:** proyeksi panel (deklarasikan
   AABB-nya) tidak menutupi kepala pembicara aktif dan tidak masuk kotak
   caption tengah (540±300, 1120±95) pada frame tampilnya.
5. **Tidak ada sebab yang hanya diceritakan:** setiap klaim dialog tentang
   masa lalu ("stop following me", jatuh, ditertawakan) punya padanan
   visual yang tampil sebelum atau sejajar barisnya — daftar klaim↔panel
   di beat sheet, dicek manual + timestamp.
6. **Inventaris visual diff:** daftar lapis §1 dibandingkan v2 vs v3
   (hitung partikel, sign, ekspresi terpakai, lapis fx); lapis hilang =
   FAIL walau gate lain hijau. Still v2 vs v3 berdampingan per set
   (pagi/interior/senja) sebelum render penuh.

### Audio
7. **Intelligibility verbatim:** faster-whisper pada master v3 mengenali
   **100% kata naskah**, termasuk hook, kalimat memori, dan CTA/penutup —
   tanpa interpolasi timing untuk kata yang hilang (utang v2: "Pip!"/"Walk"
   64/66). Gagal = naikkan gain onset / retake, bukan edit caption.
8. **Pacing mengikuti naskah v3, bukan angka v2:** jumlah kata gate =
   jumlah kata naskah v3 (dinamis, bukan hardcode 66); span 130–140 wpm,
   artikulasi 150–165 wpm, jeda median 0,30–0,38 dtk, jeda pra-payoff
   0,70–1,0 dtk, gap_scale ≥0,95, kata pertama ≤0,1 dtk, ekor ≤0,8 dtk.
9. **SFX sebab sejajar gambar:** onset thud jatuh, tawa anak, dan gema
   ucapan dalam ±3 frame dari panel visualnya; SFX aksi utama lain (kertas,
   bel, langkah+echo, chime) tetap ada — daftar SFX per timestamp.
10. **Musik & loudness:** bed kontinu tanpa celah hening >0,25 dtk,
    ducking di bawah VO terukur di stem, master −14±1 LUFS-I, TP ≤−1,5
    dBTP pada wav (mux tidak boleh lebih panas dari −1,2), LRA dilaporkan.
    Durasi master tepat 30,000 dtk (mux `-shortest`).
11. **Caption = naskah v3 persis** (jumlah kata dinamis), dwell/offset/
    anchor/font sama seperti gate v2; warna pembicara join benar termasuk
    ucapan masa lalu (diatribusikan ke Theo, bukan Pip).

### Proses render
12. Gate data PASS **sebelum** dispatch workflow; dispatch eksplisit
    composition `CerpungBenchmark`, frame 0–899, shard ≤40, path audio
    `.b64` v3; gate MP4 PASS sesudahnya; hash master + run id dicatat di
    `BENCHMARK.md` seperti v1/v2. Verdict akhir tetap mata user.

---

## Ringkasan satu kalimat

Kunci seluruh visual v2 apa adanya; v3 hanya menambah (A) sighting Pip
sebagai decal di wide set 1 sebelum Theo berlari dan (B) isi panel
jatuh→ditertawakan→ucapan di insert flash yang sudah ada, plus SFX
pendampingnya — dengan gate baru yang membuktikan urutan sebab, keterbacaan
panel, dan intelligibility VO 100%, karena gate v2 yang hijau tidak
membuktikan ketiganya.
