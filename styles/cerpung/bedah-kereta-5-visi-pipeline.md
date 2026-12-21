# Bedah Kereta 5/5 — Visi Misi Visual + Pipeline/Teknologi

> Jalur belajar saja, 2026-12-21. Bukan produksi, bukan revisi scene.
> Referensi: video kereta salju malam 31,188 dtk, 720×1280, 30 fps, 933 frame
> (`~/workspace/user/media_library/video/b0/b04968f20fbc8b51597ef7af67999f8bca7a6df2319a3f6561c5d5d1f61484e1.mp4`).
> Pembanding kita: `~/workspace/your_files/cerpung-train-stills/contact-sheet.jpg`
> (10 still CerpungTrain) + kode `src/scenes/CerpungTrain.tsx` (1.389 baris),
> `src/scenes/cerpungTrainData.ts`, `Post` di `src/scenes/CerpungStoryTest.tsx`,
> bible `styles/cerpung/STYLE.md`, workflow `.github/workflows/render.yml`.
> Frame referensi yang dilihat langsung: 0,5 / 3 / 6 / 10 / 13 / 17 / 22 / 27 / 30 dtk.

## Vonis satu kalimat

Referensi itu indah **bukan karena efeknya banyak**, tapi karena satu panggung
melengkung yang koheren (atap kereta bersalju di atas viaduk) diterangi dua suhu
cahaya yang punya sumber jelas, dan kartu 2D-nya **menempel** ke panggung itu
lewat rim identitas + kolam cahaya/bayangan kontak + oklusi — sementara still
kita masih berupa fasad kotak frontal bertekstur datar dengan signage raksasa
yang bersaing dengan subjek dan foreground salju kosong yang memakan ±40%
frame. Gap terbesar kita bukan "kurang bloom", melainkan **geometri panggung,
material, dan penempelan cahaya**; pipeline kita sebenarnya sudah punya fondasi
yang benar (deterministik fungsi frame, ACES, bloom threshold 1,0, shadow map,
fog, rim shader, partikel 3 lapis) tapi belum punya sistem material/lingkungan,
instancing, dan pengukuran biaya.

---

## A. VISI MISI VISUAL REFERENSI

### A.1 Visi (dirumuskan agar bisa dipegang)

> **Satu panggung kecil yang terasa seperti dunia utuh: kartu 2D yang hidup
> berdiri di dalam ruang 3D yang melengkung, basah, dan bernapas — dinginnya
> malam di sekeliling, hangatnya manusia di titik-titik lampu — dan mata
> penonton tidak pernah ragu harus melihat ke mana.**

Tiga kata kunci yang bisa dipakai menolak/menerima keputusan visual:
**panggung** (satu geografi koheren), **menempel** (kartu milik ruang itu),
**satu fokus** (hierarki nilai/suhu, bukan dekorasi merata).

### A.2 Misi (lima, masing-masing terukur)

1. **Geografi dulu, dekorasi kemudian.** Satu bentuk besar yang terbaca dalam
   1 detik (kurva S kereta + viaduk melengkung + kota jauh sebagai landmark)
   sebelum detail apa pun ditambah. Uji: thumbnail 90×160 masih terbaca
   "kereta di jembatan malam hari".
2. **Cahaya punya sumber dan suhu punya pekerjaan.** Biru = malam/dunia luar/
   bahaya dingin; oranye = manusia/kehangatan/jendela/lampu. Setiap glow
   menunjuk sumber yang terlihat di frame atau baru saja keluar frame.
3. **Kartu menempel, bukan melayang.** Rim identitas + bayangan/kolam cahaya
   kontak + oklusi di kaki + skala konsisten terhadap panggung. Freeze frame
   mana pun: kaki tidak pernah terlihat melayang atau ditempel stiker.
4. **Dunia bernapas di semua kedalaman.** Salju miring, asap volumetrik,
   jendela menyala, kota jauh, air gelap — gerak kecil di foreground, subjek,
   dan background, tanpa satu pun mencuri fokus dari subjek.
5. **Satu fokus per beat.** Nilai (gelap-terang), suhu, dan ketajaman semuanya
   menunjuk subjek yang sama; teks/signage adalah pelayan, bukan pesaing.

### A.3 Prinsip di balik keindahannya (yang terlihat di frame)

**1. Panggung melengkung, bukan fasad.**
Di 0,5 dtk kereta membentuk kurva S diagonal dari kiri-bawah ke kanan-atas:
atap bersalju adalah "lantai panggung" yang miring, viaduk berarkade di bawahnya
memberi ritme lengkung berulang, rel melengkung menghilang ke kota. Diagonal +
kurva = kedalaman gratis; mata berjalan mengikuti rel. Bandingkan still kita
(s15/s18/s20/s22): kereta adalah kotak fasad frontal sejajar layar, tanah
salju datar horizontal, pohon kerucut berjajar — tidak ada garis pemandu,
tidak ada kurva, kedalaman hanya dari tumpukan bidang.

**2. Atap sebagai lantai, bukan properti.**
Karakter referensi berdiri **di atas atap** — permukaan melengkung bersalju
dengan streak tekstur arah gerak, es menggantung (icicle) di tepinya, jendela
hangat ber-gorden di bawahnya. Satu permukaan itu sekaligus lantai, sumber
cahaya pantul biru-putih ke kaki karakter, dan penjelas situasi (berbahaya,
dingin, bergerak). Di still kita atap datar polos (s09) dan karakter berdiri
di atas kotak biru berlabel BAGGAGE — permukaan tidak bercerita.

**3. Dua suhu dengan pembagian kerja tegas.**
Palet hook terukur di bible: biru/indigo ±83% frame, aksen hangat hanya ±2,4%
— dan justru karena sedikit, oranye jendela/lampu terasa mahal. Arkade viaduk
menyala oranye dari dalam (cahaya kota memantul), langit-langit lengkungnya
hangat, dinding luarnya dingin. Suhu mengikuti **cahaya**, bukan objek: benda
hangat yang masuk bayangan menjadi dingin. Ini prinsip umum warm/cool split:
pembagian mengikuti cahaya, bayangan tidak pernah abu netral [S7][S8].
Di still kita oranye menyebar merata di semua jendela sama terang, signage
putih/cokelat/hijau/merah ikut berteriak, dan bulan adalah cakram halo putih
yang sama di semua shot — suhu ada, tapi tidak ada hierarki.

**4. Rim = identitas + penempel, bukan neon tempelan.**
Tiap karakter punya hue rim sendiri (cyan chief di 13 dtk, kuning anjing,
ungu nenek, merah pencuri) yang mengelilingi siluet seperti cahaya lingkungan
yang membungkus kartu, ditambah **kolam cahaya biru-putih di salju tepat di
bawah kaki** dan bayangan kontak gelap. Rim membuat kartu terbaca di latar
gelap; kolam cahaya + kontak membuatnya *berdiri di situ*. Di still kita rim
sudah ada (shader alpha-offset) tapi tipis dan seragam arahnya, kaki karakter
sering berakhir di permukaan datar tanpa kolam cahaya, dan karakter latar
(extras) tidak punya rim/kontak sama sekali sehingga terlihat seperti stiker
tempelan di dinding (s05).

**5. Nilai (value) sebelum warna.**
Referensi low-key: langit hampir hitam-biru di atas, subjek adalah bidang
paling terang/kontras di tengah, foreground atap terang di bawah membingkai.
Color script bergerak: hook biru + titik oranye → CU subjek rim terang →
gelap/countdown → reveal. Prinsip color script: urutan nilai/suhu dirancang
per beat sebelum hue dipilih [S9]. Still kita cenderung high-key merata:
salju foreground sangat terang dan kosong, langit biru sedang, subjek tidak
selalu yang paling kontras — mata jatuh ke salju kosong dan signage.

**6. Tekstur yang mengarah, bukan tekstur yang mengisi.**
Salju atap referensi punya streak searah gerak kereta, batu viaduk punya
sambungan blok, jendela punya gorden dan gradasi api, asap punya gumpalan
volumetrik berlapis. Semua tekstur punya arah/skala yang masuk akal terhadap
dunia. Still kita: permukaan warna datar (flatShading, meshBasicMaterial untuk
jendela/signage), jendela = persegi kuning seragam dengan lingkaran cokelat,
pohon = kerucut dua warna, salju tanah = gradasi polos. Bible kita sendiri
sudah melarang bidang flat >15% — still kereta belum memenuhinya.

**7. Kedalaman berlapis yang semuanya hidup.**
Lapisan referensi dalam satu frame hook: lampu foreground kiri → atap+karakter
→ lokomotif+asap → viaduk → air gelap → kota+bianglala+neon V → gunung → bulan.
Delapan lapis, masing-masing beda nilai/suhu/ketajaman, landmark (neon V,
bianglala) memberi geografi yang bisa di-callback. Still kita: 3–4 lapis
(signage → kereta → kerucut → langit berbintang), landmark berganti-ganti
(signage) bukan geografi tetap, dan foreground yang ada justru kosong.

**8. Partikel sebagai cuaca, bukan confetti.**
Salju referensi berupa streak miring tipis searah angin/gerak, jarang tapi
terbaca; asap kereta adalah massa volumetrik besar yang menempati ruang dan
menerima cahaya. Keduanya menjelaskan kecepatan dan suhu. Partikel kita
(420+320+130 titik salju) jumlahnya cukup, tapi di still terbaca sebagai titik
putih seragam seperti bintang jatuh ke tanah, dan steam kita (9 halo sprite)
terlalu tipis untuk terasa sebagai massa.

**9. Tipografi tunduk pada panggung.**
Judul referensi besar di langit kosong (ruang negatif yang memang disediakan),
lirik kecil di atas, warna teks = warna rim pembicara. Teks tidak pernah
menutupi subjek atau bersaing dengan signage dunia karena dunia referensi
hampir tidak punya signage berteks. Still kita kebalikannya: signage dunia
(OLD BRIDGE / MILL CREEK / MILE 9 / BAGGAGE / DEAD END) lebih besar dan lebih
terang dari karakter, terpotong tepi frame, dan caption 1 kata melayang di
atas salju kosong. Hierarki terbalik.

**10. Koherensi dunia > variasi set.**
Referensi hanya punya satu dunia (kereta di viaduk) dan memerasnya: wide,
CU di atap yang sama, gelap di tunnel, reveal di tempat yang sama. Penonton
menghafal geografi lalu menikmati perubahan kecil. Ini sejalan dengan aturan
cut/long-take bible kita: variasi datang dari skala/sudut/informasi, bukan
ganti panggung tiap beat. Still kita melompat interior fasad → atap → signage
→ stasiun tanpa geografi penghubung yang terbaca.

### A.4 Rumusan pegangan (untuk menolak keputusan)

- "Kalau thumbnail-nya tidak terbaca, detailnya tidak akan menyelamatkan."
- "Glow tanpa sumber terlihat = cacat, bukan gaya."
- "Signage yang lebih terang dari wajah = hierarki gagal."
- "Foreground kosong >25% frame harus dibenarkan cerita atau dipangkas kamera."
- "Kartu tanpa kolam cahaya/kontak di kaki = belum menempel, belum selesai."
- "Satu beat, satu fokus: nilai, suhu, ketajaman menunjuk tempat yang sama."

---

## B. GAP ARSITEKTUR: KITA SEKARANG vs LEVEL REFERENSI

### B.1 Yang sudah benar (jangan dibongkar)

| Fondasi | Bukti di kode |
|---|---|
| Deterministik fungsi frame | `poseAt(frame)`, mulberry seeded, tanpa `Math.random`/wall-clock di scene+data kereta; Remotion menganjurkan animasi dari `useCurrentFrame()` bukan `useFrame()` agar frame deterministik [S3] |
| ACES + exposure terkunci | `gl.toneMapping = ACESFilmic`, exposure 1,12 dari `LIGHTING` |
| Bloom selektif via threshold | `UnrealBloomPass(strength 0,32, radius 0,55, threshold 1,0)` + `OutputPass` di `Post` — urutan Render→Bloom→Grade→Output sudah benar; tone mapping terjadi sekali di OutputPass [S1] |
| Shadow map satu key | PCFSoft, 2048², kamera shadow ±16, bias −0,0004; key bulan dari kiri |
| Fog kedalaman | `Fog('#27457e', 26, 72)` |
| Rim shader per karakter | ShaderMaterial alpha-offset 1 tap, hue identitas dari `CAST`, arah rim tetap |
| Contact shadow dua lapis | core 0,42 + penumbra 0,30, elips radial di kaki |
| Partikel 3 lapis | salju 420/320/130, steam halo, sparks 110, napas uap |
| Shard render | matrix s.d. 40, mezzanine CRF10 PNG BT.709, merge 2-pass ABR 17,5 Mbps + gate encode |

### B.2 Gap utama (diurutkan dampak visual per biaya)

**G1 — Geometri panggung masih kotak frontal (dampak terbesar).**
Scene kereta: 176 `<mesh>` di file, mayoritas box/plane/cone/cylinder primitif;
tidak ada extrude/lathe/tube untuk atap melengkung, arkade, atau rel melengkung.
Referensi menang di bentuk besar, bukan di efek. Tanpa kurva panggung, semua
upgrade cahaya hanya mempercantik fasad.

**G2 — Material datar, tanpa sistem PBR/lingkungan.**
52 `meshStandardMaterial` (roughness 0,3–1,0, banyak flatShading) + 36
`meshBasicMaterial` (jendela, signage, bulan, sinyal) yang **tidak menerima
cahaya sama sekali** dan warnanya ≤1,0 sehingga hampir tidak pernah melewati
bloom threshold 1,0 — bloom kita praktis hanya bekerja pada tumpukan aditif
halo. Tidak ada normal/roughness/AO map, tidak ada environment map (PMREM)
untuk pantulan lembut, tidak ada vertex AO/baked occlusion di sudut arkade,
bawah atap, sambungan gerbong. Hasilnya: permukaan terlihat seperti kertas
berwarna, bukan salju/batu/kayu/logam basah.

**G3 — Cahaya belum fisik dan belum termotivasi per titik.**
Satu point light hangat global di posisi tetap `[2.5, 4.2, 3.5]`, decay 1,6
(bukan decay fisik 2 yang diwajibkan bible v2), tidak menempel ke lampu/
jendela yang terlihat; fill directional kedua tanpa bayangan; hemisphere
1,05 cukup tinggi sehingga malam terasa rata. Jendela menyala tapi tidak
menumpahkan cahaya ke salju/dinding di sekitarnya (tidak ada light pool
palsu di bawah jendela/lampu). Referensi: setiap sumber terlihat menumpahkan
kolam cahaya ke permukaan terdekat.

**G4 — Rim 1-tap dan glow halo seragam.**
Rim sekarang: satu sampel alpha offset (0,0075, 0,006) → pita tipis satu sisi,
arah tetap `[0.62, 0.78]` untuk semua karakter/shot, tidak tahu posisi key/
lampu terdekat. Glow = salinan tekstur kartu diskala 1,028 aditif opacity
0,10 — halo mengikuti bentuk kartu secara kasar, bukan cahaya. Referensi:
rim mengelilingi siluet dengan intensitas bervariasi mengikuti sisi sumber,
dan glow menyatu dengan bloom lampu.

**G5 — Tidak ada DOF sungguhan; blur kartu dari canvas.**
Blur karakter dilakukan dengan `ctx.filter = blur()` saat menggambar tekstur
(terkuantisasi di cache key), bukan DOF berbasis kedalaman. Foreground/
background dunia selalu tajam kecuali fog. Bible mensyaratkan DOF kedalaman
dan rack focus tiba bersama aksi; saat ini tidak ada pass-nya. Tapi lihat
peringatan BokehPass di C.3 — ini bukan gap yang harus ditutup membabi buta.

**G6 — Tanpa instancing/merged geometry; alokasi per frame.**
Nol `InstancedMesh` di scene kereta (dan library). Bantalan rel (21), jendela,
pohon, tiang, pagar, icicle — semuanya mesh individual hasil `.map()`.
`Snow` dan `Sparks` membuat `new THREE.BufferGeometry()` + Float32Array baru
**setiap render frame** dan menghitung posisi di CPU; tekstur karakter
digambar ulang ke canvas tiap kombinasi pose terkuantisasi. Di render shard
ini bukan masalah kebenaran (tetap deterministik), tapi masalah biaya:
draw call ratusan + GC churn di tiap tab Chromium. Instancing menggabungkan
N objek segeometri/sematerial menjadi satu draw call [S2].

**G7 — Tekstur prosedural canvas belum jadi sistem.**
Semua tekstur digambar Canvas2D (signage, jendela, langit, karakter). Itu
fleksibel dan deterministik, tapi belum ada: atlas, mip/anisotropy yang
disengaja, colorSpace sRGB yang dinyatakan eksplisit per tekstur warna,
tekstur PBR (normal/roughness) untuk permukaan utama, atau tekstur CC0 yang
distilisasi. Signage digambar tajam penuh di semua jarak (tidak kena fog/
cahaya karena meshBasic) sehingga berteriak.

**G8 — Post chain minimal dan belum terukur.**
Render→Bloom→Grade(vignette+kontras)→Output, plus wash gradien DOM di atas
canvas. Tidak ada SMAA/MSAA composer yang dinyatakan (antialias canvas tidak
berlaku penuh saat render ke render target composer), tidak ada grain/halation
halus, tidak ada pengukuran ms/frame per pass. Catatan lama di InvisibleRiver:
composer+bloom ≈35% biaya frame — angka itu belum pernah diukur ulang untuk
scene kereta di runner GitHub.

**G9 — Biaya shard didominasi setup, belum diinstrumentasi.**
Workflow: 40 shard × (`npm ci` + `remotion browser ensure` + render ±49 frame
untuk 65 dtk/1.950 frame pada concurrency 2). Tanpa cache npm/browser antar
run dan tanpa laporan waktu per shard, kita tidak tahu apakah 40 shard
benar-benar lebih cepat dari 20, atau hanya membakar menit runner untuk
setup berulang. Batas platform: matrix maks 256 job/run; konkurensi job
standar Pro 40, Free 20 [S4] — 40 shard kita tepat di langit-langit Pro,
jadi tidak ada ruang menaikkan shard; yang bisa dioptimalkan adalah biaya
per shard dan ms/frame.

### B.3 Tabel gap ringkas

| Aspek | Referensi (terlihat) | Kita (still+kode) | Gap |
|---|---|---|---|
| Bentuk besar | Kurva S kereta+viaduk diagonal | Fasad kotak frontal | **Besar** |
| Material | Salju streak, batu blok, gorden, logam | Warna datar flatShading/basic | **Besar** |
| Sumber cahaya | Tiap lampu/jendela menumpahkan kolam | 1 point global + jendela basic | **Besar** |
| Rim/kontak | Rim keliling + kolam cahaya kaki | Rim 1 sisi tipis + blob shadow | Sedang |
| Kedalaman | 8 lapis + landmark tetap | 3–4 lapis + signage berganti | **Besar** |
| Partikel | Streak salju + asap massa | Titik salju + halo tipis | Sedang |
| DOF | Latar lembut, subjek tajam | Semua tajam / blur canvas kartu | Sedang |
| Bloom | Lampu/neon/bulan berpendar | Threshold 1,0 tapi emissive ≤1 | Sedang |
| Determinisme | (tidak diketahui) | Fungsi frame murni, seeded | **Kita unggul** |
| Resolusi/encode | 720×1280 ±2,3 Mbps transcode | 1080×1920 ≥16 Mbps gate | **Kita unggul** |

---

## C. PIPELINE/TEKNOLOGI YANG DIBUTUHKAN DI STACK KITA

Prinsip pemilihan: tetap Three.js + Remotion deterministik + shard GitHub.
Tidak ada kebutuhan pindah engine; referensi konsisten dengan kelas renderer
real-time + sprite kartu (bible), dan stack kita sudah di kelas itu. Yang
dibutuhkan adalah **sistem** di dalam stack, bukan stack baru.

### C.1 Renderer & post-processing

- **Pertahankan EffectComposer bawaan Three** (sudah terpasang, nol dependensi
  baru). Alternatif pmndrs `postprocessing` menggabungkan efek ke satu pass
  dan umumnya lebih cepat [S5][S6], tapi mengganti composer berarti
  memvalidasi ulang determinisme, urutan tone mapping, dan MSAA — hanya
  layak bila pengukuran menunjukkan post >40% ms/frame setelah optimasi lain.
  Jangan mencampur dua sistem composer [S6].
- **Bloom selektif yang benar**: naikkan emissive sumber cahaya ke rentang
  HDR (>1,0; mis. jendela/lampu/neon emissiveIntensity 1,5–3,0, `toneMapped`
  dibiarkan untuk material standard) dan pertahankan threshold 1,0, sehingga
  hanya sumber cahaya yang berpendar dan salju terang tidak ikut meledak.
  Selective bloom via layer + render ganda tidak diperlukan bila disiplin
  HDR dijaga [S1].
- **MSAA composer**: set `samples: 4` pada render target EffectComposer
  (WebGL2) atau tambah SMAAPass setelah efek linear sebelum OutputPass [S1];
  ukur biayanya di runner software-GL sebelum mengunci. Outline kartu yang
  bergerigi adalah cacat yang terlihat di ponsel.
- **Grade satu shader**: gabungkan vignette + kontras + split-tone dua suhu +
  grain sangat halus (seeded per frame, amplitudo ≤0,01) ke GradeShader yang
  ada; hapus wash gradien DOM (tidak ikut ter-grade, bisa banding). Grain
  harus fungsi frame (hash frame+uv), bukan noise acak.
- **Halation murah**: bloom radius kecil + tint hangat pada pass grade untuk
  piksel >threshold — meniru pendaran film tanpa pass baru.

### C.2 Cahaya & bayangan: shadow map vs fake

- **Satu shadow map untuk key saja** (bulan/matahari): 2048² sudah cukup untuk
  panggung selebar ±16u; naikkan ke 4096 hanya untuk CU lebar bila tepi
  bayangan terlihat bergerigi, karena di software-GL shadow pass menggambar
  ulang semua caster. Batasi caster: hanya gerbong, tiang, karakter tidak
  (kartu transparan tidak cast shadow yang benar), pohon dekat.
- **Fake untuk sisanya** (lebih murah dan lebih terkendali daripada banyak
  point light ber-shadow): kolam cahaya aditif/tekstur radial di bawah tiap
  lampu/jendela, blob kontak dua lapis yang sudah ada + elongasi searah
  shadowDir, gradien oklusi di kaki dinding/bawah atap (tekstur/vertex color),
  dan "bounce card" — plane aditif sangat lemah di permukaan salju menghadap
  jendela hangat.
- **Light rig per set dari satu sumber kebenaran** (sudah diwajibkan bible):
  `keyPos/keyColor` menurunkan rimDir, shadowDir, dan posisi kolam cahaya.
  Point light hanya 1–3 per shot, decay 2 fisik, ditempel ke sumber terlihat
  terdekat subjek; hemisphere diturunkan agar malam punya nilai gelap.
- **Environment PMREM**: `RoomEnvironment` atau gradien langit buatan sendiri
  di-PMREM sekali, `scene.environmentIntensity` rendah (0,15–0,35 malam)
  memberi pantulan lembut pada logam/salju basah tanpa HDRI eksternal besar.
  Bila memakai HDRI CC0 Poly Haven [S10], downscale ke 512–1k dan bake jadi
  `.b64` sesuai aturan repo — jangan unduh saat render (determinisme + shard).

### C.3 DOF: hati-hati, mungkin bukan BokehPass

`BokehPass` membaca depth dan memblur berdasarkan focus/aperture/maxblur [S1],
tapi pada kartu alpha transparan ia terkenal menghasilkan fringe/halo di tepi
siluet (depth kartu = bidang persegi, bukan siluet), dan biayanya full-screen
di software-GL. Rekomendasi bertahap:

1. **DOF semu berlapis dulu** (yang sudah direncanakan bible): foreground
   bokeh sprite blur, background dilembutkan fog + tekstur latar yang memang
   digambar lembut, kartu non-fokus blur canvas terkuantisasi. Nol pass baru.
2. **Uji BokehPass hanya pada still CU** dengan maxblur kecil; gate: tidak ada
   halo terang di tepi kartu, subjek tetap tajam, ms/frame naik ≤25%.
   Gagal satu saja → tetap DOF semu.
3. Rack focus tetap dideklarasikan di data (target, amount, actionFrame)
   sesuai bible, apa pun implementasinya.

### C.4 Geometri & instancing

- **Kit bentuk melengkung**: atap gerbong dari extrude profil lengkung atau
  cylinder segment terbuka; arkade viaduk dari extrude shape berlubang atau
  torus segment + pilar; rel melengkung dari `TubeGeometry` sepanjang kurva
  CatmullRom; bukit/salju dari plane terdisplace seeded + smooth shading.
  Semua deterministik dari seed.
- **InstancedMesh** untuk: bantalan rel, rivet/baut, icicle, pohon pinus
  (2–3 varian), tiang lampu, jendela menyala, batu arkade, bintang, pagar.
  Satu draw call per jenis [S2]; per-instance color untuk variasi jendela/
  pohon. Target: draw call scene <150 (ukur via `renderer.info.render.calls`).
- **Merged static geometry** (BufferGeometryUtils.mergeGeometries) untuk set
  diam sematerial: viaduk, stasiun, skyline jauh. LOD sederhana: skyline/
  gunung sebagai siluet bertekstur, bukan geometri detail.
- **Sculta/Blender offline** tetap di posisi yang sudah ditetapkan: pabrik GLB
  hard-surface sebelum render (mis. lokomotif, jembatan), dibake sekali,
  diinspeksi, lalu diimpor — per-frame hanya transform. GLB masuk repo sebagai
  `.b64` sesuai aturan; perhatikan ukuran repo dan waktu decode per shard.

### C.5 Material & tekstur CC0

- **Sumber**: Poly Haven dan ambientCG, keduanya CC0 termasuk untuk komersial
  tanpa atribusi wajib [S10][S11]. Ambil hanya: salju, batu blok, kayu lapuk,
  logam berkarat ringan, kain. Downscale 512²–1024², pakai color+normal+
  roughness; AO cukup dari tekstur/vertex.
- **Stilisasi wajib**: tekstur foto mentah akan bertabrakan dengan kartu
  kartun. Posterize/quantize warna, turunkan kontras mikro, tint ke palet
  color script, dan jaga skala tekstur konsisten dunia. Uji siang bible
  berlaku: tekstur harus terbaca tanpa jadi noise di 360×640.
- **Pipeline aset deterministik**: tekstur dibake ke repo (`.b64`), dimuat
  dengan `delayRender/continueRender` agar frame tidak render sebelum aset
  siap di semua shard; colorSpace sRGB untuk map warna, linear untuk
  normal/roughness; anisotropy 4–8 untuk permukaan miring (atap, tanah).
  Alternatif tanpa aset eksternal: tekstur prosedural canvas yang ditingkatkan
  (noise seeded multi-oktaf untuk salju/batu) — lebih ringan di repo dan
  sepenuhnya deterministik; CC0 hanya bila prosedural terbukti kurang.
- **Material kartu**: rim v2 multi-tap (4–8 sampel alpha mengelilingi siluet,
  intensitas = dot arah sampel dengan rimDir dari key) + gradien shading
  vertikal + tint suhu sisi bayangan. Tetap satu ShaderMaterial per karakter.

### C.6 Partikel GPU vs CPU

- **Salju/hujan/debu**: pindah ke `Points` dengan posisi dihitung di vertex
  shader dari atribut seed + uniform `uFrame` (fungsi murni frame, nol alokasi
  CPU, nol upload buffer per frame). Streak salju: instanced quad memanjang
  searah angin/kecepatan kamera, atau Points dengan tekstur streak terotasi —
  quad instanced memberi arah yang benar.
- **Asap/steam**: sprite instanced dengan atlas gumpalan prosedural, skala/
  alpha/rotasi fungsi frame+seed, soft-particle semu (fade dekat permukaan
  dengan depth test biasa + alpha rendah berlapis). Massa asap besar adalah
  ciri referensi; 9 halo sekarang kurang.
- **Sparks/debu cahaya**: Points shader yang sama, aditif, jumlah kecil.
- Semua partikel: seed tetap, tidak ada simulasi akumulatif; posisi frame N
  dihitung langsung dari N (syarat shard paralel dan seek).

### C.7 Determinisme (syarat yang tidak boleh dilanggar upgrade)

- Semua animasi dari `frame` (bukan `useFrame` untuk gerak; `useFrame` hanya
  untuk `composer.render()`), RNG seeded per elemen, tidak ada akumulasi
  state antar frame, tidak ada `Math.random`/jam dinding [S3].
- Aset async (tekstur/GLB/font) lewat delayRender; tekstur warna sRGB
  dinyatakan eksplisit agar sama di semua runner.
- Cache tekstur karakter: kunci terkuantisasi sudah benar; pastikan cache
  tidak menyimpan hasil yang bergantung urutan frame (shard mulai di frame
  berbeda harus menghasilkan piksel sama). Gate: render frame yang sama dari
  dua shard/offset berbeda → hash PNG identik atau beda ≤ toleransi encoder.
- Software-GL (ANGLE/SwiftShader di runner tanpa GPU) bisa jauh lebih lambat
  dari GPU untuk shadow+bloom+DOF; benchmark eksternal Remotion+Three
  1080×1920 menunjukkan jalur software ±11× lebih lambat dari GPU pada scene
  berat [S12]. Artinya: setiap pass full-screen baru harus membayar dirinya
  di runner, bukan di mesin lokal.

### C.8 Biaya render shard (model, bukan klaim)

Fakta workflow sekarang: 65 dtk = 1.950 frame; 40 shard → ±49 frame/shard;
concurrency 2 tab/runner; tiap shard membayar `npm ci` + browser ensure +
decode audio. Batas konkurensi Pro 40 job [S4], jadi 40 shard = satu gelombang
penuh; menambah shard tidak menambah paralelisme.

Model biaya (isi dengan hasil ukur tahap 0):

```
wall ≈ setup_shard + (frame_per_shard / throughput_runner) + merge
menit_runner_total ≈ shard × (setup_shard + frame_per_shard/throughput) + merge
```

Ilustrasi sensitivitas (asumsi, wajib diganti ukur): bila setup 90 dtk dan
throughput 30 frame/menit/runner, satu shard ≈ 90 + 98 = 188 dtk; wall ≈
3,2 menit + merge, tapi total ≈ 125 menit-runner. Bila throughput naik 2×
karena instancing/partikel GPU, wall turun ke ±2,3 menit — setup menjadi
dominan. Kesimpulan arsitektur: **setelah ms/frame cukup baik, optimasi
terbesar adalah cache setup dan jumlah shard optimal (uji 12/20/40), bukan
menambah shard.** Cache yang aman: npm cache (sudah via setup-node), cache
browser Remotion + node_modules dengan kunci package-lock; jangan cache hasil
render. Preview still tetap lokal skala kecil sesuai AGENTS repo.

---

## D. RENCANA UPGRADE BERTAHAP + GATE

Urutan disusun agar tiap tahap bisa dibuktikan dengan still sebelum tahap
berikutnya, dan tidak ada tahap yang menulis ulang scene yang disetujui
(aturan anti-regresi bible: basis terkunci, diff inventaris lapisan).

### Tahap 0 — Instrumentasi & baseline (tanpa ubah visual)
- Catat per scene: ms/frame (median/p95) di runner, draw calls, triangles,
  tekstur, waktu setup vs render per shard, untuk 12/20/40 shard.
- Golden still set: 8 frame tetap (wide, CU, interior, payoff) + hash;
  uji determinisme lintas shard (frame sama, offset beda).
- **Gate**: angka baseline tertulis; hash determinisme lulus; tidak ada
  perubahan piksel.

### Tahap 1 — Panggung melengkung & hierarki nilai (geometri + komposisi)
- Kit bentuk: atap lengkung, viaduk arkade, rel kurva, tanah salju
  terdisplace; satu geografi landmark tetap per episode; signage diturunkan
  di bawah wajah (ukuran/terang), foreground kosong ≤25% frame.
- Color script nilai dulu: thumbnail 90×160 lulus baca sebelum warna.
- **Gate**: still wide/CU lulus uji thumbnail + perkecil 360×640; signage
  terpotong = 0; subjek adalah bidang paling kontras di CU.

### Tahap 2 — Material & cahaya termotivasi
- Emissive HDR sumber cahaya + bloom threshold 1,0 dipertahankan; kolam
  cahaya di bawah lampu/jendela; point light decay 2 menempel sumber;
  hemisphere diturunkan; environment PMREM intensitas rendah; tekstur
  prosedural ditingkatkan dulu, CC0 distilisasi hanya untuk permukaan yang
  gagal (salju/batu/kayu) dengan lisensi tercatat di `LICENSES/`.
- Rim v2 multi-tap mengikuti key; kolam cahaya + kontak di kaki semua
  karakter termasuk extras.
- **Gate**: tiap glow menunjuk sumber terlihat; uji siang lulus; tidak ada
  permukaan flat >15% frame lebar; kaki tidak melayang di freeze frame;
  bloom tidak menyentuh salju/signage (cek still threshold).

### Tahap 3 — Kedalaman & atmosfer
- Fog berlapis + mist sheet, DOF semu berlapis (FG bokeh, BG lembut),
  salju streak instanced, asap massa sprite instanced, grade satu shader
  (hapus wash DOM), MSAA/SMAA composer terukur.
- Uji BokehPass hanya CU; adopsi hanya bila gate C.3 lulus.
- **Gate**: ≥4 lapis kedalaman terbaca di wide; partikel terbaca di ponsel
  bukan noise; frame-diff mean ≥5,0 dan 5 dtk terakhir ≥4,0 (gate bible);
  ms/frame naik ≤30% dari baseline tahap 0 atau dikompensasi tahap 4.

### Tahap 4 — Performa arsitektur
- InstancedMesh untuk elemen berulang, merged geometry set diam, partikel
  vertex-shader `uFrame`, nol alokasi BufferGeometry per frame, caster
  shadow dibatasi, tekstur atlas untuk signage/jendela.
- **Gate**: draw calls <150; alokasi per frame ≈0 (profil); ms/frame runner
  turun ≥30% dari baseline tanpa regresi still (diff inventaris lapisan +
  golden still); determinisme hash tetap lulus.

### Tahap 5 — Pipeline shard & aset
- Cache browser/node_modules berkunci lockfile; uji 12/20/40 shard pilih
  wall-clock terbaik per menit-runner; aset CC0/GLB sebagai `.b64` dengan
  decode terukur; delayRender untuk semua aset async.
- **Gate**: wall render 65 dtk terukur dan tercatat; tidak ada unduhan saat
  render; merge+encode gate lama (≥16 Mbps, BT.709, faststart) tetap lulus;
  WhatsApp copy <16 MB.

### Tahap 6 — Kit dunia reusable (baru setelah 1–5 terbukti)
- Ekstrak kit (panggung, material, light rig, partikel, rim) ke modul bersama
  agar episode berikutnya tidak menyalin scene; variasi kondisi mengikuti
  matriks adaptasi bible (siang/senja/hujan/kabut/interior) dengan still
  bukti per kondisi.
- **Gate**: episode uji dengan naskah baru (aturan user) memakai kit tanpa
  salin-tempel scene; still siang+malam+interior lulus sebelum render penuh;
  audit independen penonton awam + pembaca algoritma.

---

## E. RISIKO & HAL YANG SENGAJA TIDAK DILAKUKAN

- **Tidak pindah engine** (Unity/Blender Eevee): tidak ada bukti merek tool
  referensi dari file transcode (bible), dan determinisme+shard kita sudah
  terbukti di Three/Remotion.
- **Tidak mengejar fotorealisme tekstur**: CC0 mentah merusak koherensi kartu;
  stilisasi adalah syarat, bukan pilihan.
- **Tidak menambah pass full-screen tanpa ukur runner**: software-GL membuat
  DOF/SSAO jauh lebih mahal daripada di GPU lokal [S12]; GTAO/SSAO hanya bila
  baked AO terbukti kurang dan budget ms/frame masih sisa.
- **Tidak menaikkan shard >40**: langit-langit konkurensi Pro [S4]; yang
  dioptimalkan adalah setup dan ms/frame.
- **Tidak mengorbankan determinisme demi fisika/partikel akumulatif**: semua
  gerak fungsi murni frame + seed.

## Sumber

- [S1] Post-processing Three (urutan pass, bloom threshold, BokehPass, OutputPass): https://skills.yangsir.net/en/skill/ssh2-threejs-postprocessing
- [S2] InstancedMesh satu draw call untuk banyak objek: https://www.mysimulator.uk/content/tutorials/threejs-performance.html
- [S3] Remotion Three: animasi dari useCurrentFrame agar deterministik, ANGLE/swangle: https://www.remotion.dev/docs/three-webgpu-canvas
- [S4] Batas GitHub Actions (matrix 256, konkurensi Pro 40 / Free 20): https://docs.github.com/en/actions/reference/limits
- [S5] pmndrs postprocessing menggabungkan efek satu pass: https://skillmd.com/skills/pixartseu/r3f-postprocessing
- [S6] Dua sistem composer Three vs pmndrs, jangan dicampur: https://skillzs.dev/skills/impertio-studio/three.js-claude-skill-package/threejs-impl-post-processing
- [S7] Warm/cool split mengikuti cahaya, bayangan tidak netral: https://visualsandbox.com/techniques/colour/harmony/warm-cool-split/
- [S8] Suhu warna sebagai pekerjaan naratif sumber cahaya: https://www.vvsvs.pro/cinematique/color-temperature
- [S9] Color script: nilai/suhu dirancang per beat: https://skilldb.dev/skills/concept-art-styles/concept-art-color-script
- [S10] Poly Haven & ambientCG CC0 untuk PBR/HDRI: https://godotlearning.com/blog/free-godot-assets-cc0
- [S11] Lisensi CC0 ambientCG/Poly Haven termasuk komersial: https://all3dp.com/2/substance-painter-materials-free-download/
- [S12] Benchmark Remotion+Three headless: software GL jauh lebih lambat dari GPU: http://dev.to/zaferavci1/benchmarking-remotion-4-threejs-headless-rendering-ubuntu-linux-vulkanegl-vs-apple-m3-2g8

*Catatan kejujuran: angka biaya shard di C.8 adalah model sensitivitas dengan
asumsi yang dinyatakan, bukan hasil ukur — tahap 0 ada untuk menggantinya.
Klaim visual referensi berasal dari frame yang dilihat langsung + palet
terukur di bible; tool authoring referensi tetap tidak dapat disimpulkan.*
