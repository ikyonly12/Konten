# Konten — Perpustakaan Gaya Konten

Repo ini adalah kumpulan gaya (style) konten short 3D. LLM/agent mana pun yang
diberi repo ini bisa langsung lanjut produksi episode baru dengan gaya yang
sudah ada, tanpa konteks chat sebelumnya.

## Baca dulu, urut
1. `DIRECTOR.md` — hukum produksi yang berlaku untuk semua gaya.
2. `MY-STYLES.md` — daftar gaya yang tersedia dan statusnya.
3. `styles/<gaya>/STYLE.md` — bible gaya yang dipilih + cara produksi episode baru.
4. `core/` — fondasi bersama: render deterministik, scanner/gate, audio, subtitle.

## Struktur
- `styles/` satu folder per gaya: bible, komponen, still contoh, resep produksi.
- `episodes/` satu folder per video: naskah, konfigurasi, laporan gate, paket upload.
- `src/`, `public/`, `package.json` — kode produksi Remotion + Three.js yang
  benar-benar dirender workflow. Scene baru didaftarkan di `src/Root.tsx`.
- `.github/workflows/render.yml` — render cloud shard paralel (matrix s.d. 40 job).
- `LICENSES/` — atribusi aset dan suara.

## Render episode
GitHub → Actions → "Render episode (shard paralel)" → Run workflow →
pilih composition id + total frame + jumlah shard. Hasil MP4 final ada di
artifact `episode-final`. Render lokal hanya untuk still/preview skala kecil.

## Aturan keras
- Jangan mengubah gaya yang sudah ada saat membuat episode; gaya baru = folder baru.
- File biner besar disimpan sebagai `.b64` teks; workflow mendekodenya.
- Setiap episode baru wajib lolos scanner/gate di `core/gates/` sebelum render.
