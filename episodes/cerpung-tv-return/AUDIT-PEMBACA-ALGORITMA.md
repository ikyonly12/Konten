# Audit Pembaca Algoritma — Cerpung “TV Return” 60s

**Objek:** `cerpung-tv-return-60s-whatsapp-720x1280.mp4`  
**Posisi penilai:** pembaca algoritma Reels/Shorts, independen dari pembuat. Audit ini hanya membaca file video jadi (frame, audio, transkrip ASR lokal, metadata file). Kode produksi, naskah, dan dokumen produksi tidak dibaca.  
**Tanggal audit:** 21 Desember 2026 (WIB)

> Semua angka retensi di dokumen ini adalah **prediksi pra-publikasi untuk penonton dingin (cold/unconnected)**, bukan data platform. Algoritma tidak “menilai cerita” secara langsung; ia memprediksi perilaku: skip <3 detik, tetap menonton, selesai, mengulang, like, kirim/share, simpan, komentar, follow, dan hide/not-interested. Angka di bawah adalah cara menerjemahkan isi video ke perilaku tersebut.

## Vonis satu kalimat

**Konsepnya punya hook angka dan loop yang nyata — “return ke-47” dan “See you next Friday” → “Morning, Maya” — tetapi video membayar hook itu terlalu lambat (angka kunci baru selesai diucapkan sekitar detik ke-4), lalu menghabiskan detik 10–27 untuk menjelaskan mekanisme yang sudah terbaca di frame pertama, dan selesai secara emosional di detik ~54 padahal file masih berjalan 6 detik lagi; hasil yang paling mungkin: seed test lolos sebagian, distribusi melebar terbatas, bukan meledak — kecuali penonton seed-nya sangat cocok dengan animasi cerita/loophole retail.**

Skor sinyal prediksi (0–5, penonton dingin):

| Sinyal | Skor | Alasan ringkas |
|---|---:|---|
| Stop-scroll visual frame pertama | 3,5 | Wajah besar, kotak TV 85", neon RETURNS, papan “NO QUESTIONS. NO DEADLINE. EVER.”, badge #47 — ramai tapi terbaca sebagai situasi |
| Hook verbal 0–3 dtk | 2,0 | “Morning, Maya, I'm returning this TV for the…” — sapaan + nama asing menghabiskan jendela skip; “forty-seventh time” baru tuntas ±3–4 dtk |
| Retensi tengah | 2,5 | Eskalasi ukuran TV menolong, tetapi eksposisi 10–27 dtk dan satu set counter yang sama menekan kurva |
| Completion | 2,5 | Payoff tuntas ±54 dtk, ekor 54–60 dtk terasa pengulangan; 60 dtk adalah denominator yang berat |
| Loop/replay | 3,5 | Loop naratif kuat, loop audiovisual tidak mulus; banyak penonton akan swipe sebelum kalimat loop |
| Send/share (DM/WhatsApp) | 3,5 | “Kirim ke orang yang jago memanfaatkan kebijakan return / pegawai retail / pemburu promo” — ada penerima yang jelas |
| Save | 1,5 | Tidak ada utilitas yang perlu disimpan; triknya bergantung pada kebijakan fiktif toko |
| Comment | 3,0 | Debat etika, “toko beneran bakal ngizinin?”, prediksi Jumat depan — tapi tidak ada pertanyaan pemicu di akhir |
| Like | 3,5 | Loophole memuaskan, akhir rapi |
| Follow | 2,0 | Tidak ada janji seri/format yang terbaca dari file ini saja selain “next Friday” |
| Risiko sinyal negatif | Sedang–tinggi | Teks terpotong di tepi, overload teks, kartu 2D kaku, eksposisi, payoff lewat sebelum file habis |

## Fakta file yang dibaca algoritma

- Durasi **60,0 detik**, **720×1280 (9:16)**, 30 fps, H.264 + AAC, bitrate total ±1,90 Mbps. Format vertikal benar; tidak ada watermark platform yang terlihat; konten tampak orisinal.
- File ini versi WhatsApp 720p. Jika file yang sama yang diunggah ke Reels/Shorts/Facebook, ketajaman teks kecil dan neon akan kalah dari unggahan master 1080×1920. Algoritma tidak menghukum “720p” sebagai label, tetapi penonton menghukumnya lewat skip — dan skip itulah sinyalnya.
- Transkrip ASR lokal (base.en) menangkap ±128 kata dalam 60 detik (±128 kata/menit keseluruhan). Alur yang terbaca: return ke-47 → “screen bigger than my car” → receipt yang sama $299 → kilas balik 47 Jumat lalu → papan janji toko → tiap Jumat TV lebih besar diobral tepat $299 → eskalasi 32/43/55/65/75/85 inci → manajer mencoba menghentikan, membaca papan, pergi → hari ini return ke-47, refund $299 → ambil TV terbesar, 98 inci akhirnya $299 → “my first TV just bought my last one” → pengulangan papan janji → “See you next Friday, Maya.”
- Audio tidak punya lubang mati: tidak ditemukan jeda hening ≥0,3 detik pada ambang −40 dB RMS; level per detik relatif rata (kebanyakan −15 s.d. −18 dB RMS, puncak −1,3 dB). Artinya tidak ada “dead air” yang memicu swipe, tetapi juga hampir tidak ada dinamika: payoff tidak terasa lebih besar secara sonik daripada eksposisi. Satu penurunan level mencolok di detik 44 (±−25 dB RMS) terbaca sebagai napas transisi sebelum refund — aman, bukan lubang.
- Satu set dominan: counter RETURNS. Set kedua (lorong BIG SCREENS) baru benar-benar memberi variasi sekitar detik 27–36. Kamera/framing berubah, tetapi lokasi, dua tokoh, dan komposisi counter berulang hampir sepanjang menit. Bagi algoritma ini bukan pelanggaran; bagi penonton ini adalah alasan kurva tengah melandai turun.

## Kerangka sinyal 2026 yang dipakai

Audit ini memakai sinyal yang dinyatakan platform/ringkasan resmi, bukan bobot karangan kreator:

- **Instagram Reels:** Adam Mosseri (21 Jan 2025) menyebut tiga sinyal terpenting: **watch time, likes, dan sends**; sends sedikit lebih penting untuk penonton yang belum follow, likes sedikit lebih penting untuk follower. Meta juga memprediksi perilaku seperti menonton <3 detik, menonton >95% reel seukuran, reshare, dan follow. Insights Reels kini menampilkan skip rate pada 3 detik pertama. Sumber ringkasan: https://www.aeyho.com/blog/how-to-get-more-views-on-instagram-reels , https://www.manastudio.in/article/how-to-get-massive-reach-on-instagram-reels-in-2026 , https://lookfluence.com/blog/instagram-reels-algorithm/
- **YouTube Shorts:** metrik yang dinyatakan YouTube antara lain **stayed to watch vs swiped away**, engaged views (tetap menonton melewati detik awal, tidak termasuk loop), average view duration, dan average percentage viewed. Sejak 31 Mar 2025 view Shorts dihitung saat mulai diputar/diulang tanpa minimum, sehingga “views” mentah makin tidak berarti tanpa engaged views dan retensi. Sumber: https://support.google.com/youtube/answer/12220281?co=YOUTUBE._YTVideoType%3Dshorts&hl=en-BJ dan ringkasan https://outformat.com/blog/youtube-shorts-algorithm/
- **Facebook Reels:** kartu sistem Meta memprediksi antara lain lama menonton, menonton sampai selesai, menonton vs skip, like, share ke WhatsApp/Messenger, hide/minta lebih sedikit, dan memulai sesi; sinyalnya mencakup completion dan skip oleh penonton lain serta panjang reel. Sumber ringkasan: https://abondy.com/blog/facebook-reels-algorithm

Konsekuensi untuk video ini: yang menentukan bukan apakah ceritanya “bagus”, melainkan (1) berapa persen yang melewati 3 detik pertama, (2) seberapa datar kurva sesudahnya, (3) apakah yang selesai cukup banyak untuk mengalahkan reel 60 detik lain, dan (4) apakah ada alasan mengirimnya ke orang tertentu.

## Hook 1–3 detik: visual menang, verbal kalah

### Detik 0–1 — stop-scroll cukup kuat

Frame pertama langsung memberi situasi, bukan logo/intro: wajah tokoh besar, petugas di belakang counter, kotak TV raksasa 85" 4K, neon RETURNS, papan janji toko, dan badge **RETURN #47**. Penonton bisu (muted) pun dapat menangkap “orang ini mengembalikan TV untuk ke-47 kalinya di toko yang berjanji tanpa pertanyaan dan tanpa deadline”. Itu premis yang layak berhenti.

Tetapi frame yang sama memuat setidaknya tujuh blok teks yang bersaing: papan janji (3 baris), RETURNS/service desk, REFUND, RETURN #47, NEW!, 85" 4K VISIONMAX, monitor kecil “REFUND $2…”, plus caption kata “Morning,”. Mata tidak tahu harus membaca yang mana dulu. Lebih buruk, beberapa teks **terpotong tepi frame** sejak detik pertama: “NO” di baris kedua papan terbaca “O DEADLINE”, RETURN terbaca “ETURN”, monitor terpotong kanan. Bagi penonton dingin, teks terpotong terbaca sebagai kesalahan framing/kualitas rendah — pemicu scroll-away klasik — bukan sebagai gaya.

### Detik 1–3 — jendela skip terbuang untuk sapaan

Audio membuka dengan “Morning, Maya, I'm returning this TV for the…” Caption satu kata menampilkan “Morning,” lalu kata demi kata. Nama Maya tidak berarti apa-apa bagi penonton baru; “returning this TV” adalah hal yang sudah ditunjukkan gambar. Informasi yang benar-benar mengejutkan — **forty-seventh time** — baru selesai sekitar detik 3–4, yaitu tepat sesudah jendela yang diukur sebagai skip rate (<3 dtk di Instagram, swiped-away di Shorts).

Algoritma membaca ini sebagai: sebagian penonton yang sebenarnya akan tertarik pada “47 kali return” sudah pergi sebelum mendengarnya. Badge #47 di gambar menyelamatkan sebagian, tetapi badge itu kecil, di kanan bawah, dan bersaing dengan enam teks lain.

### Detik 3–7 — re-hook pertama bekerja

Begitu angka 47 tuntas, video membaik cepat: “Dan, that screen is bigger than my car” adalah joke visual yang mudah dibayangkan, lalu “Same TV? Well, same receipt. $299.” membuka pertanyaan mekanisme: bagaimana receipt yang sama bisa dipakai 47 kali? Ini segmen terkuat di awal. Penonton yang bertahan sampai detik 7 punya alasan nyata untuk lanjut.

**Perkiraan stayed vs swiped (penonton dingin): 55–70% bertahan melewati detik awal**, dengan titik tengah ±62%. Itu cukup untuk tidak mati di seed, tidak cukup untuk diasumsikan meledak. Jika seed-nya penonton animasi cerita/retail humor yang cocok, bisa 70–80%; jika seed-nya penonton life-hack yang mengharapkan trik nyata 15 detik, bisa jatuh di bawah 50%.

## Kurva retensi per segmen (prediksi)

Basis: 100 = semua yang ditayangkan (shown). Angka adalah persen yang masih menonton di akhir segmen.

| Segmen | Isi | Masih menonton (prediksi) | Sebab drop / penahan |
|---|---|---:|---|
| 0–3 dtk | “Morning, Maya, I'm returning this TV for the…” + frame counter #47 | **62%** (55–70) | Drop terbesar tunggal: sapaan lambat, overload teks, teks terpotong, gaya kartu 2D bukan selera semua orang. Penahan: badge #47, papan janji, kotak 85" |
| 3–7 dtk | “…forty-seventh time.” / “bigger than my car” | **52%** | Angka 47 dan joke mobil menahan; drop normal penonton yang tidak peduli cerita retail |
| 7–10 dtk | “Same receipt. $299.” | **47%** | Pertanyaan mekanisme terbuka; ini re-hook yang sah |
| 10–18 dtk | Kilas balik: 47 Jumat lalu, TV terkecil, membaca papan “No questions. No deadline. Ever.” | **36%** | **Tebing kedua.** Cerita mundur, papan yang sudah terbaca sejak frame 0 dibacakan lagi kata demi kata, set sama dengan grade warna cokelat. Penonton merasa “ini penjelasan, bukan kejadian” |
| 18–27 dtk | Tiap Jumat TV lebih besar diobral; tepat $299; return minggu lalu, beli minggu ini, tak pernah keluar uang lagi | **30%** | Mekanisme dijelaskan tuntas — memuaskan, tetapi sesudah paham, sebagian penonton merasa sudah mendapat inti dan pergi sebelum eskalasi. Angka return #4/#6/#7 di counter menolong sebagai penanda progres |
| 27–36 dtk | Eskalasi 32 → 43 → 55 → 65 → 75 → 85 inci, lorong BIG SCREENS | **26%** | Segmen penahan terbaik di tengah: daftar angka + kotak membesar + set baru. Drop melambat. Risiko: daftar terasa seperti hitungan tanpa konflik |
| 36–44 dtk | Manajer mencoba menghentikan; membaca papan; pergi diam-diam; “Today makes forty-seven returns. Refund $299.” | **23%** | Konflik pertama yang sesungguhnya, tetapi penyelesaiannya antiklimaks yang disengaja (“walked away”) — lucu bagi yang sudah invested, datar bagi yang menunggu ledakan |
| 44–54 dtk | Ambil TV terbesar; 98 inci akhirnya $299; “my first TV just bought my last one” | **20%** | Payoff bersih dan kalimat penutup yang quotable. Penonton yang sampai sini hampir pasti puas |
| 54–60 dtk | Pengulangan “No questions. No deadline. Ever.” + “See you next Friday, Maya.” | **16%** selesai | **Ekor pasca-payoff.** Cerita sudah selesai di ±54; 6 detik terakhir adalah pengulangan papan + satu joke loop. Sebagian penonton swipe di 54–57 sebelum kalimat loop, mengorbankan completion dan loop sekaligus |

Terjemahan ke metrik platform (skenario dingin, titik tengah):

- **Average view duration per tayangan:** ±20 detik.
- **Average percentage viewed di antara yang bertahan:** ±45–55% (±27–33 detik). Untuk Shorts 60 detik ini kelas menengah: tidak memalukan, tidak cukup untuk distribusi agresif melawan Shorts 30 detik yang ditonton 90%.
- **Completion:** ±16% dari yang ditayangkan; ±25% dari yang bertahan melewati awal. Skenario seed sangat cocok: completion dari yang bertahan bisa 35–45%.
- **Watch time absolut** adalah sisi baiknya: penonton yang selesai memberi 60 detik penuh, dua kali lipat Shorts 30 detik yang selesai. Jika completion bisa diangkat, durasi 60 detik berubah dari beban menjadi keunggulan watch time. Dalam bentuk sekarang, keunggulan itu hanya dinikmati minoritas kecil.

Titik drop yang paling layak diperiksa di analytics nyata nanti: **0–3** (skip), **10–18** (kilas balik/papan dibacakan), **21–27** (sesudah mekanisme paham), dan **54–57** (swipe pasca-payoff). Jika grafik nyata menunjukkan tebing di tempat lain, audit ini salah di titik itu — tetapi empat titik ini adalah taruhan terbaik dari isi file.

## Completion dan loop

Loop naratifnya di atas rata-rata: “See you next Friday, Maya” menyambung secara alami ke “Morning, Maya” di awal, di counter yang sama, dengan badge #47 yang sama. Ada juga kontradiksi lucu yang mengundang tonton ulang: ia bilang TV ini “my last one”, lalu berjanji datang lagi Jumat depan.

Tetapi loop audiovisualnya tidak mulus:

- Kalimat loop baru datang di detik ±58, sesudah pengulangan papan janji. Penonton harus melewati 4 detik yang terasa seperti kredit untuk mendapatkannya.
- Frame akhir dan frame awal mirip tetapi tidak identik: kotak berubah 98" → 85", receipt panjang muncul di akhir, ekspresi berbeda. Itu cukup untuk loop cerita, tidak cukup untuk loop “tidak sadar sudah mengulang” yang menghasilkan average percentage viewed >100%.
- Audio berakhir ±59 detik dengan ekor pendek; tidak ada kalimat yang terpotong menyambung ke awal.

Prediksi replay: **5–12% dari yang selesai menonton ulang sebagian**, terutama untuk memeriksa hitungan/eskalasi. Itu sinyal positif, bukan mesin distribusi utama. Memindahkan “See you next Friday” tepat sesudah “last one” (mengorbankan pengulangan papan) adalah perubahan tunggal termurah untuk completion + loop sekaligus.

## Share / save / comment / like / follow

### Send/share — sinyal terkuat sesudah watch time (3,5/5)

Video ini punya penerima yang bisa dibayangkan pengirim: teman yang jago return barang, pegawai retail/customer service, pemburu promo, atau orang yang pernah berdebat soal kebijakan toko. Premisnya bisa diringkas dalam satu kalimat saat mengirim: “orang ini return TV 47 kali pakai receipt yang sama”. Itu persis jenis “send” yang dihitung Instagram untuk reach non-follower dan share WhatsApp/Messenger yang diprediksi Facebook.

Kelemahannya: tidak ada momen yang secara eksplisit menandai “kirim ke orang seperti ini”, dan payoff yang membuat orang ingin mengirim baru tuntas di detik 51–54. Share rate akan sangat bergantung pada completion; penonton yang drop di detik 20 tidak akan mengirim apa pun.

### Save — lemah (1,5/5)

Tidak ada daftar, tutorial, atau fakta yang perlu dibuka lagi. Triknya tidak bisa ditiru tanpa toko fiktif berpapan “no deadline ever”. Save yang terjadi akan berupa “lucu, simpan buat nanti”, bukan save utilitas. Jangan mengandalkan save untuk distribusi video ini.

### Comment — sedang (3,0/5), tanpa pemicu eksplisit

Bahan komentar ada: etika memanfaatkan kebijakan, apakah toko nyata akan mengizinkan, apakah hitungan 47 Jumat/ukuran TV masuk akal, dan apa yang terjadi Jumat depan sesudah “last one”. Tetapi video berakhir dengan pernyataan, bukan pertanyaan. Komentar akan datang dari penonton yang sudah sangat engaged, bukan dari penonton tengah. Satu pertanyaan di caption unggahan (bukan engagement bait di dalam video) adalah tempat yang benar untuk memicu ini.

### Like — cukup kuat (3,5/5)

Loophole yang rapi dan akhir yang memuaskan adalah bahan like. Like per reach kemungkinan lebih baik daripada retensi mentahnya, karena yang bertahan sampai akhir cenderung benar-benar menyukai payoff-nya.

### Follow — lemah dari file ini saja (2,0/5)

“See you next Friday” menjanjikan kelanjutan tokoh, tetapi penonton baru tidak diberi tahu format seri, jadwal, atau jenis cerita berikutnya. Follow akan bergantung pada profil/grid dan caption unggahan, bukan pada video ini.

## Sinyal negatif / scroll-away, diurutkan

1. **Hook verbal terlambat.** Sapaan + nama sebelum angka 47. Ini satu-satunya masalah yang menghukum video sebelum cerita sempat membela diri.
2. **Overload dan pemotongan teks.** Tujuh blok teks di frame pertama, beberapa terpotong tepi, papan yang sama mendominasi hampir setiap frame. Penonton membaca ini sebagai keramaian/ketidakrapian, lalu skip; algoritma mencatat skip-nya.
3. **Eksposisi ganda.** Papan janji terbaca di frame 0, dibacakan di detik 14–18, dan diulang lagi di 54–57. Mekanisme $299 dijelaskan di detik 7–10 dan lagi di 21–27. Pengulangan ini adalah bahan bakar tebing retensi tengah dan ekor.
4. **Satu set, dua tokoh, 60 detik.** Variasi lorong BIG SCREENS datang terlambat (detik 27) dan singkat. Penonton yang tidak jatuh cinta pada gaya kartu 2D tidak diberi dunia baru untuk tetap tinggal.
5. **Gaya visual sebagai filter selera.** Kartu 2D beroutline tebal di dunia 3D, wajah datar, gerakan kaku — bagi penonton yang cocok ini identitas; bagi penonton dingin ini mudah terbaca sebagai animasi murah/AI dan memicu skip <2 detik. Algoritma tidak menghukum gayanya; ia menghukum skip yang dihasilkan gaya itu pada seed yang salah. Karena itu ketepatan seed (animasi cerita, humor retail, loophole) lebih menentukan untuk video ini daripada untuk video live-action.
6. **Payoff selesai sebelum file selesai.** Detik 54–60 adalah undangan swipe yang tidak perlu.
7. **Kualitas file unggahan.** 720p, teks kecil, neon blown-out di beberapa frame. Jika ini file yang diunggah, bukan master, sebagian skip akan disebabkan ketajaman, bukan cerita.
8. **Klasifikasi topik ambigu.** OCR/ASR membaca: returns, refund, $299, ukuran TV, no questions/no deadline. Itu bisa mengarahkan seed ke life-hack/deals, padahal isinya cerita animasi fiktif. Seed yang salah adalah risiko distribusi terbesar yang tidak terlihat dari dalam file: penonton deals yang mengharapkan trik nyata akan skip dan memberi sinyal negatif, penonton cerita yang cocok mungkin tidak pernah ditawari.

Tidak ditemukan sinyal negatif keras: tidak ada watermark platform lain, tidak ada border hitam, tidak ada audio bisu, tidak ada clickbait yang tidak dibayar (angka 47 dan $299 benar-benar dibayar), tidak ada engagement bait di dalam video.

## Caption dan format

### Caption terbakar (subtitle satu kata)

- Posisi tengah (±55% tinggi frame) aman dari UI bawah Reels/Shorts dan tidak tertutup tombol kanan. Ini keputusan yang benar untuk format.
- Satu kata per tampil memaksa mata mengikuti dan membantu penonton bisu mengikuti dialog; warna berbeda per pembicara membantu membedakan tokoh.
- Kelemahannya: caption bersaing dengan tujuh blok teks dunia. Pada beberapa frame caption menimpa tokoh/kotak/badge (“one.” menimpa NEW! dan RETURN; “finally” menimpa wajah petugas; “Eighty-five.” menimpa kotak). Caption tidak pernah menjadi satu-satunya teks di layar, sehingga manfaat “baca ini saja” hilang.
- Angka adalah nyawa video ini, tetapi caption mengeja angka sebagai kata (“forty-seventh”, “ninety-nine”, “Eighty-five.”) sementara badge dunia memakai digit (#47, $299). Penonton bisu harus menerjemahkan kata ke angka di tengah overload teks. Digit pada caption untuk angka kunci akan terbaca lebih cepat.
- ASR lokal salah dengar ukuran payoff (“98 inch” terbaca mesin sebagai bunyi mirip “90th inch”). Caption terbakar menyelamatkan penonton manusia; tetapi jika platform mengklasifikasi topik dari ASR-nya sendiri, angka payoff bisa terbaca kabur. Pengucapan angka payoff adalah titik yang layak dicek dengan telinga manusia.

### Caption unggahan (post caption/title) — tidak ada di file, jadi tidak bisa diaudit

File tidak membawa judul, caption unggahan, atau hashtag. Untuk video ini, caption unggahan memikul dua tugas yang tidak bisa dipikul videonya: (1) memberi tahu algoritma dan penonton bahwa ini **cerita animasi/loophole retail**, bukan tutorial deals — demi ketepatan seed; (2) menaruh pertanyaan komentar yang tidak ada di akhir video. Baris pertama caption sebaiknya memuat premis dalam bentuk yang bisa dicari/diklasifikasi (return TV 47 kali, receipt yang sama, $299), bukan sapaan atau judul puitis. Hindari engagement bait (“comment YES if…”) yang dapat membatasi rekomendasi; pertanyaan tulus soal etika/Jumat depan aman.

### Format

9:16 penuh, wajah besar, subjek tengah — benar untuk Reels/Shorts/Facebook. Yang salah bukan formatnya, melainkan kepadatan di dalamnya dan resolusi file WhatsApp ini jika dipakai sebagai file unggahan. Unggah master 1080×1920; simpan versi 720p hanya untuk kirim WhatsApp.

## Perbaikan berurutan menurut dampak sinyal

1. **Pindahkan angka 47 ke dalam 1,5 detik pertama.** Buka dengan “Forty-seventh return, Maya.” atau tampilkan “RETURN #47” sebagai teks hook besar di frame pertama. Sapaan “Morning” boleh hidup sesudahnya. Ini menyerang skip rate, sinyal yang paling menentukan.
2. **Potong ekor pasca-payoff.** Akhiri di “See you next Friday, Maya” segera sesudah “last one”; hapus pengulangan papan 54–57. Target: file berakhir saat penonton masih tersenyum, bukan sesudah ia sadar cerita selesai.
3. **Padatkan eksposisi 10–27.** Papan tidak perlu dibacakan penuh karena sudah terbaca; mekanisme $299 cukup dijelaskan sekali. Setiap detik yang dihemat di sini menaikkan average percentage viewed dua kali: kurva lebih datar dan denominator lebih kecil. Versi 45–50 detik dari cerita yang sama hampir pasti mengalahkan versi 60 detik ini di completion, dengan watch time per penonton selesai yang hanya sedikit lebih kecil.
4. **Bersihkan frame pertama.** Satu teks hook, satu papan, satu badge. Tidak ada teks terpotong tepi di detik 0–3. Jika teks dunia tidak bisa dibaca utuh, kecilkan/geser kamera sampai utuh atau hilangkan.
5. **Beri variasi dunia lebih awal.** Lorong BIG SCREENS atau sudut counter yang benar-benar berbeda sebelum detik 15, agar penonton tengah mendapat “tempat baru”, bukan hanya grade warna baru.
6. **Caption digit untuk angka kunci** (47, $299, 32→98) dan jauhkan caption dari wajah/badge.
7. **Unggah master 1080×1920** dan tulis caption unggahan yang mengklasifikasi genre + memicu komentar etika/Jumat depan.

## Cara memvalidasi audit ini sesudah publikasi

Bandingkan dengan analytics nyata, bukan dengan perasaan:

- **Instagram:** skip rate 3 detik pertama, average watch time, sends per reach, likes per reach, grafik retensi (cari tebing di 10–18 dan 54–57).
- **YouTube Shorts:** stayed to watch vs swiped away, engaged views, average percentage viewed (apakah ada penonton >100% karena loop), grafik retensi per detik.
- **Facebook:** completion, share ke WhatsApp/Messenger, hide/not-interested.
- Gerbang internal yang masuk akal untuk iterasi berikutnya (bukan janji platform): stayed >70%, average percentage viewed dari yang bertahan >60%, tebing 54–57 hilang, sends per reach menjadi sinyal kedua terkuat sesudah watch time. Jika stayed tinggi tetapi kurva tengah tetap curam, masalahnya eksposisi; jika stayed rendah, masalahnya hook/seed, dan memperbaiki tengah tidak akan menyelamatkan distribusi.

## Kesimpulan pembaca algoritma

Video ini bukan video yang akan ditolak algoritma karena format, watermark, atau pelanggaran. Ia adalah video dengan **premis yang bisa dikirim, payoff yang memuaskan, dan loop yang cerdas, yang dibungkus dalam 60 detik padahal bahan bakarnya 45 detik, dan dibuka dengan sapaan padahal bahan bakarnya angka 47**. Dalam bentuk sekarang, perkiraan paling jujur: seed test memberi hasil campuran, distribusi melebar sejauh penonton animasi-cerita/loophole yang cocok, lalu berhenti ketika seed melebar ke penonton umum yang skip di 3 detik pertama atau pergi di eksposisi tengah. Tiga perbaikan pertama di atas — angka 47 di depan, ekor dipotong, eksposisi dipadatkan — adalah perbedaan antara “benchmark yang menjanjikan” dan video yang benar-benar memberi algoritma alasan untuk mendorongnya.
