# UPGRADE LANJUTAN — Cerpung (di luar kamera/motion)

Riset 2026-12-20. Cakupan: visual (material/cahaya/partikel/grading),
audio (dialog Kokoro multi-voice, sound design, musik lisensi),
narasi storytelling pendek anti-repetisi, monetisasi YouTube Shorts +
Facebook Pro penonton AS 2026–2027. Kamera/motion SENGAJA tidak dibahas
(sudah di `STYLE.md`). Angka bertanda **[target internal]** = gate produksi
kita, bukan klaim platform. Angka platform/RPM selalu dengan sumber;
RPM pihak ketiga = estimasi, bukan rate card resmi.

## Prioritas ringkas

| Pri | Item | Kenapa / ukuran lulus |
|---|---|---|
| **P0** | Ledger anti-repetisi per episode (lihat §3.4) | Risiko terbesar bukan kualitas 1 video, tapi channel dinilai template/mass-produced. Lulus: tidak ada 2 episode berurutan berbagi >2 dari 6 sumbu variasi. |
| **P0** | Keputusan disclosure AI per episode, dicatat sebelum upload | Animasi stilisasi umumnya tidak wajib label; realistis wajib. Salah label di Meta (sejak Des 2026) = tidak direkomendasikan. Lulus: checklist §4.3 terisi di paket upload. |
| **P0** | Lisensi musik/SFX tercatat per trek (file lisensi + channel cleared) | 1 trek tak jelas bisa claim/demonetisasi. Lulus: 100% trek punya baris di `LICENSES/` + bukti. |
| **P0** | Dialog Kokoro: casting beda + uji verbatim + uji buta pembicara | Prosodi Kokoro sempit/datar; emosi harus dari jeda/wajah/suara. Lulus: transkrip payoff/CTA verbatim, uji buta ≥90% (sudah di STYLE.md). |
| **P1** | Sistem material + grading terukur (LUT per kondisi, bukan filter acak) | Membedakan episode secara visual = bukti orisinalitas + anti-monoton. Lulus: color key + histogram per kondisi lolos gate §1.4. |
| **P1** | Sound design 4 stem + loudness dialog-gated | Retention & kejelasan di speaker HP. Lulus: −14±1 LUFS, TP ≤−1,5 dBTP, dialog tidak tenggelam (§2.3). |
| **P1** | Rotasi struktur/niche terjadwal (matriks seri) | Seri boleh, formula sama terus = inauthentic. Lulus: rotasi §3.3 dipatuhi 12 episode. |
| **P2** | Motif musik per karakter, partikel naratif, tekstur material premium | Pembeda merek; kerjakan setelah P0/P1 terbukti di still+animatic. |

---

## 1. Visual: material, cahaya, partikel, grading

Prinsip: upgrade bukan "lebih ramai", tapi **sistem yang berubah termotivasi
per kondisi/episode** — ini sekaligus anti-repetisi visual. Matriks kondisi
di `STYLE.md` tetap hukum; bagian ini menambah material/grading/partikel.

### 1.1 Material (kartu 2D + world 3D) [target internal]
- **Kartu karakter**: outline tebal tetap; isi kartu diberi 2 lapis tekstur
  halus (kertas/cat matte, grain ≤3% opacity) agar tidak flat digital;
  highlight tepi mengikuti rim, bukan glow merata. Ukuran: pada still CU,
  grain terlihat di 200% zoom, tidak terlihat sebagai noise di 100%.
- **World**: tiap lokasi 1 material hero (salju, kayu basah, batu, kaca
  berembun, logam berkarat…) dengan roughness/normal sederhana + 1 material
  pendukung kontras. Dilarang semua permukaan roughness sama (terasa plastik).
  Gate still: ≥3 nilai roughness berbeda terbedakan mata.
- **Permukaan basah/reflektif** hanya bila cuaca memotivasi (hujan/embun/
  genangan): refleksi lampu = pengganti bloom di siang hari.
- **Konsistensi**: palet pakaian tidak tabrakan hue rim identitas
  (sudah di STYLE.md); material hero tidak diulang 2 episode berurutan.

### 1.2 Cahaya (selain matriks kondisi) [target internal]
- **Satu sumber motivasi utama per shot** dinyatakan di shot list
  (matahari/bulan/lampu praktis/jendela/neon). Rim, contact shadow, bloom
  semua menunjuk sumber itu. Shot tanpa motivasi = gagal review still.
- **Rasio dua suhu terukur**: sampling frame hook — aksen hangat 2–8% piksel
  di malam (referensi 2,4%), dominan hangat hanya di payoff/interior.
  Di siang: kontras suhu diturunkan, saturasi yang naik (bukan glow).
- **Bloom selektif**: hanya sumber cahaya & specular; threshold tetap per
  kondisi, radius kecil. Gate: wajah karakter tidak ikut berbloom
  (cek still CU: outline wajah tajam).
- **GI semu**: gradasi ambient + pantulan warna tanah/lingkungan di tepi
  bawah kartu (bounce) 10–20% intensitas rim. Tanpa bounce, kartu terasa
  tempelan; berlebihan = halo kotor.
- **Fokus pendengar**: rim pendengar diredupkan 20–30% (STYLE.md) +
  saturasi latar turun 10–15% saat CU dialog penting [target internal].

### 1.3 Partikel sebagai narasi, bukan dekorasi [target internal]
- 3 lapis kedalaman: foreground besar/blur sedikit, mid tajam, background
  kecil; kecepatan & arah konsisten angin per episode (1 vektor angin).
- **Partikel berubah karena cerita**: salju reda saat payoff, debu beterbangan
  saat pintu dibuka, percikan hanya saat kontak. Minimal 1 perubahan
  partikel termotivasi per episode — ini pembeda antar-episode yang murah.
- Kepadatan per kondisi dibakukan (mis. salju ringan/sedang/badai = 3 preset
  jumlah+ukuran+kecepatan, dicatat di resep episode) agar tidak asal ramai
  dan render deterministik (seed per frame, sesuai hukum render).
- Gate: partikel bergerak tiap detik (STYLE.md), tidak menutupi wajah/
  subtitle di frame mana pun (cek 1 frame/detik).

### 1.4 Grading [target internal]
- **Color script 6–8 key** (STYLE.md) diterjemahkan jadi LUT/grade per fase
  (hook/titik rendah/payoff), bukan 1 filter untuk semua episode.
  Simpan parameter grade di resep episode (bisa diaudit & divariasikan).
- Batas aman: kulit/warna karakter tidak bergeser hue >10° antar fase;
  hitam tidak crush (detail bayangan kontak masih terbaca), highlight
  lampu boleh clip, wajah tidak.
- **Variasi antar-episode wajib**: suhu dominan, saturasi, atau kontras
  berbeda terukur dari episode sebelumnya (catat di ledger §3.4) —
  grading identik terus-menerus memperkuat kesan template.
- Uji di layar kecil & terang: still diperkecil ke lebar HP, karakter +
  teks hook terbaca ≤1 detik; uji grayscale: siluet & nilai tetap jelas.

---

## 2. Audio: dialog Kokoro multi-voice, sound design, musik lisensi

### 2.1 Kokoro: kekuatan & batas (fakta)
- Kokoro-82M: Apache 2.0 termasuk bobot, komersial boleh dengan atribusi;
  v1.0 = 54 voice, 8 bahasa; 24 kHz mono; maks ~510 token per pass
  (teks panjang wajib di-chunk) [1][2].
- **Tidak ada voice cloning, tidak ada token emosi**; prosodi sempit/datar —
  kompeten untuk narator netral, lemah untuk akting dramatis/teriak/tawa [1][2].
  Konsekuensi cerpung: emosi dibangun dari **jeda eksplisit, speed per baris,
  tanda baca, wajah, cahaya, SFX** (sudah di STYLE.md), bukan berharap TTS.
- Implikasi casting: bedakan karakter lewat voice preset + pitch/tempo
  olahan ringan + rim/subtitle; jangan pakai voice yang sama untuk 2 peran
  dalam 1 episode; maks 3 voice/episode (STYLE.md).

### 2.2 Dialog multi-voice: item konkret [target internal]
- **Casting sheet per seri**: karakter → voice ID, speed dasar, pitch shift
  (semitone, kecil saja agar tidak artefak), warna subtitle, motif nada.
  Voice karakter utama TIDAK diganti antar-episode (identitas seri);
  karakter tamu = voice baru (variasi).
- **Jeda sebagai akting**: handoff antar pembicara 100–300 ms normal,
  0,8–1,5 dtk hening pra-payoff (STYLE.md); jeda ditulis eksplisit di
  naskah audio, bukan mengandalkan koma.
- **Chunk per baris dialog**, bukan per paragraf: kontrol jeda, speed,
  dan retake per baris; baris payoff/CTA di-generate & diuji terpisah.
- **Gate verbatim** (pelajaran Piper): transkrip otomatis payoff + CTA +
  kalimat memori harus verbatim; 1 kata meleset = retake baris itu.
- **Uji buta pembicara ≥90%** tanpa gambar; gagal = ganti voice/tempo,
  bukan menaikkan volume.
- **Non-verbal**: tawa/napas/terkejut jangan dipaksa dari Kokoro —
  pakai SFX berlisensi jelas atau jeda+wajah; suara sintetis realistis
  memicu kewajiban label (lihat §4.3).
- Kecepatan bicara: jaga wpm terukur per episode; pace terlalu lambat
  membunuh retention (temuan audit Under America: 132 wpm terasa lambat
  untuk format itu — ukur, jangan tebak) [target internal: catat wpm
  di laporan gate, bandingkan antar-episode].

### 2.3 Sound design & mix [target internal, kecuali LUFS]
- 4 stem wajib: dialog / musik / ambience / foley+SFX, disimpan terpisah
  per episode (bisa remix tanpa render ulang visual).
- Musik duck 3–6 dB di bawah dialog; ambience −30 s.d. −25 dBFS kontinu
  lintas cut (STYLE.md); foley memberi berat kontak (langkah, pintu, kain).
- **Loudness**: master −14±1 LUFS integrated, true peak ≤−1,5 dBTP
  (gate STYLE.md). Dasar: YouTube menormalisasi sekitar −14 LUFS dan
  hanya menurunkan yang lebih keras, tidak menaikkan yang pelan;
  Meta tidak menerbitkan target resmi, praktik berkisar −14 s.d. −16 [3][4].
  Ukur juga **dialog-gated loudness**: integrated −14 tapi dialog tenggelam
  di musik = gagal; selisih dialog vs integrated dicatat di gate.
- Uji speaker HP mono: dialog jelas tanpa headphone; SFX tidak menutupi
  konsonan awal kata hook.
- **Motif suara seri**: 2–4 nada per karakter terikat warna rim (STYLE.md)
  + 1 bunyi dunia khas per lokasi; motif sama = identitas, aransemen beda
  per episode = anti-monoton.

### 2.4 Musik & SFX: lisensi (fakta + aturan)
- **YouTube Audio Library**: copyright-safe di YouTube, tidak di-claim
  Content ID, boleh dimonetisasi anggota YPP; trek Creative Commons wajib
  kredit di deskripsi; **tidak ada jaminan untuk di luar YouTube**
  (Facebook!) [5][6]. → Untuk cross-post FB Pro, Audio Library saja tidak cukup.
- **Pixabay Music**: komersial boleh di dalam karya yang lebih besar,
  tanpa atribusi wajib; dilarang distribusi standalone; sebagian trek
  terdaftar Content ID — simpan sertifikat lisensinya untuk dispute [5][6].
- **Epidemic Sound / Artlist (berbayar)**: lisensi per plan; channel harus
  di-clear/safelist agar monetisasi aman; plan personal ≠ client/ads [5][6].
  → Bila langganan: daftarkan channel YouTube **dan** Page/profil FB.
- **Aturan cerpung [P0]**: tiap trek/SFX = 1 baris ledger (judul, sumber,
  lisensi, tanggal unduh, bukti file/screenshot, platform yang dicakup).
  Trek tanpa baris ledger = tidak boleh masuk render. Musik AI generatif:
  cek syarat komersial tool-nya + ingat label AI bila musik jadi fokus utama
  video (§4.3). Hindari trek yang sama persis di banyak episode berurutan
  (kesan template + risiko claim berulang).

---

## 3. Narasi storytelling pendek anti-repetisi

### 3.1 Kenapa ini soal monetisasi, bukan selera
YouTube: konten monetisasi harus original & "authentic", **tidak
mass-produced, generic, repetitive, atau manipulative**; penilaian di
level channel [7]. Contoh mass-produced termasuk channel cerita
bernarasi dengan perbedaan hanya superfisial antar-video [8].
Meta: konten unoriginal/duplikasi/edit minor → distribusi turun,
tidak direkomendasikan, demonetisasi (umumnya ~90 hari untuk limited
originality) [9][10]. Jadi variasi terstruktur = perlindungan pendapatan.

### 3.2 Struktur: seri yang sama, episode yang beda
Tetap (identitas seri): karakter utama + rim/motif, dunia dasar, janji
emosi, format durasi. Berubah (wajib rotasi): lihat matriks §3.3.
Struktur beat dasar STYLE.md (hook→want→halangan→usaha gagal→titik
rendah→payoff→echo loop) adalah **satu** struktur — jangan dipakai
identik terus. Rotasikan minimal 4 struktur:
1. **Want–halangan–payoff** (dasar STYLE.md).
2. **Misteri kecil**: pertanyaan visual → 2 petunjuk → reveal yang
   mengubah makna frame pertama (echo loop kuat).
3. **Salah paham dialog**: 2 karakter, informasi asimetris, punchline
   dari koreksi — dialog yang bekerja, bukan narator.
4. **Pilihan sulit**: karakter memilih 1 dari 2, konsekuensi terlihat,
   akhir echo dengan 1 hal berubah.
5. **Sebab-akibat berantai** (opsional): 1 aksi kecil → 3 akibat
   membesar → payoff; cocok tanpa dialog panjang.
Aturan: struktur yang sama tidak boleh 2 episode berurutan; payoff type
(emosional/lucu/mengejutkan/memuaskan visual) juga dirotasi.

### 3.3 Matriks variasi (6 sumbu) [target internal]
Tiap episode catat 6 sumbu; **2 episode berurutan berbagi >2 sumbu sama
= gagal ledger, ubah sebelum produksi**:
1. Struktur (§3.2) · 2. Kondisi cahaya/cuaca (matriks STYLE.md) ·
3. Lokasi/material hero · 4. Kombinasi karakter (solo/duo/trio, tamu baru) ·
5. Jenis payoff · 6. Palet/grading dominan.
Niche/topik di dalam seri juga dirotasi (mis. persahabatan, pekerjaan
kecil, cuaca/musim, benda hilang, janji, tetangga baru) — topik sama
dengan struktur sama = repetisi, walau dialog diganti. Ini persis pola
"cerita bernarasi perbedaan superfisial" yang disebut YouTube [8].

### 3.4 Ledger anti-repetisi [P0, target internal]
File per seri (CSV/MD) berisi per episode: judul kerja, 6 sumbu §3.3,
voice dipakai, trek musik, hook kalimat pertama, payoff 1 kalimat,
durasi, wpm, LUFS. Sebelum naskah dikunci: cek ledger 5 episode terakhir.
Juga cek kemiripan hook: kalimat hook tidak boleh pola kata yang sama
(templated opening = sinyal template bagi penonton & reviewer).

### 3.5 Retention yang terukur (fakta pihak ketiga + target)
- Mayoritas Shorts kehilangan 40–60% penonton di 3 detik pertama;
  hook 1–2 detik menentukan; retention >75% dikaitkan peluang push
  jauh lebih besar dalam studi pihak ketiga [11][12]. Angka ini
  benchmark eksternal, bukan janji algoritma.
- Target internal: hook visual+teks+suara selaras ≤2 dtk (STYLE.md:
  pertanyaan ≤1 dtk), beat baru tiap 3–8 dtk, durasi dipilih per struktur
  (cerita 30–60 dtk; jangan memanjangkan demi durasi), echo loop agar
  % viewed bisa >100% lewat loop [11][12].
- Ukur per episode setelah publish: viewed-vs-swiped, avg % viewed,
  titik drop terbesar. Drop di detik yang sama berulang antar-episode =
  masalah struktur, perbaiki di ledger, bukan ganti topik saja.

---

## 4. Monetisasi YouTube Shorts + Facebook Pro (penonton AS, 2026–2027)

### 4.1 Kebijakan orisinalitas (inti)
- **YouTube inauthentic/generic-repetitive**: sejak 15 Juli 2025
  "repetitious" diganti nama "inauthentic"; isinya lama: repetitif/
  mass-produced tidak eligible monetisasi; AI sendiri **bukan** pelanggaran —
  channel AI tetap eligible bila orisinal & autentik, wajib disclose yang
  realistis [7][8]. Reused content terpisah: repurpose tanpa komentar/
  modifikasi substantif/nilai tambah = tidak eligible, dinilai se-channel [7].
  Yang dinilai orisinal: karakter & narasi ciptaan sendiri divisualkan AI,
  sudut pandang/komentar sendiri, transformasi nyata — bukan ganti voice/
  watermark/border pada materi orang lain [7][9][10].
- **Meta/Facebook limited originality**: duplikasi & minor editorialization
  (border, caption, speed, watermark, musik latar saja, kompilasi) tidak
  dihitung orisinal; yang dihitung: dibuat sendiri atau transformasi dengan
  nilai edukasi/kritik/hiburan baru; sanksi distribusi + demonetisasi
  umumnya ~90 hari, bisa lebih lama bila berlanjut [9][10].
- **Praktik cerpung**: semua karakter/world/naskah ciptaan sendiri adalah
  posisi terkuat di kedua platform. Simpan bukti proses (naskah, resep
  episode, ledger lisensi, still) — berguna saat appeal/review, karena
  reviewer menilai apakah jelas kita yang membuat [7].

### 4.2 Ambang & perubahan 2027 (verifikasi resmi sebelum mengandalkan)
Sumber sekunder Desember 2026 melaporkan: YPP saat ini 1.000 subs +
10 jt Shorts views/90 hari (atau 4.000 jam/12 bulan); **mulai 1 Feb 2027**
pelamar baru dilaporkan naik jadi 20 jt Shorts views/90 hari atau
8.000 jam, dan Shorts ad revenue hanya untuk channel ≥10 jt qualified
Shorts views/90 hari berjalan [13][14]. **Status: laporan pihak ketiga —
cek halaman resmi YouTube sebelum keputusan bisnis.** Implikasi bila benar:
volume konsisten + retention jadi syarat bertahan, bukan sekadar masuk;
jangan bangun rencana hanya di Shorts ads.
Facebook Content Monetization: program gabungan (pengganti Ads on Reels/
in-stream/bonus sejak 31 Agu 2025), dilaporkan invite-only/bertahap,
tanpa rate resmi [15][16].

### 4.3 Disclosure AI/sintetis: pohon keputusan per episode [P0]
- **YouTube**: wajib disclose AI yang **tampak realistis** (orang nyata
  seolah berkata/berbuat, footage peristiwa/tempat nyata diubah, adegan
  realistis yang tidak terjadi, musik AI sebagai fokus utama). Animasi/
  tidak realistis, bantuan produksi (outline/skrip/judul), edit estetika
  minor: tidak wajib. Label sendiri tidak mengurangi rekomendasi/
  monetisasi; sejak Mei 2026 label Shorts tampil overlay, dan YouTube
  bisa melabeli otomatis bila tidak di-disclose [17][18].
- **Meta**: video fotorealistik / audio terdengar realistis buatan AI wajib
  label AI; kartun/animasi stilisasi & edit minor tidak wajib. **Sejak
  2 Des 2026**: konten realistis AI tanpa label tidak eligible rekomendasi
  (dan dalam kasus tertentu profil/Page-nya juga); label itu sendiri netral
  [19][20]. Contoh Meta termasuk voiceover AI realistis di reel [20] —
  **perhatian cerpung**: visual kartun aman, tetapi dialog Kokoro yang
  terdengar seperti manusia nyata bisa masuk wilayah "realistic-sounding
  audio". Keputusan aman: nilai per episode; bila ragu di Meta, pasang
  label (label netral, tanpa label berisiko rekomendasi). Di YouTube,
  narator AI generik atas animasi umumnya tidak wajib label [17] —
  tetap catat keputusannya.
- Checklist upload (simpan di paket episode): realistis? orang nyata?
  tempat/peristiwa nyata? musik AI fokus? → label YT ya/tidak, label
  Meta ya/tidak, alasan 1 kalimat.

### 4.4 RPM & ekonomi (estimasi pihak ketiga, bukan resmi)
- **YouTube Shorts**: creator keep 45% alokasi Creator Pool; pool dibagi
  per negara dari engaged views; 1 trek musik = separuh revenue Short itu
  ke lisensi musik, 2 trek = hanya 1/3 ke pool [13]. → Musik berlisensi
  platform mengurangi pool; musik orisinal/ledger bersih lebih baik.
  Estimasi RPM penonton AS 2026: sekitar **$0,15–0,33 per 1.000 views**
  (1 jt views ≈ $150–330); studi lain lebih rendah untuk entertainment
  umum [13][14]. Artinya Shorts = volume + funnel, bukan pendapatan
  per-video besar.
- **Facebook Reels**: Meta tidak menerbitkan rate; laporan creator 2026
  umumnya **$0,02–0,20 per 1.000 views**, outlier AS/niche premium lebih
  tinggi [15][16]. Cross-post tetap masuk akal (biaya marginal kecil,
  audiens FB lebih tua/komunitas), tapi jangan janji angka.
- **Konsekuensi strategi [target internal]**: (1) kejar retention & loop
  untuk volume, bukan durasi panjang; (2) bangun aset seri (karakter/
  motif) agar penonton kembali — subs & watch time melindungi dari
  ambang 2027; (3) siapkan jalur pendapatan non-Shorts-ads sejak awal
  (long-form kompilasi cerita orisinal, fan funding bila eligible,
  brand/affiliate yang sesuai) karena RPM short-form kecil & bersyarat;
  (4) penonton AS = bahasa Inggris, hook & referensi budaya AS, jam
  publish mengikuti audiens AS — ukur % views AS per episode, target
  naik antar-episode, bukan sekadar total views.

### 4.5 Gate monetisasi sebelum publish [P0]
☐ Ledger anti-repetisi lulus (§3.4) · ☐ Semua aset orisinal/berlisensi
tercatat (§2.4) · ☐ Disclosure diputuskan & dicatat (§4.3) ·
☐ Tidak ada orang/tempat/merek nyata ditiru realistis ·
☐ Hook ≤2 dtk, payoff jelas, loop echo · ☐ LUFS/TP & verbatim lulus ·
☐ Judul/deskripsi tidak templated identik antar-episode.

---

## Sumber
1. Kokoro TTS skill/fakta lisensi & batas: https://skillmd.com/skills/calesthio/kokoro-tts
2. Review Kokoro (54 voice, prosodi sempit): https://www.tech-antenna.com/kokoro-tts-review-the-82m-parameter-voice-model-that-punches-absurdly-above-its-weight
3. LUFS platform: https://www.sounddesignrv.com/en/insights/what-lufs-to-deliver-a-video-instagram-youtube-tv-cinema/
4. LUFS/dialog: https://josephnilo.com/blog/dialogue-loudness-lufs-true-peak-video/
5. Lisensi musik sosial: https://canyonwire.com/royalty-free-music-for-social-media/
6. Perbandingan lisensi musik: https://sonilo.com/blog/comparisons/best-royalty-free-music-sites-2026
7. YouTube channel monetization policies (resmi): https://support.google.com/youtube/answer/1311392?hl=en-GB
8. YouTube respons kebijakan YPP Juli 2025 (resmi): https://support.google.com/youtube/thread/356734251?hl=en&msgid=426518310
9. Facebook unoriginal content: http://remuxe.com/articles/facebook-unoriginal-content
10. Facebook unoriginal content ringkas: https://kreatix.cc/learn/facebook-unoriginal-content/
11. Retention Shorts: https://slushybros.com/how-to-improve-youtube-shorts-retention/
12. Retention benchmark: https://superdirector.app/answers/how-do-small-brands-create-youtube-shorts-that-hold-viewer-retention
13. Shorts RPM AS & pool 45%: https://influencermetric.com/blog/youtube-shorts-rpm-usa
14. Shorts RPM/2027: https://aiclipsfarm.com/tools/youtube-shorts-money-calculator
15. Facebook Reels pay 2026: https://postplanify.com/blog/how-much-does-facebook-reels-pay-per-1000-views
16. Facebook Reels payout: https://earnrove.com/facebook-reels-payout-per-1000-views-2026/
17. Disclosure AI YouTube: https://getzavod.com/blog/disclose-ai-youtube
18. Update label AI YouTube (resmi, Mei 2026): https://support.google.com/youtube/blog/424874071
19. Meta label AI Des 2026: https://www.medianama.com/2026/12/223-meta-limit-unlabelled-ai-content-instagram-facebook
20. Aturan disclosure Meta: https://bigpipe.agency/ai-disclosure-requirements/instagram-facebook

Catatan kejujuran: kebijakan berubah cepat (terutama ambang 2027 &
label Meta Des 2026 dari laporan sekunder). Verifikasi halaman resmi
platform sebelum apply monetisasi / keputusan bisnis besar.
