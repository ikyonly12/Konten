# CERPUNG BENCHMARK 30 DETIK — Checklist Audit 88 Temuan Pachinko

Template audit kosong. **Tidak ada status yang diklaim di dokumen ini** —
kolom Status diisi auditor setelah benchmark selesai dirender, dengan
bukti terukur (timestamp/frame/angka/file hasil ukur) di sampingnya.

Sumber temuan (branch `cerpung`):
- `styles/cerpung/PACHINKO-GAP-ANALYSIS.md` — temuan **1–40**
- `styles/cerpung/PACHINKO-EXTRA-FINDINGS.md` — temuan **E1–E48** + 4 koreksi
- Angka audio rinci dirujuk dari ringkasan bedah audio di gap §5
  (`PACHINKO-AUDIO-DISSECTION.md`)

Referensi pachinko: 64,32 dtk, 720×1280, 30fps, 1929 frame.
Benchmark kita: **30 dtk**. Aturan skala: hitungan total (shot, kata,
set, kalimat) diskalakan ×30/64,32 ≈ 0,47; laju, persentase, sudut,
loudness, dan durasi per beat **tidak** diskalakan. Target turunan 30 dtk
ditulis di kolom verifikasi; kolom target selalu angka pachinko asli.

## 4 koreksi yang mengalahkan bunyi temuan asal

1. Posisi caption **tidak tetap** 83–87% — anchor mengikuti subjek,
   y ±48–78% (→ E1, mengoreksi 21).
2. Contact shadow interior pachinko sering **tidak ada** — kita wajib
   mempertahankannya, jangan mundur (→ 38).
3. Loop visual pachinko **tidak mulus** (CU aula → potong keras ke EWS
   jalan); yang melingkar hanya cerita/pertanyaan (→ 30, 31).
4. Refleksi lantai aula **tidak terbukti**; pantulan nyata hanya jalan
   basah + gang, interior karpet matte (→ 15).

Temuan berprioritas **JANGAN** (E14, E36, E43, E46) dinilai terbalik:
lulus = kelemahan pachinko itu **tidak** ada di benchmark kita.

## Peralatan verifikasi standar

- `ffprobe` format/durasi/bitrate; PySceneDetect (threshold 27) hitung shot/cut.
- ffmpeg contact sheet 1fps + strip 8–10fps untuk aksi (lengan, eye-lead,
  prop-sync, micro-beat).
- OpenCV frame-diff gray **180×320** (skala sama dengan ukur pachinko —
  angka skala lain tidak sebanding), saturasi/value HSV, optical flow.
- faster-whisper kata-per-kata untuk wpm, jeda, sinkron caption/prop.
- loudnorm 2-pass (LUFS-I, TP, LRA), librosa onset/tempo/RMS per 4 dtk.
- Audit data/kode scene: variansi sudut sendi, inventaris pose/ekspresi/
  turnaround, daftar signage, hitungan instansi partikel/produk.
- Uji thumbnail resize 270×480 dan 180×320; overlay zona aman UI
  Shorts/FB untuk teks.

## Tabel per aspek vs pachinko

| Aspek (jumlah temuan) | Angka pachinko (64,32 dtk) | Target turunan benchmark 30 dtk | Verifikasi ringkas | Status |
|---|---|---|---|---|
| A. Struktur, hook, storytelling (11: 28–33, 40, E38–E41) | Hook paradoks 0–2,7 dtk; re-hook tiap ±8–10 dtk; callback persis 32→63 dtk; 19 kalimat = 19 beat; tanpa CTA | Hook ≤2,5 dtk; ≥2 re-hook (±9 dan ±19 dtk); 1 callback verbal+visual; ±9 kalimat/beat; 0 CTA | Beat sheet vs whisper + contact sheet 1fps; cocokkan frasa callback kata-per-kata |  |
| B. Shot, kamera, edit, komposisi (11: 1, 19, 20, 36, 39, E6–E8, E10, E34, E35) | 36 shot, rata-rata 1,8 dtk, rentang 0,6–3,7, 35 cut; flow tracking 3–6 px/frame @180w, dialog CU 0,1–0,9 | ≥17 shot, rata-rata ≤1,8 dtk, shot terpanjang ≤3,7 dtk; ≥4 jenis shot katalog; ≥80% cut di batas frasa | PySceneDetect thr 27 + daftar shot; optical flow per shot; cut vs word timestamps |  |
| C. Set, densitas, signage, dunia (11: 2–4, E16, E17, E22–E24, E26–E28) | ±8 set; ratusan produk/jendela instansi; ≥7 papan plot terbaca; bidang kosong kecil | ≥4 set/zona + 1 kunjungan ulang sudut baru; ≥100 instansi latar; ≥4 papan plot + lapis ambien; bidang kosong ≤⅓ frame | Contact sheet per set; hitung instansi di data; inventaris signage + still terbaca thumbnail |  |
| D. Karakter, ekspresi, akting, lengan (19: 7–12, E5, E9, E11–E14, E18, E19, E30–E32, E37, E48) | Cast ±8 + crowd; kepala 40–50% badan, CU wajah ±45% lebar; ≥12 ekspresi; siku 60–120°, lag antar segmen 2–4 frame | ≥4 peran + crowd; CU wajah ≥35% lebar; library ≥12 ekspresi & ≥12 pose, ≥6 terpakai; variansi siku wave >0,15 rad | Strip 8–10fps aksi; audit data sendi/pose/ekspresi; ukur lebar wajah di still CU |  |
| E. Cahaya, warna, refleksi, outline (11: 15–18, 37, 38, E3, E4, E25, E45, E47) | Saturasi mean 136/255, value 176/255; neon pink/cyan/emas/ungu; tint kulit berubah per set; refleksi hanya jalan basah | Saturasi/value mendekati 136/176; ≥3 hue aksen; tint wajah beda terukur di ≥3 set; contact shadow 2 lapis di semua set | OpenCV HSV per set; sampel warna wajah per set; still interior/eksterior |  |
| F. Partikel, prop, insert, ikon, dunia hidup (11: 5, 6, 13, 14, 34, 35, E15, E20, E21, E29, E33) | Burst ratusan bola/uang; insert full-frame 0,6–1,1 dtk; prop muncul saat kata benda disebut; crowd bereaksi serempak | ≥1 burst payoff ≥100 partikel terhitung; ≥1 insert; ≥3 prop interaksi; prop-sync ≤9 frame dari kata | Hitung partikel frame puncak; strip aksi + word timestamps; still insert/ikon |  |
| G. Teks & caption (7: 21, 22, E1, E2, E42–E44) | 1 kata/tampil, huruf 40–50px @720w, anchor y 48–78% mengikuti subjek, sinkron kata (median +0,01 dtk) | 1 kata aktif (atau kapsul+highlight), huruf 60–75px @1080w, anchor bergerak dalam zona aman, sinkron ±2 frame | Whisper vs caption timestamps; overlay zona aman; still caption di ≥4 timestamp |  |
| H. Audio: VO, musik, SFX, loudness (5: 23–27) | VO 139 kata, 130 wpm, 0–63,5 dtk; musik ±112 BPM tanpa celah >0,25 dtk; −14,41 LUFS-I, TP −0,63, LRA 3,8; ducking pita rendah −3,3 dB saat VO; SFX diegetik nyaris nol (15/302 onset di luar kata) | VO 60–68 kata, kata pertama ≤0,1 dtk, ekor ≤0,8 dtk; bed kontinu + ducking 3–6 dB; −14±1 LUFS, TP ≤−1,5 (lebih aman), LRA ≥4; SFX per aksi utama (melampaui pachinko) | Whisper wpm/jeda; loudnorm; librosa onset/RMS; dengar + ukur ducking stem |  |
| I. Platform & encode (2: E36, E46) | Frame pertama lemah sebagai thumbnail; 720p 1,95 Mbps, gradasi langit banding | Frame pertama wajah+hook terbaca di 270×480; master 1080×1920 ≥16 Mbps tanpa banding terlihat | Resize thumbnail frame 0; ffprobe bitrate; still gradasi langit |  |

Total aspek A–I = 11+11+11+19+11+11+7+5+2 = **88 temuan**.

## Tabel 88 temuan

Prioritas mengikuti dokumen sumber: P0 wajib · P1 naik kelas ·
P2 pelengkap · JANGAN jangan ditiru.

| # | Temuan | Target angka pachinko | Cara verifikasi di benchmark 30 dtk | Status |
|---|---|---|---|---|
| 1 · P0 | Beat visual rapat, shot pendek | 36 shot/64 dtk, rata-rata 1,8 dtk, rentang 0,6–3,7; tak ada 3 dtk tanpa gambar baru | PySceneDetect thr 27: ≥17 shot, rata-rata ≤1,8 dtk, shot terpanjang ≤3,7 dtk, maks 4 dtk tanpa beat visual baru |  |
| 2 · P0 | Banyak set + kunjungan ulang sudut baru | ±8 set/64 dtk | ≥4 set/zona dalam 30 dtk + ≥1 set dikunjungi ulang dari sudut berbeda; daftar set dari contact sheet |  |
| 3 · P0 | Densitas set (baris receding, rak/jendela ratusan, pola lantai, strip lampu konvergen) | Instansi latar ±ratusan per set besar | Hitung instansi di data (≥100 gabungan produk/jendela/bohlam); bidang kosong ≤⅓ frame di still tiap set |  |
| 4 · P0 | Signage in-world bercerita | ≥7 papan plot terbaca (nama tempat, tukar hadiah, pintu belakang, ikon larangan, simbol mata uang, nomor) | Inventaris signage di data: ≥4 papan plot terbaca di thumbnail 270×480 tanpa bantuan VO |  |
| 5 · P1 | Insert grafis full-frame sebagai punctuation | Insert 0,6–1,1 dtk (layar angka/jackpot sunburst) | ≥1 insert 0,6–1,1 dtk, sinkron SFX; ukur durasi dari daftar shot |  |
| 6 · P1 | Thought-bubble + ikon "?" + ikon larangan (bahasa komik) | Ikon pop-in; bubble di punchline | ≥1 bubble/ikon komik, pop-in overshoot 6–8 frame di strip 10fps |  |
| 7 · P1 | Cast besar + crowd latar | ±8 karakter + crowd | ≥4 peran terbaca siluet + crowd latar; inventaris rig parametrik, crowd bukan rig penuh semua |  |
| 8 · P0 | Kepala besar, wajah CU terbaca ponsel | Kepala ±40–50% tinggi badan; CU wajah ±45% lebar frame | Ukur still: rasio kepala tercatat; ≥1 CU emosi wajah ≥35% lebar frame |  |
| 9 · P0 | Ekspresi banyak dan bernama | ≥12 ekspresi teramati (grin, gasp, deadpan, side-eye, blush, alis asimetris, dll.) | Library mata×alis×mulut×blush ≥12 kombinasi bernama di data; ≥6 muncul di render |  |
| 10 · P1 | Shading wajah sferis + blush + highlight | Gradasi volume wajah, bukan flat | Still CU: gradasi radial + blush + highlight hidung/pipi terlihat di ≥2 kondisi cahaya |  |
| 11 · P0 | Akting tubuh penuh per beat | Bounce/squash, lari, duduk, angkat dua tangan, menunjuk, presentasi, shrug, tangan terkatup | Pose library ≥12 di data; ≥6 aksi tubuh berbeda terpakai, terdaftar per beat |  |
| 12 · P0 | Lengan lentur 3 segmen (siku hidup) | Siku 60–120°, tekuk residual 10–20° saat lurus, lag bahu→siku 2–4f, siku→pergelangan 2–3f, arc + overshoot | Audit data: variansi sudut siku wave >0,15 rad, tak ada segmen konstan >12f saat beraksi, rentang siku wave −0,2…−1,1 rad; strip 10fps wave/tunjuk/pegang |  |
| 13 · P1 | Prop interaksi beragam | ≥5 jenis (keranjang, kepingan, uang, sepeda, kenop) | ≥3 prop interaksi terpakai, swap tepat saat kontak tangan |  |
| 14 · P0 | Partikel payoff masif | Hujan ±ratusan bola + uang flutter + confetti jackpot | ≥1 burst payoff ≥100 partikel terhitung di frame puncak, terseed/deterministik |  |
| 15 · P1 | Refleksi lantai (koreksi 4: hanya eksterior basah) | Pantulan vertikal karakter+signage di jalan basah/gang; interior karpet matte tanpa pantulan | Refleksi/streak hanya di permukaan basah eksterior; interior tidak diklaim glossy; still pembanding |  |
| 16 · P1 | Neon multi-hue + bloom + flicker | Pink/cyan/emas/ungu, flicker papan | ≥3 hue aksen per palet set; flicker terseed tercatat di data; bloom tidak membakar wajah |  |
| 17 · — | Light shaft panggung + spotlight lantai presentasi | Shaft dari atas karakter presentasi | ≥1 momen shaft/spotlight presentasi; still + data beam |  |
| 18 · P1 | Saturasi/value tinggi, frame "permen" | Saturasi mean 136/255, value 176/255 | OpenCV HSV seluruh video: laporkan mean saturasi/value vs 136/176; uji thumbnail 270×480 |  |
| 19 · P0 | Katalog kamera beragam | EWS aerial, tracking samping, push-in punchline, insert, reframing per pembicara; flow tracking 3–6 px/f @180w | ≥4 jenis shot katalog terpakai; optical flow per shot dilaporkan; aerial hanya bila yaw budget lulus |  |
| 20 · P0 | Cut-on-action + punch-zoom, tanpa dissolve | Hard cut dominan, match arah gerak antar set | Semua transisi hard cut/punch-zoom; cut antar set di 60–80% gerak aksi; 0 dissolve/fade |  |
| 21 · P0 | Caption 1 kata sinkron VO (koreksi 1: anchor bergerak, lihat E1) | 1 kata/tampil (kadang 2), huruf 40–50px @720w, outline tebal, sinkron median +0,01 dtk | Kata aktif per tampil (atau kapsul+highlight kata), huruf 60–75px @1080w, sinkron ±2 frame vs whisper |  |
| 22 · P1 | Tiga lapis teks (in-world + caption + insert) | 3 lapis teks hidup bersamaan tanpa tabrakan zona | Hierarki teks per shot terdaftar; still cek tak ada tabrakan caption/signage/insert |  |
| 23 · P0 | VO narator orang-kedua kontinu | 139 kata, 130 wpm, kata pertama 0,00 dtk, berakhir 63,52 (ekor 0,8 dtk), jeda median 0,34 dtk | Whisper: 60–68 kata, wpm dilaporkan vs 130, kata pertama ≤0,1 dtk, ekor ≤0,8 dtk |  |
| 24 · P0 | Dialog karakter dikutip + CU pembicara | Kutipan dialog dalam narasi; register F0 139 Hz deadpan → 336 Hz dialog terkeras | ≥1 kutipan dialog voice beda/register beda + cut CU reaksi; kontras register terukur/didengar |  |
| 25 · P0 | Musik bed kontinu | ±112 BPM, tanpa celah hening >0,25 dtk, ducking terbukti −3,3 dB pita rendah saat VO | Bed 0–30 dtk tanpa celah >0,25 dtk; ducking 3–6 dB di bawah VO terukur di stem; lisensi trek tercatat |  |
| 26 · P1 | SFX diegetik per aksi | Inferensi awal onset 4,7/dtk; bedah audio: SFX nyaris nol (15/302 onset di luar kata) — peluang melampaui | SFX untuk tiap aksi utama (langkah, prop, payoff), onset sejajar beat visual; daftar SFX per timestamp |  |
| 27 · P0 | Loudness platform | −14,41 LUFS-I, TP −0,63 dBTP, LRA 3,8 | loudnorm: −14±1 LUFS-I, TP ≤−1,5 dBTP, LRA ≥4; RMS per 4 dtk dilaporkan |  |
| 28 · P0 | Hook paradoks sebelum judul | 0–2,7 dtk klaim+ikon+figur otoritas | Hook gambar pertanyaan ≤1 dtk + paradoks verbal kalimat pertama, selesai ≤2,5 dtk |  |
| 29 · P1 | Struktur follow-the-object mengelilingi sistem | 1 benda diikuti sampai loop sistem tertutup | Beat sheet: benda/jalur yang sama diikuti ≥3 set sampai kembali/tertutup |  |
| 30 · P0 | Callback punchline persis + pertanyaan penutup (koreksi 3: loop cerita, bukan komposisi) | Frasa sama di ±32 dtk dan ±63 dtk | Frasa callback kata-per-kata sama di tengah dan akhir; frame akhir bergerak (frame-diff 5 dtk terakhir dilaporkan) |  |
| 31 · — | Tanpa CTA/end-screen | 0 CTA, akhir punchline + lambaian | 0 CTA subscribe/end-screen; akhir = punchline/reaksi bergerak |  |
| 32 · P0 | Re-hook tengah berkala | Pertanyaan baru tiap ±8–10 dtk | ≥2 re-hook terjadwal di beat sheet (±9 dan ±19 dtk), terverifikasi di naskah+render |  |
| 33 · P1 | Metafora visual mengganti penjelasan abstrak | Pingpong bolak-balik, pintu belakang | ≥1 metafora visual dimainkan fisik, bukan dijelaskan VO |  |
| 34 · P2 | Crowd latar bereaksi | Kaget serempak saat jackpot | ≥1 beat reaksi crowd sinkron (swap ekspresi serempak) |  |
| 35 · P2 | Kendaraan/gerak dunia | Sepeda melintas diikuti kamera | ≥1 prop/kendaraan bergerak melintas + kamera mengikuti/parallax |  |
| 36 · P2 | Wajah menembus tepi frame | CU terpotong tepi untuk energi | ≥1 CU reaksi crop tepi 10–20%; dialog penting tidak terpotong |  |
| 37 · P1 | Kontras karakter vs latar per set | Kostum kontras nilai/warna latar tiap set | Sampel nilai karakter vs latar per set dilaporkan; siluet terbaca di thumbnail |  |
| 38 · — | Contact shadow (koreksi 2: pachinko sering absen interior — kita pertahankan) | Kaki melayang di karpet 17,5/25,0/62,5 dtk | Contact shadow 2 lapis hadir di semua set termasuk interior; still kaki per set |  |
| 39 · P0 | Ritme edit mengikuti kalimat | Cut ≈ batas frasa VO; informasi baru tiap ±3,4 dtk | ≥80% cut dalam ±0,2 dtk batas frasa whisper; shot list diturunkan dari word timestamps |  |
| 40 · P1 | Padat tanpa filler | 64 dtk, 19 kalimat = 19 beat, 0% hening | ±9 kalimat/beat dalam 30 dtk, 0 beat filler; % reaksi/hening dilaporkan (pembeda kita) |  |
| E1 · P0 | Caption anchor mengikuti subjek | y 48–78% (62% @0,0; 55% @13,5; 48% @32,3; 65% @50,7), x mengikuti pembicara | Anchor caption bergerak mengikuti subjek di ≥4 timestamp sampel, tetap dalam zona aman UI |  |
| E2 · P1 | Tipografi caption | Huruf kecil kecuali nama, tanda baca dipertahankan, rounded bold, outline+drop-shadow, tanpa highlight warna kata benda | Gaya kapitalisasi konsisten terdaftar; tanda baca utuh; outline+shadow terbaca di thumbnail |  |
| E3 · P0 | Tint kulit mengikuti cahaya set | Lavender-biru jalan, peach aula, pink-merah bawah papan, pucat ungu gang | Sampel warna wajah beda terukur di ≥3 set; rim identitas tetap |  |
| E4 · P1 | Key light wajah selalu frontal | Wajah terbaca penuh walau profil/membelakangi sumber | Still wajah per set: fitur terbaca penuh, tidak ada wajah gelap sebelah |  |
| E5 · P0 | Turnaround karakter | ≥5 arah per karakter (depan, 3/4, profil, belakang, belakang-3/4) | Library ≥5 arah karakter utama di data; ≥4 arah terpakai di render |  |
| E6 · P1 | Over-shoulder dialogue coverage | Punggung foreground ±40% frame kiri, lawan kecil di balik konter | ≥1 shot OTS punggung 30–45% frame; kedalaman dialog tanpa CU terus-menerus |  |
| E7 · P1 | Foreground occluder/bokeh | Lapis depan di pembuka, insert, OTS, jalan/sepeda | ≥50% shot punya lapis depan (occluder/blur tepi); contact sheet ditandai |  |
| E8 · P1 | One-point perspective berulang | Titik hilang tengah di ≥5 set (jalan, aerial, lorong, tanjakan, gang) | ≥2 set one-point karakter di sumbu; still per set |  |
| E9 · P1 | Tatapan langsung ke kamera | ≥4 momen (presentasi, CU kaku, penutup, pegang emas) | ≥2 momen tatap kamera sebagai alamat penonton |  |
| E10 · P1 | Skala karakter cheat terkendali | Mungil→besar 2,5 dtk, pesepeda raksasa, polisi memenuhi frame | Deviasi skala per shot tercatat; cheat hanya via kamera/dekat, bukan resize diam-diam antar cut |  |
| E11 · P0 | Pupil memimpin aksi (eye-lead) | Lirik mendahului putaran kepala/badan (32,3–32,8; 36,0; 43,9) | Pupil bergeser ≥3 frame sebelum kepala di ≥2 momen; strip 10fps |  |
| E12 · P1 | Detail wajah mikro | Gigi kotak terpisah, bulu mata, hidung kait, telinga C, lidah+rongga mulut, alis asimetris | Checklist detail wajah per karakter utama terpenuhi di still CU |  |
| E13 · P2 | Morph ekspresi blur/crossfade | Transisi emosi ±0,25 dtk meleleh, bukan swap keras | ≥1 transisi ekspresi crossfade/blur ±0,2–0,3 dtk; strip frame |  |
| E14 · JANGAN | Lip-sync flap generik bukan viseme | Mulut mengikuti ritme kata, bukan fonem (34,0–35,3) | Lulus bila CU dialog memakai viseme bible kita, bukan flap generik |  |
| E15 · P1 | Ikon emosi/status melayang di luar bubble | Keringat, ¥, not musik, "?" berlipat | ≥2 ikon emosi/status melayang terpakai tepat beat |  |
| E16 · P1 | Papan kosong jadi lelucon literal | "?" muncul di papan kosong saat kata "tanpa papan nama" (46,4–47,2) | ≥1 lelucon signage literal sinkron kata, atau tercatat tidak dipakai dengan alasan cerita |  |
| E17 · P0 | Signage dua lapis bahasa | Papan plot bahasa penonton; papan ambien aksara asing (パチンコ, 酒, 寿司) | Papan plot bahasa penonton target (Inggris); lapis ambien tekstur lokal/asing; inventaris dua lapis |  |
| E18 · P0 | Lokalisasi penonton di kostum protagonis | Batik + patch bendera Indonesia di ransel | Penanda setara untuk penonton AS diputuskan tertulis dan terlihat di ≥1 still |  |
| E19 · P2 | Detail identitas kostum | Name-tag, kancing emas, lencana, helm, logo kaus — peran terbaca 1–2 detail | Tiap peran punya 1–2 detail identitas terdaftar dan terlihat |  |
| E20 · P0 | Prop muncul tepat saat kata benda disebut | Cokelat 25,0; pulpen 27,0; emas 28,0; papan 39,0; kipas uang 60,7 | Prop kunci muncul ≤9 frame setelah kata bendanya (whisper vs strip); hampir tak ada prop "sudah ada" |  |
| E21 · P1 | Kuantifikasi visual angka | "Jutaan" = hujan bola/uang; "ribuan" = kota lampu; emas 1g kecil vs uang 10000 besar, denominasi terbaca | Angka besar di naskah divisualkan hitungan/ukuran kontras; denominasi/angka terbaca bila ada |  |
| E22 · P2 | Penomoran lorong ganjil/genap | Papan gantung 1,3,5 kiri / 2,4,6 kanan receding | Wayfinding bernomor/berurutan di ≥1 set lorong, atau padanan kedalaman tercatat |  |
| E23 · P1 | Detail permukaan mesin/prop hero | Bidang paku, pola seigaiha, digit berputar, kolom lampu tombol | Prop hero punya grafis permukaan sendiri (bukan kotak polos); still CU prop |  |
| E24 · P2 | Marquee chasing + strip langit-langit | Bohlam keliling pintu/mesin, strip neon diagonal, 4 bohlam jendela | Deret bohlam chasing/strip cahaya di ≥1 set, animasi fungsi frame |  |
| E25 · P1 | Palet = kode lokasi yang kembali | Biru-ungu jalan, emas-merah aula, ungu gang, pink tanjakan | Color script per set terdaftar; set kunjungan ulang mempertahankan paletnya |  |
| E26 · P2 | Set dressing rak bercerita | Plush beruang/babi, botol warna-blok, kotak pastel; tanpa hewan hidup | Inventaris dressing per set ≥8 item; tidak ada hewan hidup yang tak direncanakan |  |
| E27 · P2 | Properti jalan/gang spesifik | Zebra cross, lampu lalu lintas, awning, AC, tong sampah, peti, pot, poster, bata ungu | Eksterior punya ≥6 properti spesifik tempat; inventaris per set |  |
| E28 · P2 | Dunia tanpa kepadatan realistis | Jalan kota kosong kecuali sepeda kurir; tanpa mobil/pejalan acak | Kekosongan disengaja: karakter+signage dominan, tak ada kendaraan/kepadatan acak |  |
| E29 · P1 | Jejak prop berkelanjutan | Bola tumpah mengikuti langkah (17,9–18,4); akhir pegang emas+uang dua tangan | ≥1 jejak/kontinuitas prop lintas shot; ringkasan visual di tangan/frame akhir bila cerita mendukung |  |
| E30 · P1 | Minor character identitas berkelanjutan | Perempuan tua sama di jendela (48,0), pingpong (54,0), pintu belakang (57,0) | ≥1 karakter minor sama muncul ≥2 kali terbaca identitasnya |  |
| E31 · P1 | Diversitas cast terbaca siluet | Beda usia/rambut/aksesori; kulit seragam pucat (kelemahan mereka) | Siluet cast berbeda; variasi kulit/kostum tidak seragam |  |
| E32 · P1 | Leg cycle sederhana + glide kendaraan | Kaki stik gunting + bob + ransel memantul; pesepeda tak mengayuh, latar bergerak | Jalan: leg cycle+bob+prop ikut memantul; kendaraan: gerak dunia/parallax menggantikan kayuh bila dipakai |  |
| E33 · P2 | Motion blur/smear selektif | Blur hanya benda cepat (bola/uang, streak jackpot, latar sepeda); wajah tajam | Blur/smear hanya benda cepat; wajah tetap tajam di strip payoff |  |
| E34 · P1 | Parallax tracking + serah-terima prop dalam gerak | Foreground lebih cepat dari latar; pegawai masuk frame memegang emas (51,7–52,9) | ≥1 tracking parallax 3 lapis; serah-terima prop dalam gerak kamera bila ada |  |
| E35 · P1 | Push-in ganda pembuka | Kamera mendorong 0–2,7 dtk + subjek membesar; papan jadi foreground | Hook 0–2,5 dtk perubahan skala terus-menerus (kamera+subjek), bukan frame statis |  |
| E36 · JANGAN | Frame pertama lemah sebagai thumbnail | Protagonis mungil, wajah tak terbaca @0,0 | Lulus bila frame 0 wajah+hook terbaca di resize 270×480 |  |
| E37 · P0 | Micro-beat wajah sesudah dialog | Senyum licik side-eye ditahan 63,9–64,3 sesudah kata terakhir | Micro-beat wajah ≥0,4 dtk sesudah dialog kunci/penutup, tanpa kata |  |
| E38 · P1 | Bookend karakter | Polisi+papan awal kembali di akhir; pegawai presentasi menutup | Wajah penting penutup sudah diperkenalkan di awal; bookend tercatat di beat sheet |  |
| E39 · P1 | Jarak fisik = diagram konsep | Abstraksi pihak ketiga digambar rute aula→gang→jendela→sepeda→pintu belakang | Konsep abstrak utama digambar sebagai rute/jarak ruang yang bisa diikuti mata |  |
| E40 · P1 | Humor literalitas | Meja pingpong di jalan, kotak bertuliskan EMAS, papan "?", not musik | ≥1 metafora/lelucon dimainkan fisik literal tanpa penjelasan |  |
| E41 · P1 | Pertanyaan penutup umpan komentar tanpa CTA | "Jadi apakah ini judi?" tanpa jawaban, tanpa CTA | Pertanyaan penutup dilempar ke penonton; 0 CTA (lihat 31) |  |
| E42 · P2 | Signage bleed tepi frame terkendali | TUKAR HADIAH/HOKI TERUS! bleed keluar frame | Papan plot utama terbaca penuh; bleed hanya papan ambien/dunia terasa lebih besar |  |
| E43 · JANGAN | Zona aman platform dilanggar | Caption 48–78% + signage tepi atas rawan tertutup UI | Lulus bila caption+signage plot aman dari overlay UI Shorts/FB (uji overlay) |  |
| E44 · P1 | Aksesibilitas lemah (kita ungguli) | Caption 1 kata beban baca tinggi, tanpa label pembicara | Kapsul+highlight atau label pembicara saat dialog; kontras caption lulus thumbnail |  |
| E45 · P2 | Satu kondisi cahaya sepanjang video | Selalu malam, bulan halo, interior tanpa waktu | Matriks kondisi bible: ≥2 kondisi cahaya/suhu antar set, atau still kondisi lain dilampirkan sebagai bukti |  |
| E46 · JANGAN | Encode banding gradasi | 720p 1,95 Mbps, banding langit ungu, metadata kosong | Lulus bila master 1080×1920 ≥16 Mbps, gradasi langit tanpa banding terlihat, metadata terisi |  |
| E47 · P2 | Outline berjenjang | Kontur luar tebal cokelat-ungu gelap, garis interior tipis, konsisten thd ukuran | Kontur luar gelap berwarna (bukan hitam murni), interior lebih tipis; cek still 2 ukuran karakter |  |
| E48 · P2 | Tangan konsisten per karakter | Tangan pegawai putih sarung, protagonis sewarna kulit, jari kadang 3 garis, hilang di balik prop | Warna/bentuk/jumlah jari tangan konsisten per karakter; kontinuitas pegang prop terjaga |  |

## Lembar skor (diisi auditor)

- Render yang diaudit (file + hash + durasi + resolusi + bitrate): ______
- Metode ukur yang benar-benar dijalankan: ______
- Lulus: ___/88 · Sebagian: ___/88 · Gagal: ___/88 · JANGAN dilanggar: ___/4
- P0 lulus: ___/28 · P1 lulus: ___/38 · P2 lulus: ___/15 · tanpa prioritas (17, 31, 38): ___/3
- Angka gerak: frame-diff mean ___ median ___ p90 ___ near-static ___% (gray 180×320)
- Angka warna: saturasi mean ___/255 · value ___/255
- Angka audio: ___ LUFS-I · TP ___ dBTP · LRA ___ · VO ___ kata ___ wpm
- Shot: ___ shot · rata-rata ___ dtk · terpanjang ___ dtk · set/zona: ___
- Verdict per aspek (A–I) vs pachinko: ______
- Verdict akhir benchmark (keputusan user): ______
