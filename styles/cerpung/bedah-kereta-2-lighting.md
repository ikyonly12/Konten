# Bedah Kereta Salju Malam — Jalur 2/5: Lighting / Shadow / GI Semu / Rim per Karakter

Tanggal bedah: 2026-12-21. Status: **belajar saja, bukan produksi.**
Referensi: `~/workspace/user/media_library/video/b0/b04968f20fbc8b51597ef7af67999f8bca7a6df2319a3f6561c5d5d1f61484e1.mp4`
(720×1280, 30 fps, 31,19 dtk, H.264 — file transcode, jadi semua angka piksel ± kompresi).
Pembanding: `~/workspace/your_files/cerpung-train-stills/contact-sheet.jpg` (10 still cerpung kita).
Metode: ekstrak 16 frame @ 1 frame/2 dtk (ffmpeg), lihat langsung + crop 2× per karakter,
ukur piksel (PIL/NumPy di `~/workspace/tools/upgrade-venv`): statistik luma/warna per frame,
scanline horizontal menembus tepi karakter, rata-rata kotak (pool salju vs salju jauh, langit, jendela).
Semua ukuran piksel di bawah pada lebar referensi 720; untuk master 1080 kalikan 1,5.

---

## 0. Kesimpulan satu kalimat

Karakter terasa "hidup dan 3D" bukan karena satu trik, tapi karena **empat lapisan yang selalu hadir bersamaan di setiap shot karakter**:
(1) rim terang berwarna khas karakter **di dalam** outline hitam, (2) halo glow lembut warna yang sama **di luar** outline,
(3) gradasi shading interior (highlight satu sisi, bayangan sisi lain, AO di lipatan), dan
(4) **kolam cahaya berwarna karakter di permukaan tempat ia berdiri** + contact shadow gelap kecil di kakinya.
Dunia di belakangnya memakai dua suhu yang konsisten (biru malam dominan 61–85% piksel vs oranye hangat hanya 2–18%),
dan setiap sumber cahaya yang terlihat (lampu, jendela, bulan, api cerobong) punya halo + spill ke permukaan terdekat.
Tidak ada satu pun permukaan besar yang flat satu warna.

---

## 1. Bukti terukur — exposure & dua suhu

Statistik per frame referensi (luma 0–255):

| Frame (~dtk) | Isi | Mean | Median | p5 | p95 | p99 | Hitam <16 | Warm (R>B+30) | Cool (B>R+20) | RGB mean |
|---|---|---|---|---|---|---|---|---|---|---|
| f01 (0) | wide viaduk | 67,9 | 55,4 | 13 | 152 | 213 | 6,3% | 7,7% | 66,3% | (67,66,93) |
| f04 (6) | nenek CU | 72,5 | 65,3 | 8 | 152 | 178 | 12,5% | 1,8% | 83,6% | (71,69,111) |
| f05 (8) | anjing | 80,1 | 71,0 | 11 | 183 | 216 | 11,5% | 18,4% | 60,7% | (84,78,92) |
| f07 (12) | chief | 49,9 | 36,8 | 7 | 144 | 181 | 24,0% | 1,7% | 81,9% | (42,49,83) |
| f08 (14) | pencuri | 61,0 | 44,5 | 11 | 159 | 176 | 13,9% | 5,2% | 70,5% | (62,58,92) |
| f09 (16) | pencuri terowongan | 55,5 | 35,2 | 11 | 156 | 177 | 17,9% | 4,8% | 72,3% | (57,52,84) |
| f11 (20) | chief CU | 56,0 | 40,7 | 11 | 160 | 247 | 12,7% | 4,1% | 85,0% | (49,55,90) |
| f14 (26) | pencuri + lampu | 61,5 | 46,8 | 12 | 151 | 215 | 12,4% | 2,7% | 74,2% | (58,60,92) |
| **kita** (10 still) | contact sheet | **75,6** | **32,9** | **5** | **210** | **227** | **26,6%** | **12,9%** | **50,8%** | (75,74,91) |

Bacaan:

- **Malam yang terbaca, bukan malam yang gelap.** Mean referensi 50–80, median 35–71. Langit memang gelap
  (zona atas f05 RGB (14,19,42), f07 (4,7,25), f08 (12,17,45)), tapi subjek dan salju diangkat ke midtone.
  Ini pola *spotlight panggung*: latar diturunkan, subjek diterangi lokal.
- **Highlight di-roll-off.** p95 hanya 144–183, p99 176–216 (kecuali teks/bulan/lampu yang memang sumber).
  Piksel >240 hampir nol (0,00–0,38% di luar frame berteks putih). Tidak ada permukaan yang clipping —
  jendela gerbong pun amber jenuh, bukan putih. Ini ciri tone mapping filmik (ACES-like) + emissive terkendali.
- **Hitam tidak pernah murni di area besar.** p5 = 7–13; langit adalah gradasi biru-ungu dengan awan bertepi terang,
  bukan bidang hitam. Hitam pekat hanya outline karakter dan interior terowongan.
- **Dua suhu sangat timpang dan itu disengaja.** Cool 61–85% piksel, warm 2–18%. Oranye hanya muncul sebagai
  aksen kecil yang sangat jenuh (jendela, lampu jalan, lengkung viaduk, api cerobong, neon "V" merah di kejauhan),
  sehingga mata langsung mengunci ke sana. Karakter hangat (anjing) menaikkan warm ke 18,4% — karakter adalah sumber kehangatan terbesar di framenya.
- **Saturasi rata-rata** (max−min kanal) 40–48: cukup jenuh untuk kartun, tidak neon.

Zona warna terukur:

- Langit: (12–39, 17–48, 42–85) — biru indigo, makin terang dekat horizon/bulan.
- Salju atap dekat karakter: luma 87–126 (lihat §4), salju jauh/sisi atap turun ke luma ~40–75 dan bergeser ungu-biru.
- Piksel hangat terekstrem di jendela gerbong f01: (212,144,63); inti lampu jalan f08: (255,253,222) — inti hampir putih-kuning, halo-nya amber.
- Bulan: cakram pucat kecil + halo lebar; bukan bola putih besar.

### Gap exposure kita

Mean kita mirip (75,6) tapi distribusinya **bimodal/flat**: median hanya 32,9 (vs 35–71), hitam <16 mencapai 26,6%
(vs 6–24%, dan itu pun di frame tergelap referensi), p95 210 (vs 144–183). Artinya: bayangan kita terlalu hitam,
highlight kita (salju flat, jendela pucat, bulan) terlalu terang, dan **midtone gradasi hampir tidak ada**.
Zona terukur kita: langit (20,24,65) — sudah dekat; tapi salju bawah rata-rata (135,143,171) luma 143 flat
(referensi salju tanah 57–118 dengan gradasi), jendela rata-rata pucat tak jenuh, bulan cakram putih besar.
Warm kita 12,9% tapi tersebar di bidang besar pucat (jendela/salju), bukan aksen kecil jenuh;
cool hanya 50,8% sehingga malam terasa kurang "biru".

---

## 2. Rim light per karakter — anatomi terukur

Struktur tepi karakter (dari scanline menembus siluet, lebar 720):

```
[halo glow luar ~20–35px, naik perlahan] [outline hitam ~5–8px] [rim terang di DALAM outline ~4–9px] [fill interior bergradasi]
```

Contoh terukur paling bersih — kepala anjing f05, y=520, x=0→90:

- Langit jauh: (29,34,76). Mulai x≈32 halo menaikkan dan **menghangatkan** langit: x=42 (63,60,87),
  x=54 (85,82,93) — R naik +56, B hanya +17: halo-nya emas, bukan sekadar terang.
- Outline: x=55–61, jatuh ke (17,6,10)…(27,3,0) ≈ 7px hitam hangat.
- Rim di dalam outline: x=62 (95,67,19) → puncak x=64 **(230,192,109)** → x=69 (219,163,78) → menyatu ke fill.
- Fill interior: (196,133,56). Jadi rim = fill + (+34, +59, +53): lebih terang **dan** lebih pucat/kekuningan,
  lebar efektif ≈ 6–8px pada 720 (≈ 9–12px pada 1080).

Chief f07 (lengan/mantel, y=560): halo sian menaikkan langit (45,53,96)→(57,78,125) dalam ~20px,
outline ≈ x=312–323, rim puncak **(114,160,193)** di x=325–326, lebar ≈ 5–6px, lalu jatuh ke mantel gelap.
Nenek f04 (y=520): halo lavender (48,53,108)→(89,85,146), outline ≈ 6px, rim puncak **(179,142,220)**.
Anjing dada f05 (y=820): halo (79,78,118)→(136,133,142) dalam ~25px, rim puncak (232,185,81) tepat di dalam outline.

Warna rim = identitas karakter (konsisten antar-shot, juga warna teks karaoke-nya):

| Karakter | Rim terukur/visual | Sifat |
|---|---|---|
| Anjing | emas (230,192,109) | hangat, paling terang |
| Chief Boom | sian-biru muda (114,160,193), visual mendekati #A8D8F0 di puncak | dingin, kontras maks vs mantel navy |
| Nenek | lavender (179,142,220) | ungu pastel |
| Pencuri | pink/merah muda (visual; scan bersih terhalang tiang/syal — estimasi #FF8FA8) | aksen bahaya |
| Robot merah (f02) | merah-oranye menyatu dengan interior gerbong | rim + interior satu suhu |

Sifat penting rim referensi:

1. **Full perimeter, bukan satu sisi.** Rim mengelilingi seluruh siluet (atas kepala, bawah dagu, sisi kaki, ujung syal, kantong uang).
   Intensitasnya berdenyut halus: paling kuat di sisi atas/menghadap sumber, tapi sisi "bayangan" pun tetap ≥ ~50%.
   Ini bukan rim fisik dari satu lampu belakang; ini *edge light gaya* — pemisah subjek dari latar.
   Karena itu karakter tidak pernah tenggelam ke langit gelap meski mantelnya navy di atas navy (chief).
2. **Di dalam outline, bukan menggantikan outline.** Urutannya selalu: halo → hitam → rim → fill.
   Outline hitam menjaga keterbacaan kartun; rim di dalamnya memberi volume seperti cahaya membungkus tepi bentuk 3D.
3. **Halo luar sewarna rim**, radius ~20–35px @720 (30–50px @1080), kenaikan sangat landai (tidak ada tepi keras),
   cukup kuat untuk menggeser warna langit di sekitar karakter (terukur di atas). Di shot wide halo menyusut proporsional
   tapi tetap terlihat sebagai pendaran kecil di tiap karakter.
4. **Interior ikut bergradasi** (ini yang membuat kartu terasa bervolume, bukan stiker):
   kepala anjing terang di kiri-atas, bayangan cokelat lembut di kanan; mantel chief punya streak terang vertikal di kiri
   dan jatuh gelap ke kanan-bawah; wajah nenek lebih terang di tengah, AO lembut di bawah dagu/syal;
   kantong pencuri punya highlight atas dan bayangan bawah. Hampir tidak ada fill flat >30% luas karakter.
5. Rim + halo + pool tanah (§4) **satu warna per karakter** — seolah karakter memancarkan cahaya identitasnya ke ruang.
   Ini "GI semu" versi gaya: bukan bounce fisik, tapi konsistensi warna cahaya per subjek.

### Gap rim kita

Di still kita karakter pada dasarnya **fill flat + outline tipis**, tanpa rim di dalam outline, tanpa halo sewarna,
tanpa gradasi interior (pengecualian: topeng hijacker belah hitam/putih yang justru terbaca sebagai pola, bukan cahaya).
Akibatnya karakter navy/biru di atas latar biru tenggelam (kondektur di s15/s18/s27), karakter kuning (Wren) terang tapi datar,
dan tidak ada pemisahan subjek–latar selain kontras nilai lokal. Ini gap tunggal terbesar jalur ini.

---

## 3. Sumber cahaya dunia & spill-nya

Setiap sumber yang terlihat membayar "pajak cahaya" ke sekitarnya — tidak ada sumber dekoratif tanpa spill:

- **Jendela gerbong (oranye hangat):** amber jenuh bergradasi (lebih terang di tengah, mullion gelap),
  spill ke salju/sisi gerbong di bawahnya, dan di shot wide deretan jendela jadi garis pemandu mata.
  Interior yang terlihat lewat jendela lebih gelap di tepi (vignette interior).
- **Lampu jalan/platform:** inti kecil hampir putih (255,253,222), halo amber ~30–60px, kolam terang di salju di bawahnya,
  tiang gelap ber-rim tipis di sisi lampu. Di f14 lampu foreground besar jadi elemen komposisi + sumber key untuk pencuri.
- **Bulan:** cakram pucat kecil di langit, halo lebar sangat lembut, awan di dekatnya bertepi terang;
  key dingin dari atas-belakang konsisten dengan rim atas karakter dan ridge salju yang terang.
- **Api/ bara cerobong lokomotif:** oranye kecil di mulut cerobong, menerangi underside asap/uap jadi abu-ungu hangat;
  uap sendiri bergradasi (terang di sisi sumber, gelap di sisi lain) — partikel pun dilighting, bukan sprite flat.
- **Lengkung viaduk:** interior lengkung diterangi oranye dari bawah/dalam, gradasi jatuh ke gelap di puncak lengkung;
  ini yang membuat arsitektur terasa berongga 3D, bukan siluet.
- **Neon "V" + kota jauh:** merah jenuh kecil + glow + pantulan samar di air; aksen latar, tidak menyaingi subjek.
- **Terowongan (f09/f10):** cahaya jatuh drastis, karakter tinggal rim pink + pool-nya; membuktikan rim/pool adalah
  sistem per karakter, bukan hasil lampu set — ia tetap menyala saat set gelap.

Arah cahaya yang konsisten: key dingin dari atas (bulan/langit), fill hangat rendah dari jendela/lampu di level gerbong,
bounce salju dari bawah (salju terang mengangkat sisi bawah karakter/gerbong jadi biru-ungu pucat, bukan hitam).

### Gap sumber kita

Jendela kita persegi kuning pucat flat tanpa gradasi/spill; bola lampu di tiang abu-abu **tidak menyala** (s09/s22/s24);
bulan terlalu besar dan putih clipping; lentera kondektur kecil tanpa halo/pool; papan tanda terang merata tanpa sumber;
salju tidak memantulkan apa pun (satu warna lavender flat). Sumber dan permukaan tidak saling mengakui.

---

## 4. Contact shadow, bayangan jatuh, kolam cahaya (GI semu di tanah)

Tiga lapisan di permukaan tempat karakter berdiri, selalu bersamaan:

1. **Kolam cahaya berwarna karakter** — elips radial lembut di salju atap di bawah/sekeliling karakter,
   sewarna rim (emas di bawah anjing, pink di bawah pencuri, lavender di bawah nenek, biru-putih di bawah chief).
   Terukur (rata-rata kotak, luma): pool anjing 118–126 vs salju jauh kanan 74,8 (**+44–51**);
   pool nenek 87–91 vs salju kiri 50,1 (**+37–41**); pool pencuri 96–102 vs atap sisi lain 83,3 (**+13–19**, atapnya memang sudah terang).
   Pool juga menggeser hue salju ke warna karakter (salju pool anjing (129,116,116) netral-hangat vs salju jauh (76,72,97) biru).
   Radius pool ≈ 1,2–1,8× lebar karakter; jatuhnya sangat landai, tanpa tepi.
2. **Contact shadow** — gelap kecil rapat tepat di bawah kaki/telapak, jauh lebih kecil dari pool,
   opacity efektif ~40–60% terhadap pool terang di sekitarnya, tepi lembut tapi terbaca.
   Inilah yang "menempelkan" kaki ke atap; tanpa ini pool saja akan membuat karakter melayang di atas cahaya.
3. **Bayangan jatuh / streak** — gelap memanjang menjauhi sumber dominan mengikuti kemiringan atap
   (di wide shot: streak gelap di salju atap belakang karakter; sisi atap yang menjauhi ridge jatuh ke biru-ungu gelap).
   Arahnya longgar mengikuti key atas + lampu terdekat, tidak presisi fisik, tapi **selalu ada** dan selalu menjauhi pool.
   Warna bayangan bukan hitam: biru-ungu gelap (bounce langit/salju tetap masuk) — konsisten dengan aturan
   "shadow = ketiadaan key, bukan ketiadaan semua cahaya".

Permukaan dunia memakai logika yang sama: ridge atap bersalju terang (kena bulan + pool), sisi atap gradasi turun,
sisi gerbong di bawah jendela hangat di atas dan jatuh gelap ke bawah, tanah/salju jauh biru gelap dengan
streak tekstur mengikuti arah gerak. Tidak ada bidang >~15% frame yang satu warna flat.

### Gap shadow/pool kita

Tidak ada pool berwarna, tidak ada contact shadow, tidak ada bayangan jatuh karakter di still kita:
kaki Wren/kucing di atap (s09), kondektur di platform (s18/s27), dan rombongan di meja (s05) melayang di atas permukaan flat.
Salju kita satu bidang lavender terang (luma ~143) sehingga tidak ada ruang untuk pool (+40) maupun shadow (−50%) terbaca —
tanah harus diturunkan dulu agar cahaya lokal punya headroom.

---

## 5. Bagaimana kartu 2D menempel ke ruang (ringkasan mekanik)

1. Outline hitam = keterbacaan; rim di dalam = volume; halo di luar = pemisahan dari latar.
2. Gradasi interior satu arah key (atas/kiri terang, bawah/kanan gelap + AO lipatan) = bentuk.
3. Pool sewarna di tanah + contact shadow = posisi di ruang (x,z terbaca dari pool, y=0 terbaca dari contact).
4. Bayangan streak + sisi permukaan yang jatuh gelap = arah cahaya dunia.
5. Warna cahaya karakter konsisten di rim/halo/pool/teks = identitas + GI semu.
6. Latar diturunkan (sky gelap, fog ungu-biru, subjek midtone) = panggung; karakter selalu subjek terterang lokal.
7. Setiap sumber terlihat punya halo + spill; setiap permukaan besar punya gradasi ≥2 arah.

---

## 6. Resep konkret untuk stack kita (Three.js / Remotion)

Prinsip: **jangan** mengandalkan Fresnel fisik untuk kartu — normal plane konstan, `pow(1-N·V)` tidak menghasilkan rim siluet.
Rim kartu harus dari **jarak ke tepi siluet** (distance field), di-bake sekali per aset karakter, lalu shader murah per frame.
Ini deterministik (fungsi frame saja) dan cocok dengan hukum render kita.

### 6.1 Bake per karakter (offline, sekali per aset/pose-set)

- Dari alpha siluet tiap bagian kartu, hitung signed distance transform (mis. `scipy.ndimage.distance_transform_edt`
  atau OpenCV `distanceTransform`) → simpan sebagai kanal tekstur (mis. G = jarak dalam ternormalisasi 0–1 untuk 0–24px @1080,
  B = jarak luar untuk halo bila perlu) atau tekstur SDF terpisah. Margin transparan kartu ≥ 48px @1080 agar halo tidak terpotong quad.
- Bake juga gradien SDF (arah tepi) ke kanal R/G tekstur normal semu bila ingin rim directional;
  atau hitung di shader dari turunan SDF (`dFdx/dFdy`) — cukup untuk weighting arah.
- Alternatif tanpa bake: tiga lapis siluet (glow blur di belakang + outline + rim erosi) sebagai tekstur pre-render per karakter.
  Lebih sederhana, tapi kaku saat pose berubah; SDF shader lebih fleksibel untuk rig bagian-bagian.

### 6.2 Shader kartu (fragment, inti)

```glsl
// uniform: uRimColor (per karakter), uRimStrength, uKeyDir (screen-space, mis. normalize(vec2(-0.4,0.8)))
// tex: map = albedo kartu, sdf.g = jarak ke tepi (0 di tepi, 1 = >=24px ke dalam)
float d = texture2D(uSdf, vUv).g * 24.0;              // px @1080
float rimBand = smoothstep(14.0, 5.0, d) * smoothstep(0.0, 3.0, d); // puncak ~5-9px di dalam outline
vec2 edgeDir = normalize(vec2(dFdx(d), dFdy(d)) + 1e-5);
float dirW = 0.55 + 0.45 * max(dot(edgeDir, uKeyDir), 0.0);          // full perimeter, sisi key lebih kuat
vec3 col = albedo;
// gradasi interior: key atas-kiri, AO dekat tepi bawah
col *= mix(0.82, 1.08, vUv.y);                        // sesuaikan sumbu lokal kartu
col *= 1.0 - 0.18 * smoothstep(18.0, 0.0, d);         // AO tepi lembut (di bawah rim)
col += uRimColor * rimBand * dirW * uRimStrength;    // uRimStrength ~0.55-0.85 malam
```

Target terukur: puncak rim = fill + (+30…+60) per kanal dan bergeser ke warna rim; lebar band 9–14px @1080;
outline hitam tetap 8–11px @1080 di luar band rim (outline digambar di albedo, rim tidak menimpanya:
`rimBand` nol di d<3px menjaga itu).

### 6.3 Halo luar (pilih satu, jangan dua-duanya penuh)

- **Opsi A (disarankan, murah & deterministik):** sprite siluet blur di belakang kartu (tekstur alpha diblur Gaussian σ≈10–14px @1080 saat bake),
  material `AdditiveBlending`, `depthWrite:false`, warna = uRimColor, opacity 0,30–0,45 malam.
  Radius tampak 30–50px @1080. Ini meniru halo terukur persis dan tidak membloom seluruh frame.
- **Opsi B:** `UnrealBloomPass` threshold ≈1,0 (HDR), strength 0,30–0,45, radius 0,55–0,75;
  hanya rim puncak + inti lampu/jendela yang emissive >1 (intensitas 1,6–2,6; warna jenuh seperti pink/biru perlu
  intensitas lebih tinggi karena threshold memakai luminansi linear). Satu pass, jangan pakai metode darken-materials
  (render scene dua kali). Risiko: teks/jendela ikut bloom — kendalikan lewat emissive, bukan threshold rendah.
- Kombinasi aman: halo sprite untuk karakter + bloom sangat ringan hanya untuk inti lampu. Uji di still dulu.

### 6.4 Pool + contact + streak (tiga quad per karakter, di permukaan)

```text
pool:    PlaneGeometry radial-gradient (shader/tekstur), AdditiveBlending (atau Normal alpha),
         warna uRimColor, opacity puncak 0,35-0,50, radius 1,2-1,8x lebar karakter,
         elips mengikuti perspektif permukaan (skala z 0,45-0,65), renderOrder di atas permukaan.
contact: elips gelap kecil (0,55-0,8x lebar kaki), warna biru-ungu gelap (mis. #14102E) BUKAN hitam,
         opacity 0,45-0,60 di tengah -> 0 di tepi (falloff pangkat 1,5), offset menjauhi key 4-10px @1080.
streak:  quad memanjang dari kaki menjauhi sumber dominan, alpha 0,18-0,30, falloff sepanjang arah,
         hanya di shot yang permukaannya terbaca (atap/platform); di wide boleh menyatu dengan gradasi atap.
```
Ketiganya menempel ke permukaan (ikut kemiringan atap), bergerak bersama karakter, dan diskala dengan jarak kamera.
Untuk bayangan dunia (gerbong, tiang, bangunan): shadow map `PCFSoftShadowMap`, satu directional moon
(shadow.mapSize 2048, radius 4–8, bias −0,0005, normalBias 0,02–0,05). Kartu yang ikut cast harus memakai
`customDepthMaterial` dengan `alphaTest 0,5` agar tidak mengecap persegi; bila ragu, kartu **tidak** cast ke shadow map
dan cukup pool+contact+streak (referensi pun terlihat memakai bayangan gaya, bukan shadow map presisi).

### 6.5 Rig cahaya dunia malam salju (titik awal, kalibrasi di still)

```text
renderer.toneMapping = ACESFilmicToneMapping; toneMappingExposure = 1,0-1,15
fog: FogExp2 #232a52, density secukupnya agar latar jatuh ungu-biru (uji per shot)
HemisphereLight(sky #33427a, ground #4a3550, 0,55)        // bounce langit/salju-ungu
DirectionalLight moon #b9c8ff, 1,1-1,4 dari atas-belakang-samping, castShadow
PointLight hangat HANYA hero terdekat (lampu/jendela utama) #ff9a3c, jarak terbatas, decay 2
Emissive jendela #ff9a3c intensitas 1,4-2,0 + quad spill amber alpha 0,18-0,30 di permukaan bawahnya
Inti lampu emissive #fff3d6 >2 + sprite halo amber; bulan cakram pucat #e8ecf5 + halo sprite sangat lembut
Material salju/atap: vertex-color atau tekstur gradasi ridge-terang -> sisi gelap; roughness 1, metalness 0
```
Aturan jumlah: point light nyata ≤2–3 per shot; sisanya spill quad/sprite (deterministik, murah, tidak flicker).

### 6.6 Target angka gate still (malam, sebelum render penuh)

- Mean luma frame karakter 50–85; median ≥35; p95 ≤190; hitam <16 ≤18% (kecuali shot terowongan/interior gelap yang disengaja).
- Cool ≥60% piksel, warm 2–18% dan terkonsentrasi di aksen (bukan bidang besar pucat).
- Scanline tepi karakter: halo naik ≥+25 luma dalam 30px di luar outline; outline 8–11px @1080;
  rim puncak ≥ fill+30 di minimal dua kanal, lebar 9–14px.
- Pool: salju di bawah karakter +25…+50 luma vs salju jauh sejenis, hue bergeser ke warna karakter.
- Contact: tepat di bawah kaki −35…−55% luma vs pool di sekitarnya, warna biru-ungu bukan hitam.
- Tidak ada bidang flat satu warna >15% frame; setiap sumber terlihat punya halo + spill.

### 6.7 Adaptasi kondisi (jangan kunci ke malam)

- **Siang terang:** rim turun ke 0,15–0,30 dan bergeser putih-biru langit; halo hampir mati (opacity ≤0,12);
  pool jadi bayangan kontak + bounce tanah saja; outline + gradasi interior yang memisahkan subjek.
- **Senja:** rim sisi key jadi oranye matahari, sisi lain tetap warna karakter 50%; pool hangat memanjang.
- **Interior hangat:** key dari jendela/lampu ruangan, rim warna karakter dilembutkan 30%, pool di lantai sewarna lantai hangat.
- **Hujan/kabut:** halo membesar & melembut (radius +50%, opacity −20%), pool memanjang reflektif, kontras global turun.
Matriks ini harus dibuktikan still per kondisi sebelum produksi, sesuai aturan cerpung yang sudah ada.

---

## 7. Prioritas perbaikan (urutan dampak)

1. **Sistem rim+halo per karakter (SDF shader + sprite glow)** — pemisah subjek terbesar, identitas warna.
2. **Pool + contact shadow di setiap pijakan** — menempelkan kartu ke ruang; turunkan salju flat kita dulu agar ada headroom.
3. **Gradasi interior kartu** (key/AO) — volume, anti-stiker.
4. **Dua suhu + exposure**: latar biru diturunkan, aksen oranye kecil jenuh, ACES roll-off, hilangkan clipping bulan/jendela/salju.
5. **Spill tiap sumber** (jendela/lampu/lentera) + bola lampu benar-benar menyala.
6. Streak bayangan + gradasi permukaan dunia (ridge atap, sisi gerbong, lengkung).

## 8. Catatan kejujuran pengukuran

- File referensi transcode 720×1280; tepi rim/halo terukur sudah termasuk blur kompresi — di master aslinya kemungkinan sedikit lebih tajam.
- Warna rim pencuri dan beberapa kotak pool adalah estimasi visual/kotak campuran (tiang, syal, dan kaki ikut masuk kotak);
  angka anjing/chief/nenek dari scanline bersih adalah yang paling bisa dipegang.
- Tidak bisa dipastikan dari file ini apakah aslinya memakai bloom post, sprite glow, atau rim yang dibake di aset;
  resep di §6 meniru **hasil terukurnya**, bukan mengklaim pipeline aslinya.
- Pembanding kita adalah contact sheet 10 still (bukan frame video), jadi statistiknya campuran 10 shot;
  arah gap-nya (bimodal, flat, tanpa rim/pool) tetap terbaca jelas per still.

## 9. Sumber riset teknik

- Fresnel rim `(1-|N·V|)^p` untuk mesh 3D (bukan kartu flat) + additive glow:
  https://threejsdemos.com/demos/shaders/hologram
- Edge highlight Three.js via `onBeforeCompile` emissive, exponent mengontrol lebar band:
  https://play.gamecrew.ai/techniques/three/fresnel-edge-highlight
- Selective bloom Three.js: threshold HDR ≈1 + emissive >1 = satu pass; darken-materials = render dua kali (hindari);
  glow cards = alternatif tanpa post: https://www.3d-asset.com/guides/threejs-selective-bloom-glowing-windows/
  dan https://paprika3d.com/docs/guides/threejs-selective-bloom
- Contact shadow dua lapis (kontak rapat gelap + ambient lebar pucat), warna shadow bukan hitam:
  https://www.shotcanvas.app/blog/realistic-shadows
- Fake contact shadow/blob sebagai penempel subjek, tint mengikuti bounce:
  https://3dcms.info/learn/a/shadow-pool.html
- GI untuk karakter gambar tangan via proxy bas-relief (konsep: karakter 2D butuh proxy/jarak untuk menerima cahaya ruang):
  https://history.siggraph.org/learning/ink-and-ray-bas-relief-meshes-for-adding-global-illumination-effects-to-hand-drawn-characters-by-sykora-kavan-cadik-jamriska-jacobson-et-al/
