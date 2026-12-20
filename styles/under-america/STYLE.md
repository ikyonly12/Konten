# STYLE — Under America (v2)

Short 3D untuk penonton Amerika Serikat (YouTube Shorts + Facebook Pro),
bahasa Inggris US. Seri tentang sistem tersembunyi di bawah rumah dan jalan
Amerika, diceritakan mengikuti satu benda kecil (tetes air, dsb).

Standar ini adalah **v2** (2026-12-20), hasil audit episode 1 + referensi
visual pilihan user + **48 temuan terukur** riset 2026-12-20 (Visual, Kamera,
Animasi, Infografis, Subtitle, Audio, Narasi, Fakta, Encode/Platform,
Pipeline). Alasan, angka audit, dan daftar 48 temuan bernomor: `UPGRADE-V2.md`
di folder ini; di bawah ringkasan yang berlaku sehari-hari.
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
  **Safe-box teks x80–900, y300–1240** (gabungan Shorts+Reels; hook
  y300–450, caption y1000–1240, rel kanan x920–1020 dihindari): tanah boleh
  mengisi bawah frame, tulisan tidak. Label plate 70–80% opak, kontras
  ≥4,5:1, leader-line, anti-tabrakan otomatis; maks 2 label + 1 angka hero.
- **Kamera menjelaskan:** tiap gerakan kamera satu maksud naratif (mendekat
  = lihat ini, mengikuti aliran = ke sini perginya, menarik mundur = gambaran
  besarnya). Dolly fisik melengkung (drift 5–10%), bukan zoom digital; lensa
  50–85mm ekuivalen subjek, 24–35mm reveal; tiga bidang kedalaman selalu
  (foreground terpotong/subjek/latar berkabut); fake DOF/rack-focus, bukan
  BokehPass; occlusion wipe 4–8 frame + scale dive untuk transisi. Kamera
  tidak diam >2 dtk tanpa gerakan subjek jelas; perubahan visual terasa
  tiap 1,5–2,5 dtk.
- Cahaya per fase cerita: indah di permukaan, mencekam di bawah tanah, fajar
  payoff. Rig key+rim+fill, shadow map 1024 frustum ketat, contact shadow
  palsu, FogExp2 tipis + kerucut cahaya aditif (bukan volumetrik raymarch).
  Post hemat SwiftShader: bloom selektif threshold HDR 540×960 (strength
  0,35–0,7, threshold 0,9–1,0) + grade satu pass gabungan (split-tone,
  vignette, dither) + OutputPass terakhir; tone mapping Neutral/AgX diuji
  lawan ACES (kunci satu per seri); total pass ≤3. Material/tekstur
  prosedural baked 512 (tanah/rumput/aspal/beton/siding/shingle/bata/air),
  partikel hujan/aliran instanced. Bentuk sederhana (awan/burung/pohon)
  distilisasi rapi dan konsisten — memanjakan mata, bukan goresan asal.
  Near-black (luma<16) median ≤5% frame / ≤10% bottom-40%; piksel sangat
  jenuh median ≤25% (pastel + satu aksen).
- **Manusia terbaca atau dihilangkan:** manusia hanya bila pose/aksinya
  terbaca <1 dtk dari still dan idle berlapis (napas 1–1,5%, kepala tilt
  1–2° lag, geser berat, siku lag 2–3 frame, kedip 3–4 frame seeded,
  tatapan memimpin 3–5 frame); bila tidak, fokus benda saja.
- **Gerak baku:** masuk ease-out 8–14 frame overshoot 1,06–1,10, keluar
  ease-in 6–10 frame, antisipasi 3–5 frame, follow-through lag 2–5 frame,
  stagger 2–4 frame; satu gerak hero per beat, non-hero redup 10–20%.
  Angka hero count-up tabular berhenti tepat kata kunci; rute draw-in
  mengikuti aliran; tipografi kinetik mask-reveal sinkron kata. Semua
  `f(frame)` murni, fase partikel periodik wrap untuk loop.
- **Subtitle kapsul kata kunci:** kapsul di band y1000–1240, chunk frasa
  3–6 kata di batas klausa (≤25 karakter/baris, CPS ≤20 target ≤17,
  ≥0,25 dtk/kata, baris 75–86 px, plate 70–80%, kontras ≥4,5:1,
  sentence-case), satu kata kunci ter-highlight per kapsul (kata yang sedang
  dijelaskan scene). Hook teks frame pertama 3–5 kata (maks 6), tidak
  mengulang subtitle; tidak ada dua blok teks besar bersamaan. SRT dari
  timing yang sama ikut diunggah; uji bisu di ponsel wajib bisa menceritakan
  ulang satu ide. Maks 2 keluarga font OFL self-host (Inter+Archivo).
- **Akhir bergerak + loop isi:** gerakan (hujan/aliran/aktor) berlanjut
  sampai frame terakhir, CTA diucapkan sambil kamera bergerak pulang; tidak
  ada end card statis (gate frame-diff 5 dtk terakhir mean ≥1,2). Frame
  akhir = frame pertama secara isi — fase semua aktor terkunci, teks
  crossfade terencana (gate first-vs-last diff ≤8).
- Suara (casting terkunci): Kokoro-82M lokal, voice `am_michael` (cowok,
  dokumenter) — satu voice narator tetap untuk seluruh seri Under America.
  Lisensi Apache 2.0 (kode + weights), aman komersial.
- **Audio berdinamika:** sintesis per baris/frasa (speed hook 1,05–1,12,
  reveal 0,95–1,0, jeda manual 0,12/0,25/0,45 dtk), rantai ponsel HPF
  80–100 Hz + de-ess 5–8 kHz + kompresor 3:1; musik/ambience/foley
  membentuk arc per fase, ducking offline (attack 100–150 ms, release
  300–500 ms, 4–6 dB, bed 14–18 dB di bawah suara, carve 1–3 kHz),
  SFX hemat bermakna (≤2/beat), room tone −55…−50 dBFS, **hening 0,2–0,4
  dtk sebelum kalimat memori**; master loudnorm 2-pass linear −14±1 LUFS,
  TP ≤−1 dBTP, LRA ≥4 LU target 5–8; tidak ada dead-air >0,7 dtk.
- **Verbatim payoff & CTA:** transkrip STT master wajib memuat kalimat
  payoff dan CTA kata-per-kata persis; salah dengar semantik = retake baris.
- CTA komentar yang jadi bahan bakar episode berikutnya (mis. sebut kotamu),
  dengan janji yang bisa ditepati template yang ada.
- **Fakta berkualifikasi di naskah** ("in most towns with separate pipes"),
  sumber dicantumkan di deskripsi/pin; fakta vs dramatisasi dipisahkan.
- **Encode master:** 1080×1920, 30fps CFR, H.264 High yuv420p BT.709
  eksplisit, GOP 15, B-frame 2, AAC-LC 48 kHz 192–256 kbps, faststart,
  bitrate ≥8 Mbps (target 10–14, uji 12 vs 16) anti-banding setelah
  kompresi platform. Satu master untuk Shorts+Reels. Cover = frame hook
  (terbaca di lebar 270 px), bukan poster terpisah.
- **Pipeline:** draw call <150 (InstancedMesh per jenis properti), pin versi
  lockfile, PRNG seeded, hash frame sama antar-shard (3 frame uji), benchmark
  90 frame sebelum mengunci look (bloom/grade/shadow/MSAA), aset/font
  ter-cache di repo tanpa unduh per shard, margin timeout shard ≥30%.
  Aset CC0/OFL saja dengan baris lisensi per file.

## Still contoh
`stills/beats-sheet.png.b64` — decode: `base64 -d beats-sheet.png.b64 > beats-sheet.png`
(still v1; ganti dengan still v2 pada episode v2 pertama.)

## Cara produksi episode baru
1. Riset fakta sistem bawah-tanah berikutnya; pisahkan fakta vs dramatisasi,
   tulis kualifikasi klaim umum sejak naskah.
2. Naskah Inggris pada **pace 150–170 wpm** (target isi 160–175): durasi uji
   default **32–45 dtk** (±85–120 kata); 55–65 dtk (±140–170 kata) hanya
   dengan justifikasi tertulis. Hook tunggal selesai ≤3 dtk (akibat terlihat
   dulu, teks ≤6 kata), open-loop di ±40%/±70% semua terbayar, payoff
   personal dini, satu kalimat memori (tandai hening 0,3 dtk sebelumnya),
   CTA yang bisa ditepati, kalimat akhir menjembatani loop sintaksis.
3. Scene baru di `src/scenes/`, daftarkan composition di `src/Root.tsx`
   (1080x1920, 30fps), deterministik fungsi murni frame. Komposisi permukaan
   55–65%, satu aksen/fokus, label safe-box x80–900/y300–1240, fase aktor terkunci untuk loop.
4. Audio Kokoro-82M lokal voice `am_michael`, arc dinamika per fase, master
   −14 LUFS / LRA ≥4, simpan `public/<episode>-master.m4a.b64`. Transkrip STT
   master; payoff+CTA wajib verbatim.
5. Scanner/gate `core/gates/` hijau sebelum render.
6. Render via Actions workflow `render.yml` shard paralel; verifikasi MP4
   final dengan `core/gates/gate_v2.py <mp4> --script ... --transcript ...
   --payoff ... --cta ... --srt captions.srt --text-boxes boxes.json
   --strict` (termasuk cek still label safe-box, lalu `--labels-ok`).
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
Naskah pada 150–170 wpm (target isi 160–175): ±85–120 kata untuk durasi uji
default 32–45 dtk, ±140–170 kata hanya untuk episode 55–65 dtk yang
terjustifikasi; tahap rumus di atas diskalakan proporsional. Fakta
terverifikasi berkualifikasi (≥2 sumber, 1 primer; angka hero + konteks
skala + tahun sumber) terpisah dari dramatisasi, satu sistem tersembunyi
per episode, tidak mengulang sistem episode lalu.

## Status: DIPARKIR (verdict user 2026-12-20)
User menilai v2 jelek, kaku, lambat, dan masih banyak masalah lain.
Gaya Under America disimpan dulu; jangan produksi episode baru atau revisi
tanpa perintah user. Temuan 48 item + gate v2 tetap jadi aset perpustakaan.
