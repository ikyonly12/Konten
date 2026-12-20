# PACHINKO — Gap Analysis Forensik vs Cerpung v4

Bedah 2026-12-20 atas video referensi user (64,32 dtk) vs klip bukti kita
`CerpungV4` (long take 15,0 dtk, 450 frame, dermaga malam salju).
Karakter/IP/cerita pachinko TIDAK ditiru; yang diambil tekniknya.
Metode: ffprobe, ffmpeg contact sheet 1fps + strip 8–10fps per aksi,
PySceneDetect 0.7.4 (threshold 27), OpenCV frame-diff/optical-flow/saturasi,
loudnorm, librosa (tempo/onset/RMS), faster-whisper small kata-per-kata.
Angka frame-diff pachinko diukur gray 180×320; angka v4 lama gray 270×480 —
**tidak sebanding langsung**, hanya arah. Klaim yang tidak bisa dipisah dari
file transcode (stem audio, tool authoring) ditandai *inferensi*.

## 1. Bukti terukur pachinko

| Ukuran | Pachinko | Kita v4 |
|---|---|---|
| Format | 720×1280, 30fps CFR, 1929 frame, 64,32 dtk, H.264 High yuv420p BT.709, total 2,01 Mbps (video 1,95) | master 1080×1920 ≥16 Mbps (gate) — kita unggul |
| Audio codec | AAC HE-AAC 44,1kHz stereo 56 kbps, korelasi L/R 0,998 (nyaris mono) | v4 klip bukti **tanpa audio sama sekali** (tidak ada `<Audio>` di scene) |
| Loudness | −14,41 LUFS-I, TP −0,63 dBTP, LRA 3,8, thresh −24,56 | target bible −14±1, TP ≤−1,5, LRA ≥4 (belum terbukti di klip) |
| Shot | **36 shot, rata-rata 1,8 dtk/shot**, rentang 0,6–3,7 dtk, 35 cut | **1 shot / 15 dtk, 0 cut** (sengaja: long take) |
| Set/lokasi | ±8 set: jalan kota malam, aula mesin, konter hadiah, pintu masuk, gang+jendela tukar, jalan sepeda, kota wide, pintu belakang; set dikunjungi ulang dengan sudut baru | 1 set dermaga |
| Frame-diff | mean 13,87, median 10,77, p90 27,5, near-static (<1) 0,21%, 5 dtk terakhir 13,19 — tidak pernah beku, termasuk akhir | mean 6,32 (basis v2, skala beda), near-static 0,0% |
| Warna | saturasi mean 136/255, value 176/255; neon pink/cyan/emas vs biru-ungu malam; interior emas hangat | dua suhu biru/oranye ada; saturasi jauh lebih rendah, palet sempit |
| VO | 139 kata, **130 wpm**, 19 kalimat, kata pertama 0,00 dtk, kata terakhir berakhir 63,52 (ekor 0,8 dtk), durasi kata mean 0,37 dtk | 4 baris teks kapsul, tanpa VO |
| Musik/SFX | bed kontinu tanpa celah hening >0,25 dtk (split top_db 35 = 2 segmen); tempo estimasi librosa 112 BPM; onset 4,7/dtk (VO+musik+SFX tercampur); RMS per 4 dtk −15,4…−19,8 dBFS, puncak di beat jackpot/tukar | tidak ada |
| Caption | **1 kata per tampil** (kadang 2: "bisa dianggap"), putih bold outline hitam, tengah ±83–87% tinggi frame, tinggi huruf ±40–50px @720w, tanda baca dipertahankan, sinkron kata VO | kapsul 1 baris penuh + label pembicara, font 50px @1080w, tanpa highlight kata |

### Beat per detik (storytelling)
0,0–2,7 paradoks hook ("judi dilarang" + ikon larangan, polisi) →
2,7–6,9 janji visual (hujan bola→uang tunai beterbangan) →
6,9–8,6 penamaan + presentasi karakter ("Namanya Pachinko", papan menyala) →
8,6–11,6 skala kota aerial → 11,6–15,2 cara main (duduk, putar kenop, insert layar) →
15,2–18,6 jackpot 777 full-frame + keranjang penuh →
18,6–24,0 konflik (kasir menolak uang) → 24,0–30,3 hadiah aneh (cokelat,
pulpen, kepingan emas) → 30,3–35,5 pertanyaan + punchline "Saya tidak tahu"
(wajah kaku, thought-bubble) → 35,5–42,4 sebab hukum (bandar judi) →
42,4–49,4 perjalanan gang→jendela tanpa papan→emas masuk uang keluar →
49,4–57,4 loop sistem (emas dijual lagi, metafora pingpong, pintu belakang) →
57,4–60,5 polisi tahu & membiarkan → 60,5–64,3 callback pertanyaan
"Jadi apakah ini judi? Saya tidak tahu." + lambaian penutup.
Beat visual baru tiap ±1,8 dtk; informasi baru tiap kalimat (±3,4 dtk).

### Kamera per jenis shot (teramati + flow)
EWS aerial kota miring (8,6–11,6; 49–57) · wide aula lorong mesin konvergen ·
medium two-shot konter · CU wajah (kepala ±40–50% lebar frame) · insert
full-frame layar mesin/777 (15,6–16,7) · tracking samping jalan/sepeda ·
push-in lambat ke wajah saat punchline · reframing cepat mengikuti pembicara.
Optical flow median melonjak 3–6 px/frame @180w saat tracking/whip,
0,1–0,9 saat dialog CU — kamera diam hanya saat wajah bekerja.
Transisi: hard cut dominan, cut-on-action, punch-zoom ke insert grafis,
match arah jalan antar set. Tanpa dissolve/fade teramati.

## 2. Tabel gap lengkap

Prioritas: P0 = wajib sebelum episode produksi · P1 = naik kelas besar ·
P2 = pelengkap. Status: ADA / SEBAGIAN / TIDAK di v4+bible saat ini.

| # | Temuan pachinko (bukti) | Status kita | Pri | Cara adopsi deterministik Three.js/Remotion |
|---|---|---|---|---|
| 1 | 36 shot/64 dtk, beat visual 1,8 dtk; tidak ada 3 dtk tanpa gambar baru | TIDAK (1 take 15 dtk; bible 11–15 shot/45 dtk belum terbukti) | P0 | Shot list data-driven per beat; long take hanya dalam 1 set, cut antar set sesuai aturan v3; gate: maks 4 dtk tanpa beat visual baru |
| 2 | ±8 set berbeda + kunjungan ulang sudut baru (aula, konter, gang, kota) | TIDAK (1 set) | P0 | Kit set modular instanced (dinding/prop/signage parameter warna); 1 episode ≥3 set atau 1 set 3 zona |
| 3 | Densitas set: baris mesin receding, rak ±ratusan produk, jendela kota ±ratusan, karpet pola perspektif, strip lampu langit-langit konvergen | SEBAGIAN (dermaga padat, tapi 1 zona) | P0 | InstancedMesh produk/jendela/bohlam; gate bidang kosong ≤⅓ frame; pola lantai tekstur prosedural |
| 4 | Signage in-world bercerita: PACHINKO, HOKI TERUS!, TUKAR HADIAH, BANDAR JUDI?!, PINTU BELAKANG, ikon larangan, ¥, nomor mesin | TIDAK (judul overlay saja) | P0 | CanvasTexture teks per papan (font lokal), emissive; signage = eksposisi tanpa VO |
| 5 | Insert grafis full-frame (777 JACKPOT sunburst, layar angka berputar) sebagai punctuation | TIDAK | P1 | Komponen Remotion/Three overlay 0,6–1,1 dtk, sunburst shader/canvas, sinkron SFX |
| 6 | Thought-bubble + ikon "?" melayang + ikon larangan sebagai bahasa komik | TIDAK | P1 | Sprite kartu 2D pop-in scale overshoot 6–8 frame, fungsi frame |
| 7 | Cast ±8 karakter + crowd latar (protagonis, pegawai, 2 polisi, kakek, pria kacamata, penjaga jendela, pesepeda) | TIDAK (2 karakter) | P1 | Rig kartu parametrik (rambut/pakaian/warna); crowd instanced pose swap, jangan semua rig penuh |
| 8 | Kepala besar ±40–50% tinggi badan; wajah CU ±45% lebar frame, terbaca ponsel | SEBAGIAN (Mia CU ada, proporsi lebih kecil) | P0 | Naikkan rasio kepala; gate CU wajah ≥35% lebar frame per beat emosi |
| 9 | Ekspresi ≥12: grin mata tertutup, gasp O, khawatir, deadpan kelopak separuh, side-eye licik, senyum kaku, blush, alis asimetris | SEBAGIAN (open/closed/wide/happy + browsUp) | P0 | Library wajah: mata×alis×mulut×blush terpisah, min 12 kombinasi bernama |
| 10 | Shading wajah sferis gradasi + blush + highlight hidung/pipi (2D terasa volume) | SEBAGIAN (rim+outline, wajah flat) | P1 | Gradasi radial canvas per wajah + blush sprite alpha mengikuti emosi |
| 11 | Akting tubuh penuh: bounce/squash tiap beat, lari, duduk putar kenop, angkat keranjang dua tangan, naik sepeda, menunjuk, presentasi dua lengan, shrug, tangan terkatup | SEBAGIAN (jalan, wave, point, gasp hop) | P0 | Pose library ≥12 (bible) + aksi per beat di data; lihat §3 lengan |
| 12 | **Lengan lentur**: siku menekuk 60–120°, pergelangan+fingers spread, follow-through & overlap antar segmen (detail §3) | TIDAK (siku konstan saat wave — sendi mati, §3) | P0 | Rig 3 segmen + lag fase + overshoot; gate variansi sudut siku |
| 13 | Prop interaksi beragam: keranjang bola, kepingan emas plastik, uang kertas beterbangan, sepeda, kenop mesin | SEBAGIAN (lentera 2D saja) | P1 | Prop kartu 2D per aksi, swap saat kontak (aturan v3 sudah ada) |
| 14 | Partikel payoff masif: hujan ±ratusan bola besi, uang kertas flutter, confetti/sparkle jackpot | SEBAGIAN (salju/debu/sparkle ambient; burst payoff belum) | P0 | Sistem burst terseed per beat (bola instanced fisika analitik parabola, kertas rotasi flutter), bukan simulasi |
| 15 | Refleksi lantai glossy: karakter+signage terpantul di lantai aula & jalan basah neon | SEBAGIAN (streak dek basah) | P1 | Refleksi kartu terbalik alpha+blur di bidang lantai / streak vertikal per sumber neon |
| 16 | Neon multi-hue (pink/cyan/emas/ungu) + bloom + flicker papan | SEBAGIAN (dua suhu saja) | P1 | Palet per set di color script; emissive+flicker terseed; bloom threshold HDR |
| 17 | Light shaft panggung dari atas karakter presentasi + spotlight lantai | ADA (beam mercusuar, shaft lampu) | — | Pertahankan; tambahkan varian spotlight presentasi |
| 18 | Saturasi tinggi 136/255, value 176 — frame "permen" terbaca thumbnail | SEBAGIAN | P1 | Grade per fase naikkan saturasi aksen; uji thumbnail 270×480 |
| 19 | Kamera: EWS aerial, tracking samping, push-in punchline, insert, reframing per pembicara | SEBAGIAN (spline long take truck/push saja) | P0 | Katalog shot bible dieksekusi; aerial hanya bila yaw budget lulus (karakter kecil/belakang) |
| 20 | Cut-on-action + punch-zoom grafis; transisi tanpa dissolve | TIDAK (nol cut) | P0 | Cut antar set match-on-action 60–80% gerak (sudah di bible, belum terbukti) |
| 21 | Caption 1 kata sinkron VO, tanpa kapsul, outline tebal | TIDAK (kapsul baris penuh) | P0 | Word timestamps Kokoro→caption kata aktif; atau kapsul+highlight (keputusan bible); gate sinkron ±2 frame |
| 22 | Tipografi in-world + caption + insert = 3 lapis teks | SEBAGIAN (judul+kapsul) | P1 | Hierarki teks dideklarasikan per shot, jangan bertabrakan zona aman |
| 23 | VO narator orang-kedua ("Kamu duduk…") 130 wpm kontinu 0–63,5 dtk | TIDAK | P0 | Kokoro per baris, anggaran kata bible; orang-kedua untuk explainer |
| 24 | Dialog karakter dikutip dalam narasi ("Maaf…", "Saya tidak tahu") + wajah pembicara CU | SEBAGIAN (kapsul dialog tanpa suara) | P0 | Voice beda per karakter / narator mengutip + cut CU reaksi |
| 25 | Musik bed kontinu ±112 BPM, tanpa celah; energi naik di jackpot | TIDAK | P0 | Trek berlisensi tercatat; ducking 3–6 dB di bawah VO (bible) |
| 26 | SFX diegetik: mesin, bola, jackpot, langkah, sepeda (*inferensi* onset 4,7/dtk) | TIDAK | P1 | Foley per aksi dari library; onset SFX sejajar beat visual |
| 27 | Loudness platform −14,41 LUFS LRA 3,8 TP −0,63 | SEBAGIAN (target ada, klip bisu) | P0 | Mix 4 stem + loudnorm 2-pass; gate TP ≤−1,5 (kita lebih aman dari mereka) |
| 28 | Hook paradoks 0–2,7 dtk: klaim+ikon+polisi sebelum judul | SEBAGIAN (judul+dialog) | P0 | Hook gambar pertanyaan ≤1 dtk (bible) + paradoks verbal kalimat pertama |
| 29 | Struktur explainer perjalanan: ikuti 1 benda (emas) mengelilingi sistem sampai loop tertutup | TIDAK | P1 | Template "follow the object" di rotasi struktur anti-repetisi |
| 30 | Callback punchline persis ("Saya tidak tahu" 32 dtk → 63 dtk) + pertanyaan penutup = loop ke hook | SEBAGIAN (echo loop direncanakan) | P0 | Callback verbal+visual wajib di beat akhir; frame akhir bergerak |
| 31 | Tanpa CTA subscribe/end-screen; akhir = punchline+lambaian, loop mulus | ADA (akhir bergerak, gate frame-diff) | — | Pertahankan; jangan tambah end-screen |
| 32 | Re-hook tengah: pertanyaan baru tiap ±8–10 dtk (dijual di mana? bandar? polisi?) | TIDAK | P0 | Re-hook terjadwal di beat sheet, gate naskah |
| 33 | Metafora visual (pingpong bolak-balik, pintu belakang) menggantikan penjelasan abstrak | TIDAK | P1 | 1 metafora visual per episode explainer |
| 34 | Kerumunan hidup: karakter latar bereaksi (kaget serempak saat jackpot) | TIDAK | P2 | Crowd reaksi swap ekspresi sinkron beat |
| 35 | Kendaraan/gerak dunia: sepeda melintas, kamera mengikuti | TIDAK | P2 | Prop bergerak + tracking; kartu di kendaraan pose duduk |
| 36 | Wajah menembus frame (CU terpotong tepi) untuk energi | TIDAK (framing aman) | P2 | CU boleh crop tepi 10–20% saat reaksi, bukan dialog penting |
| 37 | Warna kulit/pakaian kontras latar per set (batik vs emas, merah vs pink) | SEBAGIAN | P1 | Cek kontras nilai karakter vs latar per color key |
| 38 | Bayangan kontak + pantulan lantai menggantikan shadow realistis di interior terang | ADA (contact 2 lapis) | — | Interior: contact lembut + refleksi, bukan shadow arah keras |
| 39 | Ritme edit mengikuti kalimat: cut ≈ batas frasa VO | TIDAK | P0 | Shot list diturunkan dari word timestamps, bukan sebaliknya |
| 40 | Durasi 64 dtk padat tanpa filler; 19 kalimat = 19 beat | SEBAGIAN (15 dtk bukti) | P1 | Episode 45–60 dtk anggaran kata bible, ≥25% reaksi/hening — pachinko justru 0% hening; kita bedakan diri di sini |

Yang kita sudah unggul / jangan mundur: resolusi+bitrate master, TP aman,
rim identitas per karakter, contact shadow 2 lapis, partikel 3 bidang
terukur, yaw budget anti-gepeng, gate anti-regresi, tekstur permukaan,
prop 2D dipegang, fokus tiba bersama aksi.

## 3. Khusus lengan/siku/tangan (catatan user: siku kita kaku)

### Pachinko (strip 8–10fps: presentasi 6,9–8,6; jackpot 15,6–18,2; tunjuk 36,8–39,2)
- Lengan tabung tipis 3 segmen terbaca: lengan atas, lengan bawah,
  tangan berjari menyebar (4 jari + ibu jari siluet). Siku menekuk
  **60–120°** pada pose presentasi/terkatup; hampir lurus hanya saat
  menunjuk/angkat kemenangan — dan tetap ada tekuk residual ±10–20°,
  tidak pernah terkunci 0°/konstan.
- **Overlap/follow-through**: badan bounce/squash memimpin, bahu menyusul,
  siku tertinggal ±2–4 frame, pergelangan+jari tertinggal lagi ±2–3 frame;
  ujung jari overshoot melewati pose akhir lalu settle. Gerak tangan
  mengikuti **arc** (kurva), bukan garis lurus antar pose.
- Wave/presentasi dua lengan simetris tapi tidak identik fase
  (satu sisi tertinggal ±1–2 frame) — terasa hidup, bukan cermin mekanik.
- Pegang dua tangan (keranjang): kedua siku menekuk ke bawah, beban
  terbaca dari bahu turun + badan condong; tangan menempel prop,
  jari membungkus tepi.
- Tunjuk: lengan memanjang dengan anticipation tarik-mundur kecil
  3–4 frame, lalu thrust + overshoot jari; kepala/mata memimpin arah.
- Idle: tangan terkatup di depan (pose pegawai) — siku menekuk penuh,
  bukan lengan menggantung lurus; napas menggerakkan bahu+siku halus.

### Kita v4 (kode `cerpungV3Data.ts`, dipakai v4)
- Wave Mia: `shoulder = 2,55 + sin(f·0,55)·0,35`, **`elbow = −0,55`
  konstan** selama wave (juga −0,6 wave akhir; keeper +0,55 konstan).
  Seluruh ayunan dari bahu saja, frekuensi ±2,6 Hz sinus murni —
  inilah "sendi mati": siku tidak pernah berubah sudut saat melambai.
- Grip lentera: elbow −1,48 konstan seluruh 15 dtk; hanya bahu
  berayun ±0,05 rad. Point keeper: elbow lerp −0,5→−0,18 sekali,
  tanpa overshoot/follow-through. Tidak ada sendi pergelangan sama
  sekali di tipe `Arm {shoulder, elbow, grip}`; jari hanya swap grip.
- Easing lerp antar pose (`mixArm` + smootherstep) tanpa anticipation,
  overshoot, atau lag antar segmen; kedua lengan independen tanpa
  offset fase yang dirancang.

### Resep perbaikan (deterministik, fungsi murni frame)
1. Tipe `Arm` tambah `wrist` (rad) + `fingerSpread` 0–1. Layer tangan
   terpisah pivot pergelangan; jari depan tetap di atas prop.
2. Wave: bahu amplitudo 0,30 rad @1,6–2,0 Hz; **siku berosilasi
   ±0,35–0,50 rad tertinggal fase 0,5–0,8 rad (±3–4 frame @30fps)**;
   pergelangan ±0,45 rad tertinggal lagi 0,4 rad; jari spread membuka
   di puncak ayunan. Sudut siku wave bergerak dalam rentang
   −0,2…−1,1 rad, tidak pernah konstan >4 frame.
3. Semua transisi pose lengan: anticipation 3–6 frame arah berlawanan
   5–8% amplitudo, overshoot 6–10% teredam 8–12 frame
   (cubic-bezier(0.34,1.56,0.64,1) untuk thrust/tunjuk;
   cubic-bezier(0.45,0,0.25,1) untuk settle halus), lag per segmen
   bahu→siku 2–3f, siku→pergelangan 2f, pergelangan→jari 1–2f.
4. Arc: interpolasi sudut (bukan posisi lurus) sudah arc; tambahkan
   bob badan sefase tertinggal 2f dari bahu supaya tangan tidak
   berputar mengelilingi torso yang beku.
5. Pegang prop: siku menekuk mengikuti beban (lentera: −1,2…−1,6 rad
   bernafas ±0,06 rad @0,25 Hz + swing prop tertinggal 3f dari tangan).
6. Gate data baru: variansi sudut siku selama wave/aksi >0,15 rad;
   tidak ada segmen konstan >12 frame saat karakter beraksi;
   cek strip 10fps wave/tunjuk/pegang sebelum render penuh.

## 4. Urutan adopsi disarankan
P0 dulu: caption kata + VO/musik/ducking (21,23,25,27), beat/shot 1,8–4 dtk
antar set (1,2,19,20,39), lengan lentur (§3), ekspresi+CU (8,9),
signage+densitas (3,4), burst payoff (14), hook paradoks+re-hook+callback
(28,30,32). Lalu P1: insert grafis, thought-bubble, cast/crowd, refleksi
glossy, neon multi-hue, metafora visual. P2 menyusul.

## 5. Bedah lanjutan (perintah user: audio + temuan terlewat)
Dokumen pendamping di folder ini:
- `PACHINKO-AUDIO-DISSECTION.md` — bedah audio terukur: VO 138 kata,
  register akting per frasa (F0 139 Hz deadpan → 336 Hz dialog terkeras),
  jeda median 0,34 dtk, ducking terbukti (pita rendah −3,3 dB saat VO),
  SFX diegetik nyaris nol (15/302 onset di luar kata), ambience per set
  nol, −14,41 LUFS, caption median +0,01 dtk dari awal kata. VO Bahasa
  Indonesia fasih BUKAN Kokoro (Kokoro tak punya Bahasa Indonesia) —
  inferensi kuat TTS ekspresif multibahasa / manusia teredit; brand
  tidak terbukti dari transcode.
- `KOKORO-EMOTION-RECIPE.md` — Kokoro natural dari arsitektur StyleTTS 2
  + iSTFTNet, bukan emotion token (tidak ada). Emosi dibangun berlapis:
  casting/blend voice, tanda baca/frasa, speed+jeda, post pitch/tempo/
  formant/EQ, wajah/musik/SFX. Bukti ukur sampel emosi di
  ~/workspace/your_files/kokoro-emotion-test/.
- `PACHINKO-EXTRA-FINDINGS.md` — 48 temuan baru di luar 40 (E1–E48)
  + 4 koreksi (caption anchor mengikuti subjek bukan tetap 83–87%;
  contact shadow interior sering tidak ada; loop visual tidak mulus;
  refleksi aula tidak terbukti). P0: caption anchor subjek, tint kulit
  mengikuti cahaya set, turnaround ≥5 arah, pupil eye-lead, signage dua
  lapis bahasa, lokalisasi kostum, prop muncul saat kata benda disebut,
  micro-beat senyum licik sesudah dialog.

Total temuan gap pachinko vs kita: 40 + 48 = 88, plus bedah audio penuh.
