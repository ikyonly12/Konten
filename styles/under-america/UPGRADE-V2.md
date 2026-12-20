# UPGRADE V2 — Under America

Dokumen upgrade dari v1 (episode 1 "The Invisible River Under Your Street",
60,8 dtk) ke standar v2. Sumber: audit penuh 2026-12-20 (frame tiap 2 dtk,
frame-diff 1823 pasangan frame, luma, loudnorm, energi audio, transkrip vs
naskah, cek fakta EPA) + referensi visual Threads yang dipilih user.
Bible yang berlaku sehari-hari adalah `STYLE.md` (sudah v2); dokumen ini
mencatat **kenapa** standarnya berubah dan angka pastinya. Gate penegaknya:
`core/gates/gate_v2.py` (dijalankan pada MP4 final; `--strict` untuk sign-off
upload). Voice terkunci tidak berubah: Kokoro-82M lokal, `am_michael`.

## Temuan audit v1

Angka dasar v1: 1080×1920, 30fps, 1824 frame, 60,80 dtk, −14,02 LUFS,
TP −2,14 dBTP, LRA 2,6 LU, bitrate 5,86 Mbps. Gerakan tengah video sehat
(frame-diff 3,4–6,7), tetapi:

### FATAL
1. **Suara robotik, salah dengar di titik penting.** Piper datar; transkrip
   mesin: "But rain"→"Put rain", "drain at your curb"→"drain of your curb",
   CTA "Tell me your city"→"See your city". WER total 3,03% lolos gate lama,
   tetapi kesalahannya semantik di payoff+CTA.
2. **Sepertiga bawah frame kosong.** Bottom-40% luma 40–66 (payoff 40–46 dtk
   ~41, near-black 22%). Subjek hidup di pita tengah; frame berat di bawah.
3. **5 detik terakhir beku.** 55–60 dtk frame-diff mean 0,14, 97% near-static.
   End card statis membunuh loop dan retensi.

### MAJOR
4. **Hook teks + subtitle mengulang kalimat sama** 0–5 dtk (frame-diff 0,99,
   terlambat selain akhir); dua blok teks besar menutup scene.
5. **Label tertutup/terpotong:** SEWER tertutup plate subtitle (0–16 dtk),
   STORM terpotong tepi kanan (~8–12 dtk), ghost label transparan ~28 dtk,
   "TREATMENT PLANT"/"MAPLE CREEK" terpotong tepi.
6. **Loop tidak mulus secara isi:** first-vs-last mean abs diff 16,89; kamera
   kembali, isi frame tidak (teks hook vs "ONLY RAIN", posisi aktor beda).
7. **Manusia kaku/tidak terbaca:** figur blok tanpa aksi berarti; anak
   mancing tidak terbaca sedang mancing.
8. **Audio datar:** LRA 2,6 LU, RMS per 5 dtk hanya −15,7…−18,3 dB; stem
   musik/ambience/foley tidak membentuk arc, tidak ada hening sebelum payoff.
9. **Pace lambat:** ±132 kata/60,8 dtk ≈ 130 wpm; hook baru selesai ~12 dtk.

### MINOR
10. Awan/burung goresan, pohon lollipop low-poly, bayangan palsu — konsisten
    tapi belum memanjakan mata.
11. Subtitle chunk memotong frasa canggung ("exits. Toilet and sink",
    "drain, because that drain"), highlight kata kadang acak.
12. Fakta inti benar (EPA: stormwater umumnya tanpa treatment langsung ke
    water body; combined sewer ±40 jt orang/772 komunitas) tetapi "in most
    American towns" + "nearest creek" menyederhanakan berlebihan.
13. CTA "I'll map what's under it next" menjanjikan riset per kota yang berat
    ditepati tanpa template data kota.
14. Bitrate master 5,86 Mbps rendah untuk 1080×1920; gradasi tanah rawan
    banding setelah kompresi platform.

Yang sudah kuat dan dipertahankan: format & loudness, gerakan tengah video,
subtitle kontras tinggi, dua pipa berlabel sebagai ide visual, struktur naskah
(hook → kontras → payoff personal → kalimat memori → CTA seri).

## Referensi visual (Threads, pilihan user)

- **Satu aksen, satu fokus per frame** — mata langsung tahu harus melihat apa;
  sisanya pendukung yang tenang.
- **Pastel bersih** — palet terang lembut, permukaan rapi, tidak ada area
  cokelat gelap besar yang mati.
- **Infografis hidup** — label, panah, angka, dan jalur adalah bagian dari
  scene yang bergerak, bukan tempelan statis.
- **Subtitle kapsul kata kunci** — kapsul ringkas, kata kunci ter-highlight,
  tidak menutup subjek/label.
- **Kamera menjelaskan** — gerakan kamera adalah kalimat penjelasnya:
  mendekat = "lihat ini", mengikuti aliran = "ke sini perginya", menarik
  mundur = "dan ini gambaran besarnya".

## Standar v2 (wajib; angka = ambang gate)

### Komposisi & warna
- **Permukaan di 55–65% tinggi frame.** Tanah/strata di bawahnya lebih tipis,
  terang, dan berdetail (tekstur, batu, akar, pipa berlabel) — tidak ada
  sepertiga frame yang kosong. Gate: bottom-40% luma median ≥75, p25 ≥65
  (sampel tiap 2 dtk). v1: median 58,5.
- **Satu aksen warna per beat** (mis. biru air) di atas pastel bersih;
  aksen kedua hanya untuk kontras yang memang diceritakan (sewer vs storm),
  dan itu pun satu pasang tetap sepanjang episode.
- **Satu fokus per frame:** subjek kecil yang diikuti (tetes/koin/sinyal)
  selalu yang paling kontras/bergerak; elemen lain tidak bersaing.
- Detail permukaan memanjakan mata: tekstur prosedural tetap, tetapi bentuk
  sederhana harus rapi (awan/burung/pohon distilisasi konsisten, bukan
  goresan asal); bayangan kontak koheren satu arah cahaya per shot.

### Infografis hidup & label
- Label/panah/angka menempel pada objeknya, ikut bergerak bersama kamera,
  muncul dengan animasi singkat (draw-in/pop) saat pertama disebut narasi,
  lalu tenang — tidak berkedip, tidak ghost transparan setengah jalan.
- **Safe-margin label:** seluruh label di dalam margin ≥48 px dari tepi
  kiri/kanan, di luar zona UI platform (kanan bawah, bawah) dan tidak pernah
  tertutup subtitle kapsul. Label aktif tidak boleh ditimpa elemen teks lain.
  Gate: still tiap ~5 dtk diekstrak untuk cek visual (`--labels-ok`).
- Maksimal dua label besar aktif bersamaan; label lama memudar penuh atau
  mengecil jadi penanda, bukan tertinggal setengah transparan.

### Subtitle kapsul kata kunci
- Kapsul ringkas (pill) di zona aman bawah-tengah, chunk mengikuti frasa
  alami (jangan memotong di tengah frasa; chunk baru mulai di batas klausa).
- **Satu kata kunci ter-highlight per kapsul** — kata yang sedang
  "dijelaskan" scene (benda/angka/kontras), bukan acak.
- Hook teks frame pertama **3–5 kata saja** dan tidak mengulang subtitle;
  chunk subtitle pertama boleh ditahan sampai hook teks pergi (±1,5 dtk).
  Tidak ada dua blok teks besar bersamaan menutup scene.

### Kamera menjelaskan
- Setiap gerakan kamera punya maksud naratif yang bisa disebut satu kalimat
  (mendekat/mengikuti/menarik mundur/mengintip ke bawah). Kamera tidak diam
  >2 dtk tanpa gerakan subjek yang jelas; tidak ada pan dekoratif.
- Beat visual baru minimal tiap ~5 dtk (key kamera/scene), subjek tidak
  pernah hilang dari frame saat disebut narasi.

### Akhir bergerak + loop isi
- **Gerakan berlanjut sampai frame terakhir:** hujan/aliran/aktor tetap hidup
  selama CTA; kamera bergerak pulang sambil CTA diucapkan. Tidak ada end
  card statis. Gate: frame-diff 5 dtk terakhir mean ≥1,2 (sampel 10 fps),
  near-static ≤40%. v1: 0,59 / 76%.
- **Loop isi, bukan cuma loop kamera:** fase semua aktor (mobil, orang,
  hewan, partikel, air) terkunci agar frame terakhir = frame pertama;
  teks hook/CTA crossfade terencana ke keadaan awal. Gate: first-vs-last
  mean abs diff ≤8 dan ≥88% piksel mirip (≤10 luma). v1: 16,89 / 79,8%.

### Manusia: terbaca atau dihilangkan
- Manusia hanya muncul bila pose/aksinya terbaca dalam <1 dtk dari still
  (joran melengkung + ikan melompat dekat, menyapu dengan sapu menyentuh
  tanah, dsb) dan ada animasi aksi, bukan figur blok diam.
- Bila tidak bisa terbaca dengan budget scene, **hilangkan manusia** —
  fokus benda/infrastruktur lebih kuat daripada figur kaku.

### Audio: dinamika + hening sebelum payoff
- Voice terkunci **Kokoro-82M `am_michael`** (Apache 2.0), satu narator seri.
- **Dinamika per fase:** musik/ambience/foley membentuk arc (permukaan
  terang → bawah tanah tegang → payoff lega), ducking terasa di bawah suara.
  Gate: LRA ≥4 LU (v1: 2,6), integrated −14±1 LUFS, TP ≤−1 dBTP.
- **Hening 0,3 dtk sebelum kalimat memori/payoff** — musik+ambience turun
  nyaris nol, lalu kalimat memori masuk bersih. Momen diam ini disengaja
  dan ditandai di naskah/timing, bukan jeda antar kalimat yang panjang.
- **Verbatim payoff & CTA:** transkrip STT master wajib memuat kalimat
  payoff dan CTA persis kata-per-kata (gate per kalimat kunci, bukan WER
  total). Salah dengar semantik di titik mana pun yang disebut = retake
  baris itu, bukan lolos karena WER kecil.

### Pace & naskah
- **150–170 wpm** keseluruhan (gate dari naskah+durasi; v1 ≈130). Potong
  kalimat setup, jeda antar kalimat pendek dan disengaja.
- Hook selesai ≤3 dtk, payoff personal sebelum 45 dtk, kalimat memori +
  CTA di 10 dtk terakhir sambil kamera pulang.
- Naskah ±140–170 kata untuk 55–65 dtk pada pace di atas.

### Fakta berkualifikasi
- Klaim umum wajib berkualifikasi di naskah, bukan hanya deskripsi:
  "in most towns with separate pipes", tujuan air disebut generik yang benar
  ("straight to a creek, river, or lake — untreated") kecuali episode memang
  tentang satu kota. Sumber (EPA dsb) dicantumkan di deskripsi/pin.
- Pisahkan fakta vs dramatisasi di paket episode; janji CTA harus bisa
  ditepati dengan template yang ada — lunakkan janji bila belum ada
  (mis. "tell me your city" tanpa janji peta per kota, sampai template siap).

### Encode master
- 1080×1920, 30fps, H.264 + AAC, **bitrate ≥8 Mbps** (target 10–14 Mbps,
  CRF rendah) agar gradasi pastel/tanah tidak banding setelah kompresi
  platform. Gate: `encode.master`. v1: 5,86 Mbps.

## Gate v2

`core/gates/gate_v2.py <mp4> --script naskah.txt --transcript stt.txt
--payoff "..." --cta "..."` memeriksa: area kosong bawah (luma bottom-40%),
gerakan 5 dtk terakhir (frame-diff), loop isi (diff frame pertama vs
terakhir), pace wpm, verbatim payoff/CTA dari transkrip, dinamika audio
(LUFS/TP/LRA), encode master, dan mengekstrak still tiap ~5 dtk untuk cek
manual safe-margin label (`--labels-ok` setelah dilihat; `--strict` membuat
MANUAL/SKIP ikut menggagalkan — pakai untuk sign-off upload).
Ambang bisa dioverride via env `GATE2_*`, tetapi mengubah ambang untuk
meloloskan episode harus dicatat alasannya di laporan episode.

Hasil pada v1 (2026-12-20, MP4 1080×1920 final episode 1): **FAIL 7 titik,
persis temuan audit** — `visual.bottom_empty` (median 58,8 / p25 54,5),
`visual.last5_motion` (diff 0,59, near-static 76%), `visual.loop_content`
(diff 16,92, mirip 79,8%), `pace.wpm` (132 kata/60,8 dtk = 130 wpm),
`audio.verbatim.cta` ("Tell me your city" tidak terdengar verbatim;
payoff PASS), `audio.dynamics` (LRA 2,6 LU; LUFS/TP lolos),
`encode.master` (5,86 Mbps); `labels.safe_margin` MANUAL (12 still
diekstrak). Episode v2 pertama wajib PASS `--strict` sebelum upload.
