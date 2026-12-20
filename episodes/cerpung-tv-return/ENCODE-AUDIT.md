# Audit encode + pipeline — master 9,44 Mbps vs target ≥16

Tanggal: 2026-12-21. Master diaudit:
`cerpung-tv-return-60s-master-1080x1920.mp4` (artifact run 40 shard).

## Temuan terukur (master lama)

- Format 9,44 Mbps total (video 9,23 + AAC 192k), 1080×1920, 30 fps CFR,
  1800 frame, 60,000 dtk, H.264 High@4.0, yuv420p, range tv.
- Warna tidak konsisten: primaries `bt709`, transfer `iec61966-2-1` (sRGB),
  matrix `unknown`. Bukan BT.709 penuh (1-1-1).
- Faststart SUDAH benar: box `moov` di offset 32, sebelum `mdat`.
- GOP keyframe tiap 1,5 dtk (45 frame), bukan 15 (setengah fps).
- Audio AAC-LC 48 kHz 192k — sehat.

## Diagnosis akar masalah

1. **CRF shard adalah target kualitas, bukan lantai bitrate.**
   Workflow lama: shard `--crf=13`, merge `-c:v copy`. Bitrate final murni
   warisan CRF shard. Konten cerpung (kartu 2D flat, gradasi halus) sangat
   kompresibel, jadi CRF13 "selesai" di 9,23 Mbps. Tidak ada mekanisme apa
   pun di pipeline lama yang bisa menjamin ≥16 Mbps.
2. **Menurunkan CRF saja tidak menyelesaikan.** Uji segmen 10 dtk (5–15 dtk)
   dari master, preset medium, terukur:
   | Encode segmen | Bitrate video |
   |---|---|
   | CRF13 | 8,44 Mbps |
   | CRF10 | 11,75 Mbps |
   | CRF8 | 14,42 Mbps |
   | ABR 17M 1-pass | 14,83 Mbps (undershoot 13%) |
   | ABR 17M 2-pass | 16,91 Mbps (undershoot 0,5%) |
   CRF8 pun masih di bawah 16 dan boros tak terprediksi antar-episode;
   1-pass ABR meleset jauh. Hanya 2-pass ABR yang menepati target.
3. **Frame JPEG sebelum encode.** `remotion.config.ts` memasang
   `setVideoImageFormat('jpeg')` (perf lokal SwiftShader) dan workflow tidak
   menimpanya: detail dibuang + matriks BT.601 JPEG masuk sebelum x264,
   ikut menjelaskan tag warna campur aduk di atas. Remotion menganjurkan
   PNG + `--color-space=bt709` untuk akurasi warna.
4. **Concat/mux bukan biang bitrate** (`-c:v copy` tidak mengubah bitrate),
   tapi merge copy juga berarti tidak ada tahap yang menegakkan GOP,
   tag warna, level, atau lantai bitrate — semua kebetulan warisan shard.

## Riset platform (Shorts/Reels)

- YouTube (rekomendasi upload resmi): MP4 moov di depan, H.264 High
  progressive, 2 B-frame, GOP tertutup setengah fps, CABAC, VBR tanpa batas
  bitrate; referensi 1080p30 SDR = 8 Mbps, BT.709 penuh, AAC-LC 48 kHz
  (384k stereo). Master 17,5 Mbps = headroom di atas referensi agar
  gradasi/partikel/teks kecil selamat dari re-encode platform — bukan
  karena platform memintanya.
- Meta Reels (spesifikasi API): MP4/MOV moov di depan, H.264/HEVC closed
  GOP 4:2:0, VBR maks 25 Mbps, AAC ≤48 kHz. Karena itu `maxrate 25M`
  dipasang sebagai plafon VBV agar master tetap di dalam spek Meta.
- Kesimpulan: satu master 1080×1920 H.264 ~17,5 Mbps BT.709 faststart
  melayani Shorts + Reels/FB Pro sekaligus; ≥16 adalah gate internal
  headroom, dan harus datang dari frame sumber (mezzanine), bukan filler.

## Perbaikan workflow (`.github/workflows/render.yml`)

- Shard = **mezzanine**: `--crf=10` (input `shard_crf`) `--x264-preset=slow`
  `--color-space=bt709 --image-format=png`. Kualitas sumber untuk encode
  final, bukan lagi penentu bitrate master.
- Merge = **encode final 2-pass ABR** (bukan `-c:v copy`): target video
  17,5 Mbps (input `video_bitrate_kbps`, kompensasi undershoot 2-pass
  ~0,5% + AAC 192k → total ~17,6), `-maxrate 25M -bufsize 35M`,
  GOP 15 tertutup (`-g 15 -keyint_min 15 scenecut=0`), `-bf 2`,
  High@4.1, yuv420p, tag `-color_primaries/-color_trc/-colorspace bt709
  -color_range tv`, AAC 192k 48 kHz, `+faststart`.
- **Gate encode di merge**: job gagal bila bitrate total <16 Mbps, tag
  warna bukan bt709/tv, pix_fmt bukan yuv420p, atau moov tidak sebelum
  mdat. Residual seperti 9,44 tidak bisa lagi lolos diam-diam.

## Bukti re-encode master yang ada

Perintah merge yang sama diterapkan ke master lama (audio `-c:a copy`
lokal agar tanpa generasi AAC tambahan; workflow meng-encode dari m4a
sumber). Satu tambahan lokal: master lama transfer-nya sRGB, dan ffmpeg
mempertahankan transfer input meski `-color_trc bt709` dipasang (terbukti
di percobaan pertama: total 17,65 Mbps tapi transfer tetap
`iec61966-2-1`). Karena itu bukti lokal memakai konversi warna nyata
`colorspace=...:trc=bt709:itrc=iec61966-2-1:...`, bukan retag. Di
workflow, shard baru sudah BT.709 penuh dari Remotion sehingga filter
ini tidak diperlukan — dan gate merge akan menggagalkan job bila tidak.
Hasil: `cerpung-tv-return-60s-master-1080x1920-17mbps.mp4`, 1080×1920
30 fps 60,000 dtk, video 17,43 Mbps, total 17,63 Mbps (132,2 MB),
primaries/transfer/matrix `bt709`, range tv, yuv420p, moov sebelum mdat
(faststart), GOP 15. Gate workflow lolos pada file ini.

Kejujuran bukti: re-encode file 9,44 Mbps ke 17,5 Mbps **tidak menambah
detail** — plafon kualitasnya tetap encode CRF13 + frame JPEG lama
(tanpa upscale resolusi, tanpa filler; bit ekstra menekan error
kuantisasi terhadap frame ter-decode). Bukti ini membuktikan tahap merge
menepati lantai/tag/faststart. Master yang benar-benar lebih baik butuh
**re-render workflow** (mezzanine CRF10 PNG BT.709 → 2-pass 17,5) —
itulah jalur produksi berikutnya, bukan file re-encode ini.
