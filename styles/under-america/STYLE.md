# STYLE — Under America

Short 3D untuk penonton Amerika Serikat (YouTube Shorts + Facebook Pro),
bahasa Inggris US. Seri tentang sistem tersembunyi di bawah rumah dan jalan
Amerika, diceritakan mengikuti satu benda kecil (tetes air, dsb).

## Bible gaya
- Dunia: diorama cutaway 3D sungguhan (Three.js) — permukaan suburb AS di atas,
  tanah terbelah berstrata di bawah, infrastruktur berlabel jelas terbaca.
- Kamera: satu perjalanan kontinu mengikuti subjek kecil; frame akhir kembali
  ke frame awal (loop mulus).
- Cahaya per fase cerita: indah di permukaan, mencekam di bawah tanah, fajar
  payoff. Satu rig cahaya per shot, bayangan koheren.
- Material prosedural bertekstur (tanah/rumput/aspal/beton/siding/shingle/
  bata/air), partikel hujan/aliran, label pipa/sistem selalu terbaca.
- Subtitle Inggris burned-in, chunk 2-4 kata, plate kontras tinggi, zona aman;
  hook teks di frame pertama.
- Suara: Piper TTS lokal en_US-libritts_r-medium, speaker disesuaikan naskah;
  atribusi CC BY 4.0 di paket upload (lihat LICENSES/LibriTTS-R.md).
- CTA komentar yang jadi bahan bakar episode berikutnya (mis. sebut kotamu).

## Still contoh
`stills/beats-sheet.png.b64` — decode: `base64 -d beats-sheet.png.b64 > beats-sheet.png`

## Cara produksi episode baru
1. Riset fakta sistem bawah-tanah berikutnya; pisahkan fakta vs dramatisasi.
2. Naskah Inggris 120-160 kata, hook detik pertama, satu kalimat memori, CTA.
3. Scene baru di `src/scenes/`, daftarkan composition di `src/Root.tsx`
   (1080x1920, 30fps), deterministik fungsi murni frame.
4. Audio Piper lokal, master -14 LUFS, simpan `public/<episode>-master.m4a.b64`.
5. Scanner/gate `core/gates/` hijau sebelum render.
6. Render via Actions workflow `render.yml` shard paralel; verifikasi MP4 final.
7. Paket upload di `episodes/<episode>/` (judul, deskripsi, pin, sampul, hashtag).
