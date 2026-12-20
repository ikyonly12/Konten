# Cerpung untuk Storytelling 30–60 Detik — Riset Kesiapan

Tanggal: 2026-12-20 · Basis gaya: `styles/cerpung/STYLE.md` (repo Konten) ·
Pertanyaan: apakah gaya visual cerpung — karakter kartu 2D outline tebal +
rim light berwarna per karakter + glow + contact shadow, world 3D Three.js
malam dua suhu cahaya biru/oranye, partikel hidup, GI semu — siap dipakai
untuk **storytelling pendek 30–60 detik** (bukan game tebak)?

## Vonis ringkas

**Visual: siap. Sistem bercerita: belum ada di STYLE.md — harus dibangun
sebagai lapisan baru di atas DNA visual yang sama.**

STYLE.md saat ini adalah bible format *game* (hook pertanyaan → kandidat
bergiliran → tahan jawaban → reveal → punchline). Itu membuktikan look-nya
bekerja, tapi storytelling menuntut hal yang belum dispesifikasikan sama
sekali di sana: akting (pose/ekspresi/gesture/idle/lip-sync), grammar shot
dialog (OTS/reaction/insert, aturan 180°, eyeline), kontinuitas antar-shot,
casting multi-voice + timing jeda, sound design naratif, dan color script
emosi. Kabar baiknya: tidak satu pun dari itu bertabrakan dengan DNA cerpung.
Kartu 2D justru *menguntungkan* untuk cerita pendek: siluet terbaca di
ukuran ponsel, rim color = identitas karakter yang konsisten lintas shot,
dan ekspresi swap lebih murah + lebih terbaca daripada rig 3D penuh.
Syaratnya tiga:

1. **Karakter harus jadi sistem akting, bukan satu gambar.** Minimal:
   pose library, wajah berlapis (alis/mata/mulut terpisah), 6–9 bentuk
   mulut, idle breathing + blink. Tanpa ini karakter hanya bisa "hadir",
   tidak bisa "bermain".
2. **Jumlah karakter diturunkan.** Game referensi memakai 4 kandidat karena
   formatnya parade. Cerita 30–60 dtk hanya muat 1 keinginan, 1 halangan,
   1 perubahan — praktisnya 2 karakter utama (+ maks 1 pendukung), 1 lokasi,
   1 properti kunci.
3. **Shot direncanakan sebagai coverage dialog**, bukan parade close-up:
   wide penentu geografi → medium/OTS bergantian di satu sisi sumbu →
   reaction/insert untuk emosi dan informasi → CU hanya di turn/payoff.

Catatan kejujuran sumber: angka retention/struktur short-form di bawah
berasal dari panduan kreator dan studi komunitas, bukan data resmi platform
(YouTube tidak mempublikasikan target "stayed to watch" [S21]). Angka yang
berlabel **[usulan gate]** adalah parameter produksi yang kami tetapkan
sendiri dari prinsip sumbernya — bukan klaim sumber. Teknik film/animasi
(180°, viseme, squash, color script) adalah konvensi mapan dengan sumber
primer/sekunder yang lebih kokoh.

---

## 1. Struktur cerita pendek vertikal (hook, beat, payoff, loop)

### 1.1 Satu cerita = satu keinginan, satu halangan, satu perubahan

Untuk 60 detik: satu karakter, satu want, satu obstacle, satu change;
setup ±10 dtk, struggle ±40 dtk, ending ±10 dtk; 6 beat, 12–15 shot pada
4–5 dtk/shot; di bawah 90 kata terucap bila dialog hemat [S18]. Varian
tiga babak lain: setup 10 dtk / trouble 35 dtk / turn+payoff 15 dtk,
total ±150 kata [S17]. Dua sumber berbeda soal kata (90 vs 150) karena
yang satu dialog film hemat, yang lain narasi padat — untuk cerpung
(dialog + reaksi visual + hening) target di tengah: lihat tabel 1.3.
Story spine terkompresi yang bisa langsung jadi template naskah:
"Once, [karakter] wanted [sesuatu]. But [masalah]. So they [mencoba],
and [memburuk]. Until finally, [turn]. And that's why [payoff yang
menggemakan baris pertama]." [S17]. Setiap beat harus terhubung
*but/therefore*, bukan *and then* [S19]; kebetulan boleh memasukkan
karakter ke masalah, tidak boleh mengeluarkannya [S19].

Implikasi cerpung: **jangan** memindahkan struktur game (4 kandidat
bergiliran) ke cerita. Parade = tidak ada protagonist; tanpa protagonist
tidak ada want; tanpa want payoff terasa seperti reveal kuis, bukan akhir
cerita.

### 1.2 Hook cerita (bukan hook pertanyaan game)

- Keputusan swipe terjadi di detik-detik awal; metrik YouTube "stayed to
  watch" mengukur lolos dari detik pembuka, bukan penyelesaian [S21].
  Panduan struktur menaruh hook 0–2/0–3 dtk, setup 2–8 dtk, beat di
  tengah, payoff di 4–7 dtk terakhir, loop di detik terakhir [S2].
- Hook cerita yang cocok untuk kartu 2D: **gambar yang menimbulkan
  pertanyaan** (karakter memegang benda yang tidak seharusnya ia pegang;
  rim-nya padam padahal yang lain menyala; ia menatap sesuatu di luar
  frame) + satu baris dialog yang membuka loop, bukan menjelaskan dunia.
  Open loop dibuka di ±3 dtk pertama dan ditutup paling akhir; satu video
  satu payoff [S1].
- **Gate bisu 3 detik [usulan gate, dari S3]:** mute 3 dtk pertama; dari
  frame + teks saja orang asing harus bisa menyebut siapa/apa taruhannya
  dan merasakan satu pertanyaan. Gagal → tulis ulang frame 1. Ini sangat
  cocok untuk cerpung karena siluet + rim + teks judul memang DNA-nya.
- Teks hook di frame 1 (banyak penonton mute) dan visual paling mencolok
  adalah frame pertama, bukan ramp-in [S1]. Untuk cerita, teks hook =
  janji emosional ("She promised she'd never go back."), bukan judul bab.
- Mulai selambat mungkin: masuk di momen masalah muncul, latar diselipkan
  satu baris kemudian [S17]. Dilarang: establishing kosong >1,5 dtk,
  perkenalan nama tanpa konflik.

### 1.3 Anggaran waktu & kata per durasi

Peta beat (disintesis dari [S2][S17][S18], disesuaikan dialog):

| Bagian | 30 dtk | 45 dtk | 60 dtk | Isi |
|---|---|---|---|---|
| Hook (gambar+baris) | 0–2 | 0–3 | 0–3 | Open loop, want terlihat |
| Setup (siapa, mau apa) | 2–6 | 3–8 | 3–10 | Geografi + relasi, 1 wide |
| Beat 1: coba cara jelas → gagal | 6–13 | 8–18 | 10–25 | Eskalasi pertama |
| Re-hook tengah | ±13–15 | ±20–23 | ±28–32 | "But…" — taruhan naik / info baru |
| Beat 2: memburuk / pilihan sulit | 13–22 | 18–34 | 25–45 | Biaya kegagalan terlihat |
| Turn (keputusan, bukan kebetulan) | 22–25 | 34–39 | 45–52 | Karakter berubah cara |
| Payoff (visual, menggemakan hook) | 25–29 | 39–44 | 52–58 | Loop cerita tertutup |
| Loop line / frame gema | 29–30 | 44–45 | 58–60 | Kembali ke komposisi frame 1 |

- Di atas 30 dtk, sisipkan re-hook di tengah yang memperbarui janji
  ("but that's when…") [S2]; micro-payoff tiap ±5–8 dtk dan perubahan
  sensorik (cut/zoom/teks/suara) tiap ±2–3 dtk [S3]. Untuk cerita,
  "perubahan sensorik" = ganti shot size / reaction / insert / cahaya,
  bukan pattern interrupt acak yang merusak adegan.
- **Anggaran kata:** percakapan natural ±130–160 wpm; short-form cepat
  160–180 wpm [S14]; dialog film aktif median jauh lebih tinggi, tapi itu
  tanpa jeda reaksi [S14]. Cerita butuh jeda, jadi hitung dua lapis
  **[usulan gate]**: kata terucap maks 30 dtk→65, 45 dtk→95, 60 dtk→130;
  sisanya (≥25% durasi) adalah reaksi, insert, hening, dan gerak tanpa
  dialog. Bila naskah melebihi itu, yang dipotong adalah kata, bukan jeda.
- Payoff harus visual bila bisa, dan video berhenti 1–2 dtk setelah payoff
  mendarat [S2]; tahan gambar terakhir cukup lama untuk dibaca, tapi
  tetap bergerak (partikel/napas) — konsisten dengan gate cerpung
  "frame-diff akhir >2".

### 1.4 Loop untuk cerita

Tiga bentuk [S1][S2]: (a) **visual loop** — frame terakhir = komposisi
frame pertama; (b) **sentence loop** — baris terakhir diselesaikan baris
pertama; (c) **echo loop** (paling cocok untuk cerita) — komposisi sama,
satu hal berubah (rim kini menyala, benda kini di tangan yang benar,
karakter kini menatap kamera). Echo loop sekaligus membuktikan "change"
dan membuat replay terasa seperti kelanjutan. Gate **[usulan]**:
frame 0 dan frame terakhir berbagi posisi kamera ±5% dan posisi karakter
±5% lebar frame; perbedaan naratifnya tepat satu elemen yang bisa
disebut penonton.

---

## 2. Akting karakter kartu 2D di world 3D

### 2.1 Arsitektur karakter: kartu berlapis, bukan satu sprite

Dua pendekatan cut-out yang mapan: bagian kaku yang diputar/digeser di
sendi (paper-puppet, cocok untuk outline tebal cerpung) dan bagian
pengganti/swap (mulut, mata, tangan) yang ditukar per frame [S5].
Rekomendasi cerpung — hibrida hemat:

- **Badan**: 1 kartu per pose (swap utuh), pivot di kaki (bukan tengah
  sprite) supaya rotasi/billboard dan squash tidak menggeser kontak tanah;
  rotasi mengelilingi kaki juga yang membuat kartu 2D diterima di world
  3D tanpa turnaround [S8]. Billboard hanya sumbu-Y (tegak selalu), tidak
  menunduk mengikuti kamera, supaya tidak menembus latar [S9].
- **Kepala/wajah**: lapisan terpisah dari badan — alis (2), mata/pupil,
  kelopak, mulut — supaya ekspresi bisa berubah tanpa menggambar ulang
  pose, dan mata bisa memimpin gerakan kepala.
- **Tangan/properti**: swap terpisah (terbuka, menunjuk, memegang,
  menyerahkan) karena interaksi properti adalah mesin cerita pendek.
- **Varian sudut minimum [usulan gate]**: depan, 3/4 kiri, 3/4 kanan,
  belakang bahu (untuk OTS), profil untuk berjalan. Tanpa varian belakang
  bahu, OTS mustahil dan dialog hanya bisa parade CU frontal — persis
  keterbatasan format game saat ini. Kamera dibatasi di busur ±45° dari
  frontal per adegan supaya kartu tidak pernah terlihat setipis kertas
  **[usulan gate]**; lompatan sudut besar dilakukan lewat cut, bukan orbit.

Grounding: blob/contact shadow di bawah kaki yang mengecil saat karakter
terangkat adalah penanda kedalaman utama kartu 2D di 3D [S8]; pivot di
kaki + shadow yang menempel di tanah [S9]. Rim/glow tidak boleh
menggantikan shadow — glow tanpa kontak = karakter melayang.

### 2.2 Pose library (kosakata akting)

Pose library harus mewakili *niat akting*, bukan ekstrem teknis: netral/
idle, mendengarkan, positif, negatif, ragu, terkejut, berkonsentrasi,
tangan terbuka/menunjuk/menyajikan/memegang/menjangkau, duduk, membungkuk,
berbalik, masuk/keluar, pose properti [S5]. Setiap pose dicatat dengan
keadaan wajah, tangan/properti, varian sudut, dan transisi yang sah [S5].

Minimum viable per karakter utama **[usulan gate]** (12 pose badan):
`idle, listen, lean-in (penasaran), recoil (kaget/mundur), point,
present (menyajikan), hold-prop, reach, slump (kalah), determined
(maju/dada tegak), turn-away, walk-2frame`. Karakter pendukung cukup 6.
Uji siluet: pose harus terbaca hanya dari outline hitam; hindari tangen
antar anggota badan [S6]. Di vertikal, siluet vertikal (tangan ke atas,
benda diangkat) terbaca jauh lebih baik daripada gesture melebar [S11].

### 2.3 Ekspresi wajah swap

- Bangun dari alis + mata dulu, baru mulut; asimetri kecil (satu alis)
  untuk skeptis/mischief; mata memimpin perubahan 1–2 frame sebelum
  mulut menyusul [S7]. Emosi dasar yang perlu dibedakan: senang, sedih,
  marah, takut, terkejut, jijik, netral [S7] — untuk kartu cerpung cukup
  8 keadaan wajah **[usulan gate]**: `neutral, happy, sad, angry, afraid,
  surprised, determined, sheepish/awkward`, masing-masing = kombinasi
  alis (naik/turun/miring-dalam), kelopak (lebar/sipit/droopy), arah
  pupil, sudut mulut. Kerangka FACS (AU1 alis dalam naik = sedih/takut,
  AU4 alis turun = marah/fokus, AU12 sudut mulut naik = senang, AU15
  sudut turun = sedih, AU26 rahang turun = terkejut) memberi resep
  kombinasi yang tidak asal tebak [S7].
- Timing emosi berbeda: sedih lambat + hold panjang, marah cepat + stop
  tajam, terkejut snap cepat [S7]. Netral bukan kosong — ia garis dasar
  dan alat transisi antar beat [S7].
- Swap ekspresi pada cut atau pada blink (blink menyembunyikan pergantian
  gambar) **[usulan]**; jangan morph wajah kartu — swap tegas adalah
  bahasa limited animation dan cocok dengan outline tebal.

### 2.4 Gesture, anticipation, follow-through

- Setiap aksi: anticipation kecil berlawanan arah 3–6 frame sebelumnya;
  kepala memimpin belokan/notice 4–6 frame; bagian lepas (rambut, syal,
  telinga, ujung mantel) tertinggal 1–3 frame dan overshoot ±3 frame
  setelah berhenti; jangan hentikan semua sendi di frame yang sama —
  stagger 3–6 frame [S6]. Pada 30 fps angka frame itu tinggal dikali
  1,25 dari basis 24 fps sumber **[catatan konversi]**.
- Gesture menggarisbawahi kata tertekan (nod/point pada kata kunci),
  bukan bergerak terus. Satu gesture hero per baris dialog **[usulan
  gate]**; pendengar tidak diam membeku — reaksi kecil (blink, tilt,
  napas) tapi tidak mencuri fokus.
- Act verb per shot: tiap shot satu kata kerja aktif (membujuk, mengancam,
  memohon, menghindar, memaafkan) [S19] — ditulis di shot list, jadi
  pose dipilih dari niat, bukan dari stok gambar.

### 2.5 Idle: breathing + blink (yang membuat kartu "hidup" saat diam)

- Breathing: siklus 24–36 frame pada 12 fps (≈2–3 dtk), dada/bahu naik
  sedikit, kepala menyusul satu frame kemudian [S4]. Untuk cerpung
  **[usulan parameter]**: skala Y badan 1,000→1,012, bahu/kepala naik
  0,4–0,8% tinggi karakter, periode 2,4–3,2 dtk, fase tiap karakter
  di-offset (tidak serempak — serempak terlihat seperti robot/kor).
  Amplitudo naik saat takut/terengah (periode 1,2 dtk), turun saat
  menahan napas di beat tegang (idle berhenti = sinyal cerita).
- Blink: 3 frame berubah (setengah–tutup–setengah) lalu hold terbuka
  2–4 dtk [S4]; manusia berkedip tiap ±3–6 dtk, ±17/menit saat istirahat
  dan ±26/menit saat percakapan [S15]. Parameter cerpung **[usulan]**:
  interval acak terseed 2,2–4,5 dtk per karakter, durasi tutup total
  120–180 ms (4–6 frame @30fps), blink ganda hanya sebagai akting
  (bingung), dan **blink tepat sebelum baris besar / sesudah mendengar
  hal penting** — blink adalah tanda baca akting, bukan hanya idle.
  Deterministik: jadwal blink diturunkan dari seed episode + indeks
  karakter, bukan `Math.random()` (hukum render deterministik proyek).
- Idle lain yang murah: sway sangat kecil, pupil glance ke lawan bicara/
  properti sebelum kepala menoleh, ujung syal/rambut mengikuti partikel
  angin yang sama dengan world (mengikat karakter ke cuaca adegan).

### 2.6 Squash-stretch terbatas (kartu, bukan jelly)

- Hukum volume: 2D menjaga *area* — tinggi ×k maka lebar ×1/k (tinggi
  80% → lebar 125%) [S16]. Deformasi hanya di frame cepat/bertenaga:
  stretch sebelum/sesudah impact, squash di kontak/anticipation; di titik
  lambat bentuk kembali normal; deformasi tiap frame = jelly [S16].
- Batas cerpung **[usulan gate]**: akting dialog biasa k = 0,96–1,04
  (nyaris tak terlihat, hanya bobot); reaksi komik/kaget k = 0,90–1,10
  maks 4–6 frame; lompat/jatuh k sampai 0,85/1,15. Outline tebal tidak
  boleh ikut menipis/menebal mencolok — squash diterapkan ke grup kartu
  dengan pivot kaki, rim mengikuti bentuk. Kepala boleh squash sedikit
  sebelum teriak dan stretch saat rahang turun [S16], tapi wajah swap
  tetap terbaca: jangan squash di CU dialog serius.

### 2.7 Lip-sync: dua tingkat, jangan setengah-setengah

**Tingkat A — amplitudo (cukup untuk medium/wide, karakter kecil):**
mulut 3 keadaan (tutup/kecil/lebar) digerakkan envelope suara.
Amplitudo hanya memberi buka-tutup; bunyi B/M/P dan F/V tidak bisa
dibedakan dari amplitudo [S5]. Resep **[usulan parameter, deterministik
offline]**: RMS per jendela 33 ms dari stem dialog karakter itu; noise
gate di bawah −42 dBFS → mulut rest; normalisasi ke persentil-95 baris;
attack 1 frame, release 3 frame; kuantisasi ke 3 tingkat dengan
hysteresis 15% supaya tidak flicker; hold minimum 2 frame. Kepala bob
kecil (±0,3% ) mengikuti envelope yang sama supaya tidak terasa ventriloquist.

**Tingkat B — viseme (wajib untuk CU dialog):** 6 bentuk dasar adalah
minimum (A tutup M/B/P, B gigi rapat/EE, C buka EH/AE, D lebar AA,
E bulat AO/ER, F monyong OO/OW/W), 9 dengan G (F/V), H (L panjang),
X (rest/diam) [S12][S13]. Aturan pakai: hold tiap bentuk ≥2 frame
(on twos), vokal tertekan ditahan lebih lama, speech cepat → pakai lebih
sedikit bentuk (vokal + tutup saja), mulut boleh mendahului suara 1–2
frame, kembali ke rest antar frasa; mulut adalah lapisan terakhir —
kepala/alis/mata yang membawa emosi [S12]. Sumber timing, urutan
preferensi untuk pipeline kita:

1. **Fonem + timestamp dari TTS itu sendiri** (Kokoro menghasilkan token
   dengan `start_ts` per kata untuk Inggris [S20]) → petakan fonem ke
   viseme A–X. Paling deterministik, tanpa ASR.
2. **Rhubarb Lip Sync** (open source, CLI, output TSV/JSON cue bentuk
   A–H/X dari WAV + transkrip) sebagai pemeriksa silang / untuk suara
   non-TTS [S13].
3. Amplitudo (Tingkat A) hanya bila wajah < ±12% tinggi frame
   **[usulan gate]**.

Gate lip-sync **[usulan]**: setiap M/B/P dalam CU harus menunjukkan
bentuk tutup dalam ±1 frame dari bunyinya; tidak ada bentuk mulut yang
berubah lebih cepat dari 2 frame; mulut rest dalam 150 ms setelah frasa
berakhir; karakter yang tidak bicara mulutnya rest (kesalahan klasik
multi-voice: semua mulut bergerak).


---

## 3. Variasi shot + aturan 180° + eyeline (vertikal 9:16)

### 3.1 Kosakata shot dan tugas ceritanya

Shot size = jarak emosional: wide menaruh karakter di dunianya, CU
menaruh penonton di wajahnya [S11].

| Shot | Framing | Tugas cerita | Catatan vertikal cerpung |
|---|---|---|---|
| Wide / establishing | Badan utuh + lingkungan | Geografi, relasi, siapa di mana, hook gambar | Establish dengan ketinggian (menara, tangga, jalan menjauh), bukan skyline lebar [S11]; wide pertama ≤3 dtk dan sudah mengandung konflik |
| Full / medium-wide | Kepala–kaki / lutut ke atas | Aksi badan, gesture, properti, berjalan | Badan tegak = bentuk vertikal alami, sangat cocok 9:16 [S11] |
| Medium (MS) | Pinggang ke atas | Dialog + bahasa badan — workhorse percakapan [S11] | Default dialog cerpung; rim + gesture terbaca |
| Medium close-up | Dada ke atas | Dialog personal, keputusan | Wajah dominan, konteks masih ada [S11] |
| Close-up (CU) | Wajah memenuhi frame | Emosi, turn, payoff, reaction penting | Cadangkan: maks 2–3 CU per 45 dtk **[usulan]** supaya tetap istimewa; viseme wajib tingkat B |
| OTS (over-shoulder) | Lewat bahu karakter A ke wajah B | Dialog sambil menjaga relasi ruang [S10] | Butuh varian belakang-bahu; bahu foreground di sudut bawah, jangan menutup subtitle/rim wajah B |
| Two-shot | Dua karakter satu frame | Relasi berubah terlihat sekaligus | Di 9:16 dua orang sejajar sempit: tumpuk kedalaman (satu foreground besar, satu background kecil) atau atas-bawah via tangga/level **[usulan]** |
| Reaction | Wajah pendengar merespons | Di sinilah emosi adegan mendarat [S11]; sering punchline sebenarnya | Hold ±0,5 dtk sebagai titik awal, sesuaikan wajah [S22]; jangan reaction di tiap baris |
| Insert | Detail objek penting | Informasi: kunci, surat, lampu padam, tangan gemetar | Insert adalah "kalimat" cerita; beri hold cukup untuk dibaca (≥0,8 dtk **[usulan]**) |
| Cutaway | Terkait tapi di luar aksi utama | Konteks, waktu lewat, menyembunyikan cut [S11] | Jam, jendela, salju di ambang — juga jembatan menyeberang sumbu |
| POV | Yang dilihat karakter | Eyeline match: lihat → yang dilihat | Jarang; hanya bila yang dilihat adalah kejutan cerita |

Pola coverage dialog baku: wide/two-shot menetapkan geografi → single A
(OTS dari B) → reverse B ukuran & tinggi kamera sama → insert/reaction
seperlunya → kembali wide bila relasi berubah [S10]. Jumlah shot
**[usulan gate]**: 30 dtk = 8–11 shot, 45 dtk = 11–15, 60 dtk = 13–18;
rata-rata shot 3–5 dtk, tidak ada shot dialog >6 dtk tanpa perubahan
(reaksi, push-in, insert). Push-in/punch-in 10–15% adalah penekanan
murah di tengah baris [S1]; dolly fisik melengkung lebih baik daripada
zoom digital (sudah ada di temuan v2 proyek).

### 3.2 Aturan 180° (sumbu aksi) untuk kartu

Garis imajiner antar dua karakter = sumbu; semua kamera di satu sisi
supaya A selalu menatap ke kanan dan B ke kiri, eyeline bertemu lintas
cut [S10]. Pasangan shot/reverse: tinggi kamera, focal, dan jarak
serupa [S10]. Aturan 30°: antar dua shot subjek sama, geser sudut ≥30°
atau ubah ukuran shot jelas, kalau tidak terbaca jump cut [S10][S11].

Penerapan cerpung **[usulan gate, bisa dicek dari metadata shot]**:

- Setiap adegan dialog dideklarasikan sumbunya di shot list:
  `axis: A(-x) — B(+x), camera_side: +z`. Tanda posisi kamera terhadap
  sumbu tidak boleh berubah dalam adegan kecuali lewat salah satu dari
  tiga cara sah: kamera bergerak menyeberang dalam shot, shot netral
  frontal tepat di sumbu, atau cutaway/wide penentu ulang geografi [S10].
- Arah tatap di layar konstan per karakter dalam adegan (A ke kanan,
  B ke kiri) — untuk kartu ini berarti varian 3/4 yang dipakai konsisten,
  pupil di sisi yang benar. Eyeline: tatap sedikit di samping lensa ke
  arah lawan; menatap lensa = menatap penonton, hanya untuk beat yang
  memang memecah dinding keempat [S10].
- Tinggi eyeline antar reverse shot selisih ≤5% tinggi frame; ukuran
  wajah A dan B dalam pasangan reverse selisih ≤15% **[usulan]** —
  kecuali ketimpangan kuasa memang disengaja (yang berkuasa lebih besar/
  lebih tinggi), dan itu ditulis sebagai keputusan, bukan kecelakaan.
- Arah gerak: karakter keluar frame kanan → masuk shot berikutnya dari
  kiri bila melanjutkan perjalanan; arah jalan konsisten lintas shot
  [S10]. Untuk perjalanan, sumbu = arah gerak; kamera tetap di satu sisi
  jalan.

### 3.3 Staging vertikal khusus kartu

- Satu fokus per frame (sudah hukum v2 proyek): pembicara = paling
  besar/paling terang rim-nya; pendengar boleh lebih kecil, lebih gelap,
  atau foreground OTS. Rim pendengar diredupkan 20–30% saat orang lain
  bicara **[usulan parameter]** — rim jadi alat penyutradaraan perhatian,
  bukan hanya identitas.
- Kepala di sepertiga atas, ruang tatap (look room) ke arah eyeline,
  subtitle kapsul tidak menutup mulut/tangan/properti. Wajah CU jangan
  sampai terpotong UI kanan/bawah platform.
- Kedalaman selalu tiga bidang (foreground OTS/partikel dekat, karakter,
  world jauh) — parallax adalah bukti world 3D; kartu frontal tanpa
  parallax terlihat seperti stiker di foto.

---

## 4. Kontinuitas antar-shot

Kontinuitas yang harus dijaga: properti/kostum, eyeline, arah gerak,
dan cahaya (arah, warna, intensitas sama lintas reverse) [S10].
Untuk cerpung ditambah kontinuitas khas gaya ini. Checklist per cut
**[usulan gate — sebagian bisa otomatis dari metadata]**:

| Aspek | Aturan | Cara cek |
|---|---|---|
| Posisi & sumbu | Karakter tidak bertukar sisi layar; sumbu tidak diseberangi diam-diam | Metadata shot: tanda sisi kamera konstan |
| Eyeline & arah gerak | Tatap berlawanan & bertemu; jalan searah | Varian sudut + arah pupil tercatat per shot |
| Arah cahaya dunia | Key oranye selalu dari sumber yang sama (jendela/lampu di sisi yang sama), fill biru dari sisi berlawanan; reverse shot tidak membalik arah cahaya | Vektor cahaya per adegan dikunci; shot hanya boleh mengubah intensitas terencana (color script) |
| Rim color identitas | Hue rim per karakter konstan sepanjang episode (identitas); yang boleh berubah: intensitas & sisi rim mengikuti posisi relatif ke sumber cahaya | Sampel warna rim di still tiap shot: hue selisih ≤10° **[usulan]**; intensitas boleh bervariasi mengikuti beat |
| Glow/bloom | Hanya sumber cahaya & rim yang melewati threshold; wajah tidak ikut bloom | Threshold bloom HDR ±1,0, emitter di atasnya, permukaan biasa di bawah [S23] |
| Contact shadow | Selalu ada, menempel di kaki, arah memanjang menjauhi key light, mengecil/memudar saat karakter terangkat | Cek visual still; shadow tidak hilang di CU medium |
| Partikel & cuaca | Arah angin salju/hujan, kepadatan, kecepatan sama lintas cut dalam adegan; berubah hanya sebagai beat (badai naik) | Parameter partikel per adegan, bukan per shot |
| Properti & keadaan | Benda di tangan yang sama, pintu terbuka/tertutup, lampu nyala/padam konsisten; perubahan = beat yang terlihat | State properti dicatat di shot list |
| Pose/ekspresi lintas cut | Cut di tengah aksi: pose menyambung (match on action); ekspresi tidak melompat tanpa sebab | Cut pada gerakan, bukan di antara pose diam [S24] |
| Subtitle & warna pembicara | Warna kapsul/nama pembicara = warna rim karakter itu | Konsisten = penonton tahu siapa bicara walau off-screen |

Konflik yang harus diputuskan sekali di bible: rim per karakter itu
**identitas** (selalu warna dia) atau **motivasi cahaya** (berubah
mengikuti lampu)? Jawaban cerpung yang sehat: hue = identitas (tidak
pernah berubah), intensitas/sisi = motivasi (berubah mengikuti adegan).
Kalau hue ikut berubah, penonton kehilangan cara tercepat mengenali
karakter kecil di wide — keunggulan utama gaya ini hilang.

---

## 5. Transisi

Default adalah hard cut; cut yang baik membawa sesuatu yang kontinu
(suara, gerak, bentuk, ide) menyeberangi sambungan [S24].

| Transisi | Pakai untuk | Parameter cerpung |
|---|---|---|
| Hard cut | 90% sambungan dalam adegan | Cut pada aksi / pada blink / pada kata tertekan |
| J-cut | Suara shot berikut masuk sebelum gambarnya: masuk tempat/pembicara baru [S24] | Audio mendahului 6–15 frame **[usulan]**; mis. suara pintu/karakter B terdengar di reaction A |
| L-cut | Suara shot ini berlanjut di gambar berikut: baris mendarat di wajah pendengar [S24] | Baris terakhir A di atas reaction B ±0,3–0,8 dtk |
| Match cut (bentuk/gerak) | Dua hal adalah satu ide: bulan → lampu, roda → jam [S24] | Maks 1 per episode **[usulan]**, di turn atau loop |
| Smash cut | Kontras mendadak: tenang → kacau, mimpi → bangun, punchline [S24] | Tanpa transisi visual; sering + hening sebelum / bunyi keras sesudah |
| Occlusion wipe | Kamera lewat belakang tiang/kereta/karakter foreground | Sudah di temuan v2; cocok world 3D, menyembunyikan ganti lokasi |
| Dip to dark / lewat gelap | Waktu lewat, tunnel, lampu padam — termotivasi dunia | Gelap 0,3–0,8 dtk; jangan pakai sebagai jeda malas (format game memakainya untuk countdown; cerita harus memotivasinya) |
| Dissolve | Ingatan, waktu lama lewat | Jarang, 8–12 frame **[usulan]**; dissolve di tengah dialog = sinetron, hindari |
| Push-in berkelanjutan | Eskalasi dalam satu shot tanpa cut | 10–20% selama baris; berhenti tepat di kata kunci |

Gate **[usulan]**: setiap transisi di shot list diberi label jenis +
alasan satu frasa ("J-cut: dengar B sebelum lihat B"). Transisi tanpa
alasan = hard cut. Tidak ada transisi dekoratif (spin/zoom blur) di
cerita — itu bahasa game/retention, merusak kepercayaan adegan.

---

## 6. Dialog multi-voice Kokoro + narator

### 6.1 Casting

Kokoro-82M: 54 voice, Inggris Amerika 20 (11F/9M) + Inggris Britania 8;
grade kualitas tertinggi `af_heart` (A), `af_bella` (A−), `af_nicole`
(B−), `bf_emma` (B−); `am_michael`, `am_fenrir`, `am_puck`, `af_aoede`,
`af_kore`, `af_sarah` grade C+ [S20]. Voice bisa di-blend (rata-rata
tensor gaya) untuk varian baru dan `speed` mengubah tempo tanpa mengubah
pitch secara kasar [S20]. Batasan keras yang harus diterima dalam
penulisan: **Kokoro tidak punya token emosi** — tidak bisa tertawa,
menangis, berteriak, sarkasme; prosodinya kompeten tapi datar [S20].
Artinya emosi dipindahkan ke: pilihan kata, jeda, speed per baris,
ekspresi wajah, cahaya, dan sound design — bukan berharap TTS "berakting".

Aturan casting cerpung **[usulan gate]**:

- Maks **3 voice** per episode 45–60 dtk (2 utama + narator *atau*
  pendukung), maks 2 untuk 30 dtk. Empat voice parade adalah format game.
- Voice dibedakan di minimal dua sumbu: gender/aksen, tinggi pitch
  median (selisih ≥25–30 Hz antar karakter sejenis), tempo dasar
  (speed 0,92 vs 1,05), dan warna rim + warna subtitle yang sama dengan
  voice itu. Contoh pasangan aman: narator `am_michael` (sudah terkunci
  untuk Under America; untuk cerpung putuskan apakah narator sama atau
  beda seri), pemeran perempuan `af_heart`/`af_bella`, pemeran laki-laki
  `am_fenrir`/`am_puck` — tapi audisi wajib per karakter, grade bukan
  jaminan cocok peran.
- **Narator dipakai hemat**: membuka loop, menjembatani waktu, atau
  baris terakhir yang menggemakan hook. Narator yang menjelaskan apa yang
  sedang terlihat = membunuh akting. Gate **[usulan]**: narator ≤25%
  kata terucap; bila cerita bisa jalan tanpa narator, tanpa narator
  lebih kuat (dialog + reaction).
- Uji buta casting: 5 baris acak tanpa gambar, pendengar harus bisa
  menyebut siapa bicara ≥90% benar **[usulan gate]**.

### 6.2 Sintesis per baris, timing, jeda

- Kokoro paling baik di potongan ±100–200 token; ucapan sangat pendek
  (<10–20 token) lemah, sangat panjang (>400) terburu-buru [S20].
  Implikasi dialog: baris satu-dua kata ("Wait." / "No.") berisiko lemah
  — gabungkan dengan frasa tetangga saat sintesis lalu potong di jeda,
  atau terima dan perkuat dengan akting wajah **[usulan prosedur]**.
  Tanda baca adalah kontrol utama: koma = napas pendek, titik = lebih
  panjang, "?" mengangkat akhir, "…" menggantung [S20] — tapi jeda
  dramatis jangan diserahkan ke TTS: **sisipkan jeda eksplisit di
  timeline audio** supaya terukur dan deterministik.
- Tabel jeda **[usulan parameter, dari praktik editing dialog S22]**:

| Jeda | Durasi | Pakai |
|---|---|---|
| Antar baris normal | 120–250 ms | Percakapan mengalir; boleh overlap J/L-cut |
| Sebelum jawaban penting | 350–600 ms | Karakter berpikir / menelan |
| Pause komik / sebelum punchline | 12–24 frame @24fps ≈ 0,5–1,0 dtk [S22] | Pause adalah shot-nya; wajah harus melakukan sesuatu |
| Sebelum payoff/reveal | 0,8–1,5 dtk hening + ambience tipis | Musik mundur/berhenti (lihat §7) |
| Sesudah payoff | Reaction hold ±0,5 dtk lalu potong [S22] | Jangan menunggu "tawa" yang tidak ada |

- Trim udara *sebelum* punchline sampai terasa sedikit terlalu cepat
  lalu tambahkan beberapa frame; pengecualian: pause yang memang
  leluconnya harus cukup lama untuk terasa tidak nyaman [S22].
- Speed per baris sebagai akting: gugup 1,08–1,15, ragu/sedih 0,90–0,96,
  narator stabil 1,00–1,05 **[usulan]** — perubahan speed antar baris
  karakter yang sama maks ±0,12 supaya tidak terasa ganti orang.
- Setiap baris disintesis terpisah, disimpan dengan metadata
  (karakter, voice, speed, teks, timestamp kata) → subtitle, lip-sync,
  dan gate verbatim memakai sumber yang sama. Gate verbatim proyek
  tetap berlaku: baris payoff/CTA/nama harus tertranskripsi persis;
  untuk dialog, tambahkan cek tidak ada baris tertukar voice.

### 6.3 Menulis dialog untuk kartu + TTS

- Baris pendek, satu niat per baris, kata konkret (nama, benda, angka)
  bukan abstrak [S17]. Subteks lebih baik daripada pengakuan langsung:
  karakter membicarakan benda, penonton membaca perasaannya di wajah.
- Karena TTS datar, jangan menulis baris yang hanya lucu/menyentuh bila
  dibawakan dengan intonasi aktor. Uji: baris dibaca datar oleh mesin
  harus tetap bekerja karena situasi + gambar.
- Nama karakter disebut di 8 dtk pertama bila penonton harus mengingatnya;
  lebih dari 2 nama dalam 45 dtk biasanya beban berlebih **[usulan]**.


---

## 7. Sound design cerita

### 7.1 Empat lapis, dialog raja

Mix cerita = dialog, musik, foley/SFX, ambience/room tone; dialog
selalu paling jernih, semua dibangun mengelilinginya [S25]. Stem
terpisah (dialog/musik/efek) supaya ducking dan gate bisa diukur.

| Lapis | Level acuan | Catatan |
|---|---|---|
| Dialog | Peak −6…−3 dBFS, rata-rata −18…−12; kompresi ringan 2:1–3:1, HPF 80 Hz [S25] | Jangkar semua level lain |
| Musik di bawah dialog | −20…−15 dBFS saat dialog, naik ke ±−10 di transisi [S25]; duck 3–6 dB saat baris masuk [S25] | Ducking offline deterministik (automation), bukan sidechain liar |
| Ambience lokasi | −30…−25 dBFS, duck tipis di bawah dialog [S25] | Angin/salju, kota jauh, kereta — identitas tempat cerpung |
| Room tone | −45…−40 dBFS, kontinu lintas cut satu ruang [S25] | Yang hilang terasa, yang ada tak terasa; anti hening digital |
| Foley | Di bawah dialog, sinkron aksi | Langkah di salju, kain/syal, benda diletakkan, pintu, kertas |
| Stinger/impact | Tidak melebihi peak dialog | Hanya di turn/payoff; satu-dua per episode |

(Sumber lain memberi rentang absolut berbeda — yang penting relasi antar
lapis dan dialog tetap di atas; kalibrasi akhir tetap loudness platform
−14±1 LUFS, TP ≤−1,5 dari gate cerpung yang sudah ada.)

### 7.2 Foley untuk karakter kartu

Kartu 2D tidak punya tubuh 3D, jadi foley yang memberinya berat:
langkah (permukaan sesuai world: salju berderit, kayu, batu), gesekan
kain saat pose berubah besar, bunyi properti saat berpindah tangan,
napas kecil sebelum baris sulit. Aturan **[usulan]**: setiap aksi yang
terlihat dan punya massa wajib berbunyi atau disengaja senyap sebagai
beat; foley tidak meniru bunyi kertas kartun kecuali gaya episode memang
komik — dunia cerpung diperlakukan nyata, karakternya yang bergaya.
Off-screen sound adalah alat cerita murah: bunyi dari luar frame
memicu eyeline, reaction, lalu insert/reveal (J-cut audio).

### 7.3 Musik & hening sebagai akting

- Musik dipilih/ditulis setelah cut terkunci, mengikuti arc emosi color
  script (§8): masuk, menipis, berhenti. Musik di bawah lelucon/dialog
  penting dikeluarkan — punchline butuh suara bersih [S22].
- **Hening dirancang, bukan kekosongan:** sebelum payoff musik mundur
  0,8–1,5 dtk, ambience tetap tipis (bukan digital silence), satu foley
  kecil boleh jadi jarum jam (tetes air, derit). Sesudah payoff, musik
  kembali dengan motif yang berubah (hangat) = tanda change.
- Motif per karakter (2–4 nada) yang terikat warna rim **[usulan]**:
  penonton mengenali siapa yang "menang" di beat hanya dari motif —
  versi audio dari rim identitas. Maks 2 motif + 1 motif dunia.
- Loop audio: ambience + musik harus bisa menyambung akhir→awal tanpa
  klik/lompatan; cek seam dengan memutar 2 putaran.

---

## 8. Emosi per fase cahaya (color script)

Color script = peta arc emosi seluruh film hanya lewat warna, value,
saturasi — satu color key per adegan/beat, dibuat *sebelum* produksi,
untuk melihat apakah mood mendarat di tempat yang benar dan apakah ada
rentetan adegan yang temperaturnya sama padahal tidak boleh [S26][S27].
Di Coco, dunia hidup hangat terang vs dunia mati dingin ungu-biru;
tentpole emosi (pengkhianatan, akhir) dirancang lebih dulu [S27].
Hangat = dekat/aman/intim (juga marah/bahaya api), dingin = jauh/
melankolis/misterius [S26].

Cerpung sudah punya dua suhu sebagai DNA; color script mengubahnya dari
"look" menjadi "bahasa": **rasio biru:oranye bergerak mengikuti emosi**,
sementara hue rim karakter tetap (§4). Tabel fase **[usulan parameter
terukur]** — ukur dari still per beat: % piksel hangat (hue 15–55°,
saturasi >0,35), saturasi rata-rata, intensitas rim pemeran utama:

| Fase | Emosi | Biru:oranye | Saturasi | Rim & bloom | Partikel |
|---|---|---|---|---|---|
| Hook | Penasaran, ada yang salah | Biru dominan, 1 titik oranye = pertanyaan | Sedang | Rim utama menyala, yang lain redup | Normal, arah jelas |
| Setup | Hangat rapuh / rutinitas | Seimbang, oranye dari sumber rumah | Sedang-tinggi | Semua rim normal | Lembut |
| Beat 1 gagal | Frustrasi | Oranye menyusut (lampu menjauh/padam sebagian) | Turun sedikit | Rim utama berkedip/turun 30% | Angin naik |
| Titik rendah | Sedih/takut | Biru hampir total, oranye hanya sisa kecil jauh | Terendah episode | Rim paling redup tapi hue tetap; bloom minimal | Paling rapat / atau berhenti total (hening visual) |
| Turn | Keputusan | Satu sumber oranye baru muncul di arah pilihan | Naik | Rim utama naik melebihi normal | Arah partikel berubah / mereda |
| Payoff | Lega/hangat | Oranye dominan di sekitar karakter, biru jadi latar | Tertinggi | Rim penuh + glow lembut | Pelan, berkilau |
| Loop/echo | Sama seperti hook, satu hal berubah | Komposisi hook, rasio bergeser ke hangat | — | Rim yang tadinya padam kini menyala (atau sebaliknya) | Sama seperti hook |

Gate **[usulan]**: (1) color key 6–8 thumbnail dibuat sebelum render,
satu per beat, disetujui sebagai strip — tidak ada dua beat berurutan
dengan temperatur sama kecuali disengaja; (2) still beat terukur masuk
rentang tabel (mis. titik rendah % piksel hangat < separuh payoff);
(3) perubahan cahaya selalu termotivasi sumber di dunia (lampu menyala/
padam, pintu terbuka, fajar) — bukan grade yang berubah sendiri.
GI semu mengikuti: pantulan oranye di salju/tanah menguat saat payoff,
ambient biru mendominasi titik rendah.

---

## 9. Gate storytelling terukur

### 9.1 Gate naskah (sebelum gambar apa pun)

- [ ] Satu kalimat: "[Karakter] ingin [want konkret], tapi [halangan],
      sampai [turn oleh keputusan], sehingga [change terlihat]."
- [ ] Story spine 5 baris terisi spesifik (nama/benda/angka) [S17];
      tiap beat terhubung but/therefore [S19].
- [ ] Hook membuka satu pertanyaan; payoff menjawab pertanyaan yang sama.
- [ ] Kata terucap ≤ anggaran §1.3; narator ≤25%; voice ≤3 (45–60 dtk).
- [ ] Setiap baris punya act verb; tidak ada baris yang hanya menjelaskan
      yang sudah terlihat.
- [ ] Akhir menggemakan awal (komposisi/kalimat/benda) dengan satu
      perubahan.

### 9.2 Gate storyboard/animatic (sebelum render mahal)

- [ ] Uji bisu: animatic tanpa suara — penonton uji bisa menceritakan
      kembali siapa mau apa, apa yang gagal, apa yang berubah.
      Target **[usulan]**: ≥4 dari 5 penonton uji benar pada 3 pertanyaan
      itu; emosi beat utama teridentifikasi ≥80%.
- [ ] Uji 3 detik bisu untuk hook (§1.2).
- [ ] Shot list lengkap: ukuran, sumbu & sisi kamera, eyeline, pose,
      ekspresi, properti state, transisi + alasan, color key beat.
- [ ] Color script strip disetujui (§8).
- [ ] Coverage tidak monoton: ada wide, medium/OTS, reaction, insert;
      CU hanya di turn/payoff/reaction kunci.

### 9.3 Gate produksi (otomatis dari metadata + still)

- [ ] Sumbu: tanda sisi kamera konstan per adegan; penyeberangan hanya
      via 3 cara sah (§3.2).
- [ ] Eyeline berlawanan arah antar reverse; tinggi eyeline selisih ≤5%.
- [ ] Rim hue per karakter selisih ≤10° antar shot; rim pendengar
      diredupkan saat bukan gilirannya.
- [ ] Contact shadow ada di semua shot badan terlihat; arah konsisten
      menjauhi key.
- [ ] Idle: breathing berjalan (kecuali beat tahan napas terencana),
      blink tiap karakter interval 2,2–4,5 dtk, tidak serempak antar
      karakter; tidak ada karakter beku >2 dtk kecuali freeze terencana.
- [ ] Lip-sync: CU = viseme; M/B/P tertutup ±1 frame; hold ≥2 frame;
      mulut non-pembicara rest; mulut rest ≤150 ms setelah frasa.
- [ ] Squash dalam batas §2.6; area terjaga (lebar = 1/k).
- [ ] Partikel bergerak tiap detik; arah angin konstan per adegan;
      frame-diff akhir >2 (gate lama tetap berlaku).
- [ ] Dialog: jeda sesuai tabel §6.2 (cek dari timeline), speed per
      voice dalam rentang, verbatim baris kritis, tidak ada voice tertukar.
- [ ] Audio: dialog di atas musik (duck 3–6 dB terukur), ambience kontinu
      lintas cut, hening pra-payoff ada dan tidak digital-silence,
      −14±1 LUFS, TP ≤−1,5.
- [ ] Loop: frame awal/akhir komposisi selisih ≤5%, satu perbedaan
      naratif, seam audio bersih.

### 9.4 Gate sesudah tayang (belajar, bukan vonis)

YouTube tidak mempublikasikan target resmi "stayed to watch" [S21];
angka komunitas 70–79% lazim, ≥80% kuat adalah estimasi kreator, bukan
data YouTube [S21]. Pakai sebagai pembanding antar episode sendiri:
stayed-to-watch (hook), kurva retention di re-hook tengah & sebelum
payoff (beat), average percentage viewed (struktur), replay/loop
(payoff+echo). Satu variabel diubah per episode berikutnya.

---

## 10. Checklist siap / celah vs STYLE.md saat ini

| # | Kemampuan storytelling | Status di STYLE.md | Bukti / celah |
|---|---|---|---|
| 1 | DNA visual: kartu outline tebal, rim per karakter, glow, contact shadow, dua suhu, partikel, GI semu | ✅ Siap | Didefinisikan eksplisit + gate rim/shadow/partikel/palet |
| 2 | World 3D Three.js deterministik, parallax, bloom selektif | ✅ Siap | Bible produksi + upgrade 1080×1920, subtitle aman, encode ≥12 Mbps |
| 3 | Hook ≤1 dtk, tahan jawaban, reveal, punchline, loop | ⚠️ Sebagian | Ada, tapi bentuknya hook *pertanyaan game*; belum hook cerita (want + pertanyaan emosional), belum echo loop |
| 4 | Struktur beat cerita (want→gagal→memburuk→turn→payoff), re-hook tengah, anggaran kata | ❌ Belum | Struktur yang ada = parade kandidat; tidak ada story spine/anggaran dialog |
| 5 | Pose library + varian sudut (3/4, belakang bahu, profil) | ❌ Belum | Karakter disebut sebagai kartu; tidak ada kosakata pose/sudut. Tanpa belakang-bahu OTS mustahil |
| 6 | Ekspresi wajah swap (alis/mata/mulut berlapis) | ❌ Belum | Tidak disebut; wajah tunggal tidak bisa berakting |
| 7 | Gesture, anticipation, follow-through | ❌ Belum | Gerak yang disebut = partikel/kamera; akting badan belum |
| 8 | Idle breathing + blink terjadwal | ❌ Belum | "Frame tidak pernah beku" ada, tapi dari partikel; karakter bisa tetap membeku |
| 9 | Squash-stretch terbatas bervolume | ❌ Belum | Belum ada batas deformasi kartu |
| 10 | Lip-sync amplitudo / viseme dari TTS | ❌ Belum | Ada karaoke lirik game; dialog CU butuh viseme A–X + gate M/B/P |
| 11 | Grammar shot dialog (wide/MS/CU/OTS/reaction/insert) | ⚠️ Sebagian | Ada wide→CU bergantian→reveal; belum OTS/reaction/insert/two-shot bertumpuk |
| 12 | Aturan 180°, eyeline, arah gerak, aturan 30° | ❌ Belum | Belum ada konsep sumbu sama sekali |
| 13 | Kontinuitas antar-shot (cahaya, rim hue, partikel, properti) | ⚠️ Sebagian | Palet dua suhu terukur ada; kontinuitas per cut belum |
| 14 | Transisi naratif (J/L-cut, match, smash, occlusion) | ⚠️ Sebagian | Ada gelap/countdown (motivasi game); belum katalog transisi cerita |
| 15 | Casting Kokoro per karakter | ⚠️ Sebagian | Disebut "casting voice per karakter (Kokoro)"; belum aturan jumlah voice, pembeda, narator, batas emosi TTS |
| 16 | Timing dialog & jeda terukur | ❌ Belum | Belum ada tabel jeda/overlap/reaction hold |
| 17 | Sound design cerita (ambience, foley, ducking, hening) | ⚠️ Sebagian | Ada loudness −14 LUFS; lapis & ducking & hening belum |
| 18 | Color script emosi per fase | ❌ Belum | Dua suhu ada sebagai look; belum sebagai arc emosi terukur per beat |
| 19 | Gate visual (rim, shadow, partikel, frame-diff, loudness) | ✅ Siap | Sudah tertulis di STYLE.md |
| 20 | Gate storytelling (bisu, sumbu, lip-sync, jeda, loop echo, uji penonton) | ❌ Belum | Belum ada; §9 dokumen ini adalah usulannya |

Skor kesiapan: **look 100%, sistem cerita ±15%** (hook/loop/loudness/
casting disebut, sisanya belum). Ini bukan vonis buruk — STYLE.md memang
ditulis untuk game. Lapisan storytelling adalah tambahan, bukan revisi
DNA.

## 11. Kit minimum sebelum episode cerita pertama

Per karakter utama (sekali buat, dipakai semua episode):
12 pose badan × sudut yang relevan (depan, 3/4 kiri/kanan, belakang bahu,
profil jalan) · wajah berlapis: 8 ekspresi (alis/kelopak/pupil/sudut
mulut) · 9 mulut viseme A–X · 4 tangan (terbuka, menunjuk, memegang,
menyerahkan) · blink 3 keadaan · rim hue + warna subtitle + voice Kokoro
terkunci. Karakter pendukung: separuhnya.

Per episode: story spine 5 baris · beat sheet dengan anggaran kata ·
color script 6–8 key · shot list bermetadata (sumbu, eyeline, pose,
ekspresi, properti, transisi) · 1 lokasi, 2–3 voice, 1 properti kunci ·
stem audio terpisah + tabel jeda · gate §9 dijalankan sebelum render
penuh (animatic dulu: still per shot + dialog kasar; cerita harus lolos
uji bisu sebelum world dibangun detail).

Urutan bangun yang disarankan: (1) satu karakter utama lengkap + satu
pendukung, (2) template adegan dialog dua karakter (wide/OTS/reverse/
reaction/insert) di satu lokasi malam dua suhu, (3) pipeline dialog
Kokoro → timestamp → viseme + jeda, (4) episode uji 45 dtk satu lokasi,
(5) baru tambah karakter/lokasi. Jangan mulai dari 4 karakter — itu
format game yang justru sedang ditinggalkan untuk jalur cerita ini.

## Sumber

- [S1] Short-form hook→retention→loop grammar — https://github.com/iart-ai/tiktok-video-skills/blob/main/skills/short-form-video/SKILL.md
- [S2] Short video structure: hook, setup, payoff, loop (timing 30/45/60) — https://short.now/academy/short-video-structure/
- [S3] Viral short script skeleton, 3-second silent test — https://skillmd.com/skills/raphaelbgr/viral-short-script
- [S4] Animated drawings: blink/breathing frame recipes — https://flipanimation.app/guides/turn-drawings-into-animation/
- [S5] 2D character rig animation: pose/face libraries, cut-out vs replacement — https://www.agskills.dev/calesthio/generative-media-skills/2d-character-rig-animation
- [S6] Animate characters: anticipation, head lead, stagger, silhouette — https://raw.githubusercontent.com/codepawl/creator-generalist/main/plugins/3d-generalist/skills/animate-characters/SKILL.md
- [S7] Facial expressions/FACS untuk animator — https://www.animseeds.com/post/the-seven-basic-universal-expressions-for-animation · https://interactiveprimer.com/concepts/computer-science/computer-animation/facial-and-learning/facial-animation-and-facs
- [S8] 2D characters in 3D worlds: pivot kaki, blob shadow — https://sozai.app/transcript/2d-characters-3d-worlds-improvements/
- [S9] Sprite 2D di world 3D: Y-billboard, pivot kaki, shadow — https://www.jethrocabaluna.com/blogs/2d-sprites-in-3d-world
- [S10] Aturan 180°, shot/reverse, eyeline, kontinuitas — https://www.apovedam.com/en/free-video-editing-course/180-degree-rule-and-continuity.html · https://highstandards.co.nz/subjects/media-studies/2/complete-a-media-product/filming/continuity-and-the-180-degree-rule
- [S11] Shot types & framing vertikal — https://mahsan.app/library/motion/shot-types/ · https://promptmortem.dev/field-notes/there-isn-t-room-for-two-men-in-this-frame-part-2-the-shot-book
- [S12] Lip sync guide & mouth chart (hold ≥2 frame, lead 1–2 frame) — https://animperia.com/learn/lip-sync-animation
- [S13] Rhubarb Lip Sync mouth shapes A–H/X — https://drawnfilms.com/blog/lip-sync-animation/
- [S14] Speaking rate wpm — https://smoothcue.app/guides/words-per-minute-speaking · https://cv.cm/en/learn/video/words-per-minute-speaking/
- [S15] Blink rate manusia — https://journals.PLOS.org/plosone/article/file?id=10.1371/journal.pone.0258322&type=printable
- [S16] Squash & stretch: volume/area preservation — https://interactiveprimer.com/concepts/computer-science/computer-animation/principles/squash-stretch-and-anticipation · https://flipanimation.app/guides/squash-and-stretch/
- [S17] Storytelling 60 detik, tiga babak + story spine — https://aitvar.app/guides/storytelling-for-shorts
- [S18] Struktur film 60 detik: 6 beat, 12–15 shot — https://www.hyperdream.co/blog/story-structure-60-second-film
- [S19] Story structures & Pixar rules (but/therefore, act verb) — https://dekh.app/blog/story-structures-explained/ · https://www.agskills.dev/hoodini/ai-agents-skills/director?file=references%2F02-pixar-22-rules.md
- [S20] Kokoro-82M voices, grade, token range, word timestamps — https://replicate.com/codingayam/kokoro-82m-complete/readme · https://gronkagent.com/guides/kokoro-tts-voices/ · https://audiobook.tools/kokoro-tts
- [S21] YouTube Shorts stayed-to-watch, tanpa target resmi — https://www.wavevision.io/blog/youtube-shorts-viewed-vs-swiped-away
- [S22] Comedy/dialogue editing timing: pause, reaction hold — https://umbrellacreators.com/blog/how-to-edit-comedy-skit-videos · http://orelon.ai/blog/comedy-editing-techniques-timing-and-reaction-shots
- [S23] Selective bloom Three.js threshold HDR — https://www.3d-asset.com/guides/threejs-selective-bloom-glowing-windows/
- [S24] Transisi/cut types: J/L, match, smash, cut on action — https://www.sceneos.io/kb/shot-transitions/ · https://datafield.dev/video-production/part-06/chapter-28/key-takeaways.html
- [S25] Sound design layered mixing: level, ducking, room tone — https://www.boldcine.com/university/lessons/sound-design-for-video
- [S26] Pixar color script — https://colorsift.com/articles/pixar-color-scripts-mapping-movie-emotion
- [S27] Color scripts, Khan Academy/Pixar — https://en.khanacademy.org/computing/pixar/art-of-lighting/introduction-to-virtual-lighting/v/colorscripts
