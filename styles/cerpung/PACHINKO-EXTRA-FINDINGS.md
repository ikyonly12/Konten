# PACHINKO — Temuan Tambahan di Luar 40 Gap

Audit 2026-12-20, belajar saja. Bedah ulang video 64,32 dtk yang sama
(720×1280, 30fps, 1929 frame) dengan contact sheet 1–2fps, still detail
29 titik, strip 4fps (pembuka 0–2,8; jackpot 15,4–18,6; dialog
32–35,6; gang 43,4–47,6; sepeda 49,4–53,2; penutup 60,4–64,3), dan
frame-diff ulang (mean 12,83; median 9,70; frame nyaris-duplikat
diff<0,5 = 0,00% — tidak ada freeze/hold frame sama sekali).
Fokus non-audio. Semua temuan di bawah **belum ada** di tabel 40
`PACHINKO-GAP-ANALYSIS.md`; kolom "dekat #" menunjuk gap terdekat agar
tidak dobel hitung. Status kita = v4 + bible `STYLE.md` saat ini.
Prioritas: P0 wajib adopsi · P1 naik kelas · P2 pelengkap ·
JANGAN = jangan ditiru (kita sudah benar/unggul).

## Koreksi atas dokumen gap (4 hal)

1. **Posisi caption tidak tetap di 83–87%.** Caption mengikuti subjek:
   ±62% tinggi frame di 0,0 dtk, ±78% di 2,5 dtk, menimpa digit mesin
   ±55% di 13,5 dtk, di atas konter ±48% di 32,3 dtk, di dalam roda
   sepeda ±65% di 50,7 dtk. Anchor caption bergerak vertikal
   ±48–78% mengikuti aksi — ini temuan E1, bukan sekadar "1 kata".
2. **Contact shadow interior sering TIDAK ada** (gap #38 terlalu
   murah hati): kaki melayang tanpa bayangan di karpet 17,5 / 25,0 /
   62,5 dtk. Yang menempelkan karakter di interior adalah refleksi
   lantai jalan basah di eksterior saja; karpet aula matte tanpa
   pantulan karakter. Kita unggul, jangan mundur.
3. **Loop visual tidak mulus** (gap #30/#31): frame terakhir CU
   pegawai di aula (63,8–64,3) memotong keras ke EWS jalan (0,0).
   Yang melingkar hanya cerita/pertanyaan, bukan komposisi.
   Echo-loop bible kita lebih kuat.
4. **Refleksi lantai aula** (gap #15) tidak terbukti: pantulan nyata
   hanya di jalan basah (2,5 dtk: polisi+protagonis+papan terpantul
   vertikal) dan gang (45 dtk). Interior = karpet pola, bukan glossy.

## Tabel temuan baru

| # | Temuan (bukti timestamp) | Dekat # | Status kita | Pri |
|---|---|---|---|---|
| E1 | **Caption anchor mengikuti subjek**, bukan zona tetap: x mengikuti pembicara (0–2,5 dtk caption bergeser kanan mengikuti protagonis), y 48–78% (13,5 menimpa angka mesin; 32,3 di atas konter; 50,7 di dalam roda). Mata tidak perlu turun ke bawah frame | 21,22 | TIDAK (kapsul zona tetap) | P0 |
| E2 | **Tipografi caption**: huruf kecil semua kecuali nama ("di jepang, judi dilarang,"), tanda kutip/tanya dipertahankan, font rounded bold, outline hitam + drop-shadow offset; kata benda penting tidak di-highlight warna | 21 | SEBAGIAN | P1 |
| E3 | **Tint kulit mengikuti cahaya set**: wajah lavender-biru di jalan (2,5), peach hangat di aula/konter (28,0), pink-merah di bawah papan BANDAR JUDI?! (42,0), pucat ungu di gang (45,0). Kulit tidak konstan antar set | 10,16,37 | TIDAK (rim identitas tetap; tint wajah belum) | P0 |
| E4 | **Key light wajah selalu frontal** apa pun arah neon: wajah terbaca penuh bahkan saat badan profil (36,0) / membelakangi sumber. Realisme cahaya dikorbankan demi keterbacaan | 16,37 | SEBAGIAN | P1 |
| E5 | **Sistem turnaround karakter**: depan, 3/4, profil penuh (pegawai 36,0; pesepeda 51,0), belakang penuh (protagonis 22,0 OTS; 45,0 jalan menjauh), belakang-3/4 (43,9). Satu karakter = ≥5 gambar arah | 7,11 | Bible ADA (wajib varian), v4 TIDAK terbukti | P0 |
| E6 | **Over-shoulder dialogue coverage**: punggung+ransel protagonis memenuhi 40% frame kiri, pegawai kecil di balik konter (22,0; 34,0). Kedalaman dialog tanpa cut CU terus-menerus | 19 | Bible ADA (OTS), v4 TIDAK | P1 |
| E7 | **Foreground occluder/bokeh**: tiang papan larangan (0–2,5), tepi mesin (16,0), punggung protagonis (22,0), lampu blur tepi frame jalan/sepeda (51,0; 60,0). Frame selalu punya lapis depan | 19 | Bible ADA (3 lapis), v4 SEBAGIAN | P1 |
| E8 | **Komposisi one-point perspective berulang**: ngarai jalan (0,0), aerial kota (9,5), lorong mesin (17,5), tanjakan pintu masuk (7,5), gang (45,0) — titik hilang di tengah, karakter di sumbu. Motif visual pemersatu antar set | 3,19 | SEBAGIAN (dermaga 1 sumbu) | P1 |
| E9 | **Tatapan langsung ke kamera** sebagai alamat penonton: pegawai presentasi (7,5), CU senyum kaku (33,3), penutup (63,4), protagonis emas (28,0). Penonton diajak, bukan mengintip | 24,28 | TIDAK | P1 |
| E10 | **Skala karakter cheat per shot**: protagonis mungil→besar dalam 2,5 dtk pembuka (kamera push + ia mendekat); pesepeda raksasa vs gedung (51,0); polisi memenuhi frame (60,0); pemain pingpong mungil (54,0). Skala fisik tidak konsisten, keterbacaan yang konsisten | 8,19 | Bible justru mewajibkan skala konsisten (ppm) — adopsi versi terkendali | P1 |
| E11 | **Pupil memimpin aksi (eye-lead)**: mata melirik samping sebelum kepala/badan berputar (32,3–32,8 pegawai melirik + keringat; 36,0 side-eye; 43,9 protagonis melirik jendela). Arah pandang = penunjuk cerita | 9 | TIDAK (mata swap, pupil belum diarahkan) | P0 |
| E12 | **Detail wajah mikro**: gigi kotak-kotak terpisah saat senyum kaku (33,3; 63,7), bulu mata pegawai, hidung kait kecil, telinga bentuk C, lidah+rongga mulut merah gelap saat tertawa (6,0), alis naik asimetris | 9,10 | SEBAGIAN | P1 |
| E13 | **Morph ekspresi dengan blur/crossfade**: wajah pegawai meleleh blur saat berubah khawatir→senyum kaku (32,75), bukan swap keras. Transisi emosi ±0,25 dtk | 9 | TIDAK (swap pose) | P2 |
| E14 | **Lip-sync flap generik, bukan viseme**: mulut pegawai berganti gigi-rapat→terbuka lebar→senyum mengikuti ritme kata, bukan bentuk fonem (34,0–35,3). Cukup karena narator yang bicara | 24 | Bible kita lebih ketat (viseme CU) — jangan turunkan | JANGAN |
| E15 | **Ikon emosi/status melayang di luar thought-bubble**: tetes keringat (32,3; 42,0; 43,7), simbol ¥ melayang di konter (±22,5), not musik polisi cuek (59–60), tanda "?" warna-warni berlipat sebelum pertanyaan selesai (61,2–62,4) | 6 | TIDAK | P1 |
| E16 | **Papan kosong jadi lelucon literal**: papan di atas jendela tukar awalnya kosong, lalu "?" muncul di papan itu sendiri saat kata "tanpa papan nama" (46,4–47,2). Ketiadaan informasi divisualkan | 4,6 | TIDAK | P1 |
| E17 | **Dua lapis bahasa signage**: papan plot diterjemahkan bahasa penonton (TUKAR HADIAH, PINTU BELAKANG, JUDI DILARANG), papan ambien tetap aksara Jepang (パチンコ, カラオケ 9,5; 酒, 湯 45,0; 寿司 51,0; 番 di nomor lorong). Tempat terasa asing, cerita tetap terbaca | 4 | TIDAK | P0 |
| E18 | **Lokalisasi penonton di kostum protagonis**: kemeja batik + patch bendera Indonesia di ransel hijau (22,0; 45,4). Protagonis = turis sebangsa penonton. Untuk target AS: penanda setara harus diputuskan sadar, bukan default | 37 | TIDAK | P0 |
| E19 | **Detail identitas kostum**: name-tag kosong pegawai, kancing emas rompi merah, lencana kuning + dasi polisi, helm sepeda biru, logo "G" di kaus pria berkumis (48,0). Peran terbaca dari 1–2 detail | 7 | SEBAGIAN | P2 |
| E20 | **Prop muncul tepat saat kata benda disebut** (word–picture sync literal): cokelat jatuh di kepala protagonis (25,0), pulpen di mulut/wajah (27,0), kepingan emas terangkat (28,0), papan TUKAR UANG di tangan pegawai (39,0), kipas uang muncul di tangan (60,7). Hampir tidak ada prop yang "sudah ada" sebelum disebut | 13,39 | TIDAK | P0 |
| E21 | **Kuantifikasi visual angka**: "jutaan" = hujan bola+uang (3–6), "ribuan tempat" = kota lampu sejauh mata (9,5), emas kecil bertuliskan 金 1g vs kipas uang 10000 besar (28,0; 62,5) — kontras ukuran = nilai. Denominasi terbaca di uang | 14,33 | TIDAK | P1 |
| E22 | **Sistem penomoran lorong ganjil/genap**: papan gantung 1,3,5 kiri / 2,4,6 kanan receding (17,5; 62,5). Wayfinding memberi kedalaman + rasa tempat nyata | 3,4 | TIDAK | P2 |
| E23 | **Detail mesin**: bidang paku titik-titik, pola ombak seigaiha di dasar layar, matahari/ball merah, kolom lampu tombol vertikal, digit berputar seperti slot (12,0–15,4). Mesin punya grafis permukaan sendiri, bukan kotak polos | 3 | SEBAGIAN (tekstur permukaan ada) | P1 |
| E24 | **Lampu marquee chasing + strip langit-langit**: deret bohlam mengelilingi pintu masuk/mesin (7,5; 13,5), strip neon diagonal pink/cyan di langit-langit aula (17,5), 4 bohlam bulat di atas jendela gang (48,0) | 16 | SEBAGIAN | P2 |
| E25 | **Palet = kode lokasi yang kembali**: biru-ungu jalan, emas-merah aula, ungu gang, pink tanjakan masuk. Penonton tahu "di mana" dari warna sebelum membaca papan; set yang dikunjungi ulang mempertahankan paletnya | 16,18 | SEBAGIAN (color script emosi, belum kode lokasi) | P1 |
| E26 | **Set dressing rak bercerita**: boneka beruang/babi plush di rak hadiah (25,0; 32,3), botol warna-blok, kotak pastel berbaris. Tidak ada hewan hidup; plush = satu-satunya "hewan" | 3,7 | TIDAK | P2 |
| E27 | **Properti jalan/gang spesifik**: zebra cross + marka jalan menyala (0,0), lampu lalu lintas hijau, awning bergaris, AC outdoor, tong sampah, peti kayu, tanaman pot foreground, poster dinding, dinding bata ungu (43–48) | 3 | SEBAGIAN | P2 |
| E28 | **Dunia tanpa kendaraan/kepadatan realistis**: jalan kota besar kosong total kecuali sepeda kurir; tidak ada mobil, tidak ada pejalan kaki acak di jalan. Kekosongan disengaja agar karakter+signage dominan | 35 | SEBAGIAN | P2 |
| E29 | **Jejak prop berkelanjutan**: bola tumpah berceceran mengikuti langkah protagonis membawa keranjang (17,9–18,4); di akhir ia memegang emas DAN uang sekaligus (60,7) — ringkasan loophole di dua tangan | 13 | TIDAK | P1 |
| E30 | **Minor character = identitas berkelanjutan**: perempuan tua sanggul+kacamata yang sama muncul di jendela gang (48,0), meja pingpong (54,0), pintu belakang (57,0) — penonton mengenali "orang yang sama" tanpa disebut. Kakek kacamata jackpot (17,5) dan gadis pink adalah crowd sekali pakai | 7,34 | TIDAK | P1 |
| E31 | **Diversitas cast terbaca siluet**: kakek botak kacamata, gadis kecil pink, pria rambut ungu kacamata, pria kumis topi, kurir helm — beda usia/rambut/aksesori, tapi warna kulit semua pucat seragam | 7 | SEBAGIAN | P1 |
| E32 | **Kaki/leg cycle sederhana + glide sepeda**: kaki stik gunting saat jalan, badan bob, ransel ikut memantul (43,9–45,0); pesepeda tidak mengayuh, roda tanpa jari-jari tidak berputar, latar yang bergerak (49,4–52,9). Gerak dunia menggantikan gerak anggota | 11,35 | SEBAGIAN | P1 |
| E33 | **Motion blur/smear selektif**: bola+uang blur saat hujan (4,0–6,0), streak vertikal jackpot (15,9), latar sepeda streak. Blur hanya pada benda cepat, wajah selalu tajam | 14 | TIDAK | P2 |
| E34 | **Parallax tracking sepeda**: gedung/signage foreground melintas lebih cepat dari latar, pegawai masuk frame kanan sambil memegang emas (51,7–52,9) — serah-terima prop dalam gerak kamera | 19,35 | Bible ADA parallax, v4 SEBAGIAN | P1 |
| E35 | **Push-in ganda pembuka**: kamera mendorong masuk 0–2,7 dtk sementara protagonis+polisi juga mendekat/membesar; papan larangan tumbuh jadi foreground. Hook = perubahan skala terus-menerus, bukan frame statis bagus | 19,28 | SEBAGIAN | P1 |
| E36 | **Frame pertama lemah sebagai thumbnail**: protagonis mungil di bawah, wajah tak terbaca, papan kecil (0,0). Video mengandalkan gerak+caption, bukan cover. Untuk platform yang memilih cover otomatis ini risiko | 28 | Kita: hook gambar pertanyaan — pertahankan | JANGAN |
| E37 | **Micro-beat setelah dialog selesai**: sesudah "tahu." pegawai bergeser ke senyum licik side-eye dan menahannya sampai frame terakhir (63,9–64,3) — jawaban sebenarnya ("dia tahu") disampaikan wajah, tanpa kata | 9,30 | TIDAK | P0 |
| E38 | **Bookend karakter**: polisi+papan larangan di detik pertama kembali sebagai polisi cuek ber-not-musik di akhir (59–60); pegawai presentasi (7,5) menutup video (63,4). Semua wajah penting diperkenalkan sebelum dibutuhkan | 30 | SEBAGIAN | P1 |
| E39 | **Jarak fisik = diagram hukum**: pemisahan legal digambar sebagai perjalanan ruang — aula → keluar → gang → jendela tanpa nama → sepeda → toko lain → pintu belakang. Abstraksi "pihak ketiga" menjadi rute yang bisa diikuti mata | 29,33 | TIDAK | P1 |
| E40 | **Humor literalitas**: meja pingpong sungguhan di tengah jalan (54,0), kotak sepeda bertuliskan EMAS besar-besar (51,0), papan "?" (E16), not musik polisi (E15). Metafora tidak dijelaskan, dimainkan fisik | 33 | TIDAK | P1 |
| E41 | **Pertanyaan penutup = umpan komentar tanpa CTA**: "Jadi apakah ini judi?" dilempar ke penonton, jawaban ditolak pegawai. Komentar adalah satu-satunya tempat menjawab | 30,31 | SEBAGIAN | P1 |
| E42 | **Signage sengaja terpotong tepi frame**: TUKAR HADIAH, HOKI TERUS! hampir selalu bleed keluar frame (20,0; 62,5), tangan pegawai terpotong di penutup. Dunia terasa lebih besar dari frame; keterbacaan penuh dikorbankan | 4,36 | Bible kita melarang label terpotong — versi terkendali saja | P2 |
| E43 | **Zona aman platform dilanggar**: caption di 48–78% + signage tepi atas berisiko tertutup UI Shorts/FB (judul, tombol kanan, deskripsi bawah). Wajah aman di tengah, teks tidak | 22 | Bible ADA subtitle aman UI — pertahankan | JANGAN |
| E44 | **Aksesibilitas lemah**: caption 1 kata = beban baca tinggi, tanpa label pembicara, makna bergantung warna/neon berkedip jackpot (15,7) dan teks kecil aksara asing. Burned-in caption satu-satunya bantuan | 21 | Kita bisa unggul (kapsul+highlight) | P1 |
| E45 | **Langit/waktu**: selalu malam, bulan halo + awan ungu pipih bergaya (9,5), tanpa jam/penanda waktu lain; interior terasa tanpa waktu. Satu kondisi cahaya untuk seluruh video | 16 | Bible kita punya matriks kondisi — lebih luas | P2 |
| E46 | **Encode terlihat**: gradasi langit ungu banding/blocking di 720p 1,95 Mbps, tanpa grain, metadata file kosong (tanpa judul), BT.709. Ketajaman outline selamat karena kontras tinggi, gradasi halus yang kalah | — | Kita unggul (master 1080p ≥16 Mbps) | JANGAN |
| E47 | **Outline berjenjang**: kontur luar tebal cokelat-ungu gelap (bukan hitam murni), garis interior tipis (hidung, gigi, jari). Ketebalan kontur relatif konsisten terhadap ukuran karakter di layar | 10 | SEBAGIAN | P2 |
| E48 | **Tangan berubah warna/bentuk per karakter**: tangan pegawai putih seperti sarung tangan, protagonis sewarna kulit, jari kadang 3 garis, tangan hilang di balik keranjang/konter tanpa masalah kontinuitas | 12 | SEBAGIAN | P2 |

## Catatan audio yang jelas (di luar fokus, untuk tim audio)

- Not musik melayang di polisi (59–60 dtk) menyiratkan siulan/cuek —
  visual mengklaim bunyi diegetik; layak dicek apakah siulan benar ada
  di mix atau hanya ikon.
- Mulut flap generik (E14) berarti dialog pegawai tidak butuh viseme;
  bila kita memakai voice karakter sungguhan, standar bible kita
  (viseme CU) tetap lebih tinggi.

## Urutan adopsi tambahan yang disarankan

P0 dulu: caption mengikuti subjek (E1), tint kulit per set (E3),
turnaround+OTS terbukti (E5, E6), eye-lead pupil (E11), signage dua
lapis bahasa (E17), penanda lokalisasi protagonis untuk AS (E18),
prop muncul saat disebut (E20), micro-beat wajah sesudah dialog
(E37). Lalu P1: tatapan kamera, ikon emosi, kuantifikasi visual,
palet kode lokasi, kontinuitas minor character, humor literal,
diagram ruang. Jangan tiru: thumbnail frame pertama lemah (E36),
pelanggaran zona aman (E43), lip-sync flap (E14), encode banding
(E46), contact shadow hilang interior (koreksi 2).
