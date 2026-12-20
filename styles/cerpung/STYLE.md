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
