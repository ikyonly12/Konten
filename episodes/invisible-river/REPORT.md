# Laporan Produksi — The Invisible River Under Your Street (Under America Ep. 1)

Tanggal: 2026-12-20 · Portrait 1080×1920 · 30fps · 60,8 dtk · EN · YouTube Shorts + Facebook Reels

## Output
- Master: `~/workspace/your_files/invisible-river-1080x1920.mp4` (H.264 CRF18, yuv420p BT.709, AAC 192k)
- WhatsApp: `~/workspace/your_files/invisible-river-whatsapp-720x1280.mp4` (<16MB, faststart)
- Contact sheet + gate report + paket upload EN: folder ini (`upload/UPLOAD-PACKAGE-EN.md`,
  `upload/cover-1080x1920.jpg`, `upload/captions-en.srt`)

## Scene (Three.js sungguhan, deterministik fungsi murni frame)
`src/scenes/InvisibleRiver.tsx` — satu dunia diorama cutaway suburb AS: 4 rumah prosedural
(hero house dollhouse: toilet+sink terlihat), garasi, jalan+curb inlet bergrate, tanah terbelah
berstrata, sungai storm biru bercahaya + pipa sewer oranye berlabel, kamera travel mengikuti
satu tetes air (atap→gutter→downspout→driveway→inlet→pipa→muara creek), daun/minyak/pupuk
terbawa, treatment plant + clarifier berputar, creek dengan anak mancing/ikan melompat/bebek/
oil sheen menyebar, sweeper+anjing di akhir, frame akhir = frame awal (loop; pose kamera,
fase mobil, dan intensitas hujan dikunci periodik). Cahaya per fase look bible
(indah→mencekam underground→fajar payoff→kembali), material prosedural bertekstur canvas
(soil/grass/asphalt/concrete/siding/shingle/brick/water/flag), partikel hujan 650 titik,
aliran partikel di kedua pipa, asap cerobong, awan/burung. Subtitle EN burned-in 37 chunk
2–4 kata, plate kontras 8,2:1 worst-case, zona 68% tinggi frame; hook teks frame pertama.
Sculta tidak dipakai (grate/pipa prosedural cukup; menghindari beban lisensi GPL di jalur render).
Stack animasi eksternal tidak diperlukan: easing murni frame sendiri (hukum yang sama).

## Performa terukur (SwiftShader, tanpa GPU, kuota CPU ~1,5 core) — ukur 30 frame dulu
| Konfigurasi | 30 frame (termasuk startup ~28 dtk) |
|---|---|
| Bloom separuh resolusi + grade/grain + shadow 2048→1024 + Standard + AA, concurrency 3 | 202 dtk |
| Tanpa composer, Lambert, AA off, concurrency 3 | 127 dtk |
| Sama, concurrency 1 | 98 dtk |
| + shadow map off (contact shadow palsu) | 86 dtk |
| + rig 2 lampu (hemi+key), glow sprite aditif | **82 dtk (~1,8 dtk/frame marjinal)** |
| Scale 0,5 | 117 dtk (fill bukan bottleneck; draw call/screenshot yang dominan) |
| Concurrency 2 (konfigurasi final) | 94 dtk → dipilih concurrency 1 |

Keputusan jujur: instruksi awal menyebut bloom separuh resolusi + shadow 1024; keduanya
diukur lalu diganti padanan palsu yang lebih murah (glow sprite+emissive, contact shadow)
karena targetnya render total masuk akal. Grain grade juga dibuang (encode membengkak 5×).
Render penuh 1824 frame: lihat `render.log`.

## Gate
- Scanner pra-render blocking `scripts/scan_invisible.py`: PASS (determinisme, caption
  134/134 kata, chunk 2–4 kata, min 0,84 dtk, ≤13,7 char/dtk, kontras 8,2:1, loop kamera,
  audio −14,01 LUFS/TP −2,02/WER 0,030, still per beat near-black ≤0,082, sharpness ≥927).
  Laporan: `scanner-pre-render.txt`.
- Determinisme: still frame 1320 dua proses terpisah, sha256 identik.
- Gate final `scripts/gate.py final` + WER: lihat `gate-final.txt`.
- Contact sheet final dianalisis visual sendiri sebelum lapor (lihat `contact-sheet.jpg`).

## Residual jujur
- Gaya diorama stilisasi low-poly, bukan fotorealistik; awan/burung sederhana.
- Label SEWER sesekali tertutup plate caption saat kamera lewat (transien, STORM selalu terbaca).
- Audio master dari fondasi yang sudah ada (Piper, atribusi CC BY di paket upload);
  render memakai salinan m4a master yang sama agar worker ringan, master WAV tetap sumber.
- Belum diupload; disclosure media sintetis dicek saat upload (narasi TTS, visual stilisasi).
- Render ~50 menit di VM ini; episode berikutnya sebaiknya memakai ulang scene/komponen ini.
