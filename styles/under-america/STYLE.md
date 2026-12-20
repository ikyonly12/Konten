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
- Suara (casting terkunci): Kokoro-82M lokal, voice `am_michael` (cowok,
  dokumenter) — satu voice narator tetap untuk seluruh seri Under America.
  Lisensi Apache 2.0 (kode + weights), aman komersial.
- CTA komentar yang jadi bahan bakar episode berikutnya (mis. sebut kotamu).

## Still contoh
`stills/beats-sheet.png.b64` — decode: `base64 -d beats-sheet.png.b64 > beats-sheet.png`

## Cara produksi episode baru
1. Riset fakta sistem bawah-tanah berikutnya; pisahkan fakta vs dramatisasi.
2. Naskah Inggris 120-160 kata, hook detik pertama, satu kalimat memori, CTA.
3. Scene baru di `src/scenes/`, daftarkan composition di `src/Root.tsx`
   (1080x1920, 30fps), deterministik fungsi murni frame.
4. Audio Kokoro-82M lokal voice `am_michael`, master -14 LUFS, simpan `public/<episode>-master.m4a.b64`.
5. Scanner/gate `core/gates/` hijau sebelum render.
6. Render via Actions workflow `render.yml` shard paralel; verifikasi MP4 final.
7. Paket upload di `episodes/<episode>/` (judul, deskripsi, pin, sampul, hashtag).

## Struktur narasi (rumus seri)
1. **Hook (0-3 dtk):** klaim mengejutkan tentang hal di bawah kaki penonton
   ("There's a river running under your street right now"), benda kecil
   mulai bergerak di frame pertama.
2. **Ikuti satu benda:** kamera menempel pada satu subjek kecil (tetes air,
   koin, sinyal) sepanjang perjalanan; penonton tidak pernah kehilangan arah.
3. **Dua jalur / kontras:** tunjukkan sistem yang dikira penonton vs sistem
   sebenarnya (sewer diolah vs storm langsung ke creek). Label selalu terbaca.
4. **Eskalasi kotor:** apa yang ikut terbawa di perjalanan (oli, pupuk,
   sampah) — taruhan naik secara visual, bukan cuma kata.
5. **Payoff personal:** sistem tersembunyi itu menyentuh hidup penonton
   ("the front door of the creek your kids play in").
6. **Kalimat memori:** satu kalimat yang bisa diulang penonton
   ("Only rain down the drain, because that drain is already a river").
7. **CTA bahan bakar seri:** minta kota/kasus penonton untuk episode berikut.
8. **Loop:** frame akhir kembali ke frame awal.
Naskah 120-160 kata, fakta terverifikasi terpisah dari dramatisasi,
satu sistem tersembunyi per episode, tidak mengulang sistem episode lalu.
