# STYLE — Under America (v2)

Short 3D untuk penonton Amerika Serikat (YouTube Shorts + Facebook Pro),
bahasa Inggris US. Seri tentang sistem tersembunyi di bawah rumah dan jalan
Amerika, diceritakan mengikuti satu benda kecil (tetes air, dsb).

Standar ini adalah **v2** (2026-12-20), hasil audit episode 1 + referensi
visual pilihan user. Alasan dan angka audit: `UPGRADE-V2.md` di folder ini.
Gate penegak: `core/gates/gate_v2.py` — episode baru wajib PASS `--strict`
sebelum upload.

## Bible gaya v2
- Dunia: diorama cutaway 3D sungguhan (Three.js) — permukaan suburb AS di
  atas, tanah terbelah berstrata di bawah, infrastruktur berlabel jelas
  terbaca. **Permukaan di 55–65% tinggi frame**; strata di bawahnya tipis,
  terang, berdetail — tidak ada sepertiga frame kosong (gate luma
  bottom-40%: median ≥75, p25 ≥65).
- **Pastel bersih, satu aksen, satu fokus:** palet terang lembut; satu aksen
  warna per beat (mis. biru air) di atasnya; subjek kecil yang diikuti selalu
  yang paling kontras/bergerak. Aksen kedua hanya untuk kontras yang
  diceritakan (sewer vs storm), satu pasang tetap sepanjang episode.
- **Infografis hidup:** label/panah/angka menempel pada objek, ikut kamera,
  muncul beranimasi saat pertama disebut narasi, lalu tenang. Maksimal dua
  label besar aktif; label lama memudar penuh/mengecil, tidak ghost.
  **Safe-margin:** label utuh ≥48 px dari tepi, di luar zona UI platform,
  tidak pernah tertutup subtitle.
- **Kamera menjelaskan:** tiap gerakan kamera satu maksud naratif (mendekat
  = lihat ini, mengikuti aliran = ke sini perginya, menarik mundur = gambaran
  besarnya). Satu perjalanan kontinu mengikuti subjek kecil; kamera tidak
  diam >2 dtk tanpa gerakan subjek jelas; beat visual baru minimal tiap ~5 dtk.
- Cahaya per fase cerita: indah di permukaan, mencekam di bawah tanah, fajar
  payoff. Satu rig cahaya per shot, bayangan koheren. Material prosedural
  bertekstur (tanah/rumput/aspal/beton/siding/shingle/bata/air), partikel
  hujan/aliran. Bentuk sederhana (awan/burung/pohon) distilisasi rapi dan
  konsisten — memanjakan mata, bukan goresan asal.
- **Manusia terbaca atau dihilangkan:** manusia hanya bila pose/aksinya
  terbaca <1 dtk dari still dan beranimasi; bila tidak, fokus benda saja.
- **Subtitle kapsul kata kunci:** kapsul ringkas zona aman, chunk mengikuti
  frasa alami (tidak memotong tengah frasa), satu kata kunci ter-highlight
  per kapsul (kata yang sedang dijelaskan scene). Hook teks frame pertama
  3–5 kata, tidak mengulang subtitle; tidak ada dua blok teks besar bersamaan.
- **Akhir bergerak + loop isi:** gerakan (hujan/aliran/aktor) berlanjut
  sampai frame terakhir, CTA diucapkan sambil kamera bergerak pulang; tidak
  ada end card statis (gate frame-diff 5 dtk terakhir mean ≥1,2). Frame
  akhir = frame pertama secara isi — fase semua aktor terkunci, teks
  crossfade terencana (gate first-vs-last diff ≤8).
- Suara (casting terkunci): Kokoro-82M lokal, voice `am_michael` (cowok,
  dokumenter) — satu voice narator tetap untuk seluruh seri Under America.
  Lisensi Apache 2.0 (kode + weights), aman komersial.
- **Audio berdinamika:** musik/ambience/foley membentuk arc per fase,
  ducking terasa, **hening 0,3 dtk sebelum kalimat memori**; master
  −14±1 LUFS, TP ≤−1 dBTP, LRA ≥4 LU.
- **Verbatim payoff & CTA:** transkrip STT master wajib memuat kalimat
  payoff dan CTA kata-per-kata persis; salah dengar semantik = retake baris.
- CTA komentar yang jadi bahan bakar episode berikutnya (mis. sebut kotamu),
  dengan janji yang bisa ditepati template yang ada.
- **Fakta berkualifikasi di naskah** ("in most towns with separate pipes"),
  sumber dicantumkan di deskripsi/pin; fakta vs dramatisasi dipisahkan.
- **Encode master:** 1080×1920, 30fps, H.264+AAC, bitrate ≥8 Mbps
  (target 10–14) anti-banding setelah kompresi platform.

## Still contoh
`stills/beats-sheet.png.b64` — decode: `base64 -d beats-sheet.png.b64 > beats-sheet.png`
(still v1; ganti dengan still v2 pada episode v2 pertama.)

## Cara produksi episode baru
1. Riset fakta sistem bawah-tanah berikutnya; pisahkan fakta vs dramatisasi,
   tulis kualifikasi klaim umum sejak naskah.
2. Naskah Inggris ±140–170 kata pada **pace 150–170 wpm**: hook selesai
   ≤3 dtk, payoff personal sebelum 45 dtk, satu kalimat memori (tandai
   hening 0,3 dtk sebelumnya), CTA yang bisa ditepati.
3. Scene baru di `src/scenes/`, daftarkan composition di `src/Root.tsx`
   (1080x1920, 30fps), deterministik fungsi murni frame. Komposisi permukaan
   55–65%, satu aksen/fokus, label safe-margin, fase aktor terkunci untuk loop.
4. Audio Kokoro-82M lokal voice `am_michael`, arc dinamika per fase, master
   −14 LUFS / LRA ≥4, simpan `public/<episode>-master.m4a.b64`. Transkrip STT
   master; payoff+CTA wajib verbatim.
5. Scanner/gate `core/gates/` hijau sebelum render.
6. Render via Actions workflow `render.yml` shard paralel; verifikasi MP4
   final dengan `core/gates/gate_v2.py ... --strict` (termasuk cek still
   label safe-margin, lalu `--labels-ok`).
7. Paket upload di `episodes/<episode>/` (judul, deskripsi + sumber fakta,
   pin, sampul, hashtag).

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
   Didahului hening 0,3 dtk.
7. **CTA bahan bakar seri:** minta kota/kasus penonton untuk episode berikut,
   diucapkan sambil kamera bergerak pulang dan scene tetap hidup.
8. **Loop:** frame akhir kembali ke frame awal — isi frame, bukan cuma kamera.
Naskah ±140–170 kata pada 150–170 wpm, fakta terverifikasi berkualifikasi
terpisah dari dramatisasi, satu sistem tersembunyi per episode, tidak
mengulang sistem episode lalu.
