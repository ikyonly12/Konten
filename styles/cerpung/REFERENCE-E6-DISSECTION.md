# REFERENSI E6 — Bedah Forensik & Benchmark Baru di Atas Pachinko

Bedah 2026-12-21 atas file user
`e6c7484fc519b671a758e80006527d94c0857809fd0d961878d10f7a6d523816.mp4`.
Karakter/IP/cerita referensi TIDAK ditiru; yang diambil teknik, ritme,
dan standar kualitasnya. Metode protokol cerpung: ffprobe, contact sheet
2 fps (102 frame) dilihat penuh, frame kunci resolusi penuh, deteksi
scene ffmpeg (threshold 0,18/0,25/0,35), frame-diff gray 180×320
(metode sama dengan pachinko), statistik warna 2 fps, loudnorm,
analisis RMS/stereo/spektrum/silence dari WAV hasil decode.
Transkrip direkonstruksi dari caption terbakar (model whisper lokal
hanya English; caption cukup lengkap untuk hitung kata ±5%).

## 0. Koreksi deskripsi awal (penting, berbasis bukti frame)

Brief awal menyebut "anime chibi, lighting dua suhu, refleksi,
partikel". File sebenarnya **bukan itu**:

- Karakter **doodle stick**: wajah putih bulat, outline hitam tebal,
  badan kecil, lengan/kaki garis tipis — bukan anime chibi.
- Kondisi **siang cerah** satu matahari: langit biru vs tanah/atap
  hangat. Bukan malam neon dua suhu; tidak ada rim glow per karakter.
- **Partikel & refleksi nyaris nol**: tidak ada hujan salju/sparkle/
  lantai glossy. Hidupnya dari kamera, crowd, hewan, kendaraan,
  bayangan daun, dan morph waktu.
- Ada watermark **"Render AI"** di ±82% tinggi frame sepanjang video,
  plus artefak morph khas video generatif (lihat §9). Inferensi kuat:
  world/gerakan dihasilkan/dibantu model video AI, lalu caption+VO
  ditambahkan di editor. Merek tool tidak terbukti dari file transcode;
  watermark hanya membuktikan ada lapisan "Render AI", bukan pipeline
  persisnya.

Konsekuensi: benchmark baru ini unggul di **storytelling visual,
koherensi peta dunia, densitas siang, dan kamera kontinu** — bukan di
partikel/refleksi/rim. Di sumbu terakhir pachinko dan kita tetap di
atas; jangan mundur ke nol partikel demi meniru e6.

## 1. Metadata terukur

| Ukuran | E6 | Pachinko | Kita |
|---|---|---|---|
| Durasi/frame | **51,03 dtk, 1531 frame** | 64,32 dtk, 1929 | benchmark 30 dtk |
| Format | 720×1280, 30 fps CFR, H.264 High yuv420p BT.709 | sama | master 1080×1920 (unggul) |
| Bitrate | total 1,99 Mbps (video 1,92) | 2,01 (video 1,95) | ≥16 Mbps gate (unggul) |
| Audio | HE-AAC 48 kHz stereo **72 kbps** | HE-AAC 44,1 kHz 56 kbps | — |
| Loudness | **−14,18 LUFS-I, TP −0,76 dBTP, LRA 2,6**, thresh −24,18 | −14,41 / −0,63 / LRA 3,8 | target −14±1, TP ≤−1,5, LRA ≥4 |
| Hash file | sha256 = nama file (e6c748…3816) | — | — |
| Metadata asal | kosong, major_brand mp42 (transcode platform) | sama | — |

LRA 2,6 = lebih terkompresi/datar dari pachinko; TP −0,76 terlalu
panas untuk gate kita. Yang ditiru loudness −14, bukan dinamikanya.

## 2. Shot list & kamera (temuan terbesar: nyaris tanpa cut)

Deteksi scene hanya menemukan **5 hard cut** (11,57 · 11,70 · 12,77 ·
19,23 · 22,50 · 39,93 dtk; dua pertama = sisipan kalender kilat).
Selebihnya **satu dunia kontinu yang dijelajahi kamera bergerak**:
dolly/pan/tilt/push/pull/crane-aerial tanpa putus, reframing terasa
tiap 1–3 dtk. Ini persis doktrin long-take kita — tapi dieksekusi
melintasi **seluruh peta desa**, bukan satu dermaga.

Beat reframing teramati (±24 beat visual / 51 dtk = **2,1 dtk/beat**):

0,0 gerbang wide, gunting pita · 2,5 pull-back crowd masuk ·
4,5 push ke konfrontasi papan protes · 6,0 papan kecil dipasang ·
7,5 crowd membaca papan · 9,5 whip/pan ke menara air ·
10,5 tilt-up menara + kalender SENIN 1/8/15/22 melayang ·
11,6 sisipan foto udara taman (viewfinder) · 13,0 turun ke warga ·
14,0 anak sekolah dari belakang · 15,5 tracking motor ke warung kopi ·
17,5 kambing CU · 19,2 foto udara: garis tanah muncul ·
22,5 balai desa, warga membawa foto · 25,5 tuduhan CU ·
27,5 kepala desa mengeluarkan foto · 30,0 top-down meja foto berjejer ·
34,0 insert peta rencana jalan · 36,0 reaksi crowd terkejut ·
38,0 tilt-down jejak kaki di tikar · 39,9 tukang memasang paving ·
43,5 pull-back gerbang + papan lama · 46,5 crane naik aerial taman ·
49,5 turun ke grup final + kambing, lambaian.

Kamera: tidak pernah diam >±1 dtk; push-in untuk tuduhan/punchline,
pull-back untuk reveal skala, top-down hanya untuk insert benda
(meja foto/peta — kartu tidak gepeng karena yang dilihat benda),
aerial hanya saat karakter kecil. Foreground gerbang/pilar dipakai
sebagai frame-in-frame dan occluder transisi. **Tidak ada dissolve.**

Frame-diff gray 180×320: **mean 12,07 · median 11,27 · p90 21,90 ·
near-static (<1) 0,72% · 5 dtk terakhir 11,83**. Pachinko: mean 13,87,
median 10,77, near-static 0,21%, akhir 13,19. Jadi e6 sedikit di
bawah pachinko di mean (tidak ada burst jackpot), tapi median lebih
tinggi = gerak dasar lebih konstan. Kita v4 mean 6,32 di skala beda
(270×480, tidak sebanding langsung); benchmark 30 dtk kita kalah
jauh di beat (4 shot/3 set vs ±24 beat/1 peta 7 zona).

## 3. World building & densitas set

Satu peta koheren, **7 zona** yang saling terlihat/dikunjungi ulang:
gerbang taman → lapangan rumput → menara air → sekolah dasar →
warung kopi → balai desa (semi-interior) → aerial taman utuh.
Landmark yang sama (menara, sekolah beratap merah, gerbang) muncul
di latar zona lain, sehingga penonton **menghafal geografi** dan
payoff aerial terbaca tanpa penjelasan. Pachinko ±8 set tapi
terpisah-pisah; e6 menang koherensi spasial.

Densitas per frame: pagar putih receding, paving perspektif, atap
genteng bertekstur, pohon palem+pohon bulat, awan kumulus besar,
gunung latar, bendera, kursi plastik, sandal berserakan, meja ukir,
foto/peta di meja, kalender melayang. Bidang kosong terbesar adalah
rumput/ langit — tapi keduanya **bertekstur dan berubah** (garis
tanah tumbuh), jadi kosongnya adalah isi cerita.

Signage in-world bercerita (≥10 terbaca): TAMAN BARU, ANGGARAN JALAN
TAMAN, SILAKAN LEWAT MANA SAJA, SENIN 1/8/15/22, SEKOLAH DASAR,
WARUNG KOPI/KOPI, BALAI DESA, RENCANA JALAN (BALAI–GERBANG–WARUNG–
SEKOLAH). Signage = eksposisi + bukti + punchline, VO tinggal
menghubungkan. Ini melampaui pachinko (signage banyak tapi dekoratif;
di e6 papan kecil adalah **tokoh cerita** yang kembali di akhir).

## 4. Lighting, warna, material

- Satu matahari siang dari atas-kiri: bayangan kontak + bayangan
  arah pendek konsisten, bayangan daun dappled di paving/tanah,
  highlight atap/rumput. Karakter putih flat **tidak** diberi rim
  glow; keterbacaan dari outline hitam + kontras nilai vs latar.
- Warna 2 fps: **value mean 160,7/255, saturasi mean 110,3/255**
  (per 5 dtk value 154–169, saturasi 85–126; naik saat rumput/garis
  jadi fokus). Pachinko value 176/saturasi 136 (neon malam lebih
  "permen"); benchmark kita value 95 = terlalu gelap, gap terbesar
  kita. Target siang kita: value 155–170, saturasi 105–125.
- Palet dominan tanah hangat (#B6916D, #916D48), hijau rumput
  (#486D24–#6D9124), biru langit, merah atap. Dua suhu versi siang:
  biru langit/bayangan vs oranye tanah/atap — kontras lebih rendah
  dari malam, diganti saturasi + nilai terang.
- Material: genteng, paving batu, kayu ukir, rumput, tanah botak,
  kertas foto — semua bertekstur, tidak ada bidang flat besar.
  Refleksi: hanya specular lembut menara air; tidak ada refleksi
  lantai. Partikel: nol teramati selain gerak daun/awan/bendera.

## 5. Karakter, ekspresi, akting

Cast ≥12 manusia + kambing + motor: kepala desa (peci, selempang
hijau), ibu berhijab ungu (antagonis emosional), tukang, anak
sekolah bertas, pengendara motor, crowd warga beragam usia/pakaian.
Identitas dari siluet kostum+warna, bukan rim. Kepala ±35–40%
tinggi badan; CU meja (31,5 dtk) kepala ±36% lebar frame.

Ekspresi ≥10 terbaca di ponsel: senyum licik puas, marah alis V
mulut terbuka, curiga side-eye, terkejut mata bulat mulut O,
deadpan kelopak separuh, sedih, tertawa mata tertutup, bangga
tangan di pinggang, menunjuk menuduh, shrug. Akting tubuh: gunting
pita, pasang papan, naik menara, memotret, membawa foto, menunjuk,
menjajarkan foto di meja, memasang paving, melambai. Lengan garis
tipis menekuk bebas (siku tidak pernah terkunci; tangan menunjuk/
memegang terbaca) — bukti lagi resep lengan lentur pachinko §3.

Kelemahan yang TIDAK ditiru: wajah/kostum morph antar frame, jumlah
jari/tangan tidak stabil, karakter muncul-hilang di crowd, kambing
kaki morph, gerbang terduplikasi (44–46 dtk "TAMAN BARU" ganda),
teks signage kadang garbled/duplikat ("SENININ 1"). Standar kita:
konsistensi kartu deterministik di atas e6.

## 6. Caption & tipografi

Caption terbakar **1–2 kata per tampil** (kadang 3: "silakan lewat
mana"), putih bold outline hitam tebal, tengah bawah ±78–82% tinggi
frame, tinggi huruf ±34–42 px @720w, tanda baca dipertahankan,
sinkron kata VO. Lebih longgar dari pachinko (murni 1 kata) dan
lebih hidup dari kapsul baris kita. Watermark "Render AI" tepat di
bawah caption — jangan tiru; zona caption kita tetap anchor tetap
tengah sesuai aturan v2 benchmark.

Tiga lapis teks seperti pachinko: caption + signage in-world +
insert grafis (kalender SENIN, foto udara ber-viewfinder, peta
RENCANA JALAN). Insert adalah **bukti cerita**, bukan dekorasi.

## 7. Audio / VO / musik / SFX

- VO Bahasa Indonesia fasih, narator tunggal mengutip dialog
  ("Anggarannya ke mana, Pak?", "Ini taman, atau sawah habis
  dibajak?"). ±120 kata dari caption / 51 dtk ≈ **140 wpm** —
  lebih cepat dari pachinko 130 wpm, di bawah benchmark kita yang
  terburu 160 wpm. Kata pertama di 0,0 dtk, kata terakhir ±50,7 dtk,
  ekor <0,4 dtk. Brand TTS/manusia tidak terbukti dari transcode;
  Kokoro tidak punya Bahasa Indonesia, jadi bukan Kokoro.
- Bed kontinu: silence <−45 dB total hanya 0,05 dtk, **tidak ada
  celah >0,25 dtk**; RMS per 5 dtk datar −16,1…−17,3 dBFS.
  Musik ringan di bawah VO (inferensi dari bed + stereo).
- Stereo korelasi L/R **0,981**, side/mid −20,1 dB — lebih stereo
  dari pachinko (0,998 / −29,3 dB), konsisten musik bed stereo +
  VO tengah. Spektrum: 120–500 Hz 62,6%, 500–2000 Hz 26,1%,
  >4 kHz hanya 1,2% (HE-AAC 72 kbps + VO dominan).
- SFX diegetik tidak dapat dipisah dari mix transcode; tidak ada
  onset mencolok setara jackpot. Peluang kita tetap sama seperti
  pachinko: foley per aksi + ambience per zona untuk melampaui.

## 8. Storytelling (di sinilah e6 di atas pachinko)

Struktur desire-path (jalur keinginan) dalam 51 dtk:
0–3 paradoks hook (taman baru sengaja tanpa jalan) → 3–6 konflik
tuduhan korupsi → 6–9 papan "silakan lewat mana saja" (janji aneh)
→ 9–13 ritual foto Senin dari menara (open loop: buat apa?) →
13–19 tiga contoh rute warga/anak/motor/kambing (aturan dunia
dibuktikan) → 19–22 time-lapse garis tanah (payoff visual pertama)
→ 22–27 konfrontasi foto "taman atau sawah dibajak?" (punchline) →
27–36 reveal foto berjejer + peta (garis = jalan, anggaran utuh) →
36–40 twist moral "digambar gratis dengan kaki" → 40–44 paving di
atas garis botak → 44–47 callback papan yang sama → 47–51 aerial
payoff + paradoks penutup "taman yang tidak pernah diinjak
(rumputnya)" + grup melambai.

Kekuatan yang wajib diadopsi:
1. **Satu ide visual yang berubah wujud**: rumput kosong → garis
   tanah → peta → paving. Transformasi dunia adalah plotnya.
2. **Bukti di dalam dunia**: foto time-lapse + peta membuat reveal
   terasa adil; penonton melihat data yang sama dengan warga.
3. **Re-hook tiap ±6–9 dtk** berupa pertanyaan baru (anggaran?
   buat apa foto? garis apa? sawah dibajak?) tanpa CTA.
4. **Callback benda persis** (papan kecil) di awal, tengah, akhir.
5. Akhir aerial = ringkasan geografi + loop komposisi gerbang
   frame pertama, tetap bergerak (frame-diff akhir 11,83).

## 9. Cacat e6 — jangan tiru, jadikan gate

Watermark permanen · morph wajah/kostum/jari · signage duplikat &
garbled · gerbang ganda 44–46 dtk · karakter crowd muncul-hilang ·
paving sudah terlihat di pembuka padahal cerita "tanpa jalan"
(kontinuitas keadaan dunia bocor) · LRA datar 2,6 & TP −0,76 ·
caption kadang 3 kata · tidak ada partikel/refleksi/rim (kita
pertahankan keunggulan cerpung) · tidak ada jeda napas emosional
(VO rapat 51 dtk penuh; kita sisipkan hening pra-payoff).

## 10. Benchmark baru (target gabungan e6 + pachinko, di atas keduanya)

| Sumbu | Target kita | Sumber |
|---|---|---|
| Beat visual | ≤2,2 dtk/beat, ≥22 beat/50 dtk | e6 2,1 |
| Kamera | long take lintas zona, ≤6 hard cut/50 dtk, reframing kontinu | e6 |
| Peta dunia | 1 dunia koheren ≥6 zona saling terlihat, landmark berulang | e6 |
| Frame-diff 180×320 | mean ≥10, median ≥10, near-static <1%, akhir ≥10 | e6+pachinko |
| Warna siang | value 155–170, saturasi 105–125 | e6 |
| Signage | ≥8 terbaca, ≥1 signage jadi tokoh/callback | e6 |
| Cast | ≥10 + 1 hewan/kendaraan, ekspresi ≥10 | e6+pachinko |
| Caption | 1–2 kata anchor tetap tengah, sinkron ±2 frame | e6+aturan v2 |
| VO | 135–145 wpm, hook kata pertama ≤0,3 dtk | e6 |
| Audio | −14±1 LUFS, TP ≤−1,5, **LRA ≥3,5** (lampaui keduanya) | kita |
| Partikel/refleksi/rim | tetap wajib sesuai kondisi (e6 nol = bukan alasan mundur) | cerpung |
| Konsistensi | nol morph/duplikat signage; keadaan dunia kontinu | lampaui e6 |

## 11. Gap & resep adopsi terprioritas

P0 (sebelum episode produksi berikutnya):
1. **Peta dunia satu set besar**: bangun kit zona modular (gerbang,
   lapangan, menara/landmark tinggi, sekolah/bangunan publik,
   warung, balai) dalam satu koordinat; kamera long-take berpindah
   zona, landmark terlihat dari zona lain. Gate: ≥6 zona, cut ≤6.
2. **Beat sheet 2,1 dtk**: shot list data-driven dari word
   timestamps; reframing (push/pull/pan/tilt) dihitung beat walau
   tanpa cut. Gate frame-diff di atas.
3. **Transformasi dunia sebagai plot**: satu permukaan/objek berubah
   bertahap terukur (tekstur/geo swap per fase) + insert bukti
   (foto/peta/kalender) yang menjajarkan fase. Ini template
   struktur baru di rotasi anti-repetisi: "dunia menggambar
   jawabannya sendiri".
4. **Signage tokoh**: 1 papan/objek berteks muncul ≥3× (hook,
   tengah, callback akhir) dengan teks persis sama.
5. **Grade siang terang**: value/saturasi target §10, uji still
   siang lulus sebelum render; outline+kontras nilai menggantikan
   glow di siang hari (matriks kondisi STYLE.md).
6. **Caption 1–2 kata** anchor tetap + VO 135–145 wpm + jeda napas
   pra-payoff 0,7–1,0 dtk (lampaui e6 yang rapat terus).

P1: crowd ≥10 rig parametrik + hewan/kendaraan kartu; insert
viewfinder/foto time-lapse; kalender/grafis melayang sebagai
penanda waktu; bayangan daun dappled (tekstur alpha bergerak
pelan); foley+ambience per zona; reaksi crowd serempak.
P2: aerial crane payoff (karakter kecil, yaw aman); frame-in-frame
gerbang/pilar; motor/hewan melintas tracking.

Urutan: P0-1 peta + P0-5 grade siang dibuktikan still dulu
(siang vs malam vs interior), lalu animatic beat 2,1 dtk, baru
render. Basis visual disetujui tetap dikunci (anti-regresi);
e6 menambah sumbu peta/beat/storytelling, tidak mengganti DNA
rim/partikel cerpung.
