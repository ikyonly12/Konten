# Memperkirakan Dependency / Tool / Engine Pembuat Video Animasi dari Bukti Visual + Metadata

> Tanggal riset: 2026-12-20. Metode: `browser.search`, URL dicatat apa adanya di bagian Sumber.
> Tujuan: atribusi **faktual dan dapat diverifikasi**, bukan tebakan gaya.
> Aturan utama: **jangan menyimpulkan tool authoring dari encoder terakhir**. Sebuah video melewati banyak lapisan; bukti di satu lapisan hanya membuktikan lapisan itu.

## 0. Kesimpulan eksekutif

1. **Bukti terkuat ada di file asli (belum diunggah platform)**: tag eksplisit `xmp:CreatorTool`, `xmpMM:History/stEvt:softwareAgent`, handler `Mainconcept … Media Handler`, C2PA manifest bertanda tangan, track subtitle `mov_text`, dan SEI x264. Itu pun membuktikan *exporter/muxer terakhir*, belum tentu tool animasinya.
2. **`Lavf…` ≠ CapCut, ≠ Remotion, ≠ Blender.** `Lavf` adalah versi `libavformat` (muxer FFmpeg). Remotion, Blender (output FFmpeg), CapCut (diduga memakai FFmpeg di sebagian pipeline), script FFmpeg polos, dan transcode server AI semuanya bisa menghasilkan `Lavf`. Mengklaim satu tool dari `Lavf` saja adalah kesalahan atribusi klasik.
3. **Setelah upload YouTube/TikTok/Instagram, hampir semua metadata container diganti transcode platform.** Yang tersisa untuk dianalisis hanyalah piksel + audio hasil re-encode. Pada tahap itu keyakinan maksimum umumnya **kuat** (bukan terbukti), dan hanya jika beberapa bukti independen konvergen.
4. **Easing/spring, font, dan gaya visual adalah bukti lemah sendirian** karena kurva dan font yang sama dapat direproduksi di hampir semua engine. Nilainya naik hanya bila diukur (tracking + curve-fitting dengan RMSE) dan cocok dengan preset default yang spesifik, *plus* didukung bukti lapisan lain.
5. **Audio adalah pengecualian**: fingerprint musik (hash konstelasi ala Shazam) dan re-sintesis TTS dengan teks yang sama dapat mencapai **terbukti/kuat** untuk *aset* (lagu/voice), walaupun tetap tidak membuktikan tool editing-nya.

### Definisi tingkat keyakinan (dipakai konsisten di seluruh dokumen)

| Tingkat | Arti operasional |
|---|---|
| **Terbukti** | Ada string/manifest eksplisit atau tanda tangan kriptografis di file yang diperiksa, atau match fingerprint/re-sintesis yang dapat direproduksi ulang oleh pemeriksa lain dengan perintah yang sama. Tetap sebutkan lapisan yang terbukti (muxer ≠ authoring). |
| **Kuat** | ≥2 bukti independen dari lapisan berbeda konvergen ke kandidat yang sama, dan kandidat pesaing utama sudah diuji/disingkirkan (mis. test-render pembanding). |
| **Lemah** | Satu petunjuk gaya/default/artefak yang juga bisa dihasilkan tool lain. Hanya layak sebagai hipotesis untuk diuji, bukan kesimpulan. |
| **Tidak dapat disimpulkan** | Bukti sudah hancur (re-encode platform, metadata di-strip) atau petunjuknya generik. Nyatakan ini secara eksplisit; jangan mengisi kekosongan dengan tebakan. |

## 1. Model 4 lapisan — pisahkan sebelum menyimpulkan

| Lapisan | Contoh | Bukti khas | Kesalahan umum |
|---|---|---|---|
| 1. Container / muxer | MP4 `isom/mp42/qt`, MKV, WebM | `major_brand`, `©too`, `udta/meta`, `mvhd/tkhd` timestamps | Menganggap `isom`+`Lavf` = tool tertentu |
| 2. Encoder bitstream | libx264, MainConcept AVC, NVENC, VideoToolbox | SEI x264 (UUID + opsi), `handler_name`, `encoder: AVC Coding`, GOP/QP pattern | Menganggap x264 = FFmpeg CLI (x264 dipakai banyak app) |
| 3. Authoring / render engine | Remotion, After Effects, Blender, Three.js, CapCut, Premiere, Animate, Moho, Spine, Lottie player | XMP CreatorTool/History, artefak render, pola frame, easing terukur, template/sticker | Menganggap exporter terakhir (mis. Premiere) = tempat animasi dibuat (bisa saja AE→Premiere, Blender→CapCut) |
| 4. Aset | Font, voice TTS, musik library, SFX, subtitle | Glyph match, fingerprint audio, sample-rate/cutoff TTS, struktur cue | Menganggap font/musik populer = tool tertentu |

**Rantai yang realistis** contoh: animasi dibuat di After Effects → diekspor Lottie → dirender Remotion (Chromium+FFmpeg) → diedit CapCut → diunggah TikTok (transcode). File akhir hanya menyimpan bukti lapisan terakhir. Laporan yang benar menyebut *rantai*, bukan satu nama.

## 2. Protokol pemeriksaan file (urutan wajib)

Simpan hash dulu, jangan mengubah file bukti.

```bash
sha256sum input.mp4
ffprobe -v error -show_format -show_streams -show_chapters -of json input.mp4 > probe.json
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,profile,width,height,pix_fmt,color_space,color_transfer,color_primaries,r_frame_rate,avg_frame_rate,time_base,nb_frames,duration,bit_rate -of default=nw=1 input.mp4
exiftool -G1 -a -u -s input.mp4          # grup XMP/QuickTime/Track; cari CreatorTool, History, ©too, handler
mediainfo --Output=JSON input.mp4        # Writing application / Writing library / Encoded_Library_Settings (SEI x264)
# pola frame & keyframe:
ffprobe -v error -select_streams v:0 -show_entries packet=pts_time,flags -of csv=p=0 input.mp4 | head -200
ffprobe -v error -select_streams v:0 -show_entries frame=best_effort_timestamp_time,pict_type -of csv=p=0 input.mp4
# subtitle track bila ada:
ffprobe -v error -show_streams -select_streams s input.mp4
ffmpeg -i input.mp4 -map 0:s:0 subs.srt   # hanya jika track subtitle ada
# C2PA bila dicurigai:
c2patool input.mp4                        # manifest, assertions, signer; kosong ≠ bukan AI
```

Catatan faktual penting:

- Di MP4 hasil FFmpeg ada **tiga string versi berbeda** yang sering tertukar: (a) `©too` di `moov/udta/meta/ilst` = `Lavf…` (muxer libavformat), ditampilkan ffprobe sebagai format tag `encoder`; (b) compressor name di sample entry `avc1` = `Lavc… libx264` (libavcodec), ditampilkan sebagai stream tag `encoder`; (c) SEI user-data di bitstream = `x264 - core …` + seluruh opsi encode. Ketiganya bisa beda versi dalam satu file. Sumber: analisis byte-level hashnode (Sumber 1).
- `-map_metadata -1 -c copy` saja **masih** meninggalkan `encoder: Lavf…` baru dari muxer yang melakukan strip; perlu `-fflags +bitexact` untuk menekan string versi FFmpeg, dan SEI x264 di bitstream tetap ada kecuali di-filter (`filter_units=remove_types=6`). Artinya: **ketiadaan metadata tidak membuktikan apa-apa**, dan kehadiran `Lavf` bisa berasal dari langkah pembersihan, bukan pembuatan. Sumber: neko-note (Sumber 2), cleanmymetadata (Sumber 28).
- Re-encode penuh membuat file baru: metadata lama, XMP, dan C2PA JUMBF umumnya tidak selamat. Sumber: renderio (Sumber 27) — blog SEO, perlakukan klaim tool-spesifiknya sebagai lemah, tetapi prinsip re-encode-nya benar dan dapat diuji sendiri.

## 3. Tabel utama: bukti → kandidat tool → keyakinan → cara verifikasi

### 3A. Metadata container & encoder (file asli)

| # | Bukti yang diamati | Kandidat tool/lapisan | Keyakinan | Cara verifikasi silang |
|---|---|---|---|---|
| A1 | `xmp:CreatorTool = Adobe After Effects …` / `Adobe Premiere Pro …` dan/atau `xmpMM:History` dengan `stEvt:softwareAgent` + `stEvt:action=saved` | Adobe AE/Premiere/Media Encoder (lapisan export) | **Terbukti** untuk exporter yang menulis XMP; **kuat** (bukan terbukti) untuk authoring, karena XMP bisa terbawa dari aset sumber | `exiftool -G1 -a -u`; bandingkan CreatorTool vs History (CreatorTool = tool pertama yang diketahui, bisa beda dari penyimpan terakhir); cek apakah `DerivedFrom/instanceID` menunjuk aset lain. Sumber: Adobe XMP AE (3), Exiv2 CreatorTool (9), ailabelstrip (10) |
| A2 | `handler_name: Mainconcept Video Media Handler` + `Mainconcept MP4 Sound Media Handler`, stream `encoder: AVC Coding` | Premiere Pro / Adobe Media Encoder H.264 (encoder MainConcept) | **Kuat–terbukti** untuk jalur export Adobe H.264; tidak membedakan Premiere vs AME vs AE-via-AME | Reproduksi: export H.264 dari Premiere/AME versi mirip, bandingkan handler, urutan stream, `tbn`, GOP. Contoh nyata ffprobe Premiere 24.3 di forum Adobe (Sumber 32) |
| A3 | Format tag `encoder: Lavf58.76.100` (atau Lavf60/62…) saja | Muxer FFmpeg/libavformat — kandidat: Remotion, Blender-FFmpeg, CapCut, script FFmpeg, server AI, hasil strip metadata | **Terbukti** hanya untuk "dimux libavformat versi X"; **lemah/tidak dapat disimpulkan** untuk tool authoring | Jangan berhenti di sini. Lanjut ke SEI x264 (A4), handler, XMP, pola frame, artefak. Klaim blog SEO "Lavf = CapCut" (Sumber 7) tidak disertai sampel pembanding yang dapat diaudit — situs lain bahkan mengakui belum mempublikasikan capture CapCut asli (Sumber 8). Perlakukan sebagai lemah |
| A4 | SEI x264: UUID `dc45e9bd-e6d9-48b7-962c-d820d923eeef` + string `x264 - core NNN … options: cabac=… ref=… crf=… keyint=…` | Encoder libx264 dengan opsi persis tersebut | **Terbukti** untuk encoder+opsi; **kuat** untuk pipeline bila opsi cocok preset khas (mis. CRF/preset/keyint default suatu tool) | `mediainfo` → Writing library + Encoded_Library_Settings; parse opsi, lalu test-encode klip uji dengan opsi sama dan bandingkan SEI byte-for-byte. SEI bisa dihapus/dipalsukan, jadi ketiadaannya tidak menyingkirkan x264. Sumber: media-analyzer (24), FFmpeg patchwork (25), Doom9 (26) |
| A5 | `major_brand: isom/mp42`, `compatible_brands: isomiso2avc1mp41` | Muxer generik ISO-BMFF (FFmpeg, CapCut, banyak editor) vs `qt  ` = QuickTime/iPhone | **Lemah** | Hanya menyingkirkan klaim "file kamera iPhone asli" bila brand bukan `qt` dan tidak ada metadata kamera. Bukan bukti tool |
| A6 | `creation_time`/`mvhd`/`tkhd` = waktu export, tidak konsisten dengan isi/klaim tanggal rekam | File hasil export/re-save, bukan original kamera | **Kuat** untuk "pernah diekspor ulang"; lemah untuk tool mana | Bandingkan semua timestamp (format, stream, mvhd) + zona waktu; ingat timestamp mudah diubah. Sumber: metadata.video (4) |
| A7 | C2PA manifest valid: assertions `c2pa.actions`, `c2pa.ingredient`, signer X.509 terpercaya, hash cocok | Tool yang menandatangani (mis. pipeline AI/Adobe tertentu) | **Terbukti** bahwa signer menyatakan riwayat tersebut dan file tidak berubah sejak ditandatangani; **bukan** bukti isi pernyataan benar | `c2patool` + verifikasi trust list + hash. Manifest bisa di-strip; tidak ada manifest ≠ tidak ada AI. Sumber: aiwatermarkremoval (21), nhimg (22) |
| A8 | Blender: metadata StampData (scene, frame range, dll.) di container Matroska/Ogg; MP4 biasanya hanya Lavf | Blender output FFmpeg dengan Metadata/Stamp aktif | **Kuat** bila field stamp khas Blender ada; **lemah** bila hanya Lavf di MP4 | Cek `exiftool` semua tag; uji render Blender sendiri ke MKV vs MP4 dan bandingkan field yang selamat. StampData video historisnya hanya bekerja via FFmpeg dan container tertentu (Sumber 6) — verifikasi di versi Blender saat ini sebelum menyimpulkan |
| A9 | Tidak ada metadata sama sekali / hanya brand generik | Sudah di-strip, di-re-encode, atau unduhan platform | **Tidak dapat disimpulkan** dari metadata | Pindah ke bukti piksel/audio (Bagian 3C–3G) dan turunkan keyakinan maksimum |

### 3B. Frame rate & pola frame

Ukur, jangan percaya label: `r_frame_rate` adalah base rate yang dapat merepresentasikan semua timestamp; `avg_frame_rate` ≈ jumlah frame/durasi. Keduanya sama pada CFR sehat, berbeda pada VFR. Sumber: dev.to (Sumber 17).

| # | Bukti | Kandidat | Keyakinan | Verifikasi |
|---|---|---|---|---|
| B1 | CFR eksak 30/1 atau 60/1, `nb_frames = durasi×fps` persis, timestamp seragam | Render deterministik per-frame: Remotion, AE, Blender, Three.js offline, CapCut/Premiere export | **Lemah** sendirian (semua bisa); menyingkirkan screen-record realtime yang ceroboh | Hitung delta PTS semua frame; histogram delta harus satu nilai |
| B2 | VFR: `r_frame_rate ≠ avg_frame_rate`, delta PTS tidak seragam, frame drop tidak berpola | `canvas.captureStream()+MediaRecorder` (Three.js/web), screen recording, kamera HP | **Kuat** untuk capture realtime, bukan render offline | Plot delta PTS; captureStream berjalan realtime dan drop frame saat frame render > budget (mis. 24ms > 16,6ms di 60fps) sehingga menghasilkan WebM VFR yang perlu pass FFmpeg. Sumber: d3motion (11) |
| B3 | Pola duplikat teratur: tiap frame unik diulang 2× pada 24fps (=12fps unik, "on twos"), atau pola 2-3-2-3 dari 24→30, atau 3:2 pulldown 23.976→29.97i | Animasi 12fps di timeline 24 (Animate/Moho/Spine/hand-drawn), konversi frame-rate, telecine | **Kuat** untuk frame-rate sumber; **lemah** untuk tool | Deteksi duplikat via frame hash/PSNR antar-frame berurutan (`mpdecimate`, `idet`, `vfrdet`); petakan pola terhadap indeks frame. Sumber: skillmd IVTC (15), laptopjudge (16) |
| B4 | 30fps label tetapi hanya ~15 frame unik + ghosting/double-edge di tepi gerak | Temporal interpolation/upscale frame (model AI video, optical flow CapCut/Premiere) | **Kuat** untuk interpolasi; lemah untuk tool spesifik | Scrub frame-by-frame, cari halo interpolasi dan frame nyaris identik bergantian. Sumber: aitoolsguidebook (18) — klaim native-fps model di dalamnya cepat usang, verifikasi ulang |
| B5 | Posterize/stepped: gerak melompat pada interval tetap (mis. update tiap 3 frame) sementara kamera/subtitle mulus | `posterize` Remotion, Hold keyframe AE, stepped curve Spine, animasi on-twos yang disengaja | **Lemah–kuat** tergantung konsistensi interval | Tracking posisi elemen: tangga harus tepat pada kelipatan frame yang sama di banyak elemen |
| B6 | GOP/keyframe: keyint sangat panjang, keyframe hanya di scene-cut, B-frame pattern khas | Opsi encoder (dari SEI A4), bukan authoring | **Terbukti** untuk opsi encoder; lemah untuk tool | `ffprobe -show_frames pict_type`; cocokkan dengan `keyint/bframes` di SEI |

### 3C. Artefak render khas per engine (piksel)

Prinsip: artefak membuktikan *kelas renderer*, jarang satu merek. Naikkan keyakinan hanya dengan kombinasi + test-render pembanding.

| Engine | Artefak / ciri yang dapat diamati | Keyakinan | Verifikasi silang & jebakan |
|---|---|---|---|
| **Remotion** (React + Chrome Headless Shell + FFmpeg/compositor Rust) | Teks/UI diraster seperti browser (hinting/anti-alias Chromium, CSS layout, `border-radius`, box-shadow CSS); animasi murni fungsi frame; tidak ada motion blur bawaan kecuali dibuat; warna sRGB web | Lemah dari piksel; kuat bila digabung Lavf+SEI opsi khas + font web + caption gaya `@remotion/captions` | Remotion me-render screenshot Chromium per frame lalu stitch FFmpeg — jadi metadata akhirnya FFmpeg generik (Sumber 5). Test: render teks yang sama di Chrome headless vs AE, bandingkan raster tepi huruf pada zoom 400%. Jebakan: HyperFrames/Three.js-in-browser/HTML lain menghasilkan raster Chromium yang sama |
| **After Effects** | Motion blur shutter-angle (default 180°) yang konsisten; continuously-rasterized vector tajam saat scale; efek khas plugin (mis. glow/blur tertentu); Easy Ease terukur (Bagian 3F); precomp nesting terasa dari timing | Lemah–kuat | Ukur panjang motion blur terhadap kecepatan elemen → shutter angle. Jebakan: Premiere/CapCut juga punya motion blur; plugin yang sama bisa ditiru |
| **Blender Cycles** | Noise Monte Carlo yang berubah tiap frame (temporal flicker di area gelap), fireflies (piksel sangat terang terisolasi dari caustic/glossy), denoiser smearing (OpenImageDenoise/OptiX) pada detail halus | **Kuat** untuk path tracer (Cycles/Arnold/dll.); lemah untuk Blender spesifik tanpa bukti lain | Noise ∝ 1/√N sample; fireflies dari sample bernilai ekstrem. Sumber: varsitytutors (19), irendering (20). Bedakan dari grain film yang ditambahkan sengaja: noise Cycles berkorelasi dengan kesulitan cahaya (sudut gelap, glossy), grain overlay seragam |
| **Blender Eevee / rasterizer realtime** | Shadow acne (banding gelap speckled), peter-panning, shadow map resolusi terbatas, screen-space reflection putus di tepi layar | Kuat untuk rasterizer realtime (Eevee/Three.js/Unity/Unreal); lemah per merek | Sumber: varsitytutors (19). Bandingkan perilaku bayangan/SSR dengan test scene |
| **Three.js / WebGL** | Aliasing MSAA khas: tepi geometri mulus tetapi specular/shader aliasing tetap; bila EffectComposer tanpa MSAA target → jaggies kembali; FXAA melembutkan teks/detail; tone mapping ACES + output sRGB; shadow map acne; texture mip shimmer | Kuat untuk WebGL/Three.js-class bila kombinasi MSAA+ACES+shadow khas; lemah sendirian | `antialias:true` hanya berlaku di canvas utama; render target composer menonaktifkan MSAA hardware kecuali `samples:4` (WebGL2) atau pass FXAA/SMAA/TAA (Sumber 12, 13). Jebakan: Babylon/PlayCanvas/raw WebGL mirip |
| **CapCut** | Template/sticker/filter khas CapCut, auto-caption preset, speed-ramp curve preset, end-card/watermark CapCut (bila tidak dihapus), transisi bawaan yang identik frame-perfect dengan template publik | **Terbukti** bila watermark/end-card/template unik terlihat; lemah bila hanya "gaya TikTok" | Cocokkan template/sticker dengan library CapCut saat ini (berubah cepat). Watermark bisa dihapus dengan menghapus outro di timeline pada edit manual gratis, jadi ketiadaannya tidak menyingkirkan CapCut (Sumber 7b: capcut.com). Metadata CapCut: lihat A3 — jangan percaya klaim Lavf=CapCut |
| **Premiere Pro** | Warp Stabilizer jelly/wobble, Morph Cut artefak, Lumetri look, Essential Graphics template, caption track style Premiere | Lemah dari piksel; kuat dari handler MainConcept+XMP (A1/A2) | Premiere lebih sering lapisan edit/export daripada asal animasi. Selalu tanyakan: animasinya dibuat di mana sebelum masuk Premiere? |
| **Adobe Animate** | Shape tween morph (bentuk meleleh antar-keyframe, shape-hint artifacts), classic/motion tween symbol, vector flat Flash-style, garis brush khas | Kuat untuk shape-tween bila morph khas terlihat; lemah untuk tool (Moho/Spine/Toon Boom juga morph) | Shape tween memorf vektor tanpa symbol, dibantu shape hints (Sumber 14). Export video Animate umumnya via Media Encoder → bukti metadata Adobe, bukan "Animate" spesifik |
| **Moho** | Smart Warp faceting (mesh segitiga pada gambar), bone deformation pada vector layer, point animation correction, switch layer (mulut/mata berganti diskret) | Kuat untuk kelas bone+mesh 2D; lemah Moho vs Spine/Harmony | Moho membuat mesh tak terlihat untuk image layer; custom Smart Warp mesh tidak punya tepi melengkung sehingga faceting muncul bila segmen kurang (Sumber: forum Moho, 31). Bandingkan pola faceting dengan test rig |
| **Spine** | Weighted mesh deformation (tekstur meregang mengikuti bone, joint collapse bila weight buruk), attachment swap, IK constraint, deform keys | Kuat untuk skeletal mesh 2D; lemah Spine spesifik | Weight harus berjumlah 100%; weight tak kontinu antar-vertex → deformasi jagged (Sumber: forum Spine, 30). Spine juga diekspor ke runtime game, jadi video bisa hasil capture runtime, bukan editor Spine |
| **Lottie (Bodymovin)** | Vector shape layer sangat bersih, trim-path stroke animation, mask/matte sederhana, tidak ada 3D layer/camera/light/efek kompleks, teks jadi glyph-shape | Kuat untuk Lottie-class bila batasan fiturnya terlihat; lemah karena AE murni bisa meniru persis | Lottie adalah JSON hasil export AE via Bodymovin; fitur tak didukung: 3D, sebagian blend mode/efek/expression (Sumber: skilldb Lottie, 29). Bila file JSON/dotLottie tersedia (bukan video), itu **terbukti** — cek `v, fr, ip/op, layers`. Dari video saja jangan klaim Lottie |

### 3D. Font identification

| Bukti | Kandidat | Keyakinan | Verifikasi |
|---|---|---|---|
| Glyph khas cocok persis: `a` single/double-storey, `g`, kaki `R`, ekor `Q`, `&`, angka, tanda baca | Typeface spesifik (bukan tool) | **Kuat** untuk font bila ≥3 glyph pembeda cocok pada ukuran/weight yang sama; lemah bila hanya font sans generik | Ambil frame paling tajam, crop 3–6 karakter, jalankan **dua** matcher independen (WhatTheFont + Matcherator/WhatFontIs), lalu overlay manual glyph kandidat di atas sampel. WhatTheFont hanya mencari katalog MyFonts sehingga font Google/freeware bisa tidak ditemukan dan diganti look-alike berbayar (Sumber 23). Sumber metode: schoolofmotion (Sumber font 1 di daftar), imagesearchtechniques, font.io |
| Font default yang mencurigakan: mis. font bawaan template CapCut, Inter/Roboto (web/Remotion), Adobe Fonts default AE | Tool yang membundel/default ke font itu | **Lemah** | Font yang sama tersedia di mana-mana. Hanya naik bila digabung template/caption preset yang sama persis |
| Raster teks: hinting Chromium vs raster AE vs raster CapCut mobile | Kelas renderer teks | Lemah–kuat | Zoom 400–800% tepi huruf, bandingkan dengan test-render teks sama di tiap kandidat pada ukuran piksel sama, sebelum kompresi platform (kompresi menghancurkan bukti ini) |

### 3E. Audio fingerprint: TTS & musik library

| # | Bukti | Kandidat | Keyakinan | Verifikasi |
|---|---|---|---|---|
| E1 | Cutoff spektral tajam + sample rate asal tersisa: Piper umumnya 22050 Hz (sebagian 16000), Kokoro-82M 24 kHz, banyak TTS neural shelf ~16–20 kHz; silence antar-frasa nyaris digital-zero (<−75 dBFS), tanpa room tone | Keluarga TTS (Piper/Kokoro/ElevenLabs/dll.) | **Lemah–kuat** untuk "TTS", lemah untuk engine spesifik dari cutoff saja | Spektrogram + ukur noise floor jeda. Piper: 486/536 model katalog 22050 Hz, phonemizer espeak (Sumber TTS 2). Kokoro int8 punya artefak garis 4,8 kHz & 9,6 kHz (sampleRate/5) pada build tertentu (Sumber TTS 3) — spesifik tetapi hanya build int8 itu. Klaim shelf ElevenLabs dari situs detektor SEO (Sumber TTS 4) = lemah, wajib uji sendiri |
| E2 | F0 median, timbre, prosodi cocok voice tertentu (mis. Kokoro `am_michael` F0 median ~119 Hz pada sampel uji; voice lain 115–214 Hz) | Voice spesifik | **Kuat** bila digabung E3 | Ukur F0/centroid/voiced-ratio dengan librosa pada frasa yang sama. Sumber: codesota voice fingerprints (TTS 1). F0 saja tidak cukup — banyak voice berimpit |
| E3 | Re-sintesis teks persis yang sama dengan engine/voice kandidat menghasilkan waveform/prosodi nyaris identik (korelasi tinggi setelah align, jeda & penekanan sama) | Engine+voice+parameter tersebut | **Terbukti–kuat** untuk aset suara (parameter seperti speed/stability bisa menggeser hasil) | Sintesis ulang lokal/API, bandingkan DTW/koreksi silang, durasi per kata, dan artefak fonem khas (mis. salah baca kata tertentu yang khas espeak-ng pada Piper). Ini verifikasi terkuat untuk TTS |
| E4 | Fingerprint musik match katalog (Shazam/AudD/Content ID): hash pasangan peak konstelasi (f_anchor, f_target, Δt) cocok dengan offset waktu konsisten | Track + library/label pemilik katalog itu (mis. Epidemic/Artlist/Universal bila katalognya yang match) | **Terbukti** untuk identitas track; **kuat** untuk library hanya bila track eksklusif di library itu | Metode Wang 2003: spektrogram → peak lokal → pasangan anchor-target → hash → voting offset (Sumber: Wang PDF, dsp.gundy, ankit-rana). Catat: track yang sama sering ada di banyak library/streaming, jadi match Shazam membuktikan lagu, bukan tempat kreator mengunduhnya. Tempo/key/mix berbeda menggagalkan match |
| E5 | Musik "gaya library" generik, loop pendek, watermark audio demo library (voice tag) | Stock music | Lemah; **terbukti** bila ada audio watermark library yang terdengar | Dengarkan intro/outro/loop point; cari fingerprint E4 sebelum menyimpulkan |
| E6 | Loudness terintegrasi, true-peak, sample rate 48 kHz, AAC bitrate khas platform | Tahap export/platform | Lemah | Ukur LUFS; platform menormalisasi ulang sehingga nilai akhir lebih mencerminkan platform daripada tool asal |

### 3F. Easing / spring per engine — ukur, jangan menebak rasa

Metode yang benar: ekstrak frame pada fps asli → tracking posisi/skala/opacity elemen (OpenCV/manual) → normalisasi progress 0→1 → fit model cubic-bezier dan spring → bandingkan RMSE. Fit yang selisih RMSE-nya <~0,005 tidak dapat dibedakan pada resolusi itu; overshoot >~2% mengindikasikan spring (atau bezier y>1). Sumber: aitasks (Sumber easing 1), agskills curve-fitting (easing 2).

| Ciri terukur | Kandidat | Keyakinan | Verifikasi / jebakan |
|---|---|---|---|
| Kurva simetris, kecepatan 0 di kedua keyframe, influence ~33,33% dua sisi | AE Easy Ease (F9) default | **Kuat** bila fit cocok di banyak keyframe; lemah dari satu gerakan | Easy Ease = speed 0 + influence 33,33% kedua sisi (Sumber: flexile). Animator berpengalaman mengubahnya ke 80–90% sisi deselerasi, jadi kurva asimetris tidak menyingkirkan AE |
| Overshoot berosilasi meluruh (ringing) mengikuti fisika massa-pegas, durasi muncul dari parameter, bukan durasi tetap | Spring: Remotion `spring()`, Motion/Framer, SwiftUI, GSAP elastic | **Kuat** untuk keluarga spring; lemah untuk merek | Remotion spring default `mass=1, damping=10, stiffness=100` menghasilkan bounce jelas; `damping=200` ≈ tanpa overshoot (Sumber: remotion.dev easing). Fit damping/stiffness, lalu cek apakah nilai fit dekat preset umum (200/0,6/100 smooth; 24/0,8/120 snappy; 12/1/100 bouncy) — kedekatan preset menaikkan keyakinan, bukan membuktikan |
| Cubic-bezier murni dengan kontrol CSS khas (0,16,1,0,3,1) dsb., tanpa ringing | CSS/Remotion `Easing.bezier`, web animation, CapCut curve | Lemah | Bezier yang sama tersedia di semua engine modern. `Easing.bezier` Remotion setara CSS `transition-timing-function` (Sumber: remotion.dev) |
| Gerak linear konstan lalu berhenti mendadak; atau hold/stepped | Keyframe linear/hold AE/Premiere, Spine stepped, Animate classic tween tanpa ease | Lemah | Sering tanda pemula/template, bukan tool |
| Curve preset speed-ramp (montase melambat-mempercepat mengikuti beat) | CapCut/Premiere speed curve | Lemah–kuat bila bentuk kurva + template cocok | Ekstrak kecepatan dari tracking, bandingkan bentuk preset |
| Interpolasi bone dengan curve bezier per-key (stepped/linear/bezier) + IK | Spine/Moho | Lemah dari kurva saja | Gabung dengan artefak mesh 3C |

**Peringatan:** satu kurva yang sama dapat dihasilkan AE, Remotion, CSS, Blender Graph Editor, dan CapCut. Easing hanya boleh menjadi bukti pendukung, tidak pernah bukti tunggal penentu tool.

### 3G. Watermark & struktur subtitle

| Bukti | Kandidat | Keyakinan | Verifikasi |
|---|---|---|---|
| Watermark visual/end-card/logo tool di piksel (CapCut outro, Filmora, VEED, Alight Motion, trial) | Tool tersebut (tier gratis/trial/template) | **Terbukti** untuk keterlibatan tool itu di tahap akhir | Screenshot frame watermark; cek apakah itu template outro yang bisa dihapus vs watermark paksa. Ketiadaan watermark tidak menyingkirkan tool (bisa berbayar/dihapus) |
| SynthID / invisible watermark terdeteksi | Pipeline AI yang menerapkan SynthID (Google/OpenAI/ElevenLabs dkk.) | **Kuat–terbukti** hanya lewat detektor resmi pemiliknya; tidak bisa diverifikasi mandiri | Watermark tak kasatmata bertahan crop/re-encode lebih baik dari C2PA, tetapi detektornya proprietari (Sumber 21, 22). Jangan klaim ada/tidak ada SynthID dari inspeksi visual |
| C2PA manifest (lihat A7) | Signer | Terbukti sebatas pernyataan signer | `c2patool` |
| Track subtitle embedded `mov_text` (tx3g) di MP4, atau ASS/SRT di MKV | Muxing FFmpeg/editor yang mengekspor caption track; ASS `[V4+ Styles]`+`Dialogue:` dengan override `{\pos…}` = fansub/ASS workflow | **Terbukti** untuk format track; lemah untuk tool authoring | `ffprobe -select_streams s`; ekstrak dan baca style/cue. MP4 membawa 3GPP timed text (`mov_text`); MKV fleksibel SRT/ASS/VTT/PGS (Sumber subtitle 2) |
| Burned-in caption kata-per-kata dengan highlight karaoke, kapsul/background, font tebal stroke | CapCut auto-captions, Remotion captions, Premiere, OpusClip/clipper AI, Whisper+ASS burn | Lemah; kuat bila preset gaya+font+animasi kata cocok persis template | Ukur timing per kata terhadap audio (word timestamps), pola line-break, CPS, posisi aman UI. CapCut menyimpan caption di `draft_content.json` dengan timerange mikrodetik — hanya relevan bila draft tersedia, bukan dari video jadi (Sumber subtitle 3) |
| Cue SRT/VTT sidecar: penomoran, koma vs titik milidetik, line-break | Tool ekspor subtitle | Lemah | SRT memakai koma `00:00:01,000`, VTT titik + header `WEBVTT` (Sumber subtitle 2). Format membuktikan format, bukan pembuatnya |
| Kesalahan ASR khas (nama/angka salah dengar) pada caption | Auto-caption ASR (CapCut/Whisper/platform) | Lemah–kuat untuk "auto", lemah untuk engine | Bandingkan transkrip dengan audio; uji Whisper model berbeda pada audio yang sama dan cocokkan pola kesalahan |

## 4. Cara verifikasi silang yang menaikkan keyakinan (wajib sebelum klaim "kuat")

1. **Test-render pembanding**: buat klip uji 2–3 detik (teks, gradasi, gerakan) di kandidat tool dengan setting default, ekspor, lalu bandingkan: handler, brand, SEI/opsi encoder, GOP, color tags (`bt709`, range tv/full), audio sample rate/bitrate, raster teks. Kecocokan multi-field jauh lebih kuat daripada satu tag.
2. **Dua alat baca metadata**: ffprobe + ExifTool + MediaInfo harus konsisten; perbedaan antar-alat sering menandakan box yang tidak standar (mis. XMP uuid, JUMBF).
3. **Pisahkan generasi file**: apakah ini file asli, unduhan platform, atau screen-record? Unduhan platform = metadata platform. Nyatakan generasi file di laporan; tanpa itu atribusi tidak sah.
4. **Singkirkan pesaing utama secara eksplisit**: untuk tiap kandidat, tulis bukti apa yang *seharusnya* ada bila kandidat benar tetapi tidak ditemukan (mis. klaim Premiere tanpa handler MainConcept/XMP pada file asli = lemah).
5. **Reproduksibilitas**: sertakan perintah persis + output mentah (probe.json) agar pemeriksa lain mendapat hasil sama.
6. **Audio**: fingerprint (E4) dan/atau re-sintesis (E3), bukan kesan "suaranya seperti ElevenLabs".
7. **Gerak**: angka fit kurva + RMSE (3F), bukan "easing-nya terasa Remotion".

## 5. Jebakan & batas yang harus dinyatakan dalam laporan

- **Platform menghancurkan bukti**: transcode YouTube/TikTok/IG mengganti container, encoder, GOP, loudness, dan sering frame rate; metadata asal hilang. Dari unduhan platform, kesimpulan tool maksimum umumnya **kuat** dan sering hanya **lemah**.
- **Metadata bisa dipalsukan/di-strip**: tag eksplisit adalah pernyataan file, bukan kebenaran mutlak; C2PA menaikkan kepercayaan lewat tanda tangan, tetapi tetap membuktikan pernyataan signer.
- **Blog SEO metadata** (beberapa sumber CapCut/Lavf di riset ini) mengklaim sidik jari tanpa sampel yang dapat diaudit. Dokumen ini menandainya lemah; jangan mengutipnya sebagai fakta.
- **Default berubah antar-versi**: preset encoder, font default, template, dan watermark policy CapCut/AE/Remotion berubah. Selalu sebut versi/tanggal pengamatan.
- **Satu video, banyak tool**: jawaban yang benar sering berbentuk rantai (authoring → render → edit → platform), bukan satu nama.
- **Font/musik/easing populer tidak khas**: Inter, Montserrat, lagu library yang sama, dan bezier (0,16,1,0,3,1) dipakai semua orang.

## 6. Format laporan atribusi yang disarankan

```
Generasi file: [asli / unduhan platform X / screen-record], sha256: …
Lapisan muxer/encoder: … (bukti A#, keyakinan)
Lapisan authoring/render: … (bukti B/C/F#, keyakinan)
Aset font/voice/musik/subtitle: … (bukti D/E/G#, keyakinan)
Kandidat yang disingkirkan + alasannya: …
Yang tidak dapat disimpulkan: …
Perintah verifikasi: …
```

## Sumber (URL persis dari hasil browser.search, 2026-12-20)

Metadata / ffprobe / encoder:
1. https://lpgit.hashnode.dev/too-on-eight-tiny-desk-ai-clips-lavf58-76-100-lavf60-16-100-lavf62-3-100-or-lavf62-12-100-never-the-avc1-compressor-name
2. https://neko-note.org/en/ffmpeg-strip-metadata-en/
3. https://helpx.adobe.com/bg/after-effects/using/xmp-metadata.html
4. https://metadata.video/video-forensics
5. https://www.remotion.dev/docs/renderer/render-media — juga https://www.remotion.dev/docs/cli/render dan https://www.remotion.dev/docs/easing
6. https://projects.blender.org/archive/blender-archive/commits/commit/6374d390d366e582465dc7cfb62e0443b060cc6e/source/blender/blenkernel/intern/writeffmpeg.c
7. https://uploadcorrect.com/guides/what-metadata-does-capcut-add/ (blog SEO — lemah) ; watermark policy: https://www.capcut.com/resource/export-without-a-watermark-free-editors-vs-paid-triggers
8. https://metaremove.com/en/blog/remove-capcut-metadata-from-export (mengakui belum ada capture sampel CapCut asli) ; https://metadatacleaner.app/blog/capcut-ai-metadata/
9. https://pre-release.exiv2.org/tags-xmp-xmp.html (CreatorTool)
10. https://ailabelstrip.com/remove-exif-data (CreatorTool vs History/softwareAgent)
24. https://media-analyzer.pro/blog/posts/2024-11-19-decoding-media-metadata (SEI x264 UUID)
25. https://patchwork.ffmpeg.org/project/ffmpeg/patch/20190911221830.61819-2-andreas.rheinhardt@gmail.com/
26. https://forum.doom9.org/showthread.php?p=1543252
27. https://renderio.dev/blogs/remove-ai-metadata-from-video (blog — prinsip re-encode saja)
28. https://cleanmymetadata.com/guides/how-to-remove-metadata-from-video
32. https://community.adobe.com/bug-reports-728/h-264-avc-mp4-cbr-audio-and-video-header-streams-declared-in-the-wrong-order-1330695 (handler Mainconcept Premiere) ; https://helpx.adobe.com/ro/premiere-pro/using/export-settings-reference-premiere-pro.html

Frame / render artefak:
11. https://d3motion.pro/blog/record-threejs-webgl-canvas-to-4k-60fps-video
12. https://www.cosmiclearn.com/threejs/anti-aliasing-passes.php
13. https://the-demos.com/generative-art/anti-alias/
14. https://darkskiesfilm.com/how-to-create-flash-animation-in-adobe-flash/ (Animate tween) ; https://github.com/soof-golan/anicraft
15. https://skillmd.com/skills/damionrashford/ffmpeg-ivtc
16. https://laptopjudge.com/what-is-frame-rate-conversion-and-pull-down/
17. https://dev.to/zao/rframerate-vs-avgframerate-the-two-ffprobe-numbers-behind-stutter-drift-and-wrong-frame-ihg
18. https://aitoolsguidebook.com/en/articles/ai-video-incorrect-frame-rate-output/
19. https://www.varsitytutors.com/learner/subjects/blender/lessons/troubleshoot-common-render-artifacts-fireflies-shadow-acne-intro
20. https://irendering.net/how-to-fix-grainy-renders-in-blender/
29. https://skilldb.dev/skills/file-formats-skills/lottie
30. https://en.esotericsoftware.com/forum/d/30881-网格的权重全部错误了 (Spine weights)
31. https://lostmarble.net/forum/viewtopic.php?t=33394 (Moho Smart Warp)

Watermark / provenance:
21. https://www.aiwatermarkremoval.com/c2pa-content-credentials
22. https://nhimg.org/synthid-vs-c2pa

Font:
- https://schoolofmotion.com/blog/how-to-identify-a-font-best-free-tools-2026
- https://imagesearchtechniques.co.uk/identify-a-font-from-an-image/
- https://font.io/blog/identify-a-font

Audio:
- TTS1 https://www.codesota.com/speech/voice-fingerprints (Kokoro F0/spektrogram)
- TTS2 https://gitea.fox3000foxy.com/fox3000foxy/fox3000foxy.github.io/raw/commit/36b673bb6a1710c5e7548fc345d3d570b3a4a4b8/public/articles/en/piperhub-catalogue-voix-tts.md (Piper 22050 Hz)
- TTS3 https://dev.to/jacob_gong/offline-text-to-speech-on-android-kokoro-vs-pocket-a-48-khz-whine-and-gapless-audio-5da4 (artefak Kokoro int8 4,8/9,6 kHz)
- TTS4 https://www.aiorhuman.org/guides/audio (situs detektor — lemah)
- Musik: http://labrosa.ee.columbia.edu/~dpwe/papers/Wang03-shazam.pdf ; https://dsp.gundy.dev/audio-coding/fingerprinting/ ; https://ankit-rana.com/logs/04-shazam-music-recognition/

Easing:
- Easing1 https://www.aitasks.io/docs/workflows/screen-recordings/animation/ (fit RMSE, overshoot>2% = spring)
- Easing2 https://www.agskills.dev/mblode/agent-skills/ui-animation?file=references%2Fcurve-fitting.md
- AE Easy Ease: https://flexile.io/blog/how-to-ease-keyframes ; https://www.agskills.dev/iart-ai/motion-design-skills/animation-principles?file=references%2Feasing-graph-editor.md
- Remotion: https://www.remotion.dev/docs/easing

Subtitle:
- Subtitle1 https://www.capcut.com/resource/can-captions-resync-automatically-after-cuts-tool-guide
- Subtitle2 https://auto-caption.app/blog/subtitle-formats (SRT/VTT/ASS/mov_text)
- Subtitle3 https://localsrt.com/guides/capcut-extract-srt-without-pro-guide (draft_content.json mikrodetik)
