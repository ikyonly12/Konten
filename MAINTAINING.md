# MAINTAINING — Kebijakan ukuran repo

Repo ini adalah perpustakaan gaya konten. Ia tumbuh karena **gaya bertambah**,
bukan karena sampah produksi menumpuk.

## Yang permanen

- `styles/` — paket gaya adalah aset inti perpustakaan dan tidak pernah dibuang.
  Setiap gaya menyimpan bible, komponen, still contoh, dan cara produksi episode baru.
- `core/` — fondasi bersama: hukum deterministik, scanner/gate, audio, subtitle.
- Dokumen pintu masuk (`AGENTS.md`, `DIRECTOR.md`, `MY-STYLES.md`) dan `LICENSES/`.

## Yang ringan saja

- `episodes/` hanya menyimpan source ringan: kode scene, naskah, konfigurasi,
  laporan gate, paket upload. Target per episode: ratusan KB sampai beberapa MB.
- Audio master dan still contoh diawasi ukurannya; kompres sebelum commit.

## Yang tidak pernah masuk repo

- Hasil render (MP4 shard maupun final) — hidup sebagai artifact GitHub Actions
  yang kedaluwarsa otomatis.
- `node_modules/`, folder output, cache, log. `.gitignore` menahannya.

## Arsip episode lama

Begitu video terbit dan tidak akan dirender ulang, folder episodenya dipangkas
menjadi manifest saja (naskah, konfigurasi, tautan hasil), atau diarsipkan ke
GitHub Release lalu dihapus dari repo. Aset berat yang harus disimpan, misalnya
audio master lama, pindah ke Release — bukan menumpuk di riwayat git.

## Cek berkala

Setiap gaya baru masuk, cek ukuran repo. Kalau mulai berat, episode tertua
diarsipkan duluan.
