# STYLE — Cerpung

Gaya hasil bedah forensik video referensi user (2026-12-20), protokol:
`DISSECTION-PROTOCOL.md`. Status: siap upgrade + produksi uji coba.

## Hasil bedah referensi (31,1 dtk, 720×1280, 30fps, 933 frame)
Game tebak pitch "WHO'S OFF-KEY? 1 of 4 is wrong": kereta salju malam di
viaduk, 4 karakter kartu 2D menyanyikan frasa yang sama, satu off-key,
countdown gelap, reveal, punchline dialog. Audio −14,02 LUFS, TP −0,27,
LRA 3,7. Palet frame hook: #2F355F 37%, #1E1A2E 29%, #586290 17%,
aksen hangat #F3C848 2,4%.

### Shot list (PySceneDetect)
0,0-1,1 hook wide kereta · 1,1-4,7 pitch-graph karaoke robot merah ·
4,7-8,4 nenek · 8,4-11,1 anjing · 11,1-14,9 chief · 14,9-20,1 pencuri ·
20,1-24,9 gelap/countdown/tunnel · 25,0-31,1 reveal + punchline.
Frame-diff antar 0,5 dtk mean 25,8 — gerakan hidup terus, tidak ada diam.

### DNA visual (yang di-copy)
- **Karakter kartu 2D ber-outline tebal** di world 3D; tiap karakter punya
  **rim light berwarna sendiri** (ungu nenek, cyan chief, merah pencuri,
  kuning anjing) + glow lembut — ini yang membuat 2D terasa 3D.
- **Cahaya dua suhu**: malam biru dingin vs lampu/jendela hangat oranye;
  bayangan kontak gelap di salju di bawah kaki, highlight salju di atap.
- **GI semu**: gradasi ambient per permukaan, pantulan warna lingkungan di
  tepi karakter, bloom pada lampu/bulan/neon.
- **Partikel**: salju miring tertiup, asap/steam kereta volumetrik lembut,
  percikan cahaya; selalu bergerak (frame tidak pernah beku).
- **Kamera**: wide establishing miring dramatis → close-up karakter bergantian
  dengan latar world tetap hidup → gelap → reveal close-up. Parallax nyata
  antara karakter, kereta, viaduk, kota jauh.
- **Tipografi**: judul kuning tebal ber-outline, lirik karaoke kata per kata
  berwarna sesuai karakter, pitch-graph melodi dengan titik berjalan,
  teks punchline besar di atas.
- **Struktur game/retention**: pertanyaan di frame pertama, 4 kandidat
  diperkenalkan bergiliran menyanyikan frasa sama (penonton ikut menilai),
  gelap+countdown menahan jawaban, reveal, punchline dialog antar karakter,
  loop ke pertanyaan.
- **Audio**: nyanyian karakter bergantian, musik latar, efek; loudness
  platform −14 LUFS.

### Dependency (keyakinan berbasis bukti)
- Terbukti: H.264 High yuv420p BT.709 30fps CFR, AAC HE-AAC 48kHz,
  metadata asal ter-strip (hasil transcode platform) — tool authoring
  TIDAK dapat disimpulkan dari file ini.
- Kuat (kelas renderer): world 3D real-time/stilisasi + sprite kartu 2D
  ber-rim shader, partikel GPU, bloom — konsisten dengan Three.js/Unity/
  Blender Eevee; bukan bukti merek.
- Lemah: font display rounded bold (belum ID pasti), voice nyanyian
  karakter (manusia/TTS singing tidak terbedakan dari file transcode).

## Bible gaya cerpung (produksi kita, upgrade di atas referensi)
- World 3D Three.js deterministik fungsi murni frame; karakter kartu 2D
  opaque ber-outline dengan rim light shader per karakter + contact shadow.
- Dua suhu cahaya wajib; bloom selektif lampu; partikel cuaca/asap hidup.
- Format game tebak: hook pertanyaan frame pertama, kandidat bergiliran,
  tahan jawaban (gelap/countdown), reveal, punchline, loop.
- Casting voice per karakter (Kokoro, disesuaikan peran) + nyanyian bila perlu.
- Upgrade vs referensi: 1080×1920, subtitle aman UI, label tidak terpotong,
  akhir bergerak, gate verbatim, encode ≥12 Mbps, fakta/riset orisinal —
  tema, karakter, dan dunia dibuat sendiri, bukan meniru isi referensi.

## Gate cerpung
Rim per karakter terlihat · contact shadow ada · partikel bergerak tiap
detik · frame-diff akhir >2 · hook pertanyaan ≤1 dtk · reveal setelah
tahan ≥3 dtk · loudness −14±1 LUFS TP ≤−1,5 · palet dua suhu terukur.

## Storytelling (bukan game) — lapisan di atas DNA visual
Riset penuh: `core/dissection/cerpung-storytelling-research.md` (741 baris,
27 sumber). Vonis awal: visual siap, sistem cerita dibangun di bagian ini.
JANGAN produksi episode cerita sebelum checklist di bawah terbukti lewat
still uji + animatic uji bisu. Tidak setengah-setengah.

### Struktur 30-60 dtk
Satu want, satu halangan, satu perubahan. Maks 2 karakter utama +1
pendukung, 1 lokasi. Anggaran kata: 30dtk≤65, 45dtk≤95, 60dtk≤130
(≥25% durasi reaksi/hening). Hook = gambar pertanyaan, lulus uji bisu
3 detik. Re-hook tengah. Loop cerita = echo loop: komposisi frame 1,
satu hal berubah. Beat: hook→want jelas→halangan→usaha gagal→titik
rendah/hening→payoff→echo.

### Akting kartu
Kartu berlapis: badan swap per pose (pivot kaki), wajah alis/mata/mulut
terpisah, tangan swap. Varian sudut wajib: depan, 3/4 kiri, 3/4 kanan,
profil, belakang-bahu (tanpa ini OTS mustahil). Pose library min 12,
ekspresi min 8. Idle: breathing periode 2,4-3,2 dtk amplitudo ~1,2%,
blink interval 2,2-4,5 dtk durasi 120-180 ms terseed. Squash dialog
k=0,96-1,04 area terjaga. Anticipation 3-6 frame. Lip-sync: wajah kecil
amplitudo RMS; CU wajib viseme 6-9 bentuk, M/B/P tertutup ±1 frame,
mulut non-pembicara rest.

### Shot, kontinuitas, transisi
Katalog: wide/MS/MCU/CU/OTS/two-shot bertumpuk/reaction/insert/
cutaway/POV; 11-15 shot per 45 dtk. Sumbu 180° dideklarasikan di shot
list, eyeline konsisten. **Hue rim = identitas karakter, tidak pernah
berubah antar shot (selisih ≤10°); intensitas/sisi rim = motivasi
cahaya.** Rim pendengar diredupkan 20-30% (fokus). Transisi termotivasi:
cut on action, match, gelap hanya bila dunia menggelap.

### Dialog + suara
Kokoro maks 3 voice, narator ≤25% kata. Emosi bukan dari token TTS:
dari jeda eksplisit (120 ms-1,5 dtk), speed per baris, wajah, cahaya,
suara. Casting dibedakan pitch/tempo/rim/subtitle, uji buta ≥90%.
Sound 4 stem: dialog raja, musik duck 3-6 dB, ambience -30..-25 dBFS
kontinu lintas cut, foley memberi berat, hening pra-payoff 0,8-1,5 dtk
dengan ambience tipis. Motif 2-4 nada per karakter terikat warna rim.

#### Balance SFX vs dialog (aturan user 2026-12-21)
Dialog SELALU paling depan. SFX, ambience, dan musik tidak boleh
melebihi level dialog: stem non-dialog RMS minimal 6 dB di bawah
stem dialog dan peak-nya tidak melampaui peak dialog; musik/ambience
di-ducking 3-6 dB lagi selama dialog aktif (sidechain dari envelope
dialog, attack <=20 ms, release 250-400 ms), naik kembali hanya di
jeda. SFX aksen sesaat boleh menonjol di jeda dialog, tidak menutupi
kata. Gate: `scripts/cerpung-audio-stem-gate.py` mengukur RMS+peak
per stem sebelum mux; stem non-dialog yang menyamai/melebihi dialog
= gate gagal, turunkan/ducking lalu ukur ulang.

#### Suara diegetik per sumber (aturan user 2026-12-21)
Setiap suara diperlakukan sesuai asal fisiknya, bukan satu resep
untuk semua: radio kabin/telepon = band sempit 300-3400 Hz + static/
hiss tipis + kompresi keras + sedikit distorsi, level di bawah dialog
langsung; suara langsung di ruang sama = bersih full-band; bisikan =
dekat, kering, detail napas, level rendah tapi intim; suara lewat
dinding/atap/pintu tertutup = lowpass teredam (cutoff 400-900 Hz),
kehilangan detail konsonan; suara jauh = level turun mengikuti jarak,
high-frequency berkurang, reverb ruang naik; panning mengikuti
posisi sumber relatif kamera dan berubah mengikuti gerakan kamera/
sumber. Gate: deklarasikan perlakuan tiap sumber di beat sheet;
stem radio wajib terukur band-nya lebih sempit dari stem langsung
(gate stem memeriksa spectral rolloff radio < langsung), sumber
tanpa deklarasi asal = gate gagal.

### Color script emosi
Rasio biru:oranye bergerak per fase: hook biru + 1 titik oranye →
titik rendah biru total → payoff oranye dominan. 6-8 color key sebelum
render; perubahan cahaya selalu termotivasi sumber di dunia.

## Matriks adaptasi kondisi (sebab-akibat)
Referensi malam: glow masuk akal. Dunia berubah, resep cahaya WAJIB
beradaptasi — glow tidak boleh ditempel membabi buta.

| Kondisi | Rim karakter | Glow | Contact shadow | Dua suhu | Partikel | Palet |
|---|---|---|---|---|---|---|
| Malam eksterior | rim berwarna kuat sisi lampu/bulan | bloom lampu/bulan/neon | gelap pekat di salju/tanah | biru malam vs oranye lampu | salju/steam/debu cahaya | biru gelap + aksen emas |
| Siang cerah | rim matahari putih-emas tipis sisi matahari, hue identitas hanya aksen kecil di tepi bayangan | TANPA glow karakter; bloom hanya specular air/logam | bayangan arah matahari jelas, lebih terang/lembut | biru langit vs hangat matahari (kontras lebih rendah) | debu/pollen/daun, bukan salju kecuali musim | pastel terang, saturasi naik mengganti glow |
| Senja | rim oranye-merah kuat sisi matahari rendah | glow matahari rendah + lampu mulai menyala | bayangan panjang arah | ungu-biru vs oranye senja (kontras maks) | debu emas | gradasi ungu-oranye |
| Hujan | rim basah: highlight specular di outline atas | glow lampu memantul di permukaan basah | bayangan difus, genangan refleksi | abu-biru vs lampu hangat terpantul | hujan miring + cipratan + steam napas | desaturasi, kontras lokal naik |
| Kabut | rim lembut menyebar, intensitas turun jarak | halo besar lampu, karakter jauh memudar | hampir hilang, diganti gradasi tanah | abu dingin vs titik hangat | kabut volumetrik lapis | low-contrast, kedalaman dari nilai |
| Interior lampu | rim sisi lampu praktis, hue identitas aksen | bloom lampu praktis/jendela | bayangan perabot + kontak kaki | hangat interior vs biru jendela | debu di berkas cahaya | hangat dominan, biru aksen jendela |
| Interior siang | rim jendela terang | tanpa glow, god-ray jendela bila berdebu | lembut arah jendela | netral hangat vs biru langit jendela | debu berkas | terang bersih |
| Salju badai | rim dingin + highlight salju menempel outline | lampu halo tertutup salju | tertutup salju, jejak kaki | putih-biru vs titik lampu | salju rapat miring | putih-biru, karakter harus kontras nilai |

Aturan turunan:
- Glow hanya bila ada sumber cahaya titik/area di dunia yang
  memotivasinya; siang cerah glow karakter = cacat.
- Hue identitas rim tetap; yang berubah intensitas, sisi, ketebalan.
- Contact shadow selalu ada; bentuknya mengikuti difusi cahaya kondisi.
- Partikel mengikuti cuaca/musim/lokasi; partikel salah musim = cacat.
- Karakter jauh/kecil: rim+outline menjaga keterbacaan; CU: ekspresi
  dan viseme yang bekerja, rim menipis.

## Variasi karakter & world (risiko sebab-akibat)
- Usia/ukuran: anak vs tua vs raksasa — skala kartu vs world dijaga
  konsisten per shot (ppm), rim ketebalan relatif ukuran layar.
- Spesies/hewan: pose library dan ekspresi per spesies; lip-sync hewan
  cukup amplitudo kecuali CU.
- Pakaian: outline mengikuti siluet pakaian; warna pakaian tidak boleh
  bertabrakan hue rim identitas.
- Aksi: lari/lompat/jatuh — anticipation, arc, contact frame, debu/
  salju reaksi; kartu tidak boleh meluncur tanpa gerak kaki/pose.
- World lokasi/musim: tiap lokasi color key + partikel + ambience
  sendiri; pindah lokasi = transisi termotivasi + sumbu baru.
- Narasi berubah tiap episode: sistem beat/pose/shot yang tetap,
  isi cerita yang berganti. World tidak sama terus dengan referensi.

## Gate storytelling
Naskah: story spine + but/therefore lulus sebelum gambar. Animatic:
uji bisu ≥4/5 penonton bisa menceritakan kembali. Produksi otomatis:
sumbu, eyeline ≤5%, rim hue ≤10°, blink ada, lip-sync CU viseme,
jeda dialog, ducking, loop echo ≤5% beda, glow hanya termotivasi,
partikel sesuai kondisi, frame-diff akhir >2. Belum terbukti = belum
produksi.

## Kamera, staging, motion — aturan keras anti-gepeng
Riset: `core/dissection/cerpung-camera-motion-research.md` (466 baris).
Gepeng = selisih yaw Δ normal kartu vs kamera; lebar tampak = cos Δ.
Karakter yang DIGAMBAR profil/3/4 tidak gepeng selama bidang kartu
sejajar layar. Bukti klip uji 15 dtk: yaw sisa maks 4,9°, lebar ≥0,996×.

### Yaw budget (Δ maks, gate per frame dari data pose)
CU ≤10° (riset ≤15) · medium ≤15° (riset ≤20) · wide ≤20° (riset ≤30)
· hard cap 25° tidak pernah dilewati · pitch kamera 20-35°, billboard
pitch parsial maks miring 6-12°. Orbit total ≤2× budget shot,
2-5°/dtk dialog, 6-12°/dtk reveal. Default gerak kamera:
truck/pedestal/push-in/pull-back (Δ hampir tetap), BUKAN orbit.

### Staging menghadirkan karakter ke kamera
- Cheat angle wajib: kartu yaw 55-85% ke arah kamera (k=0,55-0,7
  default, CU emosi 0,75-0,85, wide jalan 0,35-0,5) pada pivot tanah —
  kaki/contact shadow tetap menapak. Lag 80-150 ms, maks 60-90°/dtk,
  di-bake deterministik fungsi frame.
- Arah jalan/perhatian DIGAMBAR sebagai varian 3/4 (wajah bergeser,
  mata jauh terkompresi, kaki melangkah menyamping); kartu tidak
  pernah diputar menyamping jadi profil. Varian wajib: 3/4-depan,
  profil, 3/4-belakang, belakang (+mirror = 8 arah), histeresis swap
  7-10°, swap disembunyikan putaran kepala/occluder/cut, crossfade
  maks 3 frame, putaran badan 90° dalam 10-16 frame.
- Tiga lapis kedalaman wajib: foreground 0,3-0,6× jarak (blur
  12-30 px, occluder menutup 10-25% kartu menyembunyikan tepi),
  subjek 1× (wajah blur 0-2 px), background 2-4× (blur 6-18 px).
  Parallax truck: FG 40-140 px vs BG 10-50 px.
- OTS = varian belakang-3/4, 15-30% lebar frame, blur 10-28 px.
  Sumbu 180°/eyeline dijaga; konflik aturan 30° diselesaikan ganti
  ukuran shot, bukan orbit. Rack focus 12-24 frame, DOF berbasis
  kedalaman (bukan band tilt-shift layar).
- Rim 2-8 px per shot size; contact shadow elips 0,9-1,3× tapak,
  alpha inti 0,35-0,55 — penempel kartu ke dunia.

### Larangan shot
Kamera orbit melewati budget · karakter berjalan profil murni tanpa
varian gambar · wide statis karakter kecil nyerong · CU dari samping
· foreground tajam menutup wajah · swap varian terlihat di tengah
dialog tanpa occluder/cut · kartu meluncur tanpa pose kaki.

### Motion direction (keyframe jelas, disutradarai)
Pose karakter hold 2 frame @30fps (15 pose/dtk, on-twos ala
Guilty Gear/Spider-Verse), kamera+partikel kontinu. Durasi aksi:
kedip 6-8f, menoleh 8-14f, langkah 12-16f, lompat 22-34f.
Anticipation 3-8% tinggi, squash scaleY 0,88-0,97 volume terjaga
(scaleX=1/√scaleY), overshoot 4-10% teredam, bounce terukur per
aksi, easing cubic-bezier baku per emosi/aksi (tabel di riset).
Secondary motion delay 2-5f (rambut/syal/baju/prop). Idle: napas
2,4-4 dtk amplitudo 2-6 px, blink terseed. Kamera spline + spring
lookAt ζ=0,85-1,0. Cut on action pada 60-80% gerak; J/L-cut dialog
6-14 frame. Checklist sutradara per shot: yaw dalam budget? staging
cheat? varian benar? key pose terbaca bisu? anticipation+overshoot?
secondary hidup? kamera termotivasi? transisi cut on action?

## Visual hidup — daftar periksa + gate keterbacaan ponsel
Mood saja tidak cukup; "something" yang hilang = lapisan atmosfer
terbaca. Wajib per shot sesuai kondisi: partikel 3 lapis kedalaman
(depan blur besar, tengah terbaca, belakang kecil; salju total
~90-140 hidup riset, bukti klip 230 flake terbaca/frame median:
bg 6,7px, mid 13,9px, bokeh depan 86px; debu cahaya, sparkle),
light shaft/god ray termotivasi alpha 0,05-0,13, glow praktis
lampu/jendela/api halo 60-180 px, fog kedalaman (subjek ≤8%,
BG 25-50%), vignette sudut −12-25% + grade per fase, bokeh
foreground 30-120 px, refleksi basah/salju berkilau, asap/steam
tumbuh 2-3× alpha 0,35→0, bintang/bulan, tekstur permukaan,
set dressing bercerita. Gate: lulus perkecil 360×640 & 270×480 —
mata/gestur/outline ≥3px sumber terbaca, partikel terbaca bukan
noise, freeze test, audit Δ. Partikel ada di kode tapi tak terbaca
di ponsel = cacat.

## Anti-repetisi & monetisasi
Detail: `UPGRADE-LANJUTAN.md`. Ledger anti-repetisi wajib: tiap
episode dicatat 6 sumbu (struktur, kondisi cahaya, lokasi/material,
kombinasi karakter, jenis payoff, grading); 2 episode berurutan
berbagi >2 sumbu sama = gagal sebelum produksi. Rotasi ≥4 struktur
cerita. Disclosure AI per episode diputuskan via pohon keputusan
(visual stilisasi aman; voice realistis wilayah abu-abu Meta —
bila ragu pasang label). Lisensi musik tercatat per trek di ledger;
trek tanpa baris lisensi tidak masuk render. Ekonomi Shorts/FB
realistis dicatat di dokumen; angka pihak ketiga wajib verifikasi
resmi sebelum keputusan bisnis.

## Aturan keras v3 — tangan, fokus, long take, shadow, tekstur, prop
Dari kritik user 2026-12-20. Bagian ini **mengalahkan** aturan shot/transisi
di atas bila bertentangan (khususnya katalog 11-15 shot dan cut on action
rutin): keduanya sekarang hanya berlaku bila long take memang tidak bisa.
Gate data: `scripts/cerpung-v3-gate.mjs` membaca modul data yang sama dengan
scene (`src/scenes/cerpungV3Data.ts`: `V3_FRAMES`, `V3_FPS`, `poseV3At(frame)`).

### Tangan & layering kartu
- Urutan layer WAJIB, tidak boleh ditukar demi kemudahan gambar:
  **far-arm < torso < near-arm < prop2D < jari depan**. Lengan jauh selalu
  di belakang torso, lengan dekat di depan torso, prop yang dipegang di
  depan lengan dekat, dan jari depan menutup prop dari sisi penonton —
  urutan inilah yang membuat genggaman terbaca membungkus prop.
- Pivot bahu tertutup cap: sendi bahu selalu tertutup cap bahu/lengan baju
  pada semua sudut ayun; tidak boleh ada celah, garis potong, atau lengan
  yang tampak terlepas dari torso saat bergerak.
- Tangan grip terbaca: jari membungkus prop (jari depan di satu sisi,
  ibu jari/jari belakang mengimbangi di sisi lain), titik kontak tangan-prop
  jelas, prop tidak melayang di dekat tangan tanpa disentuh.
- Tangan wave terbaca: telapak + jari terbuka terbaca sebagai siluet pada
  ukuran ponsel, ayunan berasal dari bahu/siku (bukan tangan lepas yang
  bergeser sendiri), jari tidak menyatu jadi gumpalan.
- Larangan tangan melayang: setiap tangan selalu terhubung pergelangan →
  lengan → bahu, atau menempel kontak pada prop/permukaan. Tangan yang
  terpisah dari lengan, menembus torso/prop, atau mengambang tanpa kontak
  dan tanpa bayangan/oklusi penjelas = cacat, termasuk di frame freeze.

### Fokus rack tiba bersama aksi
- Rack focus dideklarasikan di data per beat: target fokus, `amount`
  0→1, dan `actionFrame` (frame aksi/dialog/reveal yang harus tajam).
- Fokus WAJIB tiba bersama aksi: frame pertama `amount >= 0,95` harus
  memenuhi **|frame − actionFrame| ≤ 3 frame**. Rack dimulai cukup awal
  (durasi rack 12-24 frame) supaya ketajaman mendarat tepat saat aksi,
  bukan sesudah penonton melewatkannya.
- Tanpa hunting: `amount` bergerak monoton menuju target, tidak berosilasi,
  tidak mundur-naik mencari fokus, dan setelah tiba ditahan tajam selama
  aksi berlangsung. DOF berbasis kedalaman dunia, bukan band blur layar.

### LONG TAKE adalah default
- Selama set sama (lokasi, waktu, dan keadaan dunia yang sama dan dapat
  ditempuh kamera/karakter), **tanpa cut**: satu long take kontinu.
  Perubahan ukuran shot dicapai dengan kamera bergerak — wide → CU lewat
  truck/pedestal/push-in/pull-back, reframing, staging karakter, parallax,
  dan rack focus — bukan dengan memotong.
- Cut/dissolve hanya untuk pindah set yang signifikan: lokasi/waktu/
  keadaan dunia berubah dan tidak dapat ditempuh dalam satu gerakan kamera
  yang masuk akal. Ganti pembicara, reaksi, atau kebutuhan CU saja BUKAN
  alasan cut.
- Bila cut terpaksa: match-on-action — pose, arah gerak, kecepatan,
  eyeline, posisi prop, dan arah layar berlanjut melintasi cut (cut pada
  60-80% gerak), sumbu 180° dan arah cahaya/bayangan tidak melompat.
- Gate: `cut` false di semua frame long take, posisi/look kamera kontinu
  antar frame (tanpa teleport), yaw kartu tetap dalam budget selama
  kamera bergerak.

### Shadow: satu sumber dominan, konsisten, kaki menapak
- Sumber cahaya dominan dinyatakan eksplisit per shot/take (matahari,
  bulan, lampu praktis, jendela): posisi/arah, suhu warna, dan intensitas.
  Fill/rim tidak boleh melahirkan bayangan kedua yang bersaing.
- Arah dan panjang bayangan konsisten dengan sumber itu untuk semua
  karakter dan prop di set yang sama; di data, `shadowDir` =
  `-lightDir` ternormalisasi. Arah bayangan hanya berubah bila sumbernya
  memang bergerak/berubah dan termotivasi di dunia.
- Contact shadow dua lapis wajib: **core** gelap rapat tepat di bawah
  tapak (elips 0,9-1,3× tapak, alpha inti 0,35-0,55) + **penumbra**
  lembut memanjang searah bayangan dominan. Core tanpa penumbra terasa
  tempelan; penumbra tanpa core terasa melayang.
- Kaki menapak: tapak, core shadow, dan permukaan tanah bertemu di titik
  yang sama; saat lompat, core mengecil/memudar tetapi tetap di bawah
  karakter dan kembali rapat saat mendarat. Karakter/prop melayang di
  atas bayangannya sendiri = cacat.

### Tekstur semua permukaan utama + uji siang
- Semua permukaan utama wajib bertekstur: tanah/lantai, dinding, kayu,
  batu, kain, logam, dedaunan, atap, jalan. Variasi warna/roughness/bump
  berskala konsisten dengan dunia; bidang besar warna polos/flat tanpa
  tekstur = cacat, sekecil apa pun alasannya.
- Tekstur harus terbaca pada ukuran ponsel tanpa jadi noise: detail
  cukup besar untuk terbaca, kontras cukup rendah untuk tidak bergetar
  antar frame (tekstur menempel di dunia, tidak berenang mengikuti kamera).
- Uji siang wajib: still kondisi siang cerah harus lulus sebelum produksi,
  sekalipun episode-nya malam — cahaya siang membuka permukaan flat,
  glow tak termotivasi, dan bayangan yang salah arah yang disembunyikan
  gelap malam. Gagal uji siang = belum siap, bukan "nanti tertutup malam".

### Prop dipegang = 2D; 3D hanya set tak dipegang
- Prop yang dipegang, disentuh, dibawa, dilambaikan, atau berinteraksi
  kontak dengan karakter WAJIB kartu 2D dengan outline sama (ketebalan,
  warna, gaya) dan rim/palet yang sama dengan karakter, mengikuti urutan
  layer di atas (di depan near-arm, di belakang jari depan).
- 3D hanya untuk set yang tidak dipegang: lingkungan, bangunan,
  perabot latar, elemen dunia yang tidak kontak tangan karakter.
- Bila karakter mengambil benda dari set, benda itu berganti ke versi
  kartu 2D pada momen kontak (swap disembunyikan tangan/okluder/gerak),
  dan kembali jadi set hanya setelah dilepas dan tidak lagi disentuh.
  Prop 3D di tangan karakter 2D — beda outline, beda cahaya, beda dunia —
  adalah cacat, bukan variasi gaya.

### Anti-regresi visual (post-mortem v2→v3, WAJIB)
- Basis visual yang sudah disetujui user DIKUNCI. Perbaikan terarah
  (karakter/kamera/shadow/prop/dll) diterapkan DI ATAS basis itu;
  menulis ulang scene dari nol untuk perbaikan terarah = dilarang.
  Regresi visual adalah kegagalan gate, setara cacat lain.
- Sebelum render: diff inventaris lapisan visual lama vs baru (partikel,
  glow praktis, shaft, mist, sparkle, refleksi, bokeh FG, grade,
  tekstur, set dressing, gerakan ambient). Lapisan yang hilang/melemah
  tanpa persetujuan user = render ditolak.
- Ambang hidup/immersive (gate `scripts/cerpung-v4-gate.mjs`):
  partikel salju bg≥650 mid≥600 FG-bokeh≥120, debu cahaya≥170,
  sparkle≥240 (atau padanan kondisi lain setara); frame-diff mean ≥5,0
  (basis disetujui 6,32; v3 flat 2,94); near-static <1%; 5 dtk terakhir
  diff ≥4,0; master 1080×1920 ≥16 Mbps; WhatsApp encode CRF ≤17.
- Checklist immersive per shot: partikel depan+belakang subjek terbaca
  di ponsel, cahaya praktis berpendar + bounce, shaft termotivasi,
  fog/mist kedalaman, refleksi permukaan basah/berkilau, foreground
  bokeh, set dressing bercerita, secondary motion (kain/prop/rambut),
  napas/ambient hidup, grade+vignette. Video harus sangat terasa hidup;
  mood saja tidak cukup.
- Teknik dari referensi savana (tanpa meniru IP): detail instancing
  terukur sebagai gate, freeze-frame ≤1 dtk + narator untuk punchline
  (dunia tetap bernapas), morph/transformasi sebagai payoff cerita,
  karaoke kata-per-kata mengikuti VO. Orbit lebar dan top-down tetap
  dilarang (yaw budget anti-gepeng).
- Benchmark melebihi referensi (pachinko/savana/kereta): densitas set
  tiga lapis, refleksi basah + glow termotivasi, partikel payoff,
  ekspresi ekstrem terbaca ponsel, beat visual 2–4 dtk, caption
  kata-per-kata, audio −14 LUFS LRA≥4. Detail + angka di
  REGRESSION-AUDIT-V2-V3.md. Keputusan teknis wajib berdasar sumber/
  ukuran tercatat; tidak tahu = riset dulu, bukan tebakan.

### Aturan v2 benchmark (kritik user 2026-12-20, WAJIB)
- **Subtitle 1 kata TETAP di tengah** anchor (540,1120) variansi 0 — tidak
  pernah mengikuti karakter. Font 96px auto-fit ≤600px, pop 1,12→1,0
  selama 5 frame tanpa rotasi, outline stroke 16px, warna per pembicara
  tetap, timing `round` (bukan ceil), dwell ≥4 frame.
- **Fokus hanya beda kedalaman**: focus pull HANYA bila subjek beda
  kedalaman signifikan (spread >0,012 dioptri). Sejajar kiri-kanan
  kedalaman sama = keduanya tajam TANPA pull; pull dekoratif/telat =
  bug. Pull interpolasi dioptri smootherstep monoton, tiba di
  actionFrame−2 (arrival error [−4,0], tidak pernah positif), blur
  proporsional error dioptri (bukan biner), uniform murni fungsi frame.
- **Anti-occlusion**: tidak ada objek foreground menutup >25% frame atau
  menutup subjek; jalur kamera vs geometri dicek per frame di gate
  (AABB terdeklarasi, clipping near-plane). Pelajaran f570 v1: lengkung
  plafon tunnel menembus jalur dolly-back kamera dan menutup ±35–70%
  frame diagonal — geometri set tidak boleh memotong jalur kamera.
- **Transisi match-on-action**: cut/dissolve antar lokasi di TENGAH
  gerakan karakter/kamera, jangan tunggu berhenti (lag). Interpolasi
  kamera/karakter mempertahankan kecepatan ujung (tanpa ease-to-stop);
  gate: kecepatan subjek/kamera > ambang di frame transisi, tidak ada
  hold diam sebelum cut.
- **Satu sumber kebenaran cahaya per set**: keyPos/keyColor menurunkan
  rimDir, rimColor (=keyColor), dan shadowDir. ACES (bukan Neutral),
  exposure siang 1,00/interior 1,05/dusk 1,02, bloom threshold 1,0,
  key:fill ≥4:1, point lamp decay 2 intensitas fisik, rim pita 3–5px
  sisi key saja, glow cap siang 0,05/malam 0,18, contact shadow core
  0,45/penumbra 0,35 menempel kaki ≤0,12u. Kertas/prop terang: albedo
  cap #d8d2c2 roughness 0,92, halo di belakang opacity ≤0,12 — tidak
  boleh blown-out sampai teks tenggelam.
- **World building rapi**: grammar fasad modul bay 2,0u lantai 2,6u,
  jendela grid recess+frame+mullion di dalam, pintu bay tengah tanpa
  jendela tertimpa, atap prisma gable pitch 28–35° overhang 0,35 (bukan
  cone-4), skyline tanpa overlap + parapet + jendela seragam, signage
  auto-fit measureText ≤84% canvas, aspek canvas=plane ±2%, sign
  berteks ≤5/frame, kontras ≥4,5:1, non-emissive luminansi ≤0,72,
  emissive teks 1,15–1,35.
- **Pacing dialog**: span 130–140 wpm, artikulasi 150–165 wpm, jeda
  antar baris median 0,30–0,38 dtk, pra-payoff 0,70–1,0 dtk, jeda emosi
  tidak seragam, TANPA gap squeeze (scale ≥0,95). Tempo post Theo
  0,94–0,98 pitch +2st, Pip 1,00; pilih take/frasa yang durasinya masuk
  jendela (frasa + jeda terkontrol bila preset intrinsik terlalu cepat).

## Aturan user 2026-12-21 (semalaman)
- Uji coba/benchmark video TIDAK PERNAH memakai naskah yang sama: tiap uji
  cerita/naskah BARU (tetap berbobot kelas pachinko). Perbaikan sistem/gate
  dari audit diterapkan ke cerita baru, bukan mengulang cerita lama.
- Audit wajib dua peran independen dari pembuat: (1) penonton awam Reels
  (bingung di detik mana, bosan di mana, mau scroll kapan), (2) PEMBACA
  ALGORITMA (sinyal hook 1-3 dtk, retention curve, completion, loop,
  share/save/comment trigger, watch time, sinyal negatif scroll-away).
  Temuan keduanya masuk loop perbaikan.

## Kaidah shot grammar + dunia hidup (verdict user 2026-12-21, belajar dulu)
Bedah terukur: pachinko 31 shot keras/64,3 dtk (median 2,0 dtk), kita
35 shot/48 dtk template identik 3 episode. Pachinko: set berubah 43%
cut, skala 60%, subjek 57%, informasi baru 100%, cut >=2 perubahan
100%, cut hanya ganti pembicara kanan-kiri 0/30. Kita: 1 set 35/35,
sudut frontal 35/35, 79% cut tanpa informasi baru, 59% setup ulangan,
14-20 mikro-jump punch-in 3-5% per video. Itulah patah-patah: delta
semantik kecil, ritme metronom.

### Aturan keras cut vs long take
- Cut sah HANYA bila >=2 dari {set, skala, sudut, subjek, informasi}
  berubah signifikan, target 3. Satu perubahan = long take camera
  movement / pop / karakter masuk frame, bukan cut.
- Ganti pembicara kanan-kiri TIDAK PERNAH cukup alasan cut. Percakapan
  dua orang sejajar = long take: kamera truck/push/reframe halus dari
  shot A ke B, atau two-shot hidup. Reverse-shot wajib sekalian ganti
  skala+sudut (two-shot->OTS CU, frontal->profil) + prop/gestur baru.
- Setiap cut wajib informasi baru yang bisa disebutkan satu frasa;
  tidak bisa disebutkan = cut dekoratif, hapus.
- Wide hanya geografi/sistem baru (~1/5 shot), CU reaksi/prop/
  punchline, insert bukti payoff (boleh 0,3 dtk, kembali ke reaksi).
- Shot kembali tidak pernah framing persis sama; setup (subjek+skala+
  sudut) ulangan <=25% cut. Template shot tidak boleh identik antar
  episode: grammar diturunkan dari cerita, bukan jadwal tetap.
- Mikro-jump dilarang: punch-in jump 3-5% dan pop-in tanpa sebab =
  gate gagal. Perubahan skala dalam shot harus gerakan kamera kontinu.
- Ritme median ~2,0 dtk/shot; <1 dtk hanya insert/reaksi; >=3 dtk
  establishing/prop yang perlu dibaca. Bukan metronom 1,3 dtk.
- Gate signifikansi shot (pra-render, dari beat sheet): tiap cut
  dideklarasikan delta {set,skala,sudut,subjek,info}; cut <2 delta
  ditolak; % cut info-baru >=80%; set berbeda >=4 per 48-60 dtk;
  sudut non-frontal >=30% shot; setup ulangan <=25%.

### Checklist dunia hidup (benchmark e6 kepala desa)
- Peta >=6 zona satu koordinat; >=2 landmark terlihat dari >=3 zona;
  pembuka/penutup callback geografi. Bukan satu dinding panggung.
- Shot lebar >=4 lapis kedalaman; bidang flat tanpa tekstur <=15%.
- Edge-density median >=8% (270x480), puncak >=11%; value siang
  155-170, saturasi 105-125 (library kita 198/76 = pucat, gagal).
- Aktivitas latar >=8 karakter aktivitas mandiri berbeda, >=1 hewan/
  kendaraan, >=2 gerak ambien per shot lebar; nol pose latar identik
  berulang. Dunia tidak mati saat dialog berhenti.
- Cahaya satu sumber terbaca arahnya, bayangan kontak+arah konsisten,
  tekstur cahaya bergerak (dappled/refleksi); rim/partikel cerpung
  tetap wajib per matriks kondisi.
- >=5 material bertekstur per zona; nol dinding/lantai flat >1/3 frame.
- >=8 signage terbaca penuh nol terpotong; >=1 benda tokoh muncul
  hook-tengah-callback teks persis; >=1 insert bukti perubahan dunia.
- Transformasi dunia >=3 fase terukur, keadaan kontinu antar fase.
- Kamera dunia: hard cut <=6/50 dtk di zona sama (long take/tracking
  antar zona terlihat, bukan teleport), reframing beat <=2,2 dtk.
- Lampaui e6: nol morph, nol signage ganda/garbled, nol muncul-hilang,
  nol keadaan dunia bocor sebelum waktunya.
