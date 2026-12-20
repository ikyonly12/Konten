# Tools Bedah Video di VM Ini — Inventaris + Install (2026-12-20)

Mesin: Ubuntu 24.04.5 LTS, CPU terbatas (1.5 core efektif), RAM ~6–8 GB, tanpa GPU.
Semua tool Python bedah tinggal di satu venv: `~/workspace/tools/upgrade-venv`
(python: `~/workspace/tools/upgrade-venv/bin/python`, pip di folder yang sama).
Pin versi dicatat di `~/workspace/tools/upgrade-venv-requirements.txt`.
Total ukuran venv setelah install: 1.1 GB (termasuk faster-whisper/onnxruntime lama).

Verifikasi: video sintetis 2 detik (scene merah 1 dtk → biru 1 dtk, nada sine 440 Hz,
320×568@30) dibuat dengan ffmpeg di `/tmp/bedah-test/`, lalu tiap tool diuji di atasnya.
Hasil uji dicantumkan di kolom "Uji kecil".

## Tabel utama

| Tool | Status | Versi | Lisensi | Kegunaan bedah | Uji kecil (hasil) |
|---|---|---|---|---|---|
| ffmpeg / ffprobe | sudah ada (sistem) | 8.1.2 | LGPL-2.1+ (build ini; cek `ffmpeg -L`) | Metadata stream, ekstrak frame/audio, filter analisis: `scdet`, `blackdetect`, `freezedetect`, `cropdetect`, `signalstats`, `silencedetect`, `volumedetect`, `astats`, `ebur128`, `loudnorm`, `showspectrumpic` | ffprobe JSON: h264 320×568@30 + aac, durasi 2.000 dtk ✓ |
| Python | sudah ada (sistem) | 3.12.3 | PSF | Runtime semua tool di bawah | — |
| faster-whisper | sudah ada (venv) | 1.2.1 | MIT | Transkrip + timestamp kata (word-level) untuk bedah script/hook/CTA; model `base.en` sudah ter-cache di `~/workspace/tools/whisper-models/` | Load model CPU int8 + transcribe wav uji: OK 5.6 dtk, 0 segmen (memang cuma nada) ✓ |
| pyloudnorm | sudah ada (venv) | 0.2.0 | MIT | Loudness terintegrasi LUFS (BS.1770), true-peak-ish check, bandingkan level VO vs musik | Sine uji: −21.83 LUFS ✓ |
| PyAV (`av`) | sudah ada (venv) | 15.1.0 | BSD-3 | Decode frame/audio presisi timestamp dari Python tanpa subprocess | (dependensi faster-whisper; import terverifikasi via whisper) |
| numpy / scipy / Pillow | sudah ada (venv) | 2.5.5 / 1.18.1 / 13.0.0 | BSD-3 / BSD-3 / MIT-CMU | Fondasi numerik: STFT manual, statistik frame, render teks untuk font-match | Dipakai di semua uji di bawah ✓ |
| **OpenCV headless** | **baru install** | 5.1.0.95 (cv2 5.1.0) | Apache-2.0 | Baca frame, optical flow (gerak kamera), template matching, deteksi tepi/wajah (Haar/DNN CPU), histogram, blur/sharpness (Laplacian), crop subtitle | 60 frame terbaca; mean BGR frame merah = [0,0,253] ✓ |
| **PySceneDetect** | **baru install** | 0.7.4 | BSD-3 | Deteksi cut/scene (ContentDetector, AdaptiveDetector, ThresholdDetector), daftar shot + timecode, ekstrak thumbnail per scene. CLI: `upgrade-venv/bin/scenedetect` | 2 scene terdeteksi tepat: 00:00–00:01, 00:01–00:02 ✓ |
| **librosa** | **baru install** | 1.0.1 | ISC | Bedah audio: onset, tempo/beat tracking, chroma (nada), MFCC, spectral centroid/rolloff, RMS per frame, piptrack — timing SFX/musik, struktur lagu | RMS mean 0.087; centroid 455 Hz (≈440 ✓); MFCC (13,88); chroma (12,88); 1 onset ✓ |
| **soundfile** | **baru install** | 0.14.0 | BSD-3 | Baca/tulis WAV/FLAC/OGG cepat (pasangan librosa/pyloudnorm) | Baca wav uji: 89.088 sampel @44.1 kHz ✓ |
| **colorthief** | **baru install** | 0.2.1 | BSD | Warna dominan + palet cepat (MMCQ) dari frame/thumbnail | Dominan frame merah: (252,4,4) ✓ |
| **scikit-learn** | **baru install** | 1.10.0 | BSD-3 | KMeans palet warna terkontrol (pilih k, bobot), clustering frame/shot, PCA; pasangan librosa | KMeans k=2 frame merah → center [253,0,0] ✓ |
| **ImageHash** | **baru install** | 5.0.3 | BSD-2 | Perceptual hash: deteksi frame/shot duplikat & loop, kemiripan thumbnail antar-video | `colorhash` merah vs biru: jarak 6 ✓ (catatan: `phash` buta untuk warna solid — jarak 0; pakai `colorhash` untuk warna, `phash` untuk struktur) |
| **RapidOCR (onnxruntime)** | **baru install** | 1.4.4 | Apache-2.0 | OCR teks terbakar di frame (subtitle/kapsyen/judul) lokal CPU, tanpa tesseract; model ONNX ikut paket, jalan di atas onnxruntime 1.32 yang sudah ada | Baca "UNDER AMERICA 123" conf 0.952, ~6.6 dtk cold-start ✓ |
| **fonttools** | **baru install** (venv; sistem punya 4.46.0) | 4.69.1 | MIT | Baca name table font (family/style), metrik glyph, subset; fondasi identifikasi font lokal | DejaVuSans-Bold.ttf → family "DejaVu Sans", style "Bold" ✓ |
| fontconfig (`fc-list`/`fc-match`) | sudah ada (sistem) | — | MIT/X11 | Inventaris font lokal: **1.875 font** terpasang (Noto, DejaVu, Liberation, dll.) | `fc-list \| wc -l` = 1875 ✓ |

## Catatan install (penting untuk reproduksi)

- `scenedetect` dan `rapidocr-onnxruntime` diinstall `--no-deps` setelah
  `opencv-python-headless`, karena keduanya mendeklarasikan dependensi `opencv-python`
  (versi GUI) yang akan menimpa/menggandakan `cv2` dan butuh libGL. Headless memenuhi
  kebutuhan `cv2` yang sama. Konsekuensi: `pip check` mengeluh
  "scenedetect requires opencv-python, which is not installed" (+ rapidocr) —
  **diharapkan dan tidak berbahaya**; kedua tool terbukti jalan di uji di atas.
- librosa 1.0.1 menarik numba 0.68.1 + llvmlite 0.50.0 (bagian terberat, tapi CPU-only
  dan tidak menurunkan numpy 2.5.5). Alternatif lebih ringan kalau suatu saat venv
  harus ramping: buang librosa, pakai `scipy.signal.stft` + soundfile (sudah ada) —
  kehilangan beat/chroma siap pakai, sisanya bisa dirakit manual.
- Tidak diinstall (sengaja): torch/easyocr (berat), tesseract/mediainfo/exiftool/sox/
  ImageMagick/yt-dlp (tidak ada di sistem; tidak dibutuhkan — ffprobe + RapidOCR +
  OpenCV menutup kebutuhan itu), apa pun yang butuh GPU.

## Identifikasi font lokal (tanpa layanan web)

Tidak ada tool "WhatFontIs lokal" yang ringan dan akurat. Pipeline yang terbukti
jalan di VM ini — **render-and-match**:

1. OCR crop teks dari frame (RapidOCR) untuk tahu teksnya, atau ketik manual.
2. Render teks yang sama dengan Pillow memakai font kandidat dari 1.875 font lokal
   (`fc-list`), pada ukuran yang dinormalisasi.
3. Skor kemiripan = mean absolute difference bitmap ternormalisasi (crop bbox →
   resize 256×64); skor terkecil = font paling mirip.
4. `fonttools` untuk konfirmasi nama family/style kandidat pemenang.

Uji bukti: target dirender dengan Liberation Sans Bold (dianggap tak dikenal),
kandidat DejaVu Sans Bold / Noto Sans Bold / Liberation Sans Bold →
skor 0.2024 / 0.1816 / **0.0000**, pemenang benar Liberation Sans Bold ✓.

Batasan jujur: hanya mengenali font yang ada di mesin (atau yang ditambahkan sebagai
kandidat); untuk font komersial di video referensi, hasilnya adalah "padanan lokal
terdekat", bukan identifikasi pasti. Menambah kandidat = taruh file .ttf/.otf di
folder font lalu ulangi langkah 2–3.

## Peta bedah cepat (pertanyaan → tool)

- Berapa cut, ritme editing, durasi shot? → PySceneDetect (+ `ffmpeg scdet` sebagai cek silang)
- Palet warna / grading per scene? → colorthief (cepat) atau sklearn KMeans (terkontrol) di frame tengah tiap scene
- Gerak kamera, shake, zoom? → OpenCV optical flow (`calcOpticalFlowFarneback`) antar-frame
- Frame beku / loop / shot duplikat? → ffmpeg `freezedetect` + ImageHash
- Teks/subtitle terbakar, gaya kapsyen? → RapidOCR per frame kunci + crop OpenCV
- Font apa? → render-and-match (di atas)
- Script, hook, timing kata? → faster-whisper word timestamps
- Musik: tempo, beat, drop, onset SFX? → librosa
- Loudness & dinamika audio? → pyloudnorm + ffmpeg `ebur128`/`astats`/`silencedetect`
- Metadata teknis (codec, bitrate, fps asli)? → ffprobe
